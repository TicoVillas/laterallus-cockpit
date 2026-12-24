// What events do not carry: processes and the Codex plugin's records.
import type { EngineInterface } from 'claude-code'
import type { Outcome, Worker } from '../types'
import { parseNotice } from './core'
import type { Notice } from './core'

// Which of these output files some process still holds open. null where there is no
// telling (no /proc: macOS, Windows).
export async function probeOpenOutputs($: EngineInterface, paths: string[]): Promise<Set<string> | null> {
  const script = '[ -d /proc/self/fd ] || exit 3; all=$(ls -l /proc/[0-9]*/fd 2>/dev/null); for p in "$@"; do case "$all" in *"-> $p"*) printf "%s\\n" "$p";; esac; done'
  const r = await $.process.run(['sh', '-c', script, 'sh', ...paths], { timeoutMs: 5_000 }).catch(() => null)
  return r && r.exitCode === 0 ? new Set(r.stdout.split('\n').filter(Boolean)) : null
}

// The results the transcript recorded for these tasks, Claude's own or an agent's: a notice
// that lands mid-turn, or on an agent, reaches no event a mod hears.
export async function readNotices($: EngineInterface, owner: string | null, ids: string[]): Promise<(Notice & { at: number })[]> {
  const { transcriptPath } = await $.session.info()
  if (!transcriptPath || ids.length === 0) return []
  const script = 'f=$1; o=$2; shift 2; if [ -n "$o" ]; then f=$(find "${f%.jsonl}/subagents" -name "agent-$o.jsonl" 2>/dev/null | head -n 1); fi; [ -f "$f" ] || exit 0; for i in "$@"; do grep -F "<task-id>$i</task-id>" "$f" | grep -F "<status>" | grep -E \'"type": ?"(attachment|queue-operation|user)"\' | head -n 1 | head -c 20000; echo; done'
  const r = await $.process.run(['sh', '-c', script, 'sh', transcriptPath, owner ?? '', ...ids], { timeoutMs: 5_000 }).catch(() => null)
  if (!r || r.exitCode !== 0) return []
  return r.stdout.split('\n').flatMap(line => {
    const at = Date.parse(/"timestamp": ?"([^"]+)"/.exec(line)?.[1] ?? '')
    // One line may carry several notices.
    return line.split('<task-notification>').flatMap(part => {
      const n = parseNotice(part)
      return n && ids.includes(n.id) && at ? [{ ...n, at }] : []
    })
  })
}

// The end of a file, however large.
export async function readTail($: EngineInterface, path: string, bytes: number): Promise<string> {
  const { size } = await $.fs.stat(path)
  return $.fs.read(path, { offset: Math.max(0, size - bytes), length: bytes })
}

type CodexRecord = {
  id: string
  kindLabel?: string
  status?: string
  phase?: string
  createdAt?: string
  completedAt?: string
  threadId?: string
}

export type CodexState = { jobId: string; phase: string | null; status: Outcome; endedAt: number | null; model: string | null; tokens: number | null }

const PHASES: Record<string, string> = {
  queued: 'Queued',
  starting: 'Starting',
  reviewing: 'Reviewing',
  investigating: 'Investigating',
  editing: 'Editing',
  finalizing: 'Wrapping up',
}

// The state of each run, from the jobs the Codex plugin records.
export async function readCodexJobs($: EngineInterface, running: Worker[], claimedIds: string[]): Promise<Map<string, CodexState>> {
  const found = new Map<string, CodexState>()
  const ls = await $.process
    .run(['sh', '-c', 'ls -t "$HOME"/.claude/plugins/data/codex-openai-codex/state/*/jobs/*.json 2>/dev/null | head -n 8'], { timeoutMs: 5_000 })
    .catch(() => null)
  if (!ls || ls.exitCode !== 0) return found
  const records: CodexRecord[] = []
  for (const file of ls.stdout.split('\n').filter(Boolean)) {
    try {
      records.push(JSON.parse(await $.fs.read(file)) as CodexRecord)
    } catch {
      // being rewritten right now: the next read gets it
    }
  }
  const claimed = new Set(claimedIds)
  for (const w of running) {
    const rec = w.jobId
      ? records.find(r => r.id === w.jobId)
      : records.find(r => !claimed.has(r.id) && w.title === `Codex ${r.kindLabel ?? ''}` && Date.parse(r.createdAt ?? '') >= w.startedAt - 5_000)
    if (!rec) continue
    claimed.add(rec.id)
    const status: Outcome = rec.status === 'completed' ? 'ok' : rec.status === 'failed' ? 'fail' : rec.status === 'cancelled' ? 'cancel' : 'running'
    const spent = await codexUsage($, rec.threadId)
    found.set(w.id, {
      jobId: rec.id,
      phase: status === 'running' && rec.phase ? (PHASES[rec.phase] ?? rec.phase) : null,
      status,
      endedAt: Date.parse(rec.completedAt ?? '') || null,
      model: spent?.model ?? null,
      tokens: spent?.tokens ?? null,
    })
  }
  return found
}

async function codexUsage($: EngineInterface, threadId: string | undefined): Promise<{ model: string | null; tokens: number | null } | null> {
  if (!threadId || !/^[0-9a-f-]+$/i.test(threadId)) return null
  const script = `f=$(ls -t "\${CODEX_HOME:-$HOME/.codex}"/sessions/*/*/*/*-"$1".jsonl 2>/dev/null | head -n 1); [ -n "$f" ] || exit 1; grep -o '"model":"[^"]*"' "$f" | tail -n 1; grep -o '"total_token_usage":{[^}]*}' "$f" | tail -n 1`
  const r = await $.process.run(['sh', '-c', script, 'sh', threadId], { timeoutMs: 5_000 }).catch(() => null)
  if (!r || r.exitCode !== 0) return null
  const n = (key: string) => Number(new RegExp(`"${key}":(\\d+)`).exec(r.stdout)?.[1] ?? 0)
  const tokens = n('input_tokens') - n('cached_input_tokens') + n('output_tokens')
  return { model: /"model":"([^"]*)"/.exec(r.stdout)?.[1] ?? null, tokens: tokens > 0 ? tokens : null }
}

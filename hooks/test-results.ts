// What a test runner printed, as counts and failures. Adapted from redgreen (MIT, see
// THIRD_PARTY_NOTICES.md).
import type { Failure, Runner, TestRun } from '../types'

export type Parsed = Omit<TestRun, 'id' | 'at'>

const FAILURES_MAX = 100
const DETAIL_LINES = 12
const LINE_MAX = 200
// The summary comes last, so a huge output is read from its end.
export const OUTPUT_MAX = 2 * 1024 * 1024

// null: a script that may run any of them; the output tells.
const COMMANDS: ReadonlyArray<readonly [RegExp, Runner | null]> = [
  [/\bvitest\b/, 'vitest'],
  [/\bjest\b/, 'jest'],
  [/\b(py\.test|pytest)\b/, 'pytest'],
  [/\bcargo\s+(\+\S+\s+)?(nextest|test)\b/, 'cargo'],
  [/\bgo\s+test\b/, 'go'],
  [/\bbun\s+test\b/, 'bun'],
  [/\bdeno\s+test\b/, 'deno'],
  [/\bplugin\s+test\b/, 'claude'],
  [/\b(npm|pnpm|yarn|bun)\s+(run\s+)?test\b|\bturbo\s+(run\s+)?test\b|\bnx\s+(run-many\s+.*)?test\b|\bmake\s+test\b|\b(tox|nox)\b/, null],
]

// undefined: the command runs no tests.
export const testCommand = (command: string): Runner | null | undefined => COMMANDS.find(([re]) => re.test(command))?.[1]

const ANSI = /\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07/g
// `pkg:test: `, which turbo and pnpm -r put on every line.
const WORKSPACE = /^@?[\w./-]+(?::| )test(?::[\w-]+)?: ?/
const linesOf = (output: string) => output.replace(ANSI, '').split(/\r?\n/).map(l => l.replace(WORKSPACE, ''))

const toMs = (value: string | undefined, unit: string | undefined) => Math.round(Number(value ?? 0) * (unit === 'ms' ? 1 : 1_000))
const count = (text: string, words: string) => Number(new RegExp(`(\\d+) (?:${words})\\b`).exec(text)?.[1] ?? 0)

function tidy(lines: string[]): string[] {
  const kept = lines.slice(0, DETAIL_LINES)
  while (kept[0]?.trim() === '') kept.shift()
  while (kept.at(-1)?.trim() === '') kept.pop()
  const indent = Math.min(...kept.filter(l => l.trim()).map(l => l.length - l.trimStart().length))
  return kept.map(l => l.slice(indent).trimEnd().slice(0, LINE_MAX))
}
const failure = (name: string, file: string | null, lines: string[], message?: string): Failure => {
  const detail = tidy(lines)
  const text = (message ?? detail.find(l => l.trim()) ?? '').trim().slice(0, LINE_MAX)
  return { name, file, message: text, detail: detail.length === 1 && detail[0]!.trim() === text ? [] : detail }
}
// The lines after `at`, up to the next one that ends the block.
function until(lines: string[], at: number, isEnd: (l: string) => boolean): string[] {
  const end = lines.findIndex((l, i) => i > at && isEnd(l))
  return lines.slice(at + 1, end < 0 ? undefined : end)
}

type Read = (lines: string[]) => Omit<Parsed, 'runner'> | null
const tally = () => ({ passed: 0, failed: 0, skipped: 0, ms: null as number | null, unit: 'tests' as Parsed['unit'], failures: [] as Failure[] })

const vitest: Read = lines => {
  const r = tally()
  let isFound = false
  lines.forEach((l, at) => {
    const sum = /^\s*Tests\s{2,}(.+?)\s+\(\d+\)\s*$/.exec(l)?.[1]
    if (sum) {
      isFound = true
      r.failed += count(sum, 'failed')
      r.passed += count(sum, 'passed')
      r.skipped += count(sum, 'skipped') + count(sum, 'todo')
    }
    const took = /^\s*Duration\s+([\d.]+)(ms|s)\b/.exec(l)
    if (took) r.ms = (r.ms ?? 0) + toMs(took[1], took[2])
    const head = /^\s*FAIL\s+(?:\|[^|]+\|\s+)?(\S+)(?:\s+>\s+(.+?))?(?:\s+\[.*\])?\s*$/.exec(l)
    if (!head) return
    const file = head[1]!
    const name = head[2] ?? `${file} did not load`
    if (r.failures.some(f => f.name === name && f.file === file)) return
    // Tests that fail alike share one error, under all their names.
    let last = at
    while (/^\s*FAIL\s/.test(lines[last + 1] ?? '')) last += 1
    r.failures.push(failure(name, file, until(lines, last, x => /^\s*FAIL\s/.test(x) || /^\s*⎯{3,}/.test(x))))
  })
  return isFound ? r : null
}

const jest: Read = lines => {
  const r = tally()
  let isFound = false
  let file: string | null = null
  // The summary of a long run repeats every failure.
  const again = lines.findIndex(l => /^Summary of all failing tests/.test(l))
  lines.forEach((l, at) => {
    const sum = /^Tests:\s+(.+)$/.exec(l)?.[1]
    if (sum) {
      isFound = true
      r.failed += count(sum, 'failed')
      r.passed += count(sum, 'passed')
      r.skipped += count(sum, 'skipped') + count(sum, 'todo')
    }
    const took = /^Time:\s+([\d.]+)\s*(ms|s)\b/.exec(l)
    if (took) r.ms = (r.ms ?? 0) + toMs(took[1], took[2])
    if (again >= 0 && at > again) return
    const suite = /^\s*(?:FAIL|PASS)\s+(\S+)/.exec(l)?.[1]
    if (suite) file = suite
    const name = /^\s*●\s+(.+)$/.exec(l)?.[1]?.trim()
    if (!name || name === 'Console') return
    r.failures.push(failure(name.replaceAll(' › ', ' > '), file, until(lines, at, x => /^\s*●\s/.test(x) || /^\s*(FAIL|PASS)\s/.test(x) || /^(Test Suites:|Summary of all)/.test(x))))
  })
  return isFound ? r : null
}

const pytest: Read = lines => {
  const r = tally()
  let isFound = false
  // One `____ test ____` block for each failure.
  const blocks = new Map<string, string[]>()
  lines.forEach((l, at) => {
    const sum = /^=*\s*(\d+ [a-z].*?) in ([\d.]+)s\b/.exec(l)
    if (sum && /\d (passed|failed|errors?|skipped|deselected|xfailed|xpassed)\b/.test(sum[1]!)) {
      isFound = true
      r.failed += count(sum[1]!, 'failed') + count(sum[1]!, 'errors?')
      r.passed += count(sum[1]!, 'passed') + count(sum[1]!, 'xpassed')
      r.skipped += count(sum[1]!, 'skipped') + count(sum[1]!, 'xfailed')
      r.ms = (r.ms ?? 0) + toMs(sum[2], 's')
    }
    const head = /^_{3,} (?:ERROR (?:at \w+ of|collecting) )?(.+?) _{3,}$/.exec(l)?.[1]
    if (head) blocks.set(head, until(lines, at, x => /^_{3,} .+ _{3,}$/.test(x) || /^={3,}/.test(x)))
  })
  if (!isFound) return null

  const explain = (name: string, file: string | null, block: string[], short?: string): Failure => {
    // From the line that failed, marked `>`, or the end of a shorter traceback.
    const mark = block.findLastIndex(l => l.startsWith('>'))
    const last = block.findLastIndex(l => l.trim() !== '') + 1
    const part = mark >= 0 ? block.slice(mark) : block.slice(Math.max(0, last - DETAIL_LINES), last)
    // The short summary cuts long messages; the block has them whole.
    const raised = part.find(l => /^E\s+\S/.test(l))?.slice(1).trim()
    return failure(name, file, part, raised ?? short ?? '')
  }
  const hasSummary = lines.some(l => /^=+ short test summary info/.test(l))
  let isIn = !hasSummary
  for (const l of lines) {
    if (hasSummary && l.startsWith('=')) isIn = /^=+ short test summary info/.test(l)
    const row = isIn ? /^(?:FAILED|ERROR) ([^\s:]+)(?:::(.+)| - .*)?$/.exec(l) : null
    if (!row) continue
    const file = row[1]!
    const test = /^([^\s[]+(?:\[.*?\](?= - |$))?)(?: - (.*))?$/.exec(row[2] ?? '')
    const path = test?.[1] ?? row[2] ?? ''
    r.failures.push(path
      ? explain(path.replaceAll('::', ' > '), file, blocks.get(path.replaceAll('::', '.')) ?? [], test?.[2])
      : explain(`${file} did not load`, file, blocks.get(file) ?? []))
  }
  if (r.failures.length === 0) for (const [name, block] of blocks) r.failures.push(explain(name, null, block))
  return r
}

const cargo: Read = lines => {
  const r = tally()
  let isFound = false
  lines.forEach((l, at) => {
    const sum = /^test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored;.*?finished in ([\d.]+)s/.exec(l)
    if (sum) {
      isFound = true
      r.passed += Number(sum[1])
      r.failed += Number(sum[2])
      r.skipped += Number(sum[3])
      r.ms = (r.ms ?? 0) + toMs(sum[4], 's')
    }
    const name = /^---- (\S+) stdout ----$/.exec(l)?.[1]
    if (!name) return
    const block = until(lines, at, x => /^---- \S+ stdout ----$/.test(x) || x === 'failures:').filter(x => !x.startsWith('note: run with `RUST_BACKTRACE'))
    const text = block.join('\n')
    const message = /panicked at '(.*?)'/.exec(text)?.[1] ?? block.find(x => x.trim() && !x.startsWith("thread '"))
    r.failures.push(failure(name, /panicked at (?:'.*?', )?([^\s:]+\.rs):\d+/.exec(text)?.[1] ?? null, block, message))
  })
  return isFound ? r : null
}

const go: Read = lines => {
  const r = tally()
  let isFound = false
  let listed = 0
  let ok = 0
  let bad = 0
  const heads: { at: number; name: string }[] = []
  lines.forEach((l, at) => {
    const pkg = /^(ok|FAIL)\s+(\S+)\s+(?:([\d.]+)s|\[(.+)\]|\(cached\))/.exec(l)
    if (pkg) {
      isFound = true
      if (pkg[1] === 'ok') ok += 1
      else bad += 1
      r.ms = (r.ms ?? 0) + toMs(pkg[3], 's')
      if (pkg[1] === 'FAIL' && pkg[4]) r.failures.push(failure(pkg[2]!, null, [], pkg[4]))
    }
    if (/^\s*--- PASS: /.test(l)) listed += 1
    if (/^\s*--- SKIP: /.test(l)) r.skipped += 1
    const name = /^\s*--- FAIL: (\S+)/.exec(l)?.[1]
    if (name) heads.push({ at, name })
  })
  if (!isFound) return null
  const isEnd = (x: string) => /^\s*(---|===) /.test(x) || /^(FAIL|ok|PASS)\b/.test(x)
  for (const h of heads) {
    // A parent fails with its subtest: only the subtest counts.
    if (heads.some(o => o.name.startsWith(`${h.name}/`))) continue
    // Its log is under its `--- FAIL`, or with -v under its `=== RUN`.
    let log = until(lines, h.at, isEnd)
    const ran = lines.findIndex(l => l.trim() === `=== RUN   ${h.name}`)
    if (!log.some(l => l.trim()) && ran >= 0) log = until(lines, ran, isEnd)
    const first = /^\s*(\S+\.go):\d+:\s*(.*)$/.exec(log[0] ?? '')
    r.failures.push(failure(h.name, first?.[1] ?? null, log, first?.[2]))
  }
  // Without -v, go lists no test that passed, only packages.
  if (listed === 0) return { ...r, unit: 'packages', passed: ok, failed: bad }
  return { ...r, passed: listed, failed: r.failures.length }
}

// bun prints the error above its `(fail)` line, after the result before it; `claude plugin
// test`, alike in the rest, prints it below.
const bunLike = (isBelow: boolean): Read => lines => {
  const r = tally()
  let isFound = false
  let from = 0
  let file: string | null = null
  const rowOf = (l: string) => /^\((pass|fail|skip|todo)\) (.+?)(?: \[[\d.]+m?s\])?$/.exec(l)
  const isFile = (l: string) => /^\S.*\.(test|spec)\.\w+:$/.test(l)
  lines.forEach((l, at) => {
    const sum = /^\s*(\d+) (pass|fail|skip|todo)\s*$/.exec(l)
    if (sum) {
      isFound = true
      r[sum[2] === 'pass' ? 'passed' : sum[2] === 'fail' ? 'failed' : 'skipped'] += Number(sum[1])
    }
    const took = /^Ran \d+ tests? across .*\[([\d.]+)(ms|s)\]/.exec(l)
    if (took) r.ms = (r.ms ?? 0) + toMs(took[1], took[2])
    const row = rowOf(l)
    if (row?.[1] === 'fail') r.failures.push(failure(row[2]!, file, isBelow ? until(lines, at, x => rowOf(x) !== null || isFile(x) || /^\s*\d+ (pass|fail)$/.test(x)) : lines.slice(from, at)))
    if (isFile(l)) file = l.slice(0, -1)
    if (row || isFile(l)) from = at + 1
  })
  return isFound ? r : null
}

const deno: Read = lines => {
  const r = tally()
  let isFound = false
  for (const l of lines) {
    const sum = /^(?:ok|FAILED) \| (\d+) passed.*?\| (\d+) failed(?:.*?\| (\d+) ignored)?.*\(([\d.]+)(ms|s)\)\s*$/.exec(l)
    if (!sum) continue
    isFound = true
    r.passed += Number(sum[1])
    r.failed += Number(sum[2])
    r.skipped += Number(sum[3] ?? 0)
    r.ms = (r.ms ?? 0) + toMs(sum[4], sum[5])
  }
  if (!isFound) return null
  const errors = lines.findIndex(l => l.trim() === 'ERRORS')
  const part = errors < 0 ? [] : until(lines, errors, l => l.trim() === 'FAILURES')
  part.forEach((l, at) => {
    const head = /^(.+?) => (\S+?):\d+:\d+$/.exec(l)
    if (!head) return
    const block = until(part, at, x => / => \S+:\d+:\d+$/.test(x))
    r.failures.push(failure(head[1]!, head[2]!, block, block.find(x => x.trim())?.replace(/^error: /, '')))
  })
  return r
}

const READERS: Record<Runner, Read> = { vitest, jest, pytest, cargo, go, bun: bunLike(false), deno, claude: bunLike(true) }

// null where the output has no summary: the tests did not run, or it was cut away.
export function parseTests(output: string, hint: Runner | null): Parsed | null {
  const lines = linesOf(output.slice(-OUTPUT_MAX))
  const all = Object.keys(READERS) as Runner[]
  for (const runner of hint ? [hint, ...all.filter(x => x !== hint)] : all) {
    const r = READERS[runner](lines)
    if (!r) continue
    // A file that does not load fails no test the runner counts.
    const failed = r.unit === 'tests' ? Math.max(r.failed, r.failures.length) : r.failed
    return { runner, ...r, failed, failures: r.failures.slice(0, FAILURES_MAX) }
  }
  return null
}

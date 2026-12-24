export type StepStatus = 'pending' | 'in_progress' | 'completed'
export type Step = { id: string; name: string; status: StepStatus; startedAt: number | null; endedAt: number | null }
export type Plan = { title: string | null; steps: Step[]; startedAt: number; endedAt: number | null; isCanceled: boolean }

// `unknown`: it ended, but nobody said whether it worked.
export type Outcome = 'running' | 'ok' | 'fail' | 'cancel' | 'unknown'

// Who works for Claude: a native agent or a Codex run.
export type Worker = {
  id: string
  kind: 'agent' | 'codex'
  name: string
  // Its place in the agents' palette; Codex has a color of its own.
  color: number
  title: string
  model: string | null
  tokens: number
  action: string | null
  // The last sign of life (a model step or a tool).
  seenAt: number
  startedAt: number
  endedAt: number | null
  status: Outcome
  // The task Claude was on when it started this one.
  step: string | null
  // The task list the agent keeps for itself, when it has one.
  plan: Plan | null
  jobId: string | null
  // A Codex run in the background: the task that carries it.
  taskId: string | null
}

// Background work that is not an agent.
export type Job = {
  id: string
  kind: 'shell' | 'monitor' | 'workflow'
  title: string
  startedAt: number
  endedAt: number | null
  status: Outcome
  note: string | null
  // Only a shell's: while it runs, some process holds this file open.
  output: string | null
  deadline: number | null
  // The agent that started it; none where Claude did.
  owner?: string
  // Only a command that runs tests: the runner it names, or null where its output tells.
  tests?: Runner | null
}

export type Runner = 'vitest' | 'jest' | 'pytest' | 'cargo' | 'go' | 'bun' | 'deno' | 'claude'
// `detail` is what the runner printed about it, where that says more than the message.
export type Failure = { name: string; file: string | null; message: string; detail: string[] }
export type TestRun = {
  id: string
  at: number
  runner: Runner
  passed: number
  failed: number
  skipped: number
  ms: number | null
  // go without -v counts packages.
  unit: 'tests' | 'packages'
  // The first 100.
  failures: Failure[]
}
// The failures in sight, from the one with that number, and the one open. It holds for one run.
export type TestsView = { run: string; from: string | null; open: string | null }

export type Turn = {
  startedAt: number
  endedAt: number | null
  isAborted: boolean
  tools: number
  edits: number
  errors: number
  agents: number
  costFrom: number
}

export type Action = { id: string; text: string; at: number }
// A finished action of the turn, for when there is no task list.
export type Done = { id: string; text: string; isOk: boolean; ms: number }
export type Live = { model: string | null; effort: string | null; action: Action | null }
export type Wait = { id: string; loop: string | null; text: string; since: number; isJudging: boolean }
export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
export type Usage = { tokens: number | null; window: number; percent: number | null; limits: Limit[]; cost: number | null }

// The Files card.
export type Listing = readonly { name: string; kind: 'file' | 'dir' | 'other'; size: number; mtimeMs: number; isLink: boolean }[]
export type FileNode = {
  path: string
  name: string
  kind: 'dir' | 'file' | 'link'
  size: number
  mtime: number
  // git's letter, `?` untracked, `U` in conflict; a folder has the strongest of what it holds.
  git: string | null
  isIgnored: boolean
  // Lines added and removed since the last commit.
  lines: [number, number] | null
}
export type Branch = { head: string; hasUpstream: boolean; ahead: number; behind: number }
export type Files = {
  root: string
  // It is the session's own folder.
  isHome: boolean
  // What each folder in sight holds.
  dirs: Record<string, FileNode[]>
  branch: Branch | null
  counts: { added: number; modified: number; deleted: number }
}
export type FilesView = {
  // The folder the person went up to; null follows the session.
  root: string | null
  expanded: string[]
  showHidden: boolean
  column: 'size' | 'age'
  limit: number
  selected: string | null
  // Follow the files Claude and its agents touch: light them, open their folders.
  isLive: boolean
  // Only what was touched this session, with the folders above.
  isTouchedOnly: boolean
  // The folders closed by hand while only touched files show; there all start open.
  folded: string[]
  // The folders the mod opened to show a file, and when something in them was last touched.
  opened: Record<string, number>
  // The file the rows in sight move to.
  focus: { path: string; at: number } | null
  // `root` is another repository, where Claude went to work.
  isAway: boolean
}
// A file a tool just read, wrote or committed.
export type Heat = { path: string; kind: 'read' | 'write' | 'commit'; at: number }

// What the person asked of the finished agents in the Agents card. It holds for one round.
export type DoneView = {
  round: number
  // The first one in sight; null follows the latest to finish.
  from: string | null
  // Shown even while many agents work.
  isOpen: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'laterallus-cockpit': {
      now: number
      // Tokens Claude itself spent this session, its agents apart.
      mainTokens: number
      // When the person's last request came.
      roundFrom: number
      live: Shaped<Live>
      turn: Shaped<Turn | null>
      usage: Shaped<Usage | null>
      plans: Shaped<Plan[]>
      workers: Shaped<Worker[]>
      jobs: Shaped<Job[]>
      waits: Shaped<Wait[]>
      trail: Shaped<Done[]>
      // The cards the person folded or unfolded; the others follow the default.
      folds: Record<string, boolean>
      doneView: Shaped<DoneView>
      // The latest run of tests, and what the person opened in it.
      tests: Shaped<TestRun | null>
      testsView: Shaped<TestsView>
      demoFrom: number | null
      // Where the demo stands still, in ms; null lets it play.
      demoHold: number | null
      files: Shaped<Files | null>
      filesView: Shaped<FilesView>
      dirSizes: Record<string, number>
      heat: Shaped<Heat[]>
      // Every file touched this session.
      touched: string[]
    }
  }
}

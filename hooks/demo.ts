// A sample session that goes through every state. It never touches the real one.
import type { FileNode, Files, Job, Outcome, Plan, Step, TestRun, Wait, Worker } from '../types'
import type { View } from './draw'
import { FIRST_VIEW } from './files'

export const DEMO_MS = 75_000
const S = 1_000
const MIN = 60_000

// When each task starts and ends, in seconds of the demo.
const STEPS: ReadonlyArray<readonly [string, number, number]> = [
  ['Read the project context', 0, 8],
  ['Design the change', 8, 16],
  ['Split across agents', 16, 32],
  ['Start the server and test', 32, 46],
  ['Ask for your approval', 46, 56],
  ['Review and deliver', 56, 64],
]
const ACTIONS: ReadonlyArray<readonly [number, string]> = [
  [0, 'Reading README.md'],
  [4, 'Searching the project'],
  [8, 'Writing plan.md'],
  [16, 'Waiting for the agents'],
  [32, 'Running the tests'],
  [46, 'Delete the old build folder'],
  [56, 'Editing panel.tsx'],
]

// A sample project: folders first, a few changes, one folder open.
function demoFiles(now: number): Files {
  const root = '/demo/cockpit-demo'
  const node = (dir: string, name: string, size: number, more: Partial<FileNode> = {}): FileNode => ({ path: `${dir}/${name}`, name, kind: 'file', size, mtime: now - size * 1_000, git: null, isIgnored: false, lines: null, ...more })
  const folder = (name: string, more: Partial<FileNode> = {}) => node(root, name, 0, { kind: 'dir', mtime: 0, ...more })
  return {
    root,
    isHome: true,
    branch: { head: 'main', hasUpstream: true, ahead: 1, behind: 0 },
    counts: { added: 1, modified: 2, deleted: 0 },
    dirs: {
      [root]: [
        folder('.git'), folder('docs'), folder('hooks', { git: 'M', lines: [48, 12] }), folder('node_modules', { isIgnored: true }), folder('tests'),
        node(root, '.gitignore', 642), node(root, 'LICENSE', 1_070), node(root, 'package.json', 2_560, { git: 'M', lines: [2, 1] }), node(root, 'package-lock.json', 11_264), node(root, 'plan.md', 3_300, { git: '?' }),
        node(root, 'README.md', 112_640), node(root, 'server.mjs', 3_400), node(root, 'theme.css', 5_500), node(root, 'tsconfig.json', 420),
      ],
      [`${root}/hooks`]: [node(`${root}/hooks`, 'draw.tsx', 31_000), node(`${root}/hooks`, 'panel.tsx', 8_200, { git: 'M', lines: [46, 11] }), node(`${root}/hooks`, 'register.tsx', 21_000)],
    },
  }
}

// Seven tests fail, then all pass.
function demoTests(ms: number, at: (s: number) => number): TestRun | null {
  if (ms < 36 * S) return null
  const isFixed = ms >= 58 * S
  const failures = ['opens a folder', 'keeps the order', 'rounds the total', 'reads an empty file', 'shows the last page', 'closes on Escape', 'reports a timeout'].map((name, i) => ({
    name: `panel > ${name}`,
    file: 'tests/panel.test.ts',
    message: `AssertionError: expected ${i + 1} to be ${i + 2}`,
    detail: ['- Expected', '+ Received', '', `- ${i + 2}`, `+ ${i + 1}`],
  }))
  return { id: isFixed ? 'demo-2' : 'demo-1', at: at(isFixed ? 58 : 36), runner: 'vitest', passed: isFixed ? 64 : 57, failed: isFixed ? 0 : 7, skipped: 2, ms: 4_200, unit: 'tests', failures: isFixed ? [] : failures }
}

// The demo `ms` after it began, with `now` on the real clock.
export function demoView(ms: number, now: number): Omit<View, 'folds' | 'doneView' | 'testsView' | 'hasCost'> {
  const from = now - ms
  const at = (s: number) => from + s * S
  const is = (s: number) => ms >= s * S
  const isOver = is(64)

  const steps = STEPS.map(([name, a, b], i): Step => ({
    id: `d${i}`,
    name,
    status: is(b) ? 'completed' : is(a) ? 'in_progress' : 'pending',
    startedAt: is(a) ? at(a) : null,
    endedAt: is(b) ? at(b) : null,
  }))
  const plan: Plan = { title: 'Cockpit demo', steps, startedAt: from, endedAt: isOver ? at(64) : null, isCanceled: false }

  const worker = (o: Partial<Worker> & { id: string; title: string; name: string }, a: number, b: number, end: Outcome): Worker[] =>
    is(a)
      ? [{ kind: 'agent', color: 0, model: 'claude-sonnet-5-6', tokens: Math.round((Math.min(ms, b * S) - a * S) * 2.4), action: null, seenAt: now, step: null, plan: null, jobId: null, taskId: null, ...o, startedAt: at(a), endedAt: is(b) ? at(b) : null, status: is(b) ? end : 'running' }]
      : []
  const nested = 'Split across agents'
  // One from an earlier round, already in Agent history.
  const past = is(0) ? worker({ id: 'dz', name: 'Tesla', color: 4, title: 'Earlier research' }, -300, -240, 'ok') : []
  // Eight more, so the card goes from a crowd to a few.
  const CROWD: ReadonlyArray<readonly [string, number]> = [['Plato', 24], ['Sun Tzu', 26], ['Da Vinci', 28], ['Newton', 30], ['Frida Kahlo', 35], ['Beauvoir', 38], ['Santos Dumont', 48], ['Von Neumann', 58]]
  const workers = [
    ...past.map(w => ({ ...w, tokens: 31_000 })),
    ...worker({ id: 'da', name: 'Archimedes', title: 'Map the components', action: 'Reading draw.tsx', step: nested }, 17, 27, 'ok'),
    // Quiet for over two minutes: the attention mark.
    ...worker({ id: 'db', name: 'Ada Lovelace', color: 1, title: 'Compare the options', step: nested, seenAt: is(23) ? now - 2 * MIN - (ms - 23 * S) : now }, 18, 31, 'ok'),
    ...worker({ id: 'dc', kind: 'codex', name: 'Gutenberg', title: 'Codex review', model: 'gpt-6.1-sol', action: is(34) ? 'Wrapping up' : 'Investigating' }, 22, 42, 'ok'),
    ...worker({ id: 'dd', name: 'Galileo', color: 3, title: 'Run the old suite', action: 'Running the tests' }, 34, 44, 'fail'),
    ...CROWD.flatMap(([name, end], i) => worker({ id: `e${i}`, name, color: i, title: `Check batch ${i + 1}`, action: 'Reading the items', step: nested }, 19 + i / 4, end, 'ok')),
  ]

  const job = (id: string, title: string, kind: Job['kind'], a: number, b: number, status: Outcome, note: string | null, owner?: string): Job[] =>
    is(a) ? [{ id, title, kind, startedAt: at(a), endedAt: is(b) ? at(b) : null, status: is(b) ? status : 'running', note: is(b) ? note : null, output: null, deadline: null, ...(owner ? { owner } : {}) }] : []
  const jobs = [
    ...job('ja', 'Local server', 'shell', 32, 9_999, 'ok', null),
    ...job('jb', 'Integration tests', 'shell', 33, 40, 'unknown', 'ended, check the result'),
    // Two of an agent's own.
    ...job('jd', 'Load the fixtures', 'shell', 34, 39, 'ok', null, 'e6'),
    ...job('je', 'Replay the old runs', 'shell', 35, 47, 'ok', null, 'e6'),
    ...job('jc', 'Build', 'shell', 34, 43, 'fail', 'exit 1'),
  ]

  const waits: Wait[] = is(46) && !is(56) ? [{ id: 'dw', loop: null, text: 'Delete the old build folder', since: at(46) - 2 * S, isJudging: false }] : []
  const action = isOver ? undefined : ACTIONS.filter(([a]) => is(a)).at(-1)
  const beat = Math.min(ms, 64 * S) / S

  const root = '/demo/cockpit-demo'
  const heat = [
    ...(is(0) && !is(4) ? [{ path: `${root}/README.md`, kind: 'read' as const, at: now }] : []),
    ...(is(8) && !is(16) ? [{ path: `${root}/plan.md`, kind: 'write' as const, at: now }] : []),
    ...(is(17) && !is(27) ? [{ path: `${root}/hooks/draw.tsx`, kind: 'read' as const, at: now }] : []),
    ...(is(56) && !is(61) ? [{ path: `${root}/hooks/panel.tsx`, kind: 'write' as const, at: now }] : []),
    ...(is(61) && !is(68) ? ['package.json', 'hooks/panel.tsx'].map(name => ({ path: `${root}/${name}`, kind: 'commit' as const, at: now })) : []),
  ]

  return {
    files: {
      files: demoFiles(now),
      view: { ...FIRST_VIEW, expanded: is(17) ? [`${root}/hooks`] : [] },
      sizes: { [`${root}/.git`]: 1_300_000, [`${root}/docs`]: 456_000, [`${root}/hooks`]: 60_200, [`${root}/node_modules`]: 72_300_000, [`${root}/tests`]: 271_000 },
      heat,
      touched: [],
    },
    isDemo: true,
    now,
    mainTokens: Math.round(20_000 + beat * 4_000),
    live: { model: 'claude-opus-5-6', effort: 'medium', action: action ? { id: 'd', text: action[1], at: at(action[0]) } : null },
    turn: { startedAt: from, endedAt: isOver ? at(64) : null, isAborted: false, tools: Math.floor(beat / 2), edits: is(56) ? 3 : is(12) ? 1 : 0, errors: is(43) ? 1 : 0, agents: workers.filter(w => w.kind === 'agent' && w.startedAt >= from).length, costFrom: 0 },
    usage: {
      tokens: Math.round(300_000 + beat * 8_000),
      window: 1_000_000,
      percent: Math.round(30 + beat * 0.8),
      limits: [
        { kind: 'five_hour', percentUsed: Math.round(20 + beat / 4), resetsAt: new Date(now + 180 * MIN).toISOString() },
        // Halfway through, it starts to run out before it resets.
        { kind: 'seven_day', percentUsed: is(40) ? 88 : 60, resetsAt: new Date(now + 40 * 60 * MIN).toISOString() },
      ],
      cost: null,
    },
    plans: [{ ...plan, title: 'Earlier list', startedAt: at(-300), endedAt: at(-200), steps: steps.slice(0, 2).map(s => ({ ...s, status: 'completed' as const, startedAt: at(-300), endedAt: at(-200) })) }, plan],
    workers,
    jobs,
    waits,
    trail: [],
    tests: demoTests(ms, at),
    roundFrom: from,
  }
}

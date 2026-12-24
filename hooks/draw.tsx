// The drawing: one tree for every surface. The desktop gets rings and bars in SVG,
// the others the same lines in text.
import type { Elements } from 'claude-code'
import type { Done, DoneView, Job, Live, Outcome, Plan, Step, TestRun, TestsView, Turn, Usage, Wait, Worker } from '../types'
import { CALENDAR_COLOR, CLOCK_COLOR, CODEX_COLOR, COLORS, ICON_H, ICON_W, iconSvg, SPIN, spinSvg, WORKER_H, WORKER_W, workingSvg } from './agents'
import { clock, CROWD, DONE_MAX, doneSlots, isSilent, levelOf, modelText, pace, pageOf, progressOf, short, timeOfDay, visibleWaits, windowed } from './core'
import type { Level, Pace } from './core'
import { filesBody, filesHeader } from './files-view'
import type { FilesAct, FilesState } from './files-view'
import type { SpinnerProps } from './spinner'

export type View = {
  now: number
  mainTokens: number
  live: Live
  turn: Turn | null
  usage: Usage | null
  plans: Plan[]
  workers: Worker[]
  jobs: Job[]
  waits: Wait[]
  trail: Done[]
  // When your last request came: what ended before it is history.
  roundFrom: number
  // null until the first read, or where the folder cannot be read.
  files: FilesState | null
  folds: Record<string, boolean>
  doneView: DoneView
  // The latest run, null while the session ran none.
  tests: TestRun | null
  testsView: TestsView
  isDemo: boolean
  hasCost: boolean
}
type Ui = Pick<Elements['desktop'], 'Box' | 'Text' | 'Button' | 'Svg' | 'Client'>

// Mid tones, readable on light and dark themes.
const CLAUDE = '#D77757'
const GREEN = '#4FA866'
const AMBER = '#CF962F'
const RED = '#DD5850'
const BLUE = '#4A8AD0'
const RAIL = 'rgba(128,128,128,0.28)'

const LEVEL: Record<Level, string> = { ok: CLAUDE, warn: AMBER, high: RED }
const MARK: Record<Outcome, string> = { running: '●', ok: '✓', fail: '✗', cancel: '–', unknown: '?' }
const MARK_COLOR: Record<Outcome, string | undefined> = { running: GREEN, ok: GREEN, fail: RED, cancel: undefined, unknown: undefined }
const JOB: Record<Job['kind'], string> = { shell: 'command', monitor: 'monitor', workflow: 'workflow' }
const LIMITS: Record<string, string> = { five_hour: '5 hours', seven_day: '7 days', spend_limit: 'Spend' }

const svg = (w: number, h: number, body: string, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra}>${body}</svg>`

// A level's ring; the short mark is where even use would be by now.
export function ringSvg(percent: number, color: string, even: number | null): string {
  const r = 18
  const len = 2 * Math.PI * r
  const fill = (Math.max(0, Math.min(100, percent)) / 100) * len
  const arc = fill > 0 ? `<circle cx="22" cy="22" r="${r}" fill="none" stroke="${color}" stroke-width="5" stroke-dasharray="${fill.toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 22 22)"/>` : ''
  const mark = even === null ? '' : `<line x1="22" y1="0" x2="22" y2="8" stroke="#8A8880" stroke-width="2.5" transform="rotate(${(even * 360).toFixed(0)} 22 22)"/>`
  return svg(44, 44, `<circle cx="22" cy="22" r="${r}" fill="none" stroke="${RAIL}" stroke-width="5"/>${arc}${mark}`)
}

function barSvg(ratio: number, color: string): string {
  const w = Math.max(0, Math.min(1, ratio)) * 400
  return svg(400, 4, `<rect width="400" height="4" rx="2" fill="${RAIL}"/><rect width="${w.toFixed(0)}" height="4" rx="2" fill="${color}"/>`, ' preserveAspectRatio="none"')
}

// A thin line across, between two parts.
const RULE = svg(400, 1, `<rect width="400" height="1" fill="${RAIL}"/>`, ' preserveAspectRatio="none"')

const workerColor = (w: Worker) => (w.kind === 'codex' ? CODEX_COLOR : COLORS[w.color % COLORS.length]!)
// Past agents in sight before "Show all".
const PAST_SHOWN = 5
const FAILURES_SHOWN = 5
const JOBS_SHOWN = 10

const STATE: Record<Outcome, string> = { running: 'Thinking', ok: '✓ Done', fail: '✗ Failed', cancel: '– Stopped', unknown: '? Check the result' }

// What an agent's row says under its bar.
function describe(w: Worker, now: number): { state: string; stateColor: string | undefined; when: string | null; facts: string | null } {
  const silent = isSilent(w, now)
  const isActive = w.endedAt === null
  const own = w.plan && isActive ? `${doneCount(w.plan)}/${w.plan.steps.length}` : null
  return {
    state: !isActive ? STATE[w.status] : silent ? `⚠ No signal for ${clock(now - w.seenAt)}` : (w.action ?? (w.kind === 'codex' ? 'Working' : STATE.running)),
    stateColor: silent ? AMBER : isActive ? undefined : MARK_COLOR[w.status],
    when: w.endedAt === null ? null : `${timeOfDay(w.startedAt)}–${timeOfDay(w.endedAt)}`,
    facts: [own, w.model ? modelText(w.model) : null, w.tokens > 0 ? short(w.tokens) : null].filter(Boolean).join(' · ') || null,
  }
}

type Gauge = { key: string; name: string; percent: number | null; level: Level; even: number | null; note: string; isShort: boolean }

function gauges(v: View): Gauge[] {
  const u = v.usage
  if (!u) return []
  const ctx: Gauge = {
    key: 'context',
    name: 'Context',
    percent: u.percent,
    level: levelOf(u.percent ?? 0),
    even: null,
    note: u.tokens === null ? `of ${short(u.window)}` : `${short(u.tokens)} / ${short(u.window)}`,
    isShort: false,
  }
  return [
    ctx,
    ...u.limits.map((l): Gauge => {
      const p: Pace = pace(l, v.now)
      return { key: l.kind, name: LIMITS[l.kind] ?? l.kind, percent: Math.round(p.used), level: p.level, even: p.even, note: p.text, isShort: p.isShort }
    }),
  ]
}

type Head = { text: string; color: string | undefined }

function headline(v: View, waiting: Wait[], running: number): Head {
  if (waiting.length > 0) return { text: `Waiting for you ${clock(v.now - Math.min(...waiting.map(w => w.since)))}`, color: AMBER }
  if (v.turn && v.turn.endedAt === null) return { text: `Working ${clock(v.now - v.turn.startedAt)}`, color: GREEN }
  if (running > 0) return { text: `${running} in the background`, color: BLUE }
  return { text: 'Idle', color: undefined }
}

const byEnd = (a: { endedAt: number | null }, b: { endedAt: number | null }) => (b.endedAt ?? 0) - (a.endedAt ?? 0)
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const doneCount = (p: Plan) => p.steps.filter(s => s.status === 'completed').length

export function draw(ui: Ui, surface: string, isWidget: boolean, v: View, toggle: (key: string, isFolded: boolean) => unknown, act: (a: FilesAct) => unknown, setDone: (d: DoneView) => unknown, setTests: (t: TestsView) => unknown) {
  const { Box, Text, Button, Svg, Client } = ui
  const isDesktop = surface === 'desktop'
  const tight = isDesktop ? 'xs' : 0
  const since = v.roundFrom

  const waiting = visibleWaits(v.waits, v.now)
  const owned = new Set(v.workers.flatMap(w => (w.taskId ? [w.taskId] : [])))
  const allJobs = v.jobs.filter(j => !owned.has(j.id))
  // What failed stays in sight until your next request.
  const isShown = (x: { endedAt: number | null; status: Outcome }) => x.endedAt === null || (x.status === 'fail' && x.endedAt >= since)
  const active = v.workers.filter(w => w.endedAt === null)
  const jobs = allJobs.filter(isShown)
  const running = active.length + jobs.filter(j => j.endedAt === null).length
  // The last list stays until another takes its place, finished or not.
  const plan = v.plans.at(-1) ?? null
  const head = headline(v, waiting, running)
  const levels = gauges(v)
  const isWorking = v.turn !== null && v.turn.endedAt === null

  const pair = (key: string, left: JSX.Element, right: string | null, color?: string) => (
    <Box key={key} flexDirection="row" justifyContent="space-between" alignItems="center" gap={1}>
      <Box flexGrow={1} flexShrink={1} minWidth={0}>{left}</Box>
      {right ? (
        <Box flexShrink={0}>
          <Text color={color} dimColor={!color} tabular>{right}</Text>
        </Box>
      ) : null}
    </Box>
  )
  const top = pair(
    'top',
    <Text color={head.color} dimColor={!head.color} bold wrap="truncate">{`● ${head.text}`}</Text>,
    v.live.model ? [modelText(v.live.model), v.live.effort].filter(Boolean).join(' · ') : null,
  )
  const action = v.live.action
  const doing = isWorking && waiting.length === 0
    ? pair(
        'doing',
        <Text wrap="truncate">{action ? action.text : 'Thinking'}</Text>,
        action && v.now - action.at >= 3_000 ? clock(v.now - action.at) : null,
      )
    : null

  const levelLine = (g: Gauge) =>
    pair(
      g.key,
      <Text wrap="truncate">
        {`${g.name} `}
        <Text color={LEVEL[g.level]} bold>{g.percent === null ? '–' : `${g.percent}%`}</Text>
      </Text>,
      `${g.isShort ? '⚠ ' : ''}${g.note}`,
      g.isShort ? LEVEL[g.level] : undefined,
    )

  // A row under way: its mark moves where the surface can, and rests once Claude stops.
  const marked = (key: string, color: string, text: JSX.Element, isTask = false) => {
    const isMoving = !isTask || isWorking
    const mark = isDesktop && isMoving
      ? isTask
        ? <Svg source={workingSvg(color)} alt="In progress" width={WORKER_W} height={WORKER_H} />
        : <Svg source={spinSvg(color)} alt="Running" width={SPIN} height={SPIN} />
      : surface === 'terminal' && isMoving
        ? <Client key={`spin:${key}`} module="./spinner.tsx" props={{ color } satisfies SpinnerProps} />
        : <Text color={color}>●</Text>
    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        <Box flexShrink={0}>{mark}</Box>
        <Box flexGrow={1} flexShrink={1} minWidth={0}>{text}</Box>
      </Box>
    )
  }

  const stepRow = (s: Step, below: unknown) => {
    const isNow = s.status === 'in_progress'
    const isDone = s.status === 'completed'
    const ms = s.startedAt === null ? null : (s.endedAt ?? v.now) - s.startedAt
    return (
      <Box key={s.id} flexDirection="column">
        {pair(
          'row',
          isNow ? marked(`step:${s.id}`, CLAUDE, <Text bold wrap="truncate">{s.name}</Text>, true) : (
            <Text wrap="truncate">
              <Text color={isDone ? GREEN : undefined} dimColor={!isDone}>{isDone ? '✓ ' : '○ '}</Text>
              <Text dimColor={isDone} strikethrough={isDone}>{s.name}</Text>
            </Text>
          ),
          ms !== null && (isNow || ms >= 1_000) ? clock(ms) : null,
        )}
        {below as JSX.Element}
      </Box>
    )
  }
  const steps = (max: number, below: (s: Step) => unknown) => {
    if (!plan) return null
    const w = windowed(plan.steps, max)
    return [
      w.hiddenDone > 0 ? <Text key="done" dimColor>{`✓ ${w.hiddenDone} more done`}</Text> : null,
      ...w.shown.map(s => stepRow(s, below(s))),
      w.hiddenNext > 0 ? <Text key="next" dimColor>{`○ ${w.hiddenNext} more to go`}</Text> : null,
    ]
  }
  const progress = plan ? `${doneCount(plan)} of ${plan.steps.length}` : null
  const demoLine = v.isDemo ? <Text key="demo" size="footnote" color={BLUE} wrap="truncate">Demo · sample data</Text> : null

  if (isWidget) {
    return (
      <Box flexDirection="column" gap="xs" paddingX={1} paddingY="sm">
        {demoLine}
        {top}
        {waiting[0] ? <Text color={AMBER} wrap="truncate">{waiting[0].text}</Text> : doing}
        {pair('plan', <Text bold>Tasks</Text>, progress ?? 'no list')}
        {steps(5, () => null)}
        {levels.map(levelLine)}
        {isWorking && running > 0 ? <Text dimColor>{`${running} in parallel or in the background`}</Text> : null}
      </Box>
    )
  }

  const ring = (g: Gauge) => (
    <Box key={g.key} flexDirection="row" alignItems="center" gap={1}>
      <Svg source={ringSvg(g.percent ?? 0, LEVEL[g.level], g.even)} alt={`${g.name}: ${g.percent ?? 0}%`} width={34} height={34} />
      <Box flexDirection="column">
        <Text size="footnote" dimColor>{g.name}</Text>
        <Text color={g.level === 'ok' ? undefined : LEVEL[g.level]} bold tabular>{g.percent === null ? '–' : `${g.percent}%`}</Text>
        <Text size="caption" color={g.isShort ? LEVEL[g.level] : undefined} dimColor={!g.isShort} wrap="truncate">{`${g.isShort ? '⚠ ' : ''}${g.note.replace('resets in', '↻').replace('runs out in', 'out in')}`}</Text>
      </Box>
    </Box>
  )

  // A card: the frame, the title with its count on the right, and the body. With
  // `canFold`, the title folds it.
  const card = (key: string, title: string, count: string | null, body: unknown, canFold = true, isFoldedFirst = false, countColor?: string) => {
    const isFolded = canFold && (v.folds[key] ?? isFoldedFirst)
    const name = <Text bold>{canFold ? `${isFolded ? '▸' : '▾'} ${title}` : title}</Text>
    return (
      <Box key={key} flexDirection="column" gap={tight} borderStyle="round" borderColor="promptBorder" paddingX={1} paddingY={isDesktop ? 'xs' : 0}>
        {pair(
          'title',
          canFold ? (
            <Button key={`fold-${key}`} plain label={isFolded ? `Expand ${title}` : `Collapse ${title}`} onPress={() => void toggle(key, !isFolded)}>
              {isDesktop ? <Box flexDirection="row">{name}</Box> : name}
            </Button>
          ) : name,
          count,
          countColor,
        )}
        {isFolded ? null : (body as JSX.Element)}
      </Box>
    )
  }

  // Where a list goes on past its rows: which are in sight, and the arrows.
  const pager = (key: string, p: Pick<ReturnType<typeof pageOf>, 'first' | 'shown' | 'prev' | 'next'>, total: number, labels: readonly [string, string], go: (from: string | null) => unknown) => {
    const n = p.shown.length
    if (n === 0 || n === total) return null
    const arrow = (name: string, glyph: string, label: string, to: string | null | undefined) => (
      <Button key={`${key}-${name}`} label={isDesktop ? label : glyph} dimColor={to === undefined} onPress={() => void (to === undefined ? null : go(to))}>{glyph}</Button>
    )
    return (
      <Box flexDirection="row" alignItems="center" flexShrink={0} gap={1}>
        <Text size="footnote" dimColor tabular>{`${p.first + 1}${n > 1 ? `–${p.first + n}` : ''} of ${total}`}</Text>
        {arrow('prev', '▲', labels[0], p.prev)}
        {arrow('next', '▼', labels[1], p.next)}
      </Box>
    )
  }

  // Under the task, a line for each agent at work; the Agents card has the detail.
  const workerLine = (w: Worker) => (
    <Box key={w.id} paddingLeft={2} flexDirection="column">
      {pair(
        'line',
        <Text size="footnote" wrap="truncate">
          <Text color={workerColor(w)} bold>{w.name}</Text>
          <Text color={isSilent(w, v.now) ? AMBER : undefined} dimColor={!isSilent(w, v.now)}>{` · ${isSilent(w, v.now) ? 'no signal' : (w.action ?? w.title)}`}</Text>
        </Text>,
        clock(v.now - w.startedAt),
      )}
    </Box>
  )
  const planBody = plan ? steps(10, s => (s.status === 'in_progress' ? active.filter(w => w.step === s.name).map(workerLine) : null)) : null

  // Agents: this round's, working or done, and the earlier ones, which move to Agent history.
  const isRound = (w: Worker) => w.endedAt === null || w.endedAt >= since
  const done = v.workers.filter(w => w.endedAt !== null && isRound(w)).sort(byEnd)
  const earlier = v.workers.filter(w => !isRound(w)).sort(byEnd)
  const BAR_CELLS = 24
  const agentEntry = (w: Worker, i: number, hasBar: boolean, isCompact = false) => {
    const isActive = w.endedAt === null
    const color = workerColor(w)
    const { state, stateColor, when, facts } = describe(w, v.now)
    const ratio = progressOf(w, v.workers, v.now)
    const barColor = w.status === 'fail' ? RED : color
    const cells = Math.round(ratio * BAR_CELLS)
    return (
      <Box key={w.id} flexDirection="column" gap={tight} marginTop={i > 0 && isDesktop ? 'xs' : 0}>
        <Box flexDirection="row" alignItems="center" gap={1}>
          {isDesktop ? <Svg source={iconSvg(w.kind, color)} alt={w.kind === 'codex' ? 'Codex' : 'Agent'} width={ICON_W} height={ICON_H} /> : null}
          <Box flexGrow={1} flexShrink={1} minWidth={0}>
            <Text wrap="truncate">
              <Text color={color} bold>{w.name}</Text>
              <Text dimColor={!isActive}>{` · ${w.title}`}</Text>
            </Text>
          </Box>
          <Box flexShrink={0}><Text dimColor tabular>{clock((w.endedAt ?? v.now) - w.startedAt)}</Text></Box>
        </Box>
        {!hasBar ? null : isDesktop ? (
          <Svg source={barSvg(ratio, barColor)} alt={isActive ? `${w.name}: working` : `${w.name}: ${state}`} height={4} />
        ) : (
          <Text>
            <Text color={barColor}>{'━'.repeat(cells)}</Text>
            <Text dimColor>{'─'.repeat(BAR_CELLS - cells)}</Text>
          </Text>
        )}
        {isCompact && !isSilent(w, v.now) ? null : pair(
          'state',
          <Text size="footnote" wrap="truncate">
            <Text color={stateColor} dimColor={!stateColor}>{state}</Text>
            {when ? <Text dimColor>{` · ${when}`}</Text> : null}
          </Text>,
          facts,
        )}
      </Box>
    )
  }
  // The finished ones: a count, always; rows where there is room or the person opened
  // them; and arrows when there are more than fit.
  const doneView: DoneView = v.doneView.round === since ? v.doneView : { round: since, from: null, isOpen: false }
  const slots = doneSlots(active.length)
  const size = slots > 0 ? slots : doneView.isOpen ? DONE_MAX : 0
  const page = pageOf(done, doneView.from, size)
  const failed = done.filter(w => w.status === 'fail').length
  const doneText = (
    <Text size="footnote" wrap="truncate">
      <Text dimColor>{`${slots > 0 ? '' : doneView.isOpen ? '▾ ' : '▸ '}Done · ${done.length}`}</Text>
      {failed > 0 ? <Text color={RED}>{` · ${failed} failed`}</Text> : null}
    </Text>
  )
  const doneHead = done.length === 0 || (active.length === 0 && done.length <= size) ? null : (
    <Box key="done-head" flexDirection="column" gap={tight} marginTop={active.length > 0 && isDesktop ? 'xs' : 0}>
      {active.length > 0 && isDesktop ? <Svg source={RULE} alt="" height={1} /> : null}
      <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Box flexGrow={1} flexShrink={1} minWidth={0}>
          {slots > 0 ? doneText : (
            <Button key="done-open" plain label={doneView.isOpen ? 'Hide finished agents' : 'Show finished agents'} onPress={() => void setDone({ round: since, from: null, isOpen: !doneView.isOpen })}>{doneText}</Button>
          )}
        </Box>
        {pager('done', page, done.length, ['Later finished agents', 'Earlier finished agents'], from => setDone({ ...doneView, from }))}
      </Box>
    </Box>
  )
  const agentsCard = active.length + done.length === 0 ? null : card('agents', 'Agents', active.length > 0 ? `${active.length} working` : `${done.length} done`, [
    ...active.map((w, i) => agentEntry(w, i, true, active.length > CROWD)),
    doneHead,
    ...page.shown.map((w, i) => agentEntry(w, doneHead ? i : i + active.length, false)),
  ])
  const isAll = v.folds['agents-all'] === true

  // Background: what runs and what failed, under whoever started it; the rest of this round
  // in one line that opens.
  const jobsOver = allJobs.filter(j => j.endedAt !== null && j.endedAt >= since && j.status !== 'fail').sort(byEnd)
  const isJobsOpen = v.folds['jobs-done'] === true
  const jobRow = (j: Job, color: string) => {
    const facts = j.note ?? (j.kind === 'shell' ? null : JOB[j.kind])
    const text = (
      <Text wrap="truncate" dimColor={j.endedAt !== null && j.status !== 'fail'}>
        {j.endedAt === null ? null : <Text color={MARK_COLOR[j.status]}>{`${MARK[j.status]} `}</Text>}
        {j.title}
        {facts ? <Text color={j.status === 'fail' ? RED : undefined} dimColor={j.status !== 'fail'}>{` · ${facts}`}</Text> : null}
      </Text>
    )
    return pair(j.id, j.endedAt === null ? marked(`job:${j.id}`, color, text) : text, clock((j.endedAt ?? v.now) - j.startedAt))
  }
  const owners = [...new Set(jobs.map(j => j.owner ?? null))].sort((a, b) => Number(a !== null) - Number(b !== null))
  const jobGroups = owners.flatMap(o => {
    const w = o === null ? undefined : v.workers.find(x => x.id === o)
    const color = w ? workerColor(w) : BLUE
    return [
      // Claude's own need no name while no agent has any.
      owners.length === 1 && o === null ? null : <Text key={`owner:${o}`} size="footnote" color={w ? color : undefined} dimColor={!w} bold={w !== undefined} wrap="truncate">{w?.name ?? (o === null ? 'Claude' : 'An agent')}</Text>,
      ...jobs.filter(j => (j.owner ?? null) === o).sort((a, b) => Number(a.endedAt !== null) - Number(b.endedAt !== null)).map(j => jobRow(j, color)),
    ]
  })
  const jobsUnsaid = jobsOver.filter(j => j.status === 'unknown').length
  const jobsRunning = jobs.filter(j => j.endedAt === null).length
  const jobsCard = jobs.length + jobsOver.length === 0 ? null : card('jobs', 'Background', [jobsRunning > 0 ? `${jobsRunning} running` : null, jobsOver.length > 0 ? `${jobsOver.length} done` : null].filter(Boolean).join(' · ') || null, [
    ...jobGroups,
    jobsOver.length > 0 ? (
      <Button key="jobs-done" plain label={isJobsOpen ? 'Hide finished commands' : 'Show finished commands'} onPress={() => void toggle('jobs-done', !isJobsOpen)}>
        <Text size="footnote" dimColor wrap="truncate">{`${isJobsOpen ? '▾' : '▸'} Done · ${jobsOver.length}${jobsUnsaid > 0 ? ` · ${jobsUnsaid} without a result` : ''}`}</Text>
      </Button>
    ) : null,
    ...(isJobsOpen ? jobsOver.slice(0, JOBS_SHOWN).map(j => jobRow(j, BLUE)) : []),
    isJobsOpen && jobsOver.length > JOBS_SHOWN ? <Text key="jobs-more" size="footnote" dimColor>{`${jobsOver.length - JOBS_SHOWN} earlier`}</Text> : null,
  ])

  type Past = { key: string; title: string; kind: string; status: Outcome; startedAt: number; endedAt: number }
  const past: Past[] = [
    ...v.plans.flatMap(p => (p.endedAt === null || p === plan ? [] : [{ key: `p${p.startedAt}`, title: p.title ?? p.steps.at(-1)?.name ?? 'List', kind: `${doneCount(p)}/${p.steps.length} tasks`, status: (p.isCanceled ? 'cancel' : 'ok') as Outcome, startedAt: p.startedAt, endedAt: p.endedAt }])),
    ...allJobs.flatMap(j => (j.endedAt === null || j.endedAt >= since ? [] : [{ key: j.id, title: j.title, kind: j.note ?? JOB[j.kind], status: j.status, startedAt: j.startedAt, endedAt: j.endedAt }])),
  ].sort(byEnd)

  const t = v.turn
  const cost = v.hasCost && v.usage?.cost != null ? v.usage.cost : null
  const receipt = t
    ? [
        plural(t.tools, 'tool call', 'tool calls'),
        plural(t.edits, 'edit', 'edits'),
        t.agents > 0 ? plural(t.agents, 'agent', 'agents') : null,
        cost !== null ? `~$${Math.max(0, cost - t.costFrom).toFixed(2)} of ~$${cost.toFixed(2)}` : null,
      ].filter(Boolean).join(' · ')
    : ''

  const tasks = plan ? (
    <Box flexDirection="column" gap={tight}>
      {plan.title ? <Text dimColor wrap="truncate">{plan.title}</Text> : null}
      {isDesktop ? <Svg source={barSvg(doneCount(plan) / plan.steps.length, plan.endedAt === null ? CLAUDE : GREEN)} alt={`${doneCount(plan)} of ${plan.steps.length} tasks`} height={4} /> : null}
      {planBody}
    </Box>
  ) : (
    <Box flexDirection="column" gap={tight}>
      <Text dimColor wrap="wrap">
        {v.trail.length > 0 ? 'No task list for this request. Done so far:' : 'No task list yet. Claude makes one when a request takes several steps.'}
      </Text>
      {v.trail.map(d =>
        pair(
          d.id,
          <Text wrap="truncate" dimColor>
            <Text color={d.isOk ? GREEN : RED}>{d.isOk ? '✓ ' : '✗ '}</Text>
            {d.text}
          </Text>,
          d.ms >= 1_000 ? clock(d.ms) : null,
        ),
      )}
    </Box>
  )

  // The latest run of tests: its counts, and the failures by name; a press opens one.
  const testsCard = (r: TestRun) => {
    const view: TestsView = v.testsView.run === r.id ? v.testsView : { run: r.id, from: null, open: null }
    const p = pageOf(r.failures.map((f, i) => ({ ...f, id: String(i) })), view.from, FAILURES_SHOWN)
    const unit = r.unit === 'packages' ? ' packages' : ''
    const facts = [r.runner, r.ms === null ? null : r.ms < 1_000 ? `${r.ms}ms` : clock(r.ms), r.skipped > 0 ? `${r.skipped} skipped` : null, `${clock(v.now - r.at)} ago`].filter(Boolean).join(' · ')
    return card('tests', 'Tests', r.failed > 0 ? `${r.failed} failed · ${r.passed}${unit} passed` : r.passed > 0 ? `✓ ${r.passed}${unit} passed` : 'none ran', [
      <Box key="run" flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Box flexGrow={1} flexShrink={1} minWidth={0}><Text size="footnote" dimColor wrap="truncate">{facts}</Text></Box>
        {pager('tests', p, r.failures.length, ['Earlier failures', 'More failures'], from => setTests({ ...view, from, open: null }))}
      </Box>,
      ...p.shown.map(f => {
        const isOpen = view.open === f.id
        const row = (
          <Text wrap="truncate">
            <Text color={RED}>{isOpen ? '▾ ' : '✗ '}</Text>
            <Text bold={isOpen}>{f.name}</Text>
            {f.file ? <Text dimColor>{` · ${f.file.split('/').at(-1)}`}</Text> : null}
          </Text>
        )
        return (
          <Box key={`failure-${f.id}`} flexDirection="column" gap={tight}>
            <Button key={`test-${f.id}`} plain label={`${isOpen ? 'Close' : 'Open'} ${f.name}`} onPress={() => void setTests({ ...view, open: isOpen ? null : f.id })}>{row}</Button>
            {isOpen ? (
              <Box flexDirection="column" paddingLeft={2} gap={tight}>
                <Text size="footnote" color={RED} wrap="wrap">{f.message || 'The runner printed no error.'}</Text>
                {f.detail.length > 0 ? (
                  <Box mono flexDirection="column">{f.detail.map((l, i) => <Text key={`${i}`} size="footnote" dimColor wrap="truncate">{l || ' '}</Text>)}</Box>
                ) : null}
              </Box>
            ) : null}
          </Box>
        )
      }),
    ], true, false, r.failed > 0 ? RED : r.passed > 0 ? GREEN : undefined)
  }

  const files = v.files ? filesBody(ui, isDesktop, v.now, v.files, act) : null

  return (
    <Box flexDirection="column" gap={isDesktop ? 'sm' : 0} paddingX={isDesktop ? 1 : 0} paddingY={isDesktop ? 'sm' : 0}>
      {v.files ? filesHeader(ui, isDesktop, v.files, act) : null}
      {demoLine}
      <Box flexDirection="column" gap={tight}>
        {top}
        {doing}
      </Box>
      {waiting.length > 0 ? (
        <Box key="waits" flexDirection="column" borderStyle="round" borderColor={AMBER} paddingX={1}>
          {waiting.map(w => pair(w.id, <Text color={AMBER} wrap="truncate">{w.text}</Text>, clock(v.now - w.since)))}
        </Box>
      ) : null}
      {levels.length === 0 ? null : card('levels', 'Usage', null, isDesktop ? (
        <Box flexDirection="row" flexWrap="wrap" justifyContent="space-between" gap="sm">{levels.map(ring)}</Box>
      ) : levels.map(levelLine))}
      {card('tasks', 'Tasks', progress, tasks, false)}
      {files ? card('files', 'Files', files.count, files.body) : null}
      {v.tests ? testsCard(v.tests) : null}
      {agentsCard}
      {jobsCard}
      {t
        ? card('turn', isWorking ? 'This turn' : t.isAborted ? 'Last turn, interrupted' : 'Last turn', clock((t.endedAt ?? v.now) - t.startedAt), (
            <Text dimColor wrap="wrap">
              {receipt}
              {t.errors > 0 ? <Text color={RED}>{` · ${plural(t.errors, 'error', 'errors')}`}</Text> : null}
            </Text>
          ))
        : null}
      {past.length > 0
        ? card('task-history', 'Task history', String(past.length), past.slice(0, 30).map(x =>
            pair(
              x.key,
              <Text wrap="truncate" dimColor>
                <Text color={MARK_COLOR[x.status]}>{`${MARK[x.status]} `}</Text>
                {`${x.title} · ${x.kind}`}
              </Text>,
              clock(x.endedAt - x.startedAt),
            ),
          ), true, true)
        : null}
      {earlier.length > 0
        ? card('agent-history', 'Agent history', String(earlier.length), [
            ...(isAll ? earlier : earlier.slice(0, PAST_SHOWN)).map((w, i) => agentEntry(w, i, false)),
            earlier.length > PAST_SHOWN ? (
              <Button key="agents-all" plain label={isAll ? 'Show recent agents only' : `Show all ${earlier.length} agents`} onPress={() => void toggle('agents-all', !isAll)} />
            ) : null,
          ], true, true)
        : null}
    </Box>
  )
}

type Row = {
  title: string
  isActive: boolean
  time: string
  ratio: number
  barColor: string
  state: string
  stateColor: string | undefined
  when: string | null
  facts: string | null
}

function planRow(p: Plan, v: View): Row {
  const t = p.endedAt ?? v.now
  const done = p.steps.filter(s => s.status === 'completed')
  const at = p.steps.findIndex(s => s.status === 'in_progress')
  const step = at >= 0 ? p.steps[at] : p.endedAt !== null ? p.steps.at(-1) : p.steps.find(s => s.status === 'pending')
  const ms = step?.startedAt != null ? (step.endedAt ?? t) - step.startedAt : 0
  // What is left, at the average of the tasks already done.
  const timed = done.filter(s => s.startedAt !== null && s.endedAt !== null)
  let left = ''
  if (p.endedAt === null && timed.length > 0) {
    const each = timed.reduce((n, s) => n + s.endedAt! - s.startedAt!, 0) / timed.length
    const pending = p.steps.filter(s => s.status === 'pending').length
    left = ` · ~${clock(pending * each + (at >= 0 ? Math.max(0, each - ms) : 0))} left`
  }
  const isActive = p.endedAt === null
  return {
    title: step?.name ?? '',
    isActive,
    time: `${clock(ms)} / ${clock(t - p.startedAt)}`,
    ratio: done.length / p.steps.length,
    barColor: isActive ? CLAUDE : GREEN,
    state: isActive ? `${done.length} of ${p.steps.length}${left}` : p.isCanceled ? STATE.cancel : STATE.ok,
    stateColor: isActive || p.isCanceled ? undefined : GREEN,
    when: isActive ? null : `${done.length} of ${p.steps.length}`,
    facts: v.live.model ? modelText(v.live.model) : null,
  }
}

type Total = { kind: 'task' | 'agent' | 'codex' | 'clock' | 'calendar'; name: string; color: string; text: string; level: Level }

// What the session has spent, by who spent it, and the account's limits.
function totalsOf(v: View): Total[] {
  const spent = (kind: Worker['kind']) => v.workers.filter(w => w.kind === kind).reduce((n, w) => n + w.tokens, 0)
  const tokens = (n: number) => `${short(n)} tokens`
  const limit = (key: string, label: string, kind: 'clock' | 'calendar', color: string): Total[] => {
    const g = gauges(v).find(x => x.key === key)
    return g ? [{ kind, name: label, color, text: `${g.isShort ? '⚠ ' : ''}${label} ${g.percent}%`, level: g.level }] : []
  }
  return [
    { kind: 'task', name: 'Claude', color: CLAUDE, text: tokens(v.mainTokens), level: 'ok' },
    { kind: 'agent', name: 'Agents', color: COLORS[0], text: tokens(spent('agent')), level: 'ok' },
    { kind: 'codex', name: 'Codex', color: CODEX_COLOR, text: tokens(spent('codex')), level: 'ok' },
    ...limit('five_hour', '5h', 'clock', CLOCK_COLOR),
    ...limit('seven_day', '7d', 'calendar', CALENDAR_COLOR),
  ]
}

// The band above the prompt: the current task, and one line with the session's tokens and
// the limits. Agents have their card in the pane.
export function band(ui: Ui, isRich: boolean, v: View, below: unknown) {
  const { Box, Text, Svg } = ui
  const plan = v.plans.at(-1)
  const r = plan && plan.steps.length > 0 && (plan.endedAt === null || plan.endedAt >= v.roundFrom) ? planRow(plan, v) : null
  const totals = totalsOf(v)
  const levelColor = (x: Total) => (x.level === 'ok' ? undefined : LEVEL[x.level])

  if (!isRich) {
    const CELLS = 16
    const n = r ? Math.round(r.ratio * CELLS) : 0
    return (
      <Box flexDirection="column">
        {r ? (
          <Text key="tasks" wrap="truncate">
            <Text color={CLAUDE} bold>Tasks</Text>
            {` · ${r.title} `}
            <Text color={r.barColor}>{'━'.repeat(n)}</Text>
            <Text dimColor>{'─'.repeat(CELLS - n)}</Text>
            <Text color={r.stateColor} dimColor={!r.stateColor}>{` ${r.state}`}</Text>
            <Text dimColor>{` · ${[r.when, r.facts, r.time].filter(Boolean).join(' · ')}`}</Text>
          </Text>
        ) : null}
        <Text key="totals" wrap="truncate">
          {totals.map((x, i) => <Text key={x.kind} color={levelColor(x)} dimColor={!levelColor(x)}>{`${i > 0 ? '   ' : ''}${x.kind === 'clock' || x.kind === 'calendar' ? '' : `${x.name} `}${x.text}`}</Text>)}
        </Text>
        {below as JSX.Element}
      </Box>
    )
  }
  const line = (left: JSX.Element, right: string | null) => (
    <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap={1}>
      <Box flexGrow={1} flexShrink={1} minWidth={0}>{left}</Box>
      {right ? <Box flexShrink={0}><Text size="footnote" dimColor tabular>{right}</Text></Box> : null}
    </Box>
  )
  return (
    <Box flexDirection="column" gap="sm" paddingY="sm">
      {r ? (
        <Box key="tasks" flexDirection="row" alignItems="center" gap={2} paddingX={1}>
          <Box flexShrink={0}>
            <Svg source={iconSvg('task', CLAUDE)} alt="Tasks" width={ICON_W} height={ICON_H} />
          </Box>
          <Box flexGrow={1} flexShrink={1} minWidth={0} flexDirection="column" gap="xs">
            {line(
              <Text size="footnote" wrap="truncate">
                <Text color={CLAUDE} bold>Tasks</Text>
                <Text dimColor={!r.isActive}>{` · ${r.title}`}</Text>
              </Text>,
              r.time,
            )}
            <Svg source={barSvg(r.ratio, r.barColor)} alt={`Tasks: ${r.state}`} height={4} />
            {line(
              <Text size="footnote" wrap="truncate">
                <Text color={r.stateColor} dimColor={!r.stateColor}>{r.state}</Text>
                {r.when ? <Text dimColor>{` · ${r.when}`}</Text> : null}
              </Text>,
              r.facts,
            )}
          </Box>
        </Box>
      ) : null}
      {r ? <Svg key="rule" source={RULE} alt="" height={1} /> : null}
      <Box key="totals" flexDirection="row" flexWrap="wrap" justifyContent="space-between" alignItems="center" columnGap={2} rowGap="xs" paddingX={1}>
        {totals.map(x => (
          <Box key={x.kind} flexDirection="row" alignItems="center" flexShrink={0} gap={1}>
            <Svg source={iconSvg(x.kind, x.color)} alt={x.name} width={ICON_W} height={ICON_H} />
            <Text size="footnote" color={levelColor(x)} dimColor={!levelColor(x)} tabular>{x.text}</Text>
          </Box>
        ))}
      </Box>
    </Box>
  )
}

import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'laterallus-progress',
  component: 'Pane',
  requestId: 'laterallus-timeline',
  props: {
    title: 'Timeline',
    isFocused: false,
    bodyColumns: 40,
    placement: 'widget',
    anchoredEdges: [],
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('a Timeline abre minimizada, como widget do session rail', async ($, on) => {
  const opens: unknown[] = []
  on('command.register', () => ({ value: { command: 'timeline' } }))
  on('ui.open', (_, e) => {
    opens.push(e)
    return { value: { isPlaced: true } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(opens.length).toBeGreaterThan(0)
  expect((opens[0] as { placement?: string }).placement).toBe('widget')
})

const T0 = Date.UTC(2026, 11, 4, 12, 0, 0)

const plan = {
  steps: [
    { id: '1', name: 'Lendo o código', status: 'in_progress', startedAt: T0, endedAt: null },
    { id: '2', name: 'Testando', status: 'pending', startedAt: null, endedAt: null },
  ],
  startedAt: T0,
  endedAt: null,
}

const agent = (n: number) => ({
  id: `a${n}`,
  philosopher: `Agente ${n}`,
  color: 0,
  description: `Tarefa ${n}`,
  startedAt: T0 - 60_000 * (n + 1),
  endedAt: T0 - 60_000 * n,
  failed: false,
  tools: 3,
  plan: null,
})

const TIMELINE = [
  { key: 't1', kind: 'task', startedAt: T0, activity: plan, agent: null },
  ...[1, 2, 3, 4].map(n => ({ key: `g${n}`, kind: 'agent', startedAt: T0 - 60_000 * (n + 1), activity: null, agent: agent(n) })),
]

test('o widget mostra o que roda e só os 3 últimos encerrados; expandida, a Timeline é completa', async ($, on) => {
  on('state.get', (_, e) => (e.key === 'timeline' ? { value: { value: TIMELINE, version: 1 } } : { value: { value: undefined, version: 0 } }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /^Timeline ·/ }))?.text).toBe('Timeline · 1 rodando · 4 encerrados')
  expect(await ui.find({ type: 'Text', text: /Lendo o código/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /Tarefa 1/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /Tarefa 3/ })).toBeTruthy()
  // O 4º encerrado e os grupos da versão completa ficam fora do widget.
  expect(await ui.find({ type: 'Text', text: /Tarefa 4/ })).toBeFalsy()
  expect(await ui.find({ type: 'Text', text: /^Running ·/ })).toBeFalsy()
  await ui.unmount()

  const full = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, placement: 'dock', anchoredEdges: undefined } })
  expect(await full.find({ type: 'Text', text: /^Running · 1/ })).toBeTruthy()
  expect(await full.find({ type: 'Text', text: /Tarefa 4/ })).toBeTruthy()
  await full.unmount()
})

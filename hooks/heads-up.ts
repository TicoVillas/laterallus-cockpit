import type { AbovePromptRow, RenderElement } from 'claude-code'

// Claude Code's own "Heads up" card, drawn above the prompt by a mod that comes with it.
export const isHeadsUp = (plugin: string | undefined) => plugin?.startsWith('cc-plugin-you-should-know') === true

type Node = RenderElement | string
type Loose = { type: string; props?: Record<string, unknown>; children?: readonly Node[] }

const kids = (n: Node): readonly Node[] => (typeof n === 'string' ? [] : ((n as Loose).children ?? []))
const isButton = (n: Node) => typeof n !== 'string' && n.type === 'Button'
const hasButton = (n: Node): boolean => isButton(n) || kids(n).some(hasButton)

// While the card waits for an answer it needs the room: the app shows about 15 lines there.
export const isWaiting = (rows: readonly AbovePromptRow[]) => rows.some(r => isHeadsUp(r.plugin) && hasButton(r.tree))

// What the card says, without its buttons: a column's parts one per line, a row's on one.
export function wordsOf(n: Node): string {
  if (typeof n === 'string') return n
  const { type, props } = n as Loose
  if (type === 'Button') return ''
  if (type === 'Markdown') return String(props?.text ?? '')
  const parts = kids(n).map(wordsOf)
  if (type !== 'Box') return parts.join('')
  return parts.filter(p => p.trim() !== '').join(props?.flexDirection === 'column' ? '\n' : ' ')
}

// The card with one more button after its last ones; null where it has none.
export function withButton(n: Node, extra: RenderElement): RenderElement | null {
  if (typeof n === 'string') return null
  const list = kids(n)
  for (let i = list.length - 1; i >= 0; i--) {
    const inner = withButton(list[i]!, extra)
    if (inner) return { ...n, children: list.map((k, at) => (at === i ? inner : k)) } as RenderElement
  }
  return n.type === 'Box' && list.some(isButton) ? ({ ...n, children: [...list, extra] } as RenderElement) : null
}

// The name of a file Claude is on, with a light that runs across it. Drawn on the
// surface's own clock, so that the pane does not redraw for it.
import type { ClientModule } from 'claude-code'

export type GleamProps = {
  name: string
  path: string
  // From the tone at rest to the middle of the light.
  tones: readonly [string, string, string, string]
}

const TICK_MS = 90
// The running animation of each instance.
const running = new WeakMap<object, () => void>()

const Gleam: ClientModule<GleamProps, number> = ({ name, path, tones }, surface) => {
  const { Text } = surface.elements
  const phase = surface.state ?? 0
  const isStill = !surface.isWindowFocused || surface.isMotionReduced
  const stop = running.get(surface)
  if (!isStill && !stop) {
    running.set(surface, surface.every(TICK_MS, () => surface.setState((surface.state ?? 0) + 1)))
  } else if (isStill && stop) {
    stop()
    running.delete(surface)
  }
  surface.onPointer(e => {
    if (e.type === 'down' && (e.button ?? 'left') === 'left') surface.post({ open: path })
  })
  const chars = [...name]
  const at = ((phase * 1.6) % (chars.length + 8)) - 4
  const tone = (i: number) => {
    const d = Math.abs(i - at)
    return isStill ? tones[0] : tones[d < 0.8 ? 3 : d < 1.8 ? 2 : d < 2.8 ? 1 : 0]
  }
  return <Text bold wrap="truncate">{chars.map((c, i) => <Text key={`c${i}`} color={tone(i)}>{c}</Text>)}</Text>
}

export default Gleam

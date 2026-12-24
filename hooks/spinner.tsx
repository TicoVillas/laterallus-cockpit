// The terminal's mark for what is under way. Drawn on the surface's own clock, so that the
// pane does not redraw for it.
import type { ClientModule } from 'claude-code'

export type SpinnerProps = { color: string }

const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']
const TICK_MS = 120
// The running animation of each instance.
const running = new WeakMap<object, () => void>()

const Spinner: ClientModule<SpinnerProps, number> = ({ color }, surface) => {
  const { Text } = surface.elements
  const isStill = !surface.isWindowFocused || surface.isMotionReduced
  const stop = running.get(surface)
  if (!isStill && !stop) {
    running.set(surface, surface.every(TICK_MS, () => surface.setState((surface.state ?? 0) + 1)))
  } else if (isStill && stop) {
    stop()
    running.delete(surface)
  }
  return <Text color={color}>{isStill ? '●' : FRAMES[(surface.state ?? 0) % FRAMES.length]!}</Text>
}

export default Spinner

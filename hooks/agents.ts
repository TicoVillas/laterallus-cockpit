// What an agent looks like: its name, color and icon.
const NAMES = [
  'Socrates', 'Plato', 'Aristotle', 'Confucius', 'Sun Tzu', 'Hypatia', 'Archimedes', 'Euclid',
  'Pythagoras', 'Homer', 'Cleopatra', 'Julius Caesar', 'Marcus Aurelius', 'Seneca', 'Da Vinci', 'Galileo',
  'Copernicus', 'Gutenberg', 'Dante', 'Shakespeare', 'Cervantes', 'Camões', 'Descartes', 'Newton',
  'Voltaire', 'Kant', 'Darwin', 'Nietzsche', 'Tolstoy', 'Dostoevsky', 'Machado', 'Fernando Pessoa',
  'Kafka', 'Tesla', 'Einstein', 'Marie Curie', 'Ada Lovelace', 'Alan Turing', 'Grace Hopper',
  'Von Neumann', 'Santos Dumont', 'Beauvoir', 'Hannah Arendt', 'Lispector', 'Frida Kahlo', 'Mandela',
]

export const pickName = (used: string[]): string => {
  const free = NAMES.filter(n => !used.includes(n))
  const pool = free.length > 0 ? free : NAMES
  return pool[Math.floor(Math.random() * pool.length)]!
}

// Purple, green, red, blue, gold and teal.
export const COLORS = ['#8B6FE0', '#4F9E68', '#D2544E', '#4A86CF', '#C3952B', '#2F9C92'] as const
export const CODEX_COLOR = '#5B7CFA'

// C and B body, E eyes, V visor, c Codex's eyes, P its ">_", L laptop, S screen.
// The tasks' crab holds a notepad instead: N paper, n writing, R its spiral.
const CRAB_PIXELS = [
  '......CCCCCCCC..',
  '......CECCCCEC..',
  '.....CCCCCCCCCCC',
  '......CCCCCCCC..',
  '.LLL..CCCCCCCC..',
  '.LSL..C.C..C.C..',
  '.LLL............',
  'LLLLL...........',
]

const CODEX_PIXELS = [
  '.......BB.BB....',
  '......BBBBBBB...',
  '.....BVVVVVVVB..',
  '.....BVcVVVcVB..',
  '......BBBBBBB...',
  '.LLL...BPPBB....',
  '.LSL...BBBBB....',
  'LLLLL...B.B.....',
]

const TASK_PIXELS = [
  '......CCCCCCCC..',
  '......CECCCCEC..',
  '.....CCCCCCCCCCC',
  '.RRR..CCCCCCCC..',
  'NNNNN.CCCCCCCC..',
  'NnnnN.C.C..C.C..',
  'NNNNN...........',
  'NnnnN...........',
]
// The limits' crabs: one holds a clock, for the 5 hours, and one a calendar, for the 7 days.
// F their paper, H the clock's hands and the days, R the calendar's rings, T its top.
const CLOCK_PIXELS = [
  '......CCCCCCCC..',
  '......CECCCCEC..',
  '.....CCCCCCCCCCC',
  '.FFF..CCCCCCCC..',
  'FFHFF.CCCCCCCC..',
  'FFHHF.C.C..C.C..',
  'FFFFF...........',
  '.FFF............',
]

const CALENDAR_PIXELS = [
  '......CCCCCCCC..',
  '......CECCCCEC..',
  '.....CCCCCCCCCCC',
  '.R.R..CCCCCCCC..',
  'TTTTT.CCCCCCCC..',
  'FHFHF.C.C..C.C..',
  'FFFFF...........',
  'FHFHF...........',
]
const PIXELS = { agent: CRAB_PIXELS, codex: CODEX_PIXELS, task: TASK_PIXELS, clock: CLOCK_PIXELS, calendar: CALENDAR_PIXELS }
// The limits' crabs, apart from the tasks' orange, the agents' purple and Codex's blue.
export const CLOCK_COLOR = '#2F9C92'
export const CALENDAR_COLOR = '#C3952B'

export const ICON_W = 32
export const ICON_H = 16

export function iconSvg(kind: keyof typeof PIXELS, color: string): string {
  const fills: Record<string, string> = { C: color, B: color, E: '#262624', V: '#1E2340', c: '#7FE3F0', P: '#D8E0FF', L: '#9C9A92', S: '#5A5955', N: '#F2EEE6', n: '#9C9A92', R: '#B8B6AE', F: '#F2EEE6', H: '#4A4945', T: '#D2544E' }
  const rects = PIXELS[kind]
    .flatMap((row, y) => [...row].flatMap((ch, x) => (fills[ch] ? [`<rect x="${x}" y="${y}" width="1" height="1" fill="${fills[ch]}"/>`] : [])))
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ICON_W}" height="${ICON_H}" viewBox="0 0 16 8" shape-rendering="crispEdges">${rects}</svg>`
}

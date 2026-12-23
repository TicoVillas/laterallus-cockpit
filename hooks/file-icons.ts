// The Files card's icons and rows.
// Adapted from filetree (MIT, Kurt Buhler); see THIRD_PARTY_NOTICES.md.
import type { FileNode } from '../types'
import { MATERIAL_EXTS, MATERIAL_ICONS, MATERIAL_NAMES } from './material-icons'

const FILE = 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6'
const FOLDER = 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z'


const ICONS = {
  'chevron-right': 'm9 18 6-6-6-6',
  'chevron-down': 'm6 9 6 6 6-6',
  folder: FOLDER,
  'folder-line': FOLDER,
  'root-folder': `${FOLDER}M12 11a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5`,
  'folder-up-line': `${FOLDER}M12 17v-6M9 13.5l3-3 3 3`,
  'square-plus': 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 12h8M12 8v8',
  'square-minus': 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 12h8',
  'folder-git': `${FOLDER}M12 11a2 2 0 1 0 0 4 2 2 0 1 0 0-4M8 13h2M14 13h2`,
  file: FILE,
  'file-text': `${FILE}M8 13h8M8 17h5`,
  'file-code': `${FILE}M10 12.5l-2 2 2 2M14 16.5l2-2-2-2`,
  'file-json': `${FILE}M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1`,
  'file-config': `${FILE}M8 13h8M8 17h8M10.5 12v2M13.5 16v2`,
  'file-terminal': `${FILE}M8 13l2 2-2 2M12 17h4`,
  'file-data': `${FILE}M8 12h8v6H8zM8 15h8M12 12v6`,
  'file-image': `${FILE}M10 11.5a1.5 1.5 0 1 0 0 .01M20 16l-2.3-2.3a1.5 1.5 0 0 0-2.1 0L9 20`,
  'file-video': `${FILE}M10 12l5 3-5 3z`,
  'file-audio': `${FILE}M12 18v-6l3 1M10 16.5a1.5 1.5 0 1 0 2 1.5`,
  'file-archive': `${FILE}M11 4v1M11 7v1M11 10v1M10 13h2v3h-2z`,
  'file-lock': `${FILE}M9 14h6v5H9zM10 14v-1.5a2 2 0 0 1 4 0V14`,
  'file-package': `${FILE}M12 11.5l3.5 1.75v3.5L12 18.5l-3.5-1.75v-3.5zM8.5 13.25L12 15l3.5-1.75M12 15v3.5`,
  'file-git': `${FILE}M12 11v2.5M12 16.5V19M12 13.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3`,
  'file-link': `${FILE}M11 18l3-3-3-3M14 15H8`,
  ban: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M4.9 4.9l14.2 14.2',
  refresh: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
  'eye-off': 'M10.7 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a13 13 0 0 1-1.7 2.7M14.1 14.2a3 3 0 0 1-4.2-4.2M17.5 17.5A10.7 10.7 0 0 1 12 19c-6.5 0-10-7-10-7a13 13 0 0 1 4.5-5.5M2 2l20 20',
  columns: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M15 3v18',
  'git-branch': 'M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18 9a9 9 0 0 1-9 9',
  'git-commit': 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M3 12h6M15 12h6',
  funnel: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3',
  clawd: 'M20.998 10.949H24v3.102h-3v3.028h-1.487V20H18v-2.921h-1.487V20H15v-2.921H9V20H7.488v-2.921H6V20H4.487v-2.921H3V14.05H0V10.95h3V5h17.998v5.949zM6 10.949h1.488V8.102H6v2.847zm10.51 0H18V8.102h-1.49v2.847z',
} as const

export type IconName = keyof typeof ICONS

const NAMES: Record<string, IconName> = {
  'agents.md': 'file-text',
  'changelog.md': 'file-text',
  'contributing.md': 'file-text',
  'readme.md': 'file-text',
  'todo.md': 'file-text',
  license: 'file-lock',
  'license.md': 'file-lock',
  'license.txt': 'file-lock',
  dockerfile: 'file-config',
  makefile: 'file-config',
  'cmakelists.txt': 'file-config',
  justfile: 'file-config',
  gemfile: 'file-package',
  rakefile: 'file-code',
  'cargo.toml': 'file-package',
  'cargo.lock': 'file-lock',
  'pyproject.toml': 'file-package',
  'requirements.txt': 'file-package',
  'go.mod': 'file-package',
  'go.sum': 'file-lock',
  'package.json': 'file-package',
  'package-lock.json': 'file-lock',
  'tsconfig.json': 'file-config',
  'pnpm-lock.yaml': 'file-lock',
  'yarn.lock': 'file-lock',
  'bun.lock': 'file-lock',
  'uv.lock': 'file-lock',
  '.gitignore': 'file-git',
  '.gitmodules': 'file-git',
  '.gitattributes': 'file-git',
  '.editorconfig': 'file-config',
  '.prettierrc': 'file-config',
  '.eslintrc': 'file-config',
}

const EXT_GROUPS: [IconName, string][] = [
  ['file-code', 'lua py pyi js mjs cjs ts mts cts jsx tsx go rs rb php java kt swift cs c h cpp cc cxx hpp vue svelte qml html htm css scss graphql gql xml'],
  ['file-json', 'json jsonc json5'],
  ['file-config', 'yaml yml toml ini conf cfg env'],
  ['file-terminal', 'sh bash zsh fish ps1'],
  ['file-text', 'md markdown mdx txt rst pdf doc docx odt rtf'],
  ['file-data', 'sql csv tsv parquet db sqlite xlsx'],
  ['file-image', 'svg jpg jpeg png gif webp ico bmp avif'],
  ['file-video', 'mp4 mkv mov webm avi'],
  ['file-audio', 'mp3 wav flac ogg m4a'],
  ['file-archive', 'zip gz xz tar tgz bz2 7z rar'],
  ['file-lock', 'lock pem key crt'],
]

const EXTS: Record<string, IconName> = Object.fromEntries(EXT_GROUPS.flatMap(([icon, list]) => list.split(' ').map(ext => [ext, icon])))

export function nodeIcon(n: FileNode): IconName {
  if (n.kind === 'dir') return n.name.startsWith('.') ? 'folder-line' : 'folder'
  if (n.kind === 'link') return 'file-link'
  const lower = n.name.toLowerCase()
  const dot = lower.lastIndexOf('.')
  return NAMES[lower] ?? (dot >= 0 ? EXTS[lower.slice(dot + 1)] : undefined) ?? 'file'
}

// The colored icon of a common file type.
export function materialOf(name: string): string | undefined {
  const lower = name.toLowerCase()
  if (Object.hasOwn(MATERIAL_NAMES, lower)) return MATERIAL_NAMES[lower]
  for (let i = lower.indexOf('.'); i >= 0; i = lower.indexOf('.', i + 1)) {
    const end = lower.slice(i + 1)
    if (Object.hasOwn(MATERIAL_EXTS, end)) return MATERIAL_EXTS[end]
  }
  return undefined
}

function material(id: string, x: number, y: number, size: number, isDim: boolean): string {
  const [svg, , light] = MATERIAL_ICONS[id]!
  const colors = light.split(' ').map((c, i) => `--c${i}:${c}`).join(';')
  return `<style>@media (prefers-color-scheme:light){.m{${colors}}}</style>${svg.replace('<svg', `<svg class="m" x="${x}" y="${y}" width="${size}" height="${size}"${isDim ? ' opacity="0.55"' : ''}`)}`
}

function glyph(name: IconName, color: string, x: number, y: number, size: number, stroke = 1.75): string {
  const paint = name === 'clawd' ? `fill="${color}" fill-rule="evenodd"` : `fill="${name === 'folder' ? color : 'none'}" stroke="${color}" stroke-width="${stroke}"`
  return `<path transform="translate(${x} ${y}) scale(${+(size / 24).toFixed(4)})" ${paint} d="${ICONS[name]}"/>`
}

const frame = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

export const iconAt = (name: IconName, color: string, size: number, box = size) => frame(box, box, glyph(name, color, (box - size) / 2, (box - size) / 2, size))

export const ROW_H = 24
const STEP = 16
export const rowWidth = (depth: number) => depth * STEP + STEP * 2

// A row's guides, chevron and icon, in one drawing.
export function rowSvg(n: FileNode, depth: number, isOpen: boolean, color: string): string {
  const guides = Array.from({ length: depth }, (_, i) => `<rect x="${i * STEP + 7.5}" width="1" height="${ROW_H}" fill="#808080" fill-opacity="0.35"/>`).join('')
  const x = depth * STEP
  const chev = n.kind === 'dir' ? glyph(isOpen ? 'chevron-down' : 'chevron-right', '#85858C', x + 3.5, 7.5, 9, 3.2) : ''
  const id = n.kind === 'file' ? materialOf(n.name) : undefined
  return frame(rowWidth(depth), ROW_H, guides + chev + (id ? material(id, x + STEP, 4, 16, n.isIgnored) : glyph(nodeIcon(n), color, x + STEP, 4, 16)))
}

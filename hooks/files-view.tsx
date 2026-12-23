// The folder row at the top of the cockpit, and the Files card.
import type { Elements } from 'claude-code'
import type { Files, FilesView, Heat } from '../types'
import { ageText, basename, litRows, ROWS, ROWS_MAX, rowsOf, sizeText, windowOf } from './files'
import type { Row } from './files'
import { iconAt, ROW_H, rowSvg, rowWidth } from './file-icons'
import type { IconName } from './file-icons'
import type { GleamProps } from './gleam'

type Ui = Pick<Elements['desktop'], 'Box' | 'Text' | 'Button' | 'Svg' | 'Client'>
export type FilesAct = 'up' | 'home' | 'hidden' | 'column' | 'touched' | 'fold' | 'live' | 'refresh' | 'more' | 'less' | 'top' | { open: string; isDir: boolean }
export type FilesState = { files: Files; view: FilesView; sizes: Record<string, number>; heat: Heat[]; touched: string[] }
type Act = (a: FilesAct) => unknown

const ACCENT = '#4A8AD0'
const MUTED = '#85858C'
const GREEN = '#4FA866'
const AMBER = '#CF962F'
const RED = '#DD5850'
const HEAT = { read: '#9A64F7', write: '#D77757', commit: '#35B866' } as const
// The light's way from the tone to its middle, which is the theme's own text color.
const GLEAM: Record<Heat['kind'], GleamProps['tones']> = {
  read: [HEAT.read, '#B48CF9', '#CDB2FB', 'text'],
  write: [HEAT.write, '#E39A80', '#EDBBA9', 'text'],
  commit: [HEAT.commit, '#6CCB8E', '#A0DDB6', 'text'],
}
// With more names lit, they keep their color and none moves.
const GLEAMS_MAX = 4
const GIT: Record<string, string> = { '?': GREEN, A: GREEN, M: AMBER, T: AMBER, R: ACCENT, C: ACCENT, D: RED, U: RED }

export function filesHeader(ui: Ui, isDesktop: boolean, { files, view }: FilesState, act: Act) {
  const { Box, Text, Button, Svg } = ui
  const isOpen = view.expanded.length > 0
  const tools: { act: FilesAct & string; label: string; icon: IconName; glyph: string; isOn: boolean }[] = [
    { act: 'up', label: 'Parent folder', icon: 'folder-up-line', glyph: '↑', isOn: false },
    { act: 'home', label: 'Session folder', icon: 'root-folder', glyph: '⌂', isOn: files.isHome },
    { act: 'hidden', label: view.showHidden ? 'Hide hidden files' : 'Show hidden files', icon: view.showHidden ? 'eye' : 'eye-off', glyph: view.showHidden ? '⊙' : '○', isOn: view.showHidden },
    { act: 'column', label: view.column === 'size' ? 'Show ages' : 'Show sizes', icon: 'columns', glyph: '◫', isOn: view.column === 'size' },
    { act: 'touched', label: view.isTouchedOnly ? 'Show all files' : 'Show only files touched this session', icon: 'funnel', glyph: '▽', isOn: view.isTouchedOnly },
    { act: 'fold', label: isOpen ? 'Collapse all' : 'Expand all', icon: isOpen ? 'square-minus' : 'square-plus', glyph: isOpen ? '⊟' : '⊞', isOn: false },
    { act: 'live', label: view.isLive ? 'Stop following Claude' : 'Follow Claude', icon: 'clawd', glyph: '✦', isOn: view.isLive },
    { act: 'refresh', label: 'Refresh files', icon: 'refresh', glyph: '↻', isOn: false },
  ]
  const { added, modified, deleted } = files.counts
  const b = files.branch
  const changes = [[added, '?', GREEN], [modified, 'M', AMBER], [deleted, 'D', RED]] as const
  return (
    <Box key="folder" flexDirection="column">
      <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Box flexDirection="row" alignItems="center" gap={1} flexGrow={1} flexShrink={1} minWidth={0}>
          {isDesktop ? <Svg source={iconAt(b ? 'folder-git' : 'folder-line', MUTED, 16)} alt="Folder" width={16} height={16} /> : null}
          <Box flexGrow={1} flexShrink={1} minWidth={0}><Text bold wrap="truncate">{basename(files.root)}</Text></Box>
        </Box>
        <Box flexDirection="row" alignItems="center" flexShrink={0} gap={isDesktop ? 0 : 1}>
          {tools.map(t => (
            <Button key={`files-${t.act}`} plain label={isDesktop ? t.label : t.glyph} dimColor={!t.isOn} onPress={() => void act(t.act)}>
              {isDesktop ? <Svg source={iconAt(t.icon, t.isOn ? ACCENT : MUTED, 16, 24)} alt={t.label} width={24} height={24} /> : t.glyph}
            </Button>
          ))}
        </Box>
      </Box>
      {b ? (
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Box flexDirection="row" alignItems="center" gap={1} flexGrow={1} flexShrink={1} minWidth={0}>
            {isDesktop ? <Svg source={iconAt('git-branch', MUTED, 16)} alt="Branch" width={16} height={16} /> : null}
            <Box flexGrow={1} flexShrink={1} minWidth={0}><Text size="footnote" dimColor wrap="truncate">{b.head}</Text></Box>
          </Box>
          <Box flexShrink={0}>
            <Text size="footnote" tabular>
              {added + modified + deleted === 0 ? <Text dimColor>no changes</Text> : null}
              {changes.map(([n, mark, color]) => (n > 0 ? <Text key={mark} color={color}>{`${mark}:${n} `}</Text> : null))}
              {b.hasUpstream ? <Text dimColor>{`  ↑${b.ahead} ↓${b.behind}`}</Text> : null}
            </Text>
          </Box>
        </Box>
      ) : null}
    </Box>
  )
}

// The card's count and body.
export function filesBody(ui: Ui, isDesktop: boolean, now: number, { files, view, sizes, heat, touched }: FilesState, act: Act) {
  const { Box, Text, Button, Svg, Client } = ui
  const rows = rowsOf(files, view, touched)
  const { from, shown } = windowOf(rows, view)
  const lit = view.isLive ? litRows(shown, heat, now) : new Map<string, Heat['kind']>()
  const below = rows.length - from - shown.length
  const isMoving = isDesktop && lit.size <= GLEAMS_MAX

  const row = ({ node: n, depth, isOpen }: Row) => {
    const isDir = n.kind === 'dir'
    const heatOf = lit.get(n.path)
    const mark = n.git ? GIT[n.git] : undefined
    const color = heatOf ? HEAT[heatOf] : isDir ? undefined : mark
    const isSelected = view.selected === n.path
    const bytes = isDir ? sizes[n.path] : n.size
    const value = view.column === 'size' ? (bytes === undefined || bytes < 0 ? '' : sizeText(bytes)) : n.mtime > 0 ? ageText(now - n.mtime) : ''
    const name = (
      <Text color={color} dimColor={!color && n.isIgnored} bold={heatOf !== undefined || isSelected} wrap="truncate">{n.name}</Text>
    )
    const icon = isDesktop ? (
      <Box flexShrink={0}>
        <Svg source={rowSvg(n, depth, isOpen, heatOf ? HEAT[heatOf] : isDir && !n.isIgnored ? ACCENT : mark && !isDir ? mark : MUTED)} alt={isDir ? 'Folder' : 'File'} width={rowWidth(depth)} height={ROW_H} />
      </Box>
    ) : null
    const press = () => void act({ open: n.path, isDir })
    const chevron = isDir ? (isOpen ? '▾ ' : '▸ ') : '  '
    return (
      <Box key={`file:${n.path}`} flexDirection="row" alignItems="center" gap={1}>
        <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
          {isMoving && heatOf ? (
            // A Button holds no Client: the name answers its own presses.
            <Box flexDirection="row" alignItems="center" gap="xs">
              <Button key={`open:${n.path}`} plain label={n.name} onPress={press}>{icon}</Button>
              <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                <Client key={`gleam:${n.path}`} module="./gleam.tsx" props={{ name: n.name, path: n.path, tones: GLEAM[heatOf] } satisfies GleamProps} />
              </Box>
            </Box>
          ) : (
            <Button key={`open:${n.path}`} plain label={n.name} onPress={press}>
              {isDesktop ? (
                <Box flexDirection="row" alignItems="center" gap="xs">
                  {icon}
                  <Box flexGrow={1} flexShrink={1} minWidth={0}>{name}</Box>
                </Box>
              ) : (
                <Text wrap="truncate">{'  '.repeat(depth)}{chevron}{name}</Text>
              )}
            </Button>
          )}
        </Box>
        <Box flexShrink={0}>
          <Text size="footnote" tabular>
            {n.lines && n.lines[0] > 0 ? <Text color={GREEN}>{`+${n.lines[0]} `}</Text> : null}
            {n.lines && n.lines[1] > 0 ? <Text color={RED}>{`−${n.lines[1]} `}</Text> : null}
            <Text dimColor>{value}</Text>
          </Text>
        </Box>
        <Box width={2} flexShrink={0} flexDirection="row" justifyContent="flex-end" alignItems="center">
          {n.git ? <Text size="footnote" color={mark} bold>{n.git}</Text> : n.isIgnored && isDesktop ? <Svg source={iconAt('ban', MUTED, 12)} alt="Ignored by git" width={12} height={12} /> : null}
        </Box>
      </Box>
    )
  }
  const nothing = view.isTouchedOnly ? 'Claude has not touched a file here yet.' : 'This folder is empty.'
  return {
    count: shown.length < rows.length ? `${shown.length} of ${rows.length}` : String(rows.length),
    body: (
      <Box flexDirection="column">
        {from > 0 ? <Button key="files-top" plain dimColor label={`↑ ${from} above`} onPress={() => void act('top')} /> : null}
        {rows.length === 0 ? <Text dimColor>{nothing}</Text> : shown.map(row)}
        {below > 0 || view.limit > ROWS ? (
          <Box key="files-pages" flexDirection="row" gap={2}>
            {below > 0 && view.limit < ROWS_MAX ? <Button key="files-more" plain dimColor label={`Show ${Math.min(ROWS, below)} more`} onPress={() => void act('more')} /> : null}
            {view.limit > ROWS ? <Button key="files-less" plain dimColor label="Show less" onPress={() => void act('less')} /> : null}
          </Box>
        ) : null}
      </Box>
    ),
  }
}

import { readStoredJson, writeStoredJson } from '@adrienlcp/safe-storage'
import { z } from 'zod'

/** Named on the legal page, which lists what the device keeps. */
export const TOOLS_DOCK_STORAGE_KEY = 'arbor:tools-dock'

const toolsDockSchema = z.object({
  /** How far along its edge the bar stands, from 0, its left or top end, to 1. */
  along: z.number().min(0).max(1),
  edge: z.enum(['bottom', 'left', 'right', 'top'])
})

/** Where the canvas's tools stand: against one of its edges, which also says which way they run. */
export type ToolsDock = z.infer<typeof toolsDockSchema>
export type DockEdge = ToolsDock['edge']

export const DEFAULT_TOOLS_DOCK: ToolsDock = { along: 1, edge: 'right' }

const isToolsDock = (value: unknown): value is ToolsDock =>
  toolsDockSchema.safeParse(value).success

export const toolsDockOnDevice = (): ToolsDock => {
  const stored = readStoredJson({
    isValue: isToolsDock,
    key: TOOLS_DOCK_STORAGE_KEY
  })
  return stored.status === 'success'
    ? (stored.data ?? DEFAULT_TOOLS_DOCK)
    : DEFAULT_TOOLS_DOCK
}

/** A device that refuses to store it only forgets it at the next visit. */
export const rememberToolsDock = (dock: ToolsDock): void => {
  writeStoredJson({ key: TOOLS_DOCK_STORAGE_KEY, value: dock })
}

export const isRowEdge = (edge: DockEdge): boolean =>
  edge === 'bottom' || edge === 'top'

/** The side of a tool its tooltip opens on: toward the tree. */
export const INWARD_SIDES = {
  bottom: 'top',
  left: 'right',
  right: 'left',
  top: 'bottom'
} as const satisfies Record<DockEdge, DockEdge>

/** Where a tool's menu opens: toward the tree, level with the tool along a side. */
export const MENU_PLACEMENTS = {
  bottom: 'top',
  left: 'right top',
  right: 'left top',
  top: 'bottom'
} as const satisfies Record<DockEdge, string>

export const NEXT_EDGES = {
  bottom: 'left',
  left: 'top',
  right: 'bottom',
  top: 'right'
} as const satisfies Record<DockEdge, DockEdge>

/** Where the bar stands between the canvas's edges, 0 to 1 each way: `--dock-x` and `--dock-y` of its stylesheet. */
export const dockAnchor = ({
  along,
  edge
}: ToolsDock): { x: number; y: number } => {
  switch (edge) {
    case 'bottom':
      return { x: along, y: 1 }
    case 'left':
      return { x: 0, y: along }
    case 'right':
      return { x: 1, y: along }
    case 'top':
      return { x: along, y: 0 }
  }
}

/** How much nearer another edge must be to take the bar, so it does not flicker between two. */
const EDGE_SLACK = 24

/** The edge that pulls the bar held at `point`, in a canvas of `size`. */
export const pullingEdge = ({
  current,
  point,
  size
}: {
  current: DockEdge
  point: { x: number; y: number }
  size: { height: number; width: number }
}): DockEdge => {
  const distances: Record<DockEdge, number> = {
    bottom: size.height - point.y,
    left: point.x,
    right: size.width - point.x,
    top: point.y
  }
  const edges = ['bottom', 'left', 'right', 'top'] as const
  return edges.reduce<DockEdge>(
    (nearest, edge) =>
      distances[edge] <
      distances[nearest] - (nearest === current ? EDGE_SLACK : 0)
        ? edge
        : nearest,
    current
  )
}

/** The share of its edge a bar of `length` starting at `start` stands at. */
export const alongEdge = ({
  edgeLength,
  length,
  start
}: {
  edgeLength: number
  length: number
  start: number
}): number => Math.min(1, Math.max(0, start / Math.max(1, edgeLength - length)))

import { useMemo } from 'react'
import { findEntity, type EntityNode } from '@/data/story.ts'
import { fanCurve, labelT } from '@/lib/curves.ts'
import { formatDay } from '@/lib/format.ts'
import type { EdgeView, FactStatus } from '@/lib/temporal.ts'
import { cn } from '@/lib/utils.ts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.tsx'

interface FactGraphProps {
  nodes: EntityNode[]
  views: EdgeView[]
  selectedEdgeId: string | null
  highlightedEpisodeId: string | null
  questionEdgeIds: string[]
  freshEpisodeId: string | null
  onSelectEdge: (uuid: string) => void
}

const STATUS_COLOR = {
  valid: '#1f6b45',
  invalid: '#8a8178',
  pending: '#9a5b24',
} as const

const VIEW_W = 1000
const VIEW_H = 640

interface Box {
  x: number
  y: number
  w: number
  h: number
}

function kindOf(node: EntityNode): string {
  return node.labels.find((label) => label !== 'Entity') ?? 'Entity'
}

function hubOf(node: EntityNode): boolean {
  return node.name === 'Halden Goods'
}

function overlaps(a: Box, b: Box, pad = 6): boolean {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad
}

function nodeBox(node: EntityNode): Box {
  const hub = hubOf(node)
  const radius = hub ? 48 : 34
  if (hub) return { x: node.x, y: node.y, w: radius * 2 + 8, h: radius * 2 + 8 }
  if (node.y < 180) {
    return { x: node.x, y: node.y - 18, w: 150, h: radius * 2 + 52 }
  }
  return { x: node.x, y: node.y + 22, w: 160, h: radius * 2 + 56 }
}

function statusPhrase(view: EdgeView): string {
  if (view.status === 'invalid' && view.invalidAt) {
    return `ended ${formatDay(Date.parse(view.invalidAt))}`
  }
  if (view.status === 'pending') {
    return `from ${formatDay(Date.parse(view.edge.valid_at))}`
  }
  if (view.invalidAt) return `until ${formatDay(Date.parse(view.invalidAt))}`
  return `since ${formatDay(Date.parse(view.edge.valid_at))}`
}

const STATUS_RANK: Record<FactStatus, number> = { valid: 0, pending: 1, invalid: 2 }

export function FactGraph({
  nodes,
  views,
  selectedEdgeId,
  highlightedEpisodeId,
  questionEdgeIds,
  freshEpisodeId,
  onSelectEdge,
}: FactGraphProps) {
  const placed = useMemo(() => {
    const map = new Map<string, EdgeView[]>()
    for (const view of views) {
      const key = `${view.edge.source_node_uuid}>${view.edge.target_node_uuid}`
      const list = map.get(key)
      if (list) list.push(view)
      else map.set(key, [view])
    }
    const items = views.flatMap((view) => {
      const source = findEntity(view.edge.source_node_uuid)
      const target = findEntity(view.edge.target_node_uuid)
      if (!source || !target) return []
      const key = `${view.edge.source_node_uuid}>${view.edge.target_node_uuid}`
      const group = map.get(key) ?? [view]
      const index = group.findIndex((item) => item.edge.uuid === view.edge.uuid)
      const curve = fanCurve(
        source.x,
        source.y,
        target.x,
        target.y,
        index,
        group.length,
        labelT(index, group.length),
      )
      const width = view.edge.label.length * 7.6 + 18
      return [{ view, curve, box: { x: curve.x, y: curve.y, w: width, h: 22 } }]
    })

    const obstacles = nodes.map(nodeBox)
    for (let pass = 0; pass < 30; pass += 1) {
      let moved = false
      for (let i = 0; i < items.length; i += 1) {
        const box = items[i].box
        for (const obstacle of obstacles) {
          if (!overlaps(box, obstacle, 8)) continue
          const dy = box.y - obstacle.y
          box.y += dy === 0 ? 10 : Math.sign(dy) * 8
          moved = true
        }
        for (let j = i + 1; j < items.length; j += 1) {
          const other = items[j].box
          if (!overlaps(box, other)) continue
          const dx = other.x - box.x
          const dy = other.y - box.y
          const overlapX = (box.w + other.w) / 2 + 6 - Math.abs(dx)
          const overlapY = (box.h + other.h) / 2 + 6 - Math.abs(dy)
          if (overlapX < overlapY) {
            const push = overlapX / 2 + 1
            const sign = dx === 0 ? 1 : Math.sign(dx)
            box.x -= sign * push
            other.x += sign * push
          } else {
            const push = overlapY / 2 + 1
            const sign = dy === 0 ? 1 : Math.sign(dy)
            box.y -= sign * push
            other.y += sign * push
          }
          moved = true
        }
        box.x = Math.min(VIEW_W - box.w / 2 - 4, Math.max(box.w / 2 + 4, box.x))
        box.y = Math.min(VIEW_H - box.h / 2 - 4, Math.max(box.h / 2 + 4, box.y))
      }
      if (!moved) break
    }
    return items
  }, [nodes, views])

  const ledger = [...views].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status])

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-end justify-between gap-3 pb-0">
        <div>
          <CardTitle>Facts in the graph</CardTitle>
          <p className="text-sm text-muted-foreground">
            A solid line is true on the selected date. A grey line is a fact that ended, and the
            row under the picture keeps its end date.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <LegendLine color="#1f6b45" label="Valid" />
          <LegendLine color="#8a8178" label="Ended" dashed />
          <LegendLine color="#9a5b24" label="Not yet" dotted />
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="relative w-full max-w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            role="img"
            aria-label="Halden Goods fact graph"
            className={nodes.length === 0 ? 'h-56 w-full' : 'h-auto w-full max-sm:min-w-[640px]'}
          >
            {placed.map(({ view, curve }) => {
              const selected = view.edge.uuid === selectedEdgeId
              const fromEpisode =
                highlightedEpisodeId !== null && view.edge.episodes.includes(highlightedEpisodeId)
              const color = STATUS_COLOR[view.status]
              return (
                <g key={`line-${view.edge.uuid}`}>
                  {selected || fromEpisode ? (
                    <path
                      d={curve.d}
                      fill="none"
                      stroke={fromEpisode ? '#9d3418' : color}
                      strokeWidth={selected ? 10 : 8}
                      strokeOpacity={0.18}
                      strokeLinecap="round"
                    />
                  ) : null}
                  <path
                    d={curve.d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="16"
                    className="cursor-pointer"
                    onClick={() => onSelectEdge(view.edge.uuid)}
                  >
                    <title>
                      {view.edge.fact}. {statusPhrase(view)}
                    </title>
                  </path>
                  <path
                    d={curve.d}
                    fill="none"
                    stroke={color}
                    strokeWidth={selected ? 3 : 2.15}
                    strokeLinecap="round"
                    strokeDasharray={
                      view.status === 'invalid'
                        ? '7 5'
                        : view.status === 'pending'
                          ? '2 5'
                          : undefined
                    }
                    pointerEvents="none"
                    style={{ transition: 'stroke 0.35s ease, stroke-width 0.35s ease' }}
                  />
                </g>
              )
            })}
            {placed.map(({ view, box }) => {
              const selected = view.edge.uuid === selectedEdgeId
              const inQuestion = questionEdgeIds.includes(view.edge.uuid)
              const fresh = view.edge.episodes[0] === freshEpisodeId
              const color = STATUS_COLOR[view.status]
              return (
                <g
                  key={`label-${view.edge.uuid}`}
                  className={fresh ? 'edge-in cursor-pointer' : 'cursor-pointer'}
                  transform={`translate(${box.x} ${box.y})`}
                  onClick={() => onSelectEdge(view.edge.uuid)}
                >
                  <rect
                    x={-box.w / 2}
                    y={-box.h / 2}
                    width={box.w}
                    height={box.h}
                    rx="8"
                    fill="#fbf6ec"
                    stroke={selected || inQuestion ? '#9d3418' : color}
                    strokeWidth={selected || inQuestion ? 1.6 : 1}
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="#1e1a14"
                    fontSize="12"
                    fontFamily="Figtree, Segoe UI, sans-serif"
                  >
                    {view.edge.label}
                  </text>
                </g>
              )
            })}
            {nodes.map((node) => (
              <NodeGlyph key={node.uuid} node={node} />
            ))}
          </svg>
          {nodes.length === 0 ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-8">
              <p className="max-w-sm text-center font-serif text-2xl leading-snug text-foreground/80">
                Six notes are waiting. Press Play the story.
              </p>
            </div>
          ) : null}
        </div>
        {ledger.length > 0 ? (
          <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {ledger.map((view) => {
              const selected = view.edge.uuid === selectedEdgeId
              return (
                <li key={view.edge.uuid} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectEdge(view.edge.uuid)}
                    className={cn(
                      'flex w-full min-w-0 flex-col items-start gap-0.5 rounded-xl border px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-baseline sm:justify-between sm:gap-3',
                      selected ? 'border-primary/50 bg-primary/8' : 'border-border hover:bg-accent',
                      view.status === 'invalid' && 'text-invalid',
                    )}
                  >
                    <span className="min-w-0 text-sm text-foreground">{view.edge.fact}</span>
                    <span className="shrink-0 text-xs tabular-nums">{statusPhrase(view)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  )
}

function NodeGlyph({ node }: { node: EntityNode }) {
  const hub = hubOf(node)
  const radius = hub ? 46 : 32
  const kind = kindOf(node).toUpperCase()
  return (
    <g className="edge-in">
      <circle cx={node.x} cy={node.y} r={radius} fill="#fbf6ec" stroke="#1e1a14" strokeWidth={hub ? 2 : 1.4} />
      {hub ? (
        <>
          <text
            x={node.x}
            y={node.y - 2}
            textAnchor="middle"
            fill="#1e1a14"
            fontSize="13"
            fontFamily="Fraunces, Georgia, serif"
          >
            Halden
          </text>
          <text
            x={node.x}
            y={node.y + 14}
            textAnchor="middle"
            fill="#1e1a14"
            fontSize="13"
            fontFamily="Fraunces, Georgia, serif"
          >
            Goods
          </text>
        </>
      ) : node.y < 180 ? (
        <>
          <text
            x={node.x}
            y={node.y - radius - 18}
            textAnchor="middle"
            fill="#1e1a14"
            fontSize="14"
            fontFamily="Fraunces, Georgia, serif"
          >
            {node.name}
          </text>
          <text
            x={node.x}
            y={node.y - radius - 6}
            textAnchor="middle"
            fill="#6d6458"
            fontSize="10"
            fontFamily="Figtree, Segoe UI, sans-serif"
            letterSpacing="0.08em"
          >
            {kind}
          </text>
        </>
      ) : (
        <>
          <text
            x={node.x}
            y={node.y + radius + 16}
            textAnchor="middle"
            fill="#1e1a14"
            fontSize="14"
            fontFamily="Fraunces, Georgia, serif"
          >
            {node.name}
          </text>
          <text
            x={node.x}
            y={node.y + radius + 30}
            textAnchor="middle"
            fill="#6d6458"
            fontSize="10"
            fontFamily="Figtree, Segoe UI, sans-serif"
            letterSpacing="0.08em"
          >
            {kind}
          </text>
        </>
      )}
    </g>
  )
}

function LegendLine({
  color,
  label,
  dashed = false,
  dotted = false,
}: {
  color: string
  label: string
  dashed?: boolean
  dotted?: boolean
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="22" height="8" aria-hidden="true">
        <line
          x1="0"
          y1="4"
          x2="22"
          y2="4"
          stroke={color}
          strokeWidth="2.2"
          strokeDasharray={dashed ? '4 3' : dotted ? '1.5 3' : undefined}
        />
      </svg>
      {label}
    </span>
  )
}

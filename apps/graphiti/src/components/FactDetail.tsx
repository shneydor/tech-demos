import { findEntity, findEpisode, type EntityEdge, type Episode } from '@/data/story.ts'
import { formatStamp } from '@/lib/format.ts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.tsx'

interface FactDetailProps {
  edge: EntityEdge | null
  invalidAt: string | null
  expiredAt: string | null
  teacher: Episode | null
  onShowEpisode: (uuid: string) => void
}

export function FactDetail({
  edge,
  invalidAt,
  expiredAt,
  teacher,
  onShowEpisode,
}: FactDetailProps) {
  return (
    <Card id="fact-detail">
      <CardHeader>
        <CardTitle>Fact</CardTitle>
        <p className="text-sm text-muted-foreground">
          Event time is when it was true. System time is when the graph learned it.
        </p>
      </CardHeader>
      <CardContent className="pt-2">
        {edge === null ? (
          <p className="text-sm text-muted-foreground">
            Click a fact on the graph, or a row in the answer.
          </p>
        ) : (
          <FactBody
            edge={edge}
            invalidAt={invalidAt}
            expiredAt={expiredAt}
            teacher={teacher}
            onShowEpisode={onShowEpisode}
          />
        )}
      </CardContent>
    </Card>
  )
}

function FactBody({
  edge,
  invalidAt,
  expiredAt,
  teacher,
  onShowEpisode,
}: {
  edge: EntityEdge
  invalidAt: string | null
  expiredAt: string | null
  teacher: Episode | null
  onShowEpisode: (uuid: string) => void
}) {
  const sourceNode = findEntity(edge.source_node_uuid)
  const targetNode = findEntity(edge.target_node_uuid)
  const sources = edge.episodes
    .map((uuid) => findEpisode(uuid))
    .filter((episode): episode is Episode => episode !== undefined)

  return (
    <div className="flex flex-col gap-3">
      <p className="font-serif text-lg leading-snug">{edge.fact}</p>
      <p className="text-xs tracking-wide text-muted-foreground uppercase">
        {sourceNode?.name ?? 'Unknown'} · {edge.name} · {targetNode?.name ?? 'Unknown'}
      </p>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">valid_at</dt>
          <dd>{formatStamp(edge.valid_at)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">invalid_at</dt>
          <dd>{invalidAt ? formatStamp(invalidAt) : 'Still open'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">created_at</dt>
          <dd>{formatStamp(edge.created_at)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">expired_at</dt>
          <dd>
            {expiredAt ? formatStamp(expiredAt) : 'The graph has not marked an end'}
            {teacher ? ` · read in ${teacher.name}` : ''}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs text-muted-foreground">Source episode</span>
        {sources.map((episode) => (
          <button
            key={episode.uuid}
            type="button"
            onClick={() => onShowEpisode(episode.uuid)}
            className="rounded-full border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {episode.name}
          </button>
        ))}
      </div>
    </div>
  )
}

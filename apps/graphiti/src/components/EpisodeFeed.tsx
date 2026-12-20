import { edges, episodes, type Episode } from '@/data/story.ts'
import { formatDay } from '@/lib/format.ts'
import { cn } from '@/lib/utils.ts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.tsx'

interface EpisodeFeedProps {
  revealed: number
  selectedId: string | null
  onSelect: (uuid: string) => void
}

function addedBy(episode: Episode): number {
  return edges.filter((edge) => edge.episodes[0] === episode.uuid).length
}

function endedBy(episode: Episode): number {
  return edges.filter(
    (edge) => edge.expired_at === episode.created_at && edge.episodes[0] !== episode.uuid,
  ).length
}

export function EpisodeFeed({ revealed, selectedId, onSelect }: EpisodeFeedProps) {
  const visible = episodes.slice(0, revealed)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Episodes</CardTitle>
        <p className="text-sm text-muted-foreground">
          Each note is the source a fact can point back to.
        </p>
      </CardHeader>
      <CardContent className="pt-3">
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">No notes read yet.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {visible.map((episode, index) => {
              const selected = episode.uuid === selectedId
              const added = addedBy(episode)
              const ended = endedBy(episode)
              return (
                <li key={episode.uuid}>
                  <button
                    type="button"
                    onClick={() => onSelect(episode.uuid)}
                    className={cn(
                      'w-full rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selected
                        ? 'border-primary/50 bg-primary/8'
                        : 'border-border bg-background/40 hover:bg-accent',
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-medium">
                        {index + 1}. {episode.name}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatDay(Date.parse(episode.valid_at))}
                      </span>
                    </span>
                    {selected ? (
                      <span className="mt-1 block text-sm leading-snug text-foreground/90">
                        {episode.content}
                      </span>
                    ) : null}
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {added} {added === 1 ? 'fact' : 'facts'} added
                      {ended > 0 ? ` · ${ended} ${ended === 1 ? 'fact' : 'facts'} given an end date` : ''}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

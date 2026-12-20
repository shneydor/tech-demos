import { findEpisode, questions, type Question } from '@/data/story.ts'
import { asOfPhrase, formatDay } from '@/lib/format.ts'
import type { EdgeView } from '@/lib/temporal.ts'
import { cn } from '@/lib/utils.ts'
import { Badge } from '@/components/ui/badge.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.tsx'

interface QueryPanelProps {
  question: Question
  asOf: number
  revealed: number
  valid: EdgeView[]
  invalid: EdgeView[]
  pending: EdgeView[]
  onSelectQuestion: (id: string) => void
  onSelectEdge: (uuid: string) => void
}

function FactRow({
  view,
  onSelectEdge,
}: {
  view: EdgeView
  onSelectEdge: (uuid: string) => void
}) {
  const source = findEpisode(view.edge.episodes[0] ?? '')
  const when =
    view.status === 'invalid' && view.invalidAt
      ? `Ended ${formatDay(Date.parse(view.invalidAt))}`
      : view.status === 'pending'
        ? `From ${formatDay(Date.parse(view.edge.valid_at))}`
        : `Since ${formatDay(Date.parse(view.edge.valid_at))}`
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelectEdge(view.edge.uuid)}
        className="w-full rounded-xl border border-border px-3 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="block text-sm font-medium">{view.edge.fact}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {when}
          {source ? ` · ${source.name}` : ''}
        </span>
      </button>
    </li>
  )
}

export function QueryPanel({
  question,
  asOf,
  revealed,
  valid,
  invalid,
  pending,
  onSelectQuestion,
  onSelectEdge,
}: QueryPanelProps) {
  const phrase = asOfPhrase(asOf)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ask the graph</CardTitle>
        <p className="text-sm text-muted-foreground">
          Answers use the slider date. Invalidated facts stay listed, under filtered out.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 pt-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Preset questions">
          {questions.map((item) => {
            const selected = item.id === question.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectQuestion(item.id)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-left text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background/50 hover:bg-accent',
                )}
              >
                {item.prompt}
              </button>
            )
          })}
        </div>
        <div aria-live="polite" data-testid="query-results">
          <p className="font-serif text-xl leading-tight">{question.prompt}</p>
          <p className="text-sm text-muted-foreground" data-testid="as-of-label">
            {phrase}
          </p>
          {revealed === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No facts yet. Press Play the story and this answer fills in on its own.
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              <section>
                <div className="mb-1.5 flex items-center gap-2">
                  <h3 className="text-xs font-semibold tracking-wide text-valid uppercase">
                    Valid
                  </h3>
                  <Badge variant="valid">{valid.length}</Badge>
                </div>
                {valid.length === 0 ? (
                  <p className="text-sm">
                    {invalid.length > 0
                      ? `No fact is valid ${phrase}. The ended facts stay in the graph and are listed under filtered out.`
                      : `No fact is valid ${phrase}.`}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {valid.map((view) => (
                      <FactRow key={view.edge.uuid} view={view} onSelectEdge={onSelectEdge} />
                    ))}
                  </ul>
                )}
              </section>
              {pending.length > 0 ? (
                <section>
                  <div className="mb-1.5 flex items-center gap-2">
                    <h3 className="text-xs font-semibold tracking-wide text-pending uppercase">
                      Not true yet
                    </h3>
                    <Badge variant="pending">{pending.length}</Badge>
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {pending.map((view) => (
                      <FactRow key={view.edge.uuid} view={view} onSelectEdge={onSelectEdge} />
                    ))}
                  </ul>
                </section>
              ) : null}
              <section>
                <div className="mb-1.5 flex items-center gap-2">
                  <h3 className="text-xs font-semibold tracking-wide text-invalid uppercase">
                    Filtered out
                  </h3>
                  <Badge variant="invalid">{invalid.length}</Badge>
                </div>
                {invalid.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No invalidated fact matches this question {phrase}.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {invalid.map((view) => (
                      <FactRow key={view.edge.uuid} view={view} onSelectEdge={onSelectEdge} />
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

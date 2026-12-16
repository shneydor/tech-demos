import type { Bucket } from '../data/workday.ts'
import {
  BUCKET_LABEL,
  THREADS,
  counts,
  idsIn,
  learnedWhy,
  type Filter,
  type Inbox,
} from '../lib/inbox.ts'
import { Badge } from './Badge.tsx'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'needs', label: 'Needs you' },
  { id: 'worth', label: 'Worth seeing' },
  { id: 'later', label: 'Sorted for later' },
  { id: 'hidden', label: 'Hidden, and why' },
  { id: 'done', label: 'Done' },
]

export function Rail({
  inbox,
  filter,
  onFilter,
  onSelect,
}: {
  inbox: Inbox
  filter: Filter
  onFilter: (filter: Filter) => void
  onSelect: (id: string) => void
}) {
  const tally = counts(inbox)
  const openCount = tally.needs + tally.worth + tally.later
  const sections: { bucket: Bucket; label: string; note?: string }[] =
    filter === 'open'
      ? [
          { bucket: 'needs', label: 'Needs you' },
          { bucket: 'worth', label: 'Worth seeing' },
          { bucket: 'later', label: 'Sorted for later' },
          { bucket: 'done', label: 'Done' },
        ]
      : [
          {
            bucket: filter,
            label: filter === 'hidden' ? 'Hidden, and why' : BUCKET_LABEL[filter],
            note:
              filter === 'hidden'
                ? 'Each one is still here. The line under the title says why it was hidden.'
                : filter === 'done'
                  ? 'Marked on this page only. Nothing was sent anywhere.'
                  : undefined,
          },
        ]

  return (
    <aside className="rail">
      <div className="filters" role="tablist" aria-label="Inbox groups">
        {FILTERS.map((item) => {
          const count =
            item.id === 'open' ? openCount : tally[item.id]
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={filter === item.id ? 'filter on' : 'filter'}
              onClick={() => onFilter(item.id)}
            >
              <span>{item.label}</span>
              <span className="count">{count}</span>
            </button>
          )
        })}
      </div>

      <div className="list" role="listbox" aria-label="Threads">
        {sections.map((section) => {
          const ids = idsIn(inbox, section.bucket)
          if (section.bucket === 'done' && ids.length === 0 && filter === 'open') return null
          return (
            <section key={section.bucket} className={`group ${section.bucket}`}>
              <header className="group-head">
                <h2>{section.label}</h2>
                <span>{ids.length}</span>
              </header>
              {section.note ? <p className="group-note">{section.note}</p> : null}
              {ids.length === 0 ? (
                <p className="empty">
                  {section.bucket === 'done'
                    ? 'Nothing is done yet. Press 1 on a draft and it lands here.'
                    : 'Nothing is in this group.'}
                </p>
              ) : (
                ids.map((id) => {
                  const thread = THREADS.find((item) => item.id === id)!
                  const run = inbox.byId[id]
                  const why =
                    run.bucket === 'hidden' ? (thread.hiddenWhy ?? learnedWhy(inbox, id)) : null
                  const selected = inbox.selectedId === id
                  return (
                    <button
                      key={id}
                      id={`thread-${id}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={selected ? 'row selected' : 'row'}
                      onClick={() => onSelect(id)}
                    >
                      <span className="row-top">
                        <Badge source={thread.source} />
                        <span className="from">{thread.from}</span>
                        <span className="when">{thread.when}</span>
                      </span>
                      <span className="title">{thread.title}</span>
                      <span className={why ? 'preview why-line' : 'preview'}>
                        {why ?? thread.preview}
                      </span>
                      {run.bucket === 'done' ? (
                        <span className="tag">{run.handedTo ? `With ${run.handedTo}` : 'Done'}</span>
                      ) : null}
                    </button>
                  )
                })
              )}
            </section>
          )
        })}
      </div>

      {inbox.learned.length > 0 ? (
        <section className="learned">
          <h2>It learns from you</h2>
          <ul>
            {inbox.learned.map((rule) => (
              <li key={rule.kind}>
                <strong>{rule.kindLabel}</strong>
                <span> goes to {BUCKET_LABEL[rule.bucket]}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </aside>
  )
}

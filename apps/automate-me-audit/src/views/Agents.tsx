import { useState } from 'react'
import type { SharedProps } from '../App'
import { CopyButton, EmptyView, QuadrantTag, SourceTag } from '../components/ui'
import { buildBlueprint, PATTERN_SPECS } from '../lib/blueprint'
import type { Roadmap } from '../lib/roadmap'
import { PATTERNS, type Pattern } from '../lib/types'

const FILES = [
  { id: 'prompt', name: 'prompt.md', note: 'Paste this into your agent. It interviews you first, then writes its own job.' },
  { id: 'good', name: 'good.md', note: '“examples teach it faster than instructions do.” Fill in three.' },
  { id: 'judge', name: 'judge.md', note: 'A second agent that scores the work, so only a 4 or 5 reaches you.' },
  { id: 'lessons', name: 'lessons.md', note: 'Say what went wrong, why, and the rule. The agent reads it on every run.' },
] as const
type FileId = (typeof FILES)[number]['id']

export function Agents({
  updateTask,
  loadExample,
  plan,
  taskId,
}: SharedProps & { plan: Roadmap; taskId: string | undefined }) {
  const [fileId, setFileId] = useState<FileId>('prompt')
  const ordered = [...plan.week, ...plan.month, ...plan.later, ...plan.offPlan]
  const current = ordered.find((item) => item.task.id === taskId) ?? ordered[0]

  const intro = (
    <div className="intro">
      <h1>A job description for each agent</h1>
      <p>
        The carousel’s <code>job.md</code>, <code>good.md</code>, judge and <code>lessons.md</code>,
        filled in from your task. These come from fixed templates, not a model.
      </p>
    </div>
  )

  if (!current) {
    return (
      <>
        {intro}
        <EmptyView title="No agents to describe yet" onExample={loadExample}>
          Add at least one task and its blueprint shows up here.
        </EmptyView>
      </>
    )
  }

  const { task } = current
  const blueprint = buildBlueprint(task)
  const file = FILES.find((item) => item.id === fileId)!
  const open = (id: string) => {
    location.hash = `agents/${id}`
  }

  return (
    <>
      {intro}
      <div className="agents-grid">
        <div className="picker">
          <label className="picker-select">
            <span>Task</span>
            <select value={task.id} onChange={(event) => open(event.target.value)}>
              {ordered.map((item) => (
                <option key={item.task.id} value={item.task.id}>
                  {item.task.name}
                </option>
              ))}
            </select>
          </label>
          <ul className="picker-list">
            {ordered.map((item) => (
              <li key={item.task.id}>
                <a
                  href={`#agents/${item.task.id}`}
                  aria-current={item.task.id === task.id ? 'true' : undefined}
                >
                  <i className={`swatch ${item.quadrant}`} aria-hidden="true" />
                  {item.task.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <article className="blueprint">
          <div className="blueprint-head">
            <h2>
              {task.name} <SourceTag source={task.source} />
            </h2>
            <QuadrantTag quadrant={blueprint.quadrant} />
          </div>
          {blueprint.quadrant === 'human' && (
            <p className="notice human">
              This one stays with you. The agent below only prepares and tidies up around it.
            </p>
          )}
          {blueprint.quadrant === 'ignore' && (
            <p className="notice">
              Probably not worth setting up yet. The blueprint is here for when it takes more time.
            </p>
          )}

          <section className="file" aria-label="job.md">
            <div className="file-head">
              <span className="file-tab">job.md</span>
              <label className="pattern">
                Template
                <select
                  value={blueprint.pattern}
                  onChange={(event) =>
                    updateTask(task.id, (item) => ({
                      ...item,
                      pattern: event.target.value as Pattern,
                    }))
                  }
                >
                  {PATTERNS.map((pattern) => (
                    <option key={pattern} value={pattern}>
                      {PATTERN_SPECS[pattern].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <dl className="job">
              <div>
                <dt>Mission</dt>
                <dd>{blueprint.mission}</dd>
              </div>
              <div>
                <dt>Trigger</dt>
                <dd>{blueprint.trigger}</dd>
              </div>
              <div>
                <dt>Inputs</dt>
                <dd>
                  {blueprint.inputs.join(', ') || (
                    <>
                      Not listed. <a href="#tasks">Add them on Tasks</a>
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt>Tools</dt>
                <dd>
                  {blueprint.tools.join(', ') || (
                    <>
                      Not listed. <a href="#tasks">Add them on Tasks</a>
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt>Steps</dt>
                <dd>
                  <ol>
                    {blueprint.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </dd>
              </div>
              <div>
                <dt>Not allowed</dt>
                <dd>
                  <ul>
                    {blueprint.notAllowed.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div className="checkpoint">
                <dt>Needs your ok</dt>
                <dd>{blueprint.checkpoint}</dd>
              </div>
            </dl>
          </section>

          <section className="file" aria-label="Files to copy">
            <div className="file-head tabs">
              {FILES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="file-tab"
                  aria-pressed={item.id === fileId}
                  onClick={() => setFileId(item.id)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <div className="file-body">
              <div className="copy-row">
                <p>{file.note}</p>
                <CopyButton
                  key={`${task.id}-${fileId}`}
                  primary
                  text={blueprint[fileId]}
                  label={fileId === 'prompt' ? 'Copy agent prompt' : `Copy ${file.name}`}
                />
              </div>
              <pre tabIndex={0} aria-label={file.name}>
                {blueprint[fileId]}
              </pre>
            </div>
          </section>
        </article>
      </div>
    </>
  )
}

import { useRef, useState, type FormEvent } from 'react'
import type { SetToast, SharedProps } from '../App'
import { FileCard, SourceTag } from '../components/ui'
import { EXAMPLE_NAME, newId, TEMPLATES } from '../lib/data'
import { FREQUENCY, round1 } from '../lib/rubric'
import { MAX_HOURS } from '../lib/storage'
import { FREQUENCIES, type Frequency, type Level, type Task, type TaskInput } from '../lib/types'

const LEVELS: Level[] = [1, 2, 3, 4, 5]

type Draft = Omit<TaskInput, 'hoursPerWeek'> & { hours: string }
const BLANK: Draft = {
  name: '',
  hours: '',
  frequency: 'weekly',
  inputs: '',
  tools: '',
  judgment: 3,
  ruleBased: 3,
}

function Scale({
  legend,
  low,
  high,
  name,
  value,
  onChange,
}: {
  legend: string
  low: string
  high: string
  name: string
  value: Level
  onChange: (level: Level) => void
}) {
  return (
    <fieldset className="scale">
      <legend>{legend}</legend>
      <div className="scale-row">
        {LEVELS.map((level) => (
          <label key={level}>
            <input
              type="radio"
              name={name}
              value={level}
              checked={value === level}
              onChange={() => onChange(level)}
              aria-label={`${level} of 5${level === 1 ? `, ${low}` : level === 5 ? `, ${high}` : ''}`}
            />
            <span>{level}</span>
          </label>
        ))}
      </div>
      <div className="scale-ends" aria-hidden="true">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </fieldset>
  )
}

export function Tasks({
  tasks,
  setTasks,
  loadExample,
  setToast,
}: SharedProps & {
  setTasks: (change: (tasks: Task[]) => Task[]) => void
  setToast: SetToast
}) {
  const [draft, setDraft] = useState<Draft>(BLANK)
  const [editing, setEditing] = useState<string | null>(null)
  const [errors, setErrors] = useState<{ name?: string; hours?: string }>({})
  const nameRef = useRef<HTMLInputElement>(null)
  const hoursRef = useRef<HTMLInputElement>(null)

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }))

  const reset = () => {
    setDraft(BLANK)
    setEditing(null)
    setErrors({})
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const hours = Number(draft.hours)
    const found: typeof errors = {}
    if (!draft.name.trim()) found.name = 'Give the task a name.'
    if (!draft.hours.trim() || !(hours > 0 && hours <= MAX_HOURS)) {
      found.hours = `Enter hours between 0.25 and ${MAX_HOURS}.`
    }
    setErrors(found)
    if (found.name) return nameRef.current?.focus()
    if (found.hours) return hoursRef.current?.focus()

    const input: TaskInput = {
      name: draft.name.trim(),
      hoursPerWeek: hours,
      frequency: draft.frequency,
      inputs: draft.inputs.trim(),
      tools: draft.tools.trim(),
      judgment: draft.judgment,
      ruleBased: draft.ruleBased,
    }
    if (editing) {
      setTasks((all) =>
        all.map((task) => (task.id === editing ? { ...task, ...input, source: 'user' } : task)),
      )
    } else {
      setTasks((all) => [...all, { ...input, id: newId(), source: 'user' }])
    }
    reset()
    nameRef.current?.focus()
  }

  const edit = (task: Task) => {
    const { hoursPerWeek, name, frequency, inputs, tools, judgment, ruleBased } = task
    setDraft({ name, frequency, inputs, tools, judgment, ruleBased, hours: String(hoursPerWeek) })
    setEditing(task.id)
    setErrors({})
    nameRef.current?.focus()
    nameRef.current?.scrollIntoView({ block: 'center' })
  }

  const remove = (task: Task) => {
    setToast({ message: `Deleted “${task.name}”.`, undo: tasks })
    setTasks((all) => all.filter((item) => item.id !== task.id))
    if (editing === task.id) reset()
  }

  const clear = () => {
    setToast({ message: `Cleared ${tasks.length} tasks.`, undo: tasks })
    setTasks(() => [])
    reset()
  }

  const total = tasks.reduce((sum, task) => sum + task.hoursPerWeek, 0)
  const hasExamples = tasks.some((task) => task.source === 'example')
  const unusedTemplates = TEMPLATES.filter(
    (template) => !tasks.some((task) => task.name === template.name),
  )

  return (
    <>
      <div className="intro">
        <h1>Which parts of your job should an agent do first?</h1>
        <p>
          “a job is a list of tasks.” Write yours down, and a fixed rubric sorts them into what to
          automate, what to draft with AI, and what stays with you.
        </p>
      </div>

      <div className="tasks-grid">
        <form className="panel" onSubmit={submit} noValidate>
          <h2>{editing ? 'Edit task' : 'Add a task'}</h2>

          <div className="field">
            <label htmlFor="name">Task</label>
            <input
              id="name"
              ref={nameRef}
              value={draft.name}
              onChange={(event) => set('name', event.target.value)}
              placeholder="Weekly report"
              maxLength={80}
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            {errors.name && (
              <p className="error" id="name-error">
                {errors.name}
              </p>
            )}
          </div>

          <div className="field-pair">
            <div className="field">
              <label htmlFor="hours">Hours a week</label>
              <input
                id="hours"
                ref={hoursRef}
                type="number"
                inputMode="decimal"
                min="0.25"
                max={MAX_HOURS}
                step="0.25"
                value={draft.hours}
                onChange={(event) => set('hours', event.target.value)}
                placeholder="1.5"
                aria-invalid={Boolean(errors.hours)}
                aria-describedby={errors.hours ? 'hours-error' : undefined}
              />
              {errors.hours && (
                <p className="error" id="hours-error">
                  {errors.hours}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor="frequency">How often</label>
              <select
                id="frequency"
                value={draft.frequency}
                onChange={(event) => set('frequency', event.target.value as Frequency)}
              >
                {FREQUENCIES.map((frequency) => (
                  <option key={frequency} value={frequency}>
                    {FREQUENCY[frequency].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="inputs">
              Inputs <span className="hint">what you read, separated by commas</span>
            </label>
            <input
              id="inputs"
              value={draft.inputs}
              onChange={(event) => set('inputs', event.target.value)}
              placeholder="Numbers sheet, last week’s report"
              maxLength={300}
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor="tools">
              Tools <span className="hint">separated by commas</span>
            </label>
            <input
              id="tools"
              value={draft.tools}
              onChange={(event) => set('tools', event.target.value)}
              placeholder="Spreadsheet, docs"
              maxLength={300}
              autoComplete="off"
            />
          </div>

          <div className="field-pair">
            <Scale
              legend="Judgment needed"
              low="None"
              high="Only I can"
              name="judgment"
              value={draft.judgment}
              onChange={(level) => set('judgment', level)}
            />
            <Scale
              legend="Follows rules"
              low="Never"
              high="Always"
              name="ruleBased"
              value={draft.ruleBased}
              onChange={(level) => set('ruleBased', level)}
            />
          </div>

          <div className="row">
            <button type="submit" className="btn primary">
              {editing ? 'Save changes' : 'Add task'}
            </button>
            {editing && (
              <button type="button" className="btn" onClick={reset}>
                Cancel
              </button>
            )}
          </div>

          {!editing && unusedTemplates.length > 0 && (
            <div className="quick">
              <h3>Quick add</h3>
              <p className="hint">Starting values only. Edit them to match your week.</p>
              <div className="chips">
                {unusedTemplates.map((template) => (
                  <button
                    key={template.name}
                    type="button"
                    className="chip"
                    onClick={() =>
                      setTasks((all) => [...all, { ...template, id: newId(), source: 'template' }])
                    }
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        <FileCard
          name="my-week.txt"
          actions={
            tasks.length > 0 && (
              <>
                <span className="mono">
                  {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}, {round1(total)} h
                </span>
                <button type="button" className="link" onClick={clear}>
                  Clear all
                </button>
              </>
            )
          }
        >
          {tasks.length === 0 ? (
            <div className="empty-list">
              <h2>Your week is empty</h2>
              <p>
                Add a task, or look around with a made-up {EXAMPLE_NAME}. “one week is enough. most
                people have never seen theirs.”
              </p>
              <button type="button" className="btn primary" onClick={loadExample}>
                Load the example week
              </button>
            </div>
          ) : (
            <>
              {hasExamples && (
                <p className="example-note">
                  <strong>Example data.</strong> An invented {EXAMPLE_NAME}, not anyone’s real
                  calendar.
                </p>
              )}
              <ul className="task-list">
                {tasks.map((task) => (
                  <li key={task.id} className={editing === task.id ? 'is-editing' : undefined}>
                    <span className="mono hours">{task.hoursPerWeek} h</span>
                    <div className="task-main">
                      <p className="task-name">
                        {task.name} <SourceTag source={task.source} />
                      </p>
                      <p className="task-meta">
                        {FREQUENCY[task.frequency].label}. Judgment {task.judgment}/5, rules{' '}
                        {task.ruleBased}/5.
                        {task.tools && ` ${task.tools}.`}
                      </p>
                    </div>
                    <div className="task-actions">
                      <button
                        type="button"
                        className="link"
                        onClick={() => edit(task)}
                        aria-label={`Edit ${task.name}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="link"
                        onClick={() => remove(task)}
                        aria-label={`Delete ${task.name}`}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="list-foot">
                <a className="btn primary" href="#scores">
                  See the scores
                </a>
                <button
                  type="button"
                  className="btn narrow-only"
                  onClick={() => nameRef.current?.focus()}
                >
                  Add a task
                </button>
                {!hasExamples && (
                  <button type="button" className="btn" onClick={loadExample}>
                    Add the example week
                  </button>
                )}
              </div>
            </>
          )}
        </FileCard>
      </div>
    </>
  )
}

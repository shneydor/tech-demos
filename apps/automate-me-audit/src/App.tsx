import { useCallback, useEffect, useMemo, useState } from 'react'
import { EXAMPLE_WEEK, fromExample, SOURCE_URL } from './lib/data'
import { buildRoadmap } from './lib/roadmap'
import { round1 } from './lib/rubric'
import { loadTasks, saveTasks } from './lib/storage'
import type { Task } from './lib/types'
import { Agents } from './views/Agents'
import { Plan } from './views/Plan'
import { QuadrantMap } from './views/QuadrantMap'
import { Scores } from './views/Scores'
import { Tasks } from './views/Tasks'

const VIEWS = [
  { id: 'tasks', label: 'Tasks' },
  { id: 'scores', label: 'Scores' },
  { id: 'map', label: 'Map' },
  { id: 'agents', label: 'Agents' },
  { id: 'plan', label: 'Plan' },
] as const
type View = (typeof VIEWS)[number]['id']

/** `#agents/<task id>` opens one blueprint. */
function readHash(): { view: View; taskId?: string } {
  const [name, taskId] = location.hash.slice(1).split('/')
  const view = VIEWS.find((item) => item.id === name)?.id ?? 'tasks'
  return taskId ? { view, taskId } : { view }
}

type Toast = { message: string; undo?: Task[] }

export function App() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks)
  const [route, setRoute] = useState(readHash)
  const [toast, setToast] = useState<Toast | null>(null)
  const [saved, setSaved] = useState(true)

  useEffect(() => setSaved(saveTasks(tasks)), [tasks])

  useEffect(() => {
    const onHash = () => {
      setRoute((previous) => {
        const next = readHash()
        if (next.view !== previous.view) window.scrollTo(0, 0)
        return next
      })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const plan = useMemo(() => buildRoadmap(tasks), [tasks])

  const updateTask = useCallback((id: string, change: (task: Task) => Task) => {
    setTasks((all) => all.map((task) => (task.id === id ? change(task) : task)))
  }, [])

  const loadExample = useCallback(() => {
    setTasks((all) => {
      const names = new Set(all.map((task) => task.name))
      return [
        ...all,
        ...EXAMPLE_WEEK.filter((task) => !names.has(task.name)).map(fromExample),
      ]
    })
  }, [])

  const shared = { tasks, updateTask, loadExample }

  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <a className="brand" href="#tasks">
            <span className="mark" aria-hidden="true">
              <i className="swatch assist" />
              <i className="swatch automate" />
              <i className="swatch human" />
              <i className="swatch ignore" />
            </span>
            Automate-Me Audit
          </a>
          <nav aria-label="Audit steps">
            {VIEWS.map((view) => (
              <a
                key={view.id}
                href={`#${view.id}`}
                aria-current={route.view === view.id ? 'page' : undefined}
              >
                {view.label}
              </a>
            ))}
          </nav>
          {tasks.length > 0 && (
            <p className="tally">
              <strong>{round1(plan.reclaimable)} h</strong>{' '}
              <span className="wide-only">of {round1(plan.totalHours)} h</span> back{' '}
              <span className="est">estimate</span>
            </p>
          )}
        </div>
      </header>

      <main className="wrap">
        {!saved && (
          <p className="notice" role="status">
            This browser is blocking storage, so your tasks will be gone after a reload. Export the
            plan to keep it.
          </p>
        )}
        {route.view === 'tasks' && (
          <Tasks {...shared} setTasks={setTasks} setToast={setToast} />
        )}
        {route.view === 'scores' && <Scores {...shared} />}
        {route.view === 'map' && <QuadrantMap {...shared} setToast={setToast} />}
        {route.view === 'agents' && <Agents {...shared} plan={plan} taskId={route.taskId} />}
        {route.view === 'plan' && <Plan {...shared} plan={plan} />}
      </main>

      <footer className="wrap foot">
        <p>
          Method from Greg Isenberg’s post,{' '}
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">
            “how to automate your own job with ai agents before your company does”
          </a>
          . Unofficial demo, not affiliated with him. The rubric, thresholds and templates are this
          demo’s own.
        </p>
        <p>No model is called. Your tasks stay in this browser.</p>
      </footer>

      <div className="toast-area" role="status">
        {toast && (
          <div className="toast">
            <span>{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  setTasks(toast.undo!)
                  setToast(null)
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
}

export type SetToast = (toast: Toast) => void
export type SharedProps = {
  tasks: Task[]
  updateTask: (id: string, change: (task: Task) => Task) => void
  loadExample: () => void
}

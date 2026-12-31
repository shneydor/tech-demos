import { useEffect, useRef } from "react";
import { LESSONS, SOURCE } from "../lib/lessons";
import { Drills } from "./Drills";

interface Props {
  /** A lesson to jump to, or "top" for the drills. */
  target: number | "top";
  onClose: () => void;
}

export function LessonsDrawer({ target, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!el.open) el.showModal();
    if (target !== "top") {
      const item = el.querySelector<HTMLElement>(`#lesson-${target}`);
      item?.scrollIntoView({ block: "center" });
      item?.focus({ preventScroll: true });
    }
  }, [target]);

  return (
    <dialog
      ref={dialog}
      className="drawer"
      aria-labelledby="drawer-heading"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div className="drawer-body">
        <header>
          <h2 id="drawer-heading">Lessons and drills</h2>
          <button type="button" className="plain-button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </header>
        <Drills />
        <h2>The 10 lessons</h2>
        <p className="muted">
          Summarized from{" "}
          <a href={SOURCE.url} target="_blank" rel="noreferrer">
            {SOURCE.author}'s article
          </a>
          . Study figures are as he reports them; this demo did not check them again.
        </p>
        <ol className="lessons">
          {LESSONS.map((lesson) => (
            <li key={lesson.n} id={`lesson-${lesson.n}`} tabIndex={-1} data-target={lesson.n === target || undefined}>
              <span className="lesson-number" aria-hidden="true">
                {lesson.n}
              </span>
              <div>
                <h3>{lesson.title}</h3>
                <p className="lesson-credit">
                  {lesson.credit}
                  <span data-kind={lesson.kind}>{lesson.kind}</span>
                </p>
                <p>{lesson.summary}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </dialog>
  );
}

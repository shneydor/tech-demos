import { QUESTIONS, answeredCount, type Answers, type QuestionId } from '../lib/spec.ts'

type Props = {
  answers: Answers
  spec: string
  onAnswer: (id: QuestionId, value: string) => void
}

export function Interview({ answers, spec, onAnswer }: Props) {
  return (
    <section className="panel">
      <div className="panel-head">
        <p className="kicker">Stage 1 · Day 1 Executive Alignment</p>
        <h2>Interview the CTO sponsor, then sign the Agentic Charter</h2>
        <p>
          Five concrete choices. Each answer rewrites the live <code>SPEC.md</code>. Open questions
          stay marked until Mara Chen’s stand-in decides.
        </p>
      </div>
      <p className="progress-line">
        {answeredCount(answers)} of {QUESTIONS.length} answered
      </p>
      <div className="interview">
        <div className="questions">
          {QUESTIONS.map((question) => (
            <fieldset key={question.id}>
              <legend>{question.prompt}</legend>
              <p className="why">{question.why}</p>
              <div className="choices">
                {question.choices.map((choice) => {
                  const selected = answers[question.id] === choice.id
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      className={selected ? 'choice is-on' : 'choice'}
                      onClick={() => onAnswer(question.id, choice.id)}
                    >
                      {choice.label}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>
        <aside className="spec-preview">
          <p className="kicker">Live Agentic Charter · SPEC.md</p>
          <pre>{spec}</pre>
        </aside>
      </div>
    </section>
  )
}

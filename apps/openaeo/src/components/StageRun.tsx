import { useState } from 'react'

const CLAUDE = `/plugin marketplace add wespreadjam/openaeo
/plugin install openaeo@jam`

const TERMINAL = `claude plugin marketplace add wespreadjam/openaeo
claude plugin install openaeo@jam`

const OTHER = `git clone https://github.com/wespreadjam/openaeo`

const TEST = `python3 -I skills/openaeo/scripts/tests/test_scripts.py`

const FILES = [
  ['aeo/brand.json', 'Brand, domain, competitors, market'],
  ['aeo/prompts.md', 'Buyer questions, tagged'],
  ['aeo/paste-pack.md', 'Questions ready to paste into the other engines'],
  ['aeo/answers/<engine>/<id>.md', 'One answer per file'],
  ['aeo/results.json', 'Scores, so the next run can compare'],
  ['aeo/report.md', 'The report and the ranked fix list'],
  ['aeo/fixes/', 'Drafted pages, emails, and edits, if you ask'],
]

const STEPS: { id: string; label: string; played: boolean }[] = [
  { id: '0', label: 'Product and buyers', played: true },
  { id: '1', label: 'Buyer questions', played: true },
  { id: '2', label: 'Collect answers', played: true },
  { id: '3', label: 'Score mentions, citations, recommendations', played: true },
  { id: '4', label: 'Branded accuracy check', played: false },
  { id: '5', label: 'Why competitors win', played: false },
  { id: '6', label: 'Site checks', played: false },
  { id: '7', label: 'Coding agents, only if devtool is true', played: false },
  { id: '8', label: 'Report and ranked fixes', played: true },
  { id: '9', label: 'Draft the fixes you choose', played: false },
  { id: '10', label: 'Measure AI referrals', played: false },
  { id: '11', label: 'Rerun the same questions later', played: false },
]

export function StageRun() {
  return (
    <div className="stack">
      <p className="prose">
        The README says the skill needs no API keys. It asks Claude from a clean folder when it
        can, and it writes a paste pack for ChatGPT, Gemini, Perplexity, Google AI Mode, and
        Copilot. The helper scripts use Python 3 and the standard library.
      </p>
      <div className="run-grid">
        <CopyBlock title="Claude Code" code={CLAUDE} note='Then ask: “run an OpenAEO audit for example.com”. Or type /openaeo:openaeo.' />
        <CopyBlock title="Terminal" code={TERMINAL} note="Same plugin, from the claude command." />
        <CopyBlock
          title="Any other agent"
          code={OTHER}
          note="Point the agent at skills/openaeo/SKILL.md and ask it to follow that file."
        />
      </div>
      <CopyBlock title="The script tests" code={TEST} note="Run from the cloned repo. Python 3 only." />
      <section>
        <h3>What the skill writes</h3>
        <ul className="file-list">
          {FILES.map(([path, blurb]) => (
            <li key={path}>
              <code>{path}</code>
              <span>{blurb}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Steps in the skill</h3>
        <p className="prose">
          This page plays the steps marked here. The branded answers illustrate a wrong claim,
          which is the kind of thing Step 4 records, and they still do not enter the score.
          Nothing on this page is a live site check or a coding-agent install test.
        </p>
        <ol className="step-list">
          {STEPS.map((step) => (
            <li key={step.id} className={step.played ? 'played' : ''}>
              <span>Step {step.id}</span>
              <span>{step.label}</span>
              <span>{step.played ? 'On this page' : 'In the full skill'}</span>
            </li>
          ))}
        </ol>
      </section>
      <aside className="jam-note">
        <h3>From Jam’s audits, not from this page</h3>
        <p>
          Step 5 starts with YouTube and Reddit. In Jam’s audits of 27 Nov 2026, YouTube was
          cited in 74 of 267 answers and Reddit in 62 of 267. Those counts are in{' '}
          <code>references/jam-data.md</code>. They are not Quillkeep’s or Sable Relay’s.
        </p>
        <p>
          The real <code>aeo/report.md</code> ends with one short note, labeled as an ad, headed
          “From the makers of this skill.” This walkthrough leaves that note out.
        </p>
      </aside>
    </div>
  )
}

function CopyBlock({ title, code, note }: { title: string; code: string; note: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <section className="copy-block">
      <div className="copy-head">
        <h3>{title}</h3>
        <button
          type="button"
          onClick={() => {
            const write = navigator.clipboard?.writeText(code)
            if (!write) return
            void write.then(
              () => {
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1600)
              },
              () => setCopied(false),
            )
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
      <p className="note">{note}</p>
    </section>
  )
}

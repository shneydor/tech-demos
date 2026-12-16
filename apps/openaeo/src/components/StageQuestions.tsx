import type { BuiltAudit } from '../lib/audit.ts'

const MIX = [
  ['best', 'Category name, and the same job in a buyer’s words'],
  ['persona', 'A person, a size, a budget, a country, or a use case'],
  ['alternatives', 'Alternatives to a competitor. That competitor is not a recommendation.'],
  ['vs', 'Competitor against competitor'],
  ['price', 'Price or value. Close to a purchase, so it weighs more in the fix list.'],
  ['howto', 'A problem where the product is one possible answer'],
]

export function StageQuestions({ audit }: { audit: BuiltAudit }) {
  const rows = audit.scored.prompts
  const discovery = rows.filter((row) => row.type !== 'branded')
  const branded = rows.filter((row) => row.type === 'branded')
  const category = discovery.filter((row) => row.words === 'category').length
  const buyer = discovery.filter((row) => row.words === 'buyer').length

  return (
    <div className="stack">
      <p className="prose">
        Step 1 writes <code>aeo/prompts.md</code>. The real skill aims for 20 to 25 discovery
        prompts that never name the brand, plus 5 branded prompts kept out of the score. This
        walkthrough uses {discovery.length} discovery prompts and {branded.length} branded ones.
        The short set still has every type, and at least two prompts in category words (
        {category} category, {buyer} buyer).
      </p>
      <p className="prose">
        The skill looks for buyer wording in sales notes, then in forum threads, review sites,
        and competitor comparison pages. These questions were written for the demo to match that
        mix. They were not collected from a live search.
      </p>
      <ul className="mix">
        {MIX.map(([type, blurb]) => (
          <li key={type}>
            <code>{type}</code>
            <span>{blurb}</span>
          </li>
        ))}
      </ul>
      <div className="table-wrap">
        <table className="grid">
          <caption>Discovery prompts. These are the ones that enter the score.</caption>
          <thead>
            <tr>
              <th>Id</th>
              <th>Prompt</th>
              <th>Type</th>
              <th>Words</th>
            </tr>
          </thead>
          <tbody>
            {discovery.map((row) => (
              <tr key={row.id}>
                <td data-label="Id">{row.id}</td>
                <td data-label="Prompt">{row.prompt}</td>
                <td data-label="Type">{row.type}</td>
                <td data-label="Words">{row.words}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-wrap branded-wrap">
        <table className="grid">
          <caption>Branded prompts. Diagnostics for Step 4. Kept out of every rate below.</caption>
          <thead>
            <tr>
              <th>Id</th>
              <th>Prompt</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {branded.map((row) => (
              <tr key={row.id}>
                <td data-label="Id">{row.id}</td>
                <td data-label="Prompt">{row.prompt}</td>
                <td data-label="Type">{row.type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">
        <code>words</code> is the column the scoring script splits on. Category prompts use the
        category’s name. Buyer prompts are how someone with the problem asks. The skill’s worked
        example tags “alternatives to a competitor” as buyer words.
      </p>
    </div>
  )
}

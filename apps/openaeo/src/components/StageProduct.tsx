import type { BuiltAudit } from '../lib/audit.ts'

export function StageProduct({ audit }: { audit: BuiltAudit }) {
  const product = audit.product
  const brandJson = {
    brand: product.brand,
    aliases: product.aliases,
    domain: product.domain,
    sells: product.sells,
    description: product.description,
    buyers: product.buyers,
    market: product.market,
    devtool: product.devtool,
    audiences: product.audiences,
    not_confused_with: product.notConfusedWith,
    competitors: product.competitors,
  }

  return (
    <div className="stack">
      <p className="prose">
        Step 0 fills <code>aeo/brand.json</code>. The skill reads the site for anything you did
        not type, lists 3 to 6 competitors, and writes its assumptions at the top of the report.
        Both products here are invented. <code>devtool</code> is false, so the real skill would
        skip the coding-agent check in Step 7.
      </p>
      <dl className="facts">
        <div>
          <dt>Brand</dt>
          <dd>{product.brand}</dd>
        </div>
        <div>
          <dt>Domain</dt>
          <dd>{product.domain}</dd>
        </div>
        <div>
          <dt>Sells</dt>
          <dd>{product.sells}</dd>
        </div>
        <div>
          <dt>Buyers</dt>
          <dd>{product.buyers}</dd>
        </div>
        <div>
          <dt>Market</dt>
          <dd>{product.market}</dd>
        </div>
        <div>
          <dt>Devtool</dt>
          <dd>{product.devtool ? 'true' : 'false'}</dd>
        </div>
      </dl>
      <p className="prose">{product.description}</p>
      <section>
        <h3>Audiences</h3>
        <ul className="cards">
          {product.audiences.map((audience) => (
            <li key={audience.title}>
              <strong>{audience.title}</strong>
              <span>{audience.blurb}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Competitors the score tracks</h3>
        <ul className="cards">
          {Object.entries(product.competitors).map(([name, competitor]) => (
            <li key={name}>
              <strong>{name}</strong>
              <span>{competitor.domain}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Same name, different product</h3>
        <p className="prose">
          The scorer skips a mention of {product.brand} when the sentence also contains one of
          these terms. A name in a URL, or a domain in parentheses, is a citation, not a mention.
        </p>
        <ul className="cards">
          {product.notConfusedWith.map((entry) => (
            <li key={entry.name}>
              <strong>{entry.name}</strong>
              <span>
                {entry.domain}. Terms: {entry.terms.join(', ')}.
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Facts the accuracy check treats as truth</h3>
        <p className="prose">
          Step 4 compares claims in the answers with the brand’s own pages. These rows are the
          fictional pages for that check. Branded prompts use them and stay out of the score.
        </p>
        <ul className="cards">
          {product.truths.map((truth) => (
            <li key={truth.label}>
              <strong>{truth.label}</strong>
              <span>
                {truth.value}. Page: {truth.page}.
              </span>
            </li>
          ))}
        </ul>
      </section>
      <details className="json">
        <summary>aeo/brand.json for this walkthrough</summary>
        <pre>
          <code>{JSON.stringify(brandJson, null, 2)}</code>
        </pre>
      </details>
    </div>
  )
}

import { marked } from "marked";
import { hookById, hookLab, type HookId } from "../lib/data";
import { isBest, METRICS, rankByMetric, type Metric } from "../lib/ranking";

// The source is a string committed in this repo, so it is safe to inject.
const answerHtml = marked.parse(hookLab.video_analysis.answer_verbatim, { async: false });

const BASIS: Metric[] = ["hook_score", "overall_score", "viral_potential"];
const labelOf = (metric: Metric) => METRICS.find((m) => m.key === metric)!.label;

export function Verdict() {
  const { virality_predictor: predictor, video_analysis: analysis } = hookLab.winner;
  const upper = (id: HookId) => id.toUpperCase();
  const lastPlaces = BASIS.filter(
    (metric) => rankByMetric(hookLab.hooks, metric).find((r) => r.id === analysis.winner)!.rank === 3,
  );

  return (
    <section className="wrap verdict" id="verdict" aria-labelledby="verdict-title">
      <div className="section-intro">
        <h2 id="verdict-title">
          <span>The scores say C.</span> <span>The written review says B.</span>
        </h2>
        <p>
          Both answers come from Higgsfield tools looking at the same three videos. There is no
          overall winner on this page, because nothing here can settle it.
        </p>
      </div>

      <div className="split">
        <article className="half predictor">
          <h3>Virality Predictor</h3>
          <p className="pick">{upper(predictor.winner)}</p>
          <p className="pick-text">{hookById(predictor.winner).text}</p>
          <ul>
            {BASIS.map((metric) => {
              const [first, ...rest] = rankByMetric(hookLab.hooks, metric);
              return (
                <li key={metric}>
                  <b>
                    {labelOf(metric)} {first.value}
                  </b>
                  , against {rest.map((r) => `${r.value} for ${upper(r.id)}`).join(" and ")}
                </li>
              );
            })}
          </ul>
          <p className="fine">{predictor.reasoning}</p>
        </article>

        <article className="half analysis">
          <h3>Video analysis</h3>
          <p className="pick">{upper(analysis.winner)}</p>
          <p className="pick-text">{hookById(analysis.winner).text}</p>
          <blockquote>{analysis.reasoning_verbatim}</blockquote>
          <p className="fine">
            Clips 1, 2 and 3 are hooks A, B and C. Its runner-up is {upper(analysis.runner_up)}. It
            gave a written opinion and no scores.
          </p>
        </article>
      </div>

      <details className="answer">
        <summary>Read the full video analysis answer</summary>
        <div className="answer-body">
          <h4>What it was asked</h4>
          <p>{hookLab.video_analysis.question}</p>
          <h4>What it answered, word for word</h4>
          <div className="verbatim" dangerouslySetInnerHTML={{ __html: answerHtml }} />
        </div>
      </details>

      <div className="compare">
        <table>
          <caption>Both judges on one table</caption>
          <thead>
            <tr>
              <th scope="col">Measure</th>
              {hookLab.hooks.map((hook) => (
                <th key={hook.id} scope="col">
                  {upper(hook.id)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRICS.map(({ key, label }) => {
              const ranked = rankByMetric(hookLab.hooks, key);
              return (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  {hookLab.hooks.map((hook) => (
                    <td key={hook.id} className={isBest(ranked, hook.id) ? "best predictor" : ""}>
                      {hook.virality_predictor.scores[key]}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <th scope="row">Video analysis</th>
              {hookLab.hooks.map((hook) => (
                <td key={hook.id} className={hook.id === analysis.winner ? "best analysis" : ""}>
                  {hook.id === analysis.winner
                    ? "Pick"
                    : hook.id === analysis.runner_up
                      ? "Runner-up"
                      : "Not placed"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="reading">
          <h3>How far apart they are</h3>
          {lastPlaces.length === BASIS.length && (
            <p>
              Video analysis picked {upper(analysis.winner)}, which the Virality Predictor ranks last
              of the three on hook, overall and viral potential. Both tools place{" "}
              {upper(predictor.winner)} first or second.
            </p>
          )}
          <p className="disclaimer">
            Higgsfield's disclaimer: <q>{hookById("a").virality_predictor.disclaimer}</q>
          </p>
        </div>
      </div>
    </section>
  );
}

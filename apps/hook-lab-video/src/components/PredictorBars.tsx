import { hookLab, type Hook } from "../lib/data";
import { METRICS, rankByMetric, rankByRegion, type Ranked } from "../lib/ranking";

const PLACES = ["1st", "2nd", "3rd"];

function place(ranked: Ranked[], hook: Hook) {
  return ranked.find((entry) => entry.id === hook.id)!.rank;
}

export function ScoreRows({ hook }: { hook: Hook }) {
  return (
    <section>
      <div className="panel-head">
        <h4>Virality Predictor scores</h4>
        <span>Rank of 3</span>
      </div>
      <dl className="bars">
        {METRICS.map(({ key, label }) => {
          const value = hook.virality_predictor.scores[key];
          const position = place(rankByMetric(hookLab.hooks, key), hook);
          return (
            <div key={key} className={key === "overall_score" ? "bar overall" : "bar"}>
              <dt>{label}</dt>
              <dd className="value">{value}</dd>
              <dd className={position === 1 ? "place first" : "place"}>{PLACES[position - 1]}</dd>
              <dd className="track" aria-hidden="true">
                <i style={{ width: `${value}%` }} />
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export function RegionBars({ hook }: { hook: Hook }) {
  return (
    <section>
      <div className="panel-head">
        <h4>Predicted brain regions</h4>
        <span>Rank of 3</span>
      </div>
      <dl className="bars">
        {hook.virality_predictor.regions.map((region) => {
          const position = place(rankByRegion(hookLab.hooks, region.title), hook);
          return (
            <div key={region.title} className={region.lower_better ? "bar lower" : "bar"}>
              <dt>
                {region.title}
                {region.lower_better && <em>lower is better</em>}
              </dt>
              <dd className="value">{region.mean_score.toFixed(3)}</dd>
              <dd className={position === 1 ? "place first" : "place"}>{PLACES[position - 1]}</dd>
              <dd className="track" aria-hidden="true">
                <i style={{ width: `${region.mean_score * 100}%` }} />
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

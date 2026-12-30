import { hookLab } from "../lib/data";

export function Hero() {
  const { virality_predictor, video_analysis } = hookLab.winner;
  return (
    <header className="wrap hero">
      <p className="brand">Hook Lab Video</p>
      <h1>
        3 hooks, 2&nbsp;AI&nbsp;judges,{" "}
        <span className="split-line">
          <span>1 split</span> <span>verdict</span>
        </span>
      </h1>
      <div className="hero-side">
        <h2>The post idea</h2>
        <p className="idea">{hookLab.post_idea}</p>
        <ul className="calls">
          <li className="call predictor">
            <b>{virality_predictor.winner.toUpperCase()}</b>
            <span>scores highest in the Virality Predictor</span>
          </li>
          <li className="call analysis">
            <b>{video_analysis.winner.toUpperCase()}</b>
            <span>is the pick of video analysis</span>
          </li>
        </ul>
      </div>
    </header>
  );
}

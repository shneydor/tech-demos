import { hookLab } from "../lib/data";

const STEPS = [
  {
    title: "Write three hooks",
    body: "One post idea, filled into three of William Salim's templates: 326, 92 and 300.",
  },
  {
    title: "Generate a clip for each",
    body: "MAGI-2 on Higgsfield, 5 s, 1080x1920, no native audio.",
  },
  {
    title: "Read each hook aloud",
    body: "Seed Audio 1.5. The voice is synthetic and is not Nir's.",
  },
  {
    title: "Compose the video",
    body: "ffmpeg adds the voiceover, a dark top gradient and the hook text. The files here were rebuilt from the same clips and voiceovers, so font and compression may differ slightly from the files that were scored.",
  },
  {
    title: "Score each video",
    body: "Virality Predictor, once per video.",
  },
  {
    title: "Ask for a comparison",
    body: "The three clips were joined in the order A, B, C, and video analysis was asked which hook holds attention best.",
  },
];

export function HowItWasMade() {
  const { credits, issues } = hookLab;
  return (
    <section className="wrap made" id="made" aria-labelledby="made-title">
      <h2 id="made-title">How it was made</h2>
      <div className="made-grid">
        <ol className="steps">
          {STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>

        <div>
          <table className="credits">
            <caption>
              <b>{credits.used}</b> Higgsfield credits used
            </caption>
            <tbody>
              {credits.breakdown.map((row) => (
                <tr key={row.item}>
                  <th scope="row">
                    {row.item}
                    {row.note && <small>{row.note}</small>}
                  </th>
                  <td>{row.credits}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Balance before and after</th>
                <td>
                  {credits.before} to {credits.after}
                </td>
              </tr>
            </tfoot>
          </table>

          <h3>Issues along the way</h3>
          <ul className="issues">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

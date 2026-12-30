import { Drawing } from "./Drawing";

const BASE = "https://mattwood.blog/the-seat/v1/";

const ROWS: { name: string; page: string; essay: string; here: string }[] = [
  { name: "Intent", page: "information/", essay: "A thread is a line of thought that lasts. Conversations add to it.", here: "What you say joins a thread or starts one. The quiet line under each reply says why." },
  { name: "Knowledge", page: "knowledge/", essay: "Plain text, shared by every agent, kept by a librarian.", here: "Every thread is a text note. Correct one by hand and the next answer uses it." },
  { name: "Agents", page: "agents/", essay: "One voice in front, many agents behind it. They report by finishing.", here: "Four workers run scripts on timers, with a Coordinator, a Librarian, and a Watchdog." },
  { name: "Attention", page: "information/", essay: "Four thresholds, from worth keeping to worth interrupting me.", here: "Each item has a score and says why it is there. Most events stop before they reach you." },
  { name: "Voice", page: "screens/", essay: "Voice is the main way in. The aim is no typing at all.", here: "Hold the button or Space. Typing and samples are there for browsers without speech." },
  { name: "Near and far", page: "screens/", essay: "The near view is what is in hand. The far view is the bigger picture.", here: "This page is the near view. The far view is a second window for a big screen." },
  { name: "The spoken yes", page: "prompts/", essay: "Before any change, the voice says what will happen and asks “OK?”", here: "A job starts only after your yes, and an agent stops before it sends, spends, or ships." },
  { name: "Where were we?", page: "", essay: "The one question that decides whether this works.", here: "The answer is read from the notes, and it links to the ones it used." },
];

export function EssayMap() {
  return (
    <div className="essay">
      <Drawing className="room" />
      <h1>How this maps to the essay</h1>
      <p className="lede">
        In <a href="https://mattwood.blog/the-seat/">The Seat</a>, Matt Wood describes a computer that manages intent, knowledge, agents, and attention, where a conventional one manages
        processes, files, windows, and devices.
      </p>
      <dl className="map">
        <div className="map-head" aria-hidden="true">
          <span />
          <span>In the essay</span>
          <span>In this demo</span>
        </div>
        {ROWS.map((r) => (
          <div key={r.name}>
            <dt>
              <a href={BASE + r.page}>{r.name}</a>
            </dt>
            <dd>{r.essay}</dd>
            <dd>{r.here}</dd>
          </div>
        ))}
      </dl>
      <h2>What is different here</h2>
      <ul>
        <li>No model runs. A few requests have written example results. Any other request gets a stand-in, labeled as one.</li>
        <li>The Researcher, Writer, Builder, and Scheduler are names for this demo. The essay calls them workers.</li>
        <li>The essay's button is a tap to start and stop. Here you can also hold it.</li>
        <li>Both windows must be in one browser on one machine. To use a TV, connect it as a second display and drag the far view over.</li>
        <li>The agents send nothing anywhere. Your browser's own speech service may process your voice online.</li>
      </ul>
    </div>
  );
}

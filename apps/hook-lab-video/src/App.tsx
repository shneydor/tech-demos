import { useState } from "react";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { HookColumn } from "./components/HookColumn";
import { HowItWasMade } from "./components/HowItWasMade";
import { Verdict } from "./components/Verdict";
import { hookLab, type HookId } from "./lib/data";

export function App() {
  const [playing, setPlaying] = useState<HookId | null>(null);

  return (
    <>
      <Hero />
      <main>
        <section className="wrap race" id="hooks" aria-labelledby="hooks-title">
          <div className="section-intro">
            <h2 id="hooks-title">Watch the three hooks</h2>
            <p>
              The blue panel under each video is what Higgsfield's Virality Predictor returned for
              it. Press play and the marker follows the video. Tap the line to jump.
            </p>
          </div>
          <div className="columns">
            {hookLab.hooks.map((hook) => (
              <HookColumn
                key={hook.id}
                hook={hook}
                othersPlaying={playing !== null && playing !== hook.id}
                onPlay={() => setPlaying(hook.id)}
              />
            ))}
          </div>
        </section>
        <Verdict />
        <HowItWasMade />
      </main>
      <Footer />
    </>
  );
}

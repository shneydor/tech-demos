import { useEffect, useReducer, useState } from "react";
import { ConfessionsRound } from "./components/confessions";
import { GameProvider } from "./components/context";
import { Finale } from "./components/finale";
import { MissionsRound } from "./components/missions";
import { QuizRound } from "./components/quiz";
import { Hub, Setup } from "./components/setup";
import { LightOrgan, Playlist, TopBar } from "./components/shell";
import { TriviaRound } from "./components/trivia";
import { WhoRound } from "./components/who";
import { breakdown, loadState, reducer, saveState } from "./game";

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [playlist, setPlaylist] = useState(false);
  const scores = breakdown(state);

  useEffect(() => {
    saveState(state);
  }, [state]);

  return (
    <GameProvider value={{ state, dispatch, scores }}>
      <LightOrgan on={state.lights} />
      <div className="shell">
        <TopBar onPlaylist={() => setPlaylist(true)} />
        <main className="main" data-screen={state.screen}>
          {state.screen === "setup" && <Setup />}
          {state.screen === "hub" && <Hub />}
          {state.screen === "quiz" && <QuizRound />}
          {state.screen === "trivia" && <TriviaRound />}
          {state.screen === "missions" && <MissionsRound />}
          {state.screen === "who" && <WhoRound />}
          {state.screen === "confessions" && <ConfessionsRound />}
          {state.screen === "finale" && <Finale />}
        </main>
      </div>
      {playlist && <Playlist onClose={() => setPlaylist(false)} />}
    </GameProvider>
  );
}

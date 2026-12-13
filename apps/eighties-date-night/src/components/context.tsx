import { createContext, useContext } from "react";
import type { Dispatch } from "react";
import type { Action, Breakdown, GameState } from "../game";

export type GameApi = {
  state: GameState;
  dispatch: Dispatch<Action>;
  scores: Breakdown;
};

const GameContext = createContext<GameApi | null>(null);

export const GameProvider = GameContext.Provider;

export function useGame(): GameApi {
  const value = useContext(GameContext);
  if (!value) throw new Error("missing game");
  return value;
}

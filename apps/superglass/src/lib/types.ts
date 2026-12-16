export interface DemoNode {
  id: string;
  label: string;
  layerId: string;
  concept?: string;
}

export interface DemoEdge {
  id: string;
  label: string;
  source: { nodeId: string };
  target: { nodeId: string };
}

export interface DemoLayer {
  id: string;
  name: string;
}

export interface DemoStep {
  title?: string;
  say?: string;
}

export interface DemoScenario {
  id: string;
  name: string;
  steps?: DemoStep[];
}

export interface DemoDoc {
  name: string;
  layers: DemoLayer[];
  nodes: Record<string, DemoNode>;
  edges: Record<string, DemoEdge>;
  views: { id: string; name: string }[];
  factory?: {
    scenarios?: DemoScenario[];
  };
}

export interface DocStore {
  doc: DemoDoc;
  setDocument: (doc: DemoDoc) => void;
}

export interface UiStore {
  viewMode: "2d" | "3d";
  presenting: boolean;
  factoryView: string;
  scenarioId: string | null;
  setViewMode: (mode: "2d" | "3d") => void;
  setFactoryView: (view: string) => void;
  setShowUI: (show: boolean) => void;
}

export interface RunStore {
  beat: number;
  beats: number;
  playing: boolean;
  status: string;
  motion: string;
  time: number;
  setPart: (part: "lead" | "load") => void;
  play: () => void;
  pause: () => void;
  stepForward: () => void;
  stepBack: () => void;
}

export interface Slides {
  at: number;
  count: number;
  name?: string;
  canGoOn: boolean;
  canGoBack: boolean;
  next: () => boolean;
  back: () => void;
}

export interface ApplyResult {
  doc: DemoDoc;
  warnings: string[];
}

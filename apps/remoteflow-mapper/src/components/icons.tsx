import {
  AppWindow,
  Check,
  CornerDownLeft,
  ListOrdered,
  Mic,
  Minus,
  MousePointerClick,
  SendHorizontal,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { Action } from "../lib/types";

const ICONS: Record<Action["type"], LucideIcon> = {
  none: Minus,
  dictate: Mic,
  send: SendHorizontal,
  undo: Undo2,
  newline: CornerDownLeft,
  approve: Check,
  switch: AppWindow,
  click: MousePointerClick,
  macro: ListOrdered,
};

export function ActionIcon({ type, size = 16 }: { type: Action["type"]; size?: number }) {
  const Icon = ICONS[type];
  return <Icon size={size} aria-hidden />;
}

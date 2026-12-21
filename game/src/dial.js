// dial.js — LOCK 2 panel geometry: numbers around the safe dial, click or drag to turn.
import { LAYOUT } from "./render.js";

export function dialCentre() {
  const p = LAYOUT.panel;
  return { cx: p.x + p.w / 2, cy: p.y + 222, rad: 108 };
}

export function dialNumberAt(x, y) {
  const { cx, cy, rad } = dialCentre();
  const d = Math.hypot(x - cx, y - cy);
  if (d < 30 || d > rad + 26) return null;
  let a = Math.atan2(y - cy, x - cx) + Math.PI / 2;
  if (a < 0) a += Math.PI * 2;
  return Math.round(a / (Math.PI * 2) * 10) % 10;
}

export function dialAngleFor(n) {
  return -Math.PI / 2 + n / 10 * Math.PI * 2;
}

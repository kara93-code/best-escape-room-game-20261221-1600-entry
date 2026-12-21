// keypad.js — LOCK 1 panel geometry: which brass button a click lands on.
import { LAYOUT } from "./render.js";

export const KEYPAD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "<"];

export function keypadHit(x, y) {
  const p = LAYOUT.panel;
  for (let i = 0; i < KEYPAD_KEYS.length; i++) {
    const bx = p.x + 52 + (i % 3) * 82, by = p.y + 168 + Math.floor(i / 3) * 64;
    if (x >= bx && x <= bx + 70 && y >= by && y <= by + 54) return KEYPAD_KEYS[i];
  }
  return null;
}

export function panelCloseHit(x, y) {
  const p = LAYOUT.panel;
  return Math.hypot(x - (p.x + p.w - 28), y - (p.y + 28)) <= 20;
}

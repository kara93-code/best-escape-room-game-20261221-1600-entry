// input.js — mouse and keyboard: examine, open panels, use items, turn the crank.
import { LAYOUT } from "./render.js";
import { examineText } from "./clues.js";
import { tryKeypadDigit, tryDialNumber, useOnDoor, turnCrank } from "./room.js";
import { selectBySlot } from "./inventory.js";
import { keypadHit, panelCloseHit } from "./keypad.js";
import { dialNumberAt, dialAngleFor, dialCentre } from "./dial.js";
import { sfx } from "./audio.js";

export function hotspotAt(x, y) {
  const order = ["winch", "door", "desk", "safe", "mirror", "clock", "painting", "chart", "porthole", "shelf"];
  for (const id of order) {
    const r = LAYOUT[id];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return id;
  }
  return null;
}

export function handleClick(state, x, y, restart) {
  if (state.escaped || state.drowned) {
    if (x >= 510 && x <= 770 && y >= 378 && y <= 426) restart();
    return;
  }
  if (y >= 648) {  // inventory bar
    for (let i = 0; i < 3; i++) {
      const sx = 20 + i * 150;
      if (x >= sx && x <= sx + 140 && y >= 676 && y <= 714) { if (selectBySlot(state, i + 1)) sfx.click(); return; }
    }
    return;
  }
  if (state.panel) {
    if (panelCloseHit(x, y)) { state.panel = null; sfx.click(); return; }
    if (state.panel === "keypad") {
      const k = keypadHit(x, y);
      if (!k) return;
      if (k === "C" || k === "<") { state.keypadEntry = k === "C" ? "" : state.keypadEntry.slice(0, -1); sfx.click(); return; }
      const res = tryKeypadDigit(state, k);
      if (res === "open") { sfx.clunk(); setTimeout(() => { state.panel = null; }, 900); }
      else if (res === "wrong") sfx.wrong(); else sfx.key();
      return;
    }
    if (state.panel === "dial") {
      const n = dialNumberAt(x, y);
      if (n === null) return;
      state.dialAngle = dialAngleFor(n);
      const res = tryDialNumber(state, n);
      if (res === "open") { sfx.clunk(); setTimeout(() => { state.panel = null; }, 900); }
      else if (res === "wrong") sfx.wrong(); else sfx.key();
      return;
    }
  }
  const spot = hotspotAt(x, y);
  if (!spot) return;
  sfx.click();
  if (spot === "desk") { state.panel = "keypad"; state.message = state.locks.keypad ? "The drawer stands open. Key and note are yours." : "Brass keypad. Three heights, in the chart's order."; return; }
  if (spot === "safe") {
    if (!state.locks.keypad) { state.message = "A heavy safe with a number dial. A note somewhere must give its order — try the drawer first."; return; }
    state.panel = "dial"; return;
  }
  if (spot === "door" || spot === "winch") {
    const res = useOnDoor(state);
    if (res === "unlocked" || res === "fitted") sfx.clunk();
    if (res === "turn") state.message = "Drag the crank in circles — or hold SPACE — to winch the chain up.";
    return;
  }
  if (spot === "painting" && !state.found.painting) {
    state.found.painting = true; state.lastProgressAt = performance.now(); sfx.creak();
  }
  if (spot === "mirror" && !state.found.mirror) {
    state.found.mirror = true; state.lastProgressAt = performance.now(); sfx.click();
  }
  if (spot === "chart") state.found.chart = true;
  state.message = examineText(spot, state);
}

export function handleKey(state, key, restart) {
  if (key === "r" || key === "R") { restart(); return; }
  if (key === "Escape") { state.panel = null; return; }
  if (key === "h" || key === "H") { state.hintUntil = performance.now() + 6000; return; }
  if (["1", "2", "3"].includes(key) && !state.panel) { if (selectBySlot(state, Number(key))) sfx.click(); return; }
  if (state.panel === "keypad" && /^[0-9]$/.test(key)) {
    const res = tryKeypadDigit(state, key);
    if (res === "open") { sfx.clunk(); setTimeout(() => { state.panel = null; }, 900); }
    else if (res === "wrong") sfx.wrong(); else sfx.key();
    return;
  }
  if (state.panel === "dial" && (key === "ArrowLeft" || key === "ArrowRight" || key === "Enter")) {
    // Arrow keys turn the dial one number at a time; Enter seats the number
    // at the top. Same lock, clearer input than circular dragging alone.
    const cur = Math.round(((state.dialAngle + Math.PI / 2) / (Math.PI * 2)) * 10) % 10;
    if (key === "Enter") {
      const res = tryDialNumber(state, (cur + 10) % 10);
      if (res === "open") { sfx.clunk(); setTimeout(() => { state.panel = null; }, 900); }
      else if (res === "wrong") sfx.wrong(); else sfx.key();
    } else {
      const n = (cur + (key === "ArrowRight" ? 1 : 9)) % 10;
      state.dialAngle = dialAngleFor(n); sfx.key();
    }
    return;
  }
  if (state.panel === "dial" && /^[0-9]$/.test(key)) {
    const n = Number(key); state.dialAngle = dialAngleFor(n);
    const res = tryDialNumber(state, n);
    if (res === "open") { sfx.clunk(); setTimeout(() => { state.panel = null; }, 900); }
    else if (res === "wrong") sfx.wrong(); else sfx.key();
  }
}

// Crank turning: dragging in circles around the winch, or holding SPACE.
export function makeCrankDrag(state) {
  let lastAngle = null;
  return {
    down(x, y) { lastAngle = Math.atan2(y - 500, x - 1014); },
    move(x, y) {
      if (lastAngle === null || !state.crankFitted) return;
      const a = Math.atan2(y - 500, x - 1014);
      let d = a - lastAngle;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      lastAngle = a;
      if (Math.abs(d) > 0.02) {
        state.turning = true;
        if (turnCrank(state, Math.abs(d) / (Math.PI * 5))) sfx.win(); else if (Math.random() < 0.3) sfx.creak();
      }
    },
    up() { lastAngle = null; state.turning = false; },
  };
}
export { dialCentre };

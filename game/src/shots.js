// shots.js — posed scenes for screenshots (?shot=cover|dial|chain|escape), tide frozen.
import { dialAngleFor } from "./dial.js";

export function applyShot(state, name) {
  if (!name) return null;
  state.found.chart = true;
  if (name === "cover") {
    // Mid-game: lock 1 open, keypad panel up, painting shifted, water at 62%.
    state.locks.keypad = true; state.items = ["key", "note"]; state.selected = "key";
    state.found.painting = true; state.found.mirror = true; state.keypadEntry = "417";
    state.message = "LOCK 1 OPEN — Brass Key and Tide Note found. Next: the safe dial.";
    return { left: 114, water: 0.62 };
  }
  if (name === "dial") {
    state.locks.keypad = true; state.items = ["key", "note"]; state.selected = "note";
    state.found.painting = true; state.found.mirror = true;
    state.panel = "dial"; state.dialEntry = [9, 3]; state.dialAngle = dialAngleFor(3);
    state.message = "Two numbers seated — clock 9, painting 3. One more, from the mirror.";
    return { left: 158, water: 0.47 };
  }
  if (name === "chain") {
    state.locks.keypad = true; state.locks.dial = true; state.locks.padlock = true;
    state.items = ["key", "note", "crank"]; state.selected = "crank";
    state.found.painting = true; state.found.mirror = true;
    state.crankFitted = true; state.chainLift = 0.55;
    state.message = "CHAIN 55% LIFTED — keep turning the crank before the water wins.";
    return { left: 66, water: 0.78 };
  }
  if (name === "escape") {
    state.locks.keypad = true; state.locks.dial = true; state.locks.padlock = true;
    state.items = ["key", "note", "crank"]; state.selected = "crank";
    state.found.painting = true; state.found.mirror = true;
    state.crankFitted = true; state.chainLift = 1; state.escaped = true;
    state.message = "LOCK 3 OPEN — out, with the tide at your heels.";
    return { left: 41, water: 0.86 };
  }
  return null;
}

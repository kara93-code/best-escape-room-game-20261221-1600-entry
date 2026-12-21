// room.js — room state: three locks, what has been found, and the escape itself.
import { KEYPAD_CODE, DIAL_SEQUENCE } from "./clues.js";

export function newRoom() {
  return {
    locks: { keypad: false, dial: false, padlock: false },
    found: { painting: false, mirror: false, chart: false },
    items: [],               // "key" | "note" | "crank", in the order found
    selected: null,
    panel: null,             // "keypad" | "dial" | null
    keypadEntry: "",
    dialEntry: [],
    dialAngle: -Math.PI / 2,
    crankFitted: false,
    chainLift: 0,            // 0..1, how far the chain has been winched up
    escaped: false,
    drowned: false,
    startedAt: performance.now(),
    lastProgressAt: performance.now(),
    message: "Locked in the tide vault. Three locks between you and the stairs — and the sea is coming in.",
    flash: null,             // {text, until} big centre feedback
    shake: 0,
  };
}

export function locksOpen(state) {
  return (state.locks.keypad ? 1 : 0) + (state.locks.dial ? 1 : 0) + (state.escaped ? 1 : 0);
}

function progress(state, message) {
  state.message = message;
  state.lastProgressAt = performance.now();
}

export function tryKeypadDigit(state, digit) {
  if (state.locks.keypad) return "already";
  state.keypadEntry = (state.keypadEntry + digit).slice(-3);
  if (state.keypadEntry.length < 3) return "typing";
  if (state.keypadEntry === KEYPAD_CODE) {
    state.locks.keypad = true;
    state.items.push("key", "note");
    state.selected = "key";
    progress(state, "LOCK 1 OPEN — the drawer holds a Brass Key and a Tide Note: “Safe order: clock → painting → mirror.”");
    return "open";
  }
  state.keypadEntry = "";
  state.shake = 8;
  state.message = "The keypad buzzes red. Wrong heights — the chart on the wall knows the order.";
  return "wrong";
}

export function tryDialNumber(state, n) {
  if (state.locks.dial) return "already";
  const want = DIAL_SEQUENCE[state.dialEntry.length];
  if (n !== want) {
    state.dialEntry = [];
    state.shake = 8;
    state.message = "The dial clicks back to zero. That was not the next number in the note's order.";
    return "wrong";
  }
  state.dialEntry.push(n);
  if (state.dialEntry.length < DIAL_SEQUENCE.length) {
    progress(state, "A deep click inside the safe — " + state.dialEntry.length + " of 3 numbers seated.");
    return "seated";
  }
  state.locks.dial = true;
  state.items.push("crank");
  state.selected = "crank";
  progress(state, "LOCK 2 OPEN — inside the safe: an Iron Crank, heavy with grease and promise.");
  return "open";
}

export function useOnDoor(state) {
  if (!state.locks.padlock) {
    if (state.selected === "key" && state.items.includes("key")) {
      state.locks.padlock = true;
      progress(state, "The Brass Key turns. The padlock drops — but the chain still holds the door. It needs the winch.");
      return "unlocked";
    }
    state.message = state.items.includes("key")
      ? "The chain padlock wants the Brass Key — select it in the inventory (1), then click."
      : "A padlocked chain bars the door. You need a key first — and something to lift this chain.";
    return "blocked";
  }
  if (!state.crankFitted) {
    if (state.selected === "crank" && state.items.includes("crank")) {
      state.crankFitted = true;
      progress(state, "The Iron Crank seats into the winch socket. Now turn it — drag in circles, or hold SPACE.");
      return "fitted";
    }
    state.message = state.items.includes("crank")
      ? "The empty winch socket wants the Iron Crank — select it (3), then click the socket."
      : "The winch socket beside the door is empty. The chain will not lift by hand.";
    return "blocked";
  }
  return "turn";
}

export function turnCrank(state, amount) {
  if (!state.crankFitted || state.escaped) return false;
  state.chainLift = Math.min(1, state.chainLift + amount);
  state.lastProgressAt = performance.now();
  if (state.chainLift >= 1) {
    state.escaped = true;
    state.panel = null;
    progress(state, "LOCK 3 OPEN — the chain rattles up, the door swings to the lighthouse stairs. You are out.");
    return true;
  }
  return false;
}

// clues.js — the clue chain: every code is readable somewhere in the room itself.
export const KEYPAD_CODE = "417";        // three circled tide heights on the wall chart
export const DIAL_SEQUENCE = [9, 3, 6];   // stopped clock, behind the painting, in the mirror
export const CLUE_ORDER = "clock → painting → mirror";

export function hintFor(state) {
  if (!state.locks.keypad) return "Hint: the tide chart circles three heights. The brass keypad wants them in order.";
  if (!state.found.painting) return "Hint: the ship painting hangs crooked. Something is hidden behind it.";
  if (!state.found.mirror) return "Hint: the cracked mirror reflects a number the room does not show straight on.";
  if (!state.locks.dial) return "Hint: the note gives the order — " + CLUE_ORDER + ". Turn the safe dial to each number.";
  if (!state.locks.padlock) return "Hint: select the Brass Key (1), then click the chain padlock on the door.";
  if (!state.crankFitted) return "Hint: select the Iron Crank (3), then click the empty winch socket beside the door.";
  if (!state.escaped) return "Hint: press and drag the fitted crank in circles — or hold SPACE — to lift the chain.";
  return "";
}

export function examineText(spot, state) {
  const lines = {
    chart: "Tide chart: three heights are circled in red ink — 4, 1, 7.",
    clock: "The wall clock stopped at 9. Its hands have not moved in years.",
    painting: state.found.painting
      ? "Behind the shifted painting, someone scratched a big 3 into the plaster."
      : "A ship leaning into a wave. The frame hangs crooked, as if moved often.",
    mirror: state.found.mirror
      ? "In the cracked mirror, the reversed carving reads clearly: 6."
      : "A cracked mirror. Something carved opposite it only reads in reflection.",
    porthole: "Through the porthole the sea is already above the sill — and climbing.",
    desk: "Chart desk: dividers, a soaked logbook, and a drawer with a brass keypad.",
    shelf: "Bottles, rope, a tin of lamp oil. Nothing that opens a lock.",
    lantern: "The lantern burns steady. Its light makes the wet stone shine.",
  };
  return lines[spot] || "";
}

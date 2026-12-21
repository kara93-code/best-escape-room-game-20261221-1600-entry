// inventory.js — the found-items bar: slots, selection, and item names.
export const ITEM_INFO = {
  key:   { name: "Brass Key",  slot: 1, use: "opens the chain padlock" },
  note:  { name: "Tide Note",  slot: 2, use: "safe order: clock → painting → mirror" },
  crank: { name: "Iron Crank", slot: 3, use: "fits the winch socket" },
};
export const SLOT_ORDER = ["key", "note", "crank"];

export function selectBySlot(state, slot) {
  const id = SLOT_ORDER[slot - 1];
  if (!id || !state.items.includes(id)) return null;
  state.selected = id;
  state.message = ITEM_INFO[id].name + " selected — it " + ITEM_INFO[id].use + ".";
  return id;
}

export function inventorySlots(state) {
  return SLOT_ORDER.map((id, i) => ({
    id, slot: i + 1,
    held: state.items.includes(id),
    selected: state.selected === id,
    name: ITEM_INFO[id].name,
  }));
}

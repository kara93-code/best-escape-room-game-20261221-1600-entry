// main.js — boots the tide vault, runs the frame loop, wires mouse and keyboard.
import { newRoom, turnCrank } from "./room.js";
import { drawRoom } from "./render.js";
import { tideAt } from "./tide.js";
import { handleClick, handleKey, hotspotAt, makeCrankDrag } from "./input.js";
import { applyShot } from "./shots.js";
import { sfx } from "./audio.js";

const canvas = document.getElementById("room");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
let state = newRoom();
let frozen = applyShot(state, new URLSearchParams(location.search).get("shot"));
let hover = null, spaceHeld = false, lastSplash = 0;
const drag = makeCrankDrag(state);

function restart() {
  state = newRoom(); frozen = null; drag.up();
  Object.assign(drag, makeCrankDrag(state));
}
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720 };
}
canvas.addEventListener("pointermove", (e) => {
  const p = toGame(e); hover = state.panel ? null : hotspotAt(p.x, p.y);
  if (e.buttons) drag.move(p.x, p.y);
});
canvas.addEventListener("pointerdown", (e) => {
  const p = toGame(e); drag.down(p.x, p.y);
  handleClick(state, p.x, p.y, restart);
});
window.addEventListener("pointerup", () => drag.up());
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") { spaceHeld = true; e.preventDefault(); }
  handleKey(state, e.key, restart);
});
window.addEventListener("keyup", (e) => { if (e.code === "Space") spaceHeld = false; });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (spaceHeld && state.crankFitted && !state.escaped) {
    state.turning = true;
    if (turnCrank(state, dt / 3.2)) sfx.win();
  } else if (!drag) state.turning = false;
  const tide = tideAt(state, now, frozen);
  if (!frozen && tide.left <= 0 && !state.escaped && !state.drowned) {
    state.drowned = true; state.panel = null; sfx.splash();
  }
  if (tide.water > 0.5 && now - lastSplash > 9000 && !state.escaped) { lastSplash = now; sfx.splash(); }
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
  drawRoom(ctx, state, tide, hover, now);
  statusEl.textContent = state.message;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

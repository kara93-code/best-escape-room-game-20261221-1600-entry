// render.js — draws the whole tide vault in one frame: room, locks, clues, panels, inventory.
import { locksOpen } from "./room.js";
import { inventorySlots } from "./inventory.js";
import { formatClock, stalled } from "./tide.js";
import { hintFor } from "./clues.js";

export const LAYOUT = {
  chart:    { x: 34,  y: 88,  w: 196, h: 252, label: "Tide chart — circled heights" },
  painting: { x: 254, y: 92,  w: 204, h: 152, label: "Ship painting — hangs crooked" },
  porthole: { x: 478, y: 92,  w: 232, h: 232, label: "Porthole — the sea, climbing" },
  clock:    { x: 742, y: 88,  w: 112, h: 112, label: "Stopped clock" },
  mirror:   { x: 884, y: 196, w: 118, h: 178, label: "Cracked mirror" },
  desk:     { x: 52,  y: 392, w: 356, h: 208, label: "LOCK 1 · Chart drawer keypad" },
  safe:     { x: 452, y: 398, w: 226, h: 202, label: "LOCK 2 · Safe dial" },
  shelf:    { x: 712, y: 410, w: 290, h: 150, label: "Shelf of bottles and rope" },
  door:     { x: 1046, y: 96, w: 198, h: 504, label: "LOCK 3 · Chained door" },
  winch:    { x: 966, y: 452, w: 96,  h: 110, label: "Winch socket" },
  panel:    { x: 688, y: 108, w: 338, h: 452 },
};
const W = 1280, H = 720;

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function txt(c, s, x, y, size, color, align = "left", weight = "bold", font = "Arial") {
  c.font = weight + " " + size + "px " + font; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle";
  c.fillText(s, x, y);
}
function badge(c, s, x, y, open) {
  c.fillStyle = open ? "#1d7a4a" : "#8c2f22"; rr(c, x, y, 118, 30, 8); c.fill();
  c.strokeStyle = "#f3d9a4"; c.lineWidth = 2; c.stroke();
  txt(c, (open ? "✓ " : "🔒 ".replace("🔒", "▣")) + s, x + 59, y + 16, 17, "#fff7e0", "center");
}

export function drawRoom(c, state, tide, hover, now) {
  const shake = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  c.save(); c.translate(shake, 0);
  drawWalls(c, now);
  drawChart(c, state); drawPainting(c, state); drawPorthole(c, tide, now);
  drawClock(c); drawMirror(c, state); drawDesk(c, state); drawSafe(c, state);
  drawShelf(c, now); drawDoor(c, state, now);
  drawWater(c, tide, now);
  if (!state.panel && !state.escaped && !state.drowned) drawObjectiveBeacon(c, state, now);
  if (hover && LAYOUT[hover] && !state.panel) {
    const r = LAYOUT[hover];
    c.strokeStyle = "#ffd977"; c.lineWidth = 3; rr(c, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12); c.stroke();
    c.fillStyle = "rgba(8,18,26,.92)"; rr(c, Math.min(r.x, 980), r.y - 38, 300, 30, 8); c.fill();
    txt(c, r.label, Math.min(r.x, 980) + 12, r.y - 22, 16, "#ffe9b0");
  }
  c.restore();
  drawTopStrip(c, state, tide);
  drawBottomBar(c, state, now);
  if (state.panel === "keypad") drawKeypadPanel(c, state);
  if (state.panel === "dial") drawDialPanel(c, state);
  if (state.escaped || state.drowned) drawEndCard(c, state, tide);
}

function drawWalls(c, now) {
  const g = c.createLinearGradient(0, 54, 0, 648);
  g.addColorStop(0, "#2c414d"); g.addColorStop(0.6, "#22353f"); g.addColorStop(1, "#16262e");
  c.fillStyle = g; c.fillRect(0, 54, W, 594);
  c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 2;
  for (let y = 96; y < 648; y += 42) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let row = 0; row < 14; row++) for (let x = (row % 2) * 55; x < W; x += 110) {
    c.beginPath(); c.moveTo(x, 54 + row * 42); c.lineTo(x, 96 + row * 42); c.stroke();
  }
  // damp streaks and a hanging lantern glow
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W; c.fillStyle = "rgba(10,30,36,.35)";
    c.fillRect(x, 54, 7, 120 + (i * 67) % 260);
  }
  const flicker = 0.9 + Math.sin(now / 90) * 0.05 + Math.sin(now / 37) * 0.03;
  const glow = c.createRadialGradient(640, 120, 10, 640, 120, 430);
  glow.addColorStop(0, "rgba(255,196,92," + 0.34 * flicker + ")"); glow.addColorStop(1, "rgba(255,196,92,0)");
  c.fillStyle = glow; c.fillRect(0, 54, W, 594);
  c.strokeStyle = "#0d171d"; c.lineWidth = 4; c.beginPath(); c.moveTo(640, 54); c.lineTo(640, 96); c.stroke();
  c.fillStyle = "#3a2c18"; rr(c, 616, 96, 48, 62, 8); c.fill();
  c.fillStyle = "#ffcf7a"; rr(c, 626, 106, 28, 40, 6); c.fill();
  txt(c, "✦", 640, 127, 26, "#8a5a12", "center");
  // floor planks
  c.fillStyle = "#2e2118"; c.fillRect(0, 600, W, 48);
  c.strokeStyle = "rgba(0,0,0,.5)";
  for (let x = 0; x < W; x += 92) { c.beginPath(); c.moveTo(x, 600); c.lineTo(x - 26, 648); c.stroke(); }
}

function drawChart(c, state) {
  const r = LAYOUT.chart;
  c.fillStyle = "#e8dcc0"; rr(c, r.x, r.y, r.w, r.h, 6); c.fill();
  c.strokeStyle = "#6b5636"; c.lineWidth = 4; c.stroke();
  txt(c, "TIDE CHART", r.x + r.w / 2, r.y + 26, 21, "#43331c", "center", "bold", "Georgia");
  txt(c, "heights at the vault door", r.x + r.w / 2, r.y + 50, 13, "#7a6440", "center", "normal", "Georgia");
  const rows = [["dawn", "2"], ["morning", "4"], ["noon", "9"], ["evening", "1"], ["dusk", "5"], ["midnight", "7"]];
  rows.forEach(([name, n], i) => {
    const y = r.y + 80 + i * 25, circled = ["4", "1", "7"].includes(n);
    txt(c, name, r.x + 22, y, 16, "#55452c", "left", "normal", "Georgia");
    txt(c, n, r.x + 150, y, 24, circled ? "#a1231a" : "#55452c", "center");
    if (circled) { c.strokeStyle = "#c22e22"; c.lineWidth = 3; c.beginPath(); c.ellipse(r.x + 150, y, 22, 14, -0.2, 0, 7); c.stroke(); }
  });
  txt(c, "circled = keeper's mark", r.x + r.w / 2, r.y + r.h - 18, 13, "#a1231a", "center", "bold", "Georgia");
}

function drawPainting(c, state) {
  const r = LAYOUT.painting, shift = state.found.painting ? 46 : 0;
  if (state.found.painting) {
    c.fillStyle = "#d9cdb2"; c.fillRect(r.x - 6, r.y + 8, 58, r.h - 16);
    txt(c, "3", r.x + 23, r.y + r.h / 2, 64, "#7c2418", "center", "bold", "Georgia");
    
  }
  c.save(); c.translate(r.x + shift + r.w / 2, r.y + r.h / 2); c.rotate(state.found.painting ? 0.02 : -0.045);
  c.fillStyle = "#5a4020"; rr(c, -r.w / 2, -r.h / 2, r.w, r.h, 6); c.fill();
  const sea = c.createLinearGradient(0, -60, 0, 70); sea.addColorStop(0, "#7fa8b8"); sea.addColorStop(1, "#1d4e63");
  c.fillStyle = sea; c.fillRect(-r.w / 2 + 12, -r.h / 2 + 12, r.w - 24, r.h - 24);
  c.fillStyle = "#f2e3bc"; c.beginPath(); c.arc(58, -42, 17, 0, 7); c.fill();           // moon
  c.strokeStyle = "#eaf4f2"; c.lineWidth = 4;                                          // wave
  c.beginPath(); c.moveTo(-88, 46); c.quadraticCurveTo(-30, 6, 24, 40); c.quadraticCurveTo(58, 62, 88, 34); c.stroke();
  c.save(); c.rotate(-0.28);                                                           // leaning ship
  c.fillStyle = "#3b2a1a"; c.beginPath(); c.moveTo(-52, 22); c.lineTo(52, 22); c.lineTo(34, 44); c.lineTo(-34, 44); c.closePath(); c.fill();
  c.strokeStyle = "#2c1e12"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 22); c.lineTo(0, -52); c.stroke();
  c.fillStyle = "#f4ead2"; c.beginPath(); c.moveTo(3, -50); c.lineTo(44, 16); c.lineTo(3, 16); c.closePath(); c.fill();
  c.fillStyle = "#d9c9a4"; c.beginPath(); c.moveTo(-3, -42); c.lineTo(-36, 16); c.lineTo(-3, 16); c.closePath(); c.fill();
  c.restore(); c.restore();
  txt(c, state.found.painting ? "behind the painting: 3" : "“The Lean” — crooked frame", r.x + r.w / 2 + shift / 2, r.y + r.h + 20, 15, "#cfe0da", "center", "bold", "Georgia");
}

function drawPorthole(c, tide, now) {
  const cx = 594, cy = 208, rad = 112;
  c.fillStyle = "#8a6a34"; c.beginPath(); c.arc(cx, cy, rad + 16, 0, 7); c.fill();
  c.fillStyle = "#5e471f"; c.beginPath(); c.arc(cx, cy, rad + 6, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(cx, cy, rad, 0, 7); c.clip();
  const sky = c.createLinearGradient(0, cy - rad, 0, cy + rad);
  sky.addColorStop(0, "#16283d"); sky.addColorStop(0.55, "#27566b"); sky.addColorStop(1, "#0e3a4d");
  c.fillStyle = sky; c.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  c.fillStyle = "#f4e9c8"; c.beginPath(); c.arc(cx + 52, cy - 58, 24, 0, 7); c.fill();
  c.fillStyle = "#16283d"; c.beginPath(); c.arc(cx + 64, cy - 66, 21, 0, 7); c.fill();
  const seaY = cy + rad - tide.water * rad * 1.5;
  c.fillStyle = "rgba(23,110,140,.92)"; c.beginPath(); c.moveTo(cx - rad, seaY);
  for (let x = -rad; x <= rad; x += 8) c.lineTo(cx + x, seaY + Math.sin(x / 22 + now / 420) * 7);
  c.lineTo(cx + rad, cy + rad); c.lineTo(cx - rad, cy + rad); c.closePath(); c.fill();
  c.strokeStyle = "rgba(220,245,245,.8)"; c.lineWidth = 3; c.beginPath();
  for (let x = -rad; x <= rad; x += 8) { const y = seaY + Math.sin(x / 22 + now / 420) * 7; x === -rad ? c.moveTo(cx + x, y) : c.lineTo(cx + x, y); }
  c.stroke(); c.restore();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; c.fillStyle = "#d9b96a"; c.beginPath(); c.arc(cx + Math.cos(a) * (rad + 11), cy + Math.sin(a) * (rad + 11), 5, 0, 7); c.fill(); }
  txt(c, "THE SEA, CLIMBING", cx, cy + rad + 34, 16, "#bfe0e8", "center");
}

function drawClock(c) {
  const cx = 798, cy = 144, rad = 54;
  c.fillStyle = "#4a3820"; c.beginPath(); c.arc(cx, cy, rad + 8, 0, 7); c.fill();
  c.fillStyle = "#eadfc4"; c.beginPath(); c.arc(cx, cy, rad, 0, 7); c.fill();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; txt(c, String(i === 0 ? 12 : i), cx + Math.sin(a) * 40, cy - Math.cos(a) * 40, 15, i === 9 ? "#a1231a" : "#55452c", "center"); }
  c.strokeStyle = "#2c2114"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - 30, cy); c.stroke();   // hour hand on 9
  c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 42); c.stroke();
  c.fillStyle = "#a1231a"; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill();
  txt(c, "stopped at 9", cx, cy + rad + 26, 16, "#f0d9a8", "center", "bold", "Georgia");
}

function drawMirror(c, state) {
  const r = LAYOUT.mirror;
  c.fillStyle = "#54432a"; rr(c, r.x, r.y, r.w, r.h, 52); c.fill();
  const g = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  g.addColorStop(0, "#9fc4c9"); g.addColorStop(0.5, "#5d858e"); g.addColorStop(1, "#33565f");
  c.fillStyle = g; rr(c, r.x + 10, r.y + 10, r.w - 20, r.h - 20, 44); c.fill();
  c.strokeStyle = "rgba(240,255,255,.75)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(r.x + 24, r.y + 20); c.lineTo(r.x + 62, r.y + 84); c.lineTo(r.x + 40, r.y + 140); c.stroke();
  c.beginPath(); c.moveTo(r.x + 62, r.y + 84); c.lineTo(r.x + 96, r.y + 66); c.stroke();
  if (state.found.mirror) txt(c, "6", r.x + r.w / 2, r.y + r.h / 2 + 8, 76, "#fff3cf", "center", "bold", "Georgia");
  else txt(c, "?", r.x + r.w / 2, r.y + r.h / 2, 44, "rgba(255,243,207,.55)", "center", "bold", "Georgia");
  txt(c, state.found.mirror ? "in reflection: 6" : "cracked mirror", r.x + r.w / 2, r.y + r.h + 20, 15, "#cfe0da", "center", "bold", "Georgia");
}

function drawDesk(c, state) {
  const r = LAYOUT.desk;
  c.fillStyle = "#4c3620"; rr(c, r.x, r.y + 34, r.w, r.h - 34, 8); c.fill();
  c.fillStyle = "#6b4c2a"; rr(c, r.x - 8, r.y + 18, r.w + 16, 30, 8); c.fill();
  // chart paper + dividers on top
  c.save(); c.translate(r.x + 96, r.y + 8); c.rotate(-0.06); c.fillStyle = "#e8dcc0"; c.fillRect(-72, -16, 144, 34);
  c.strokeStyle = "#8a9aa8"; c.lineWidth = 2; c.beginPath(); c.moveTo(-62, 8); c.quadraticCurveTo(0, -12, 62, 4); c.stroke(); c.restore();
  // drawer, open once the keypad code lands
  const open = state.locks.keypad, dy = r.y + 66;
  c.fillStyle = open ? "#2c1e12" : "#5d4226"; rr(c, r.x + 22, dy, 196, 104, 8); c.fill();
  c.strokeStyle = "#2c1e12"; c.lineWidth = 3; c.stroke();
  if (open) {
    c.fillStyle = "#7a5a34"; rr(c, r.x + 30, dy + 58, 180, 52, 6); c.fill();
    drawKeyIcon(c, r.x + 84, dy + 84, 1.1); drawNoteIcon(c, r.x + 156, dy + 84, 1.0);
    txt(c, "drawer open — key + note taken", r.x + 120, dy + 132, 15, "#bfe8c8", "center");
  } else {
    c.fillStyle = "#c9a24e"; c.beginPath(); c.arc(r.x + 120, dy + 52, 11, 0, 7); c.fill();
    txt(c, "locked drawer", r.x + 120, dy + 132, 15, "#e8d9b8", "center");
  }
  // brass keypad on the cabinet front
  const kx = r.x + 238, ky = dy - 6;
  c.fillStyle = "#8a6a34"; rr(c, kx, ky, 96, 128, 10); c.fill();
  c.strokeStyle = "#4a3814"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#12242c"; rr(c, kx + 12, ky + 10, 72, 26, 5); c.fill();
  txt(c, open ? "OPEN" : (state.keypadEntry.padEnd(3, "·")), kx + 48, ky + 24, 18, open ? "#7ee2a0" : "#ffd977", "center");
  for (let i = 0; i < 9; i++) {
    const bx = kx + 16 + (i % 3) * 26, by = ky + 48 + Math.floor(i / 3) * 26;
    c.fillStyle = "#e8d9ae"; rr(c, bx, by, 20, 20, 5); c.fill();
    txt(c, String(i + 1), bx + 10, by + 11, 14, "#43331c", "center");
  }
  badge(c, "LOCK 1", r.x + 8, r.y - 22, open);
  txt(c, "KEYPAD", kx + 48, ky + 142, 15, "#f0d9a8", "center");
}

function drawSafe(c, state) {
  const r = LAYOUT.safe, cx = r.x + r.w / 2, cy = r.y + 96;
  c.fillStyle = "#26333a"; rr(c, r.x, r.y + 20, r.w, r.h - 20, 14); c.fill();
  c.strokeStyle = "#0f1a20"; c.lineWidth = 5; c.stroke();
  c.strokeStyle = "#51636d"; c.lineWidth = 3; rr(c, r.x + 14, r.y + 34, r.w - 28, r.h - 48, 10); c.stroke();
  if (state.locks.dial) {
    c.fillStyle = "#101c22"; rr(c, r.x + 26, r.y + 44, r.w - 52, r.h - 70, 8); c.fill();
    drawCrankIcon(c, cx, cy + 6, 1.5, 0.6);
    txt(c, "safe open — crank taken", cx, r.y + r.h - 12, 15, "#bfe8c8", "center");
  } else {
    drawDialFace(c, cx, cy, 62, state.dialAngle, state.dialEntry.length);
    txt(c, "turn the dial: 3 numbers", cx, r.y + r.h - 12, 15, "#e8d9b8", "center");
  }
  badge(c, "LOCK 2", r.x + 8, r.y - 22, state.locks.dial);
  txt(c, "SAFE DIAL", cx + 62, r.y - 6, 16, "#f0d9a8", "center");
}

export function drawDialFace(c, cx, cy, rad, angle, seated) {
  c.fillStyle = "#c9a24e"; c.beginPath(); c.arc(cx, cy, rad + 12, 0, 7); c.fill();
  c.fillStyle = "#31424c"; c.beginPath(); c.arc(cx, cy, rad, 0, 7); c.fill();
  for (let n = 0; n < 10; n++) {
    const a = -Math.PI / 2 + n / 10 * Math.PI * 2;
    txt(c, String(n), cx + Math.cos(a) * (rad - 16), cy + Math.sin(a) * (rad - 16), Math.max(14, rad / 3.4), "#ffe9b0", "center");
    c.fillStyle = "#ffe9b0"; c.beginPath(); c.arc(cx + Math.cos(a) * (rad - 34), cy + Math.sin(a) * (rad - 34), 3, 0, 7); c.fill();
  }
  c.strokeStyle = "#ffd977"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(angle) * (rad - 26), cy + Math.sin(angle) * (rad - 26)); c.stroke();
  c.fillStyle = "#8a6a34"; c.beginPath(); c.arc(cx, cy, 15, 0, 7); c.fill();
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < seated ? "#7ee2a0" : "rgba(255,255,255,.25)";
    c.beginPath(); c.arc(cx - 26 + i * 26, cy + rad + 26, 8, 0, 7); c.fill();
  }
}

function drawShelf(c, now) {
  const r = LAYOUT.shelf;
  c.fillStyle = "#4c3620"; c.fillRect(r.x, r.y + 62, r.w, 14); c.fillRect(r.x, r.y + 132, r.w, 14);
  const bottles = ["#3f7a5a", "#7a4a2e", "#33566b", "#6b3350", "#8a7a34"];
  bottles.forEach((col, i) => {
    const x = r.x + 26 + i * 54;
    c.fillStyle = col; rr(c, x, r.y + 18, 30, 46, 7); c.fill(); c.fillRect(x + 10, r.y + 6, 10, 14);
    c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x + 6, r.y + 24, 6, 32);
  });
  for (let i = 0; i < 4; i++) { c.fillStyle = ["#7c3a2e", "#2e5a6b", "#6b5a2e", "#43355e"][i]; c.fillRect(r.x + 22 + i * 34, r.y + 84, 28, 50); }
  c.strokeStyle = "#c9b184"; c.lineWidth = 7; c.beginPath(); c.arc(r.x + 226, r.y + 106, 27, 0, 7); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.arc(r.x + 226, r.y + 106, 16, 0, 7); c.stroke();
  txt(c, "lamp oil · rope · logbooks", r.x + r.w / 2, r.y + 162, 14, "#aebfb8", "center", "normal", "Georgia");
}

function drawDoor(c, state, now) {
  const r = LAYOUT.door;
  c.fillStyle = "#3a2a18"; rr(c, r.x - 10, r.y - 10, r.w + 20, r.h + 10, 10); c.fill();
  if (state.escaped) {
    const g = c.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    g.addColorStop(0, "#ffe9b0"); g.addColorStop(1, "#c98a3a");
    c.fillStyle = g; c.fillRect(r.x, r.y, r.w, r.h);
    c.fillStyle = "#8a5a24";
    for (let i = 0; i < 8; i++) { const sy = r.y + r.h - 34 - i * 46; c.fillRect(r.x + 14, sy, r.w - 28 - i * 13, 16); c.fillRect(r.x + 14, sy, 12, 46); }
    c.strokeStyle = "#6b4214"; c.lineWidth = 6; c.beginPath(); c.moveTo(r.x + 22, r.y + r.h - 90); c.lineTo(r.x + r.w - 52, r.y + 150); c.stroke();
    txt(c, "STAIRS UP", r.x + r.w / 2, r.y + 54, 24, "#5e3c10", "center", "bold", "Georgia");
    txt(c, "to the lighthouse", r.x + r.w / 2, r.y + 86, 16, "#7a5218", "center", "normal", "Georgia");
    c.save(); c.translate(r.x + r.w, r.y); c.transform(0.32, 0.06, 0, 1, 0, 0);
    c.fillStyle = "#543e22"; c.fillRect(0, 0, r.w, r.h); c.restore();
  } else {
    c.fillStyle = "#543e22"; c.fillRect(r.x, r.y, r.w, r.h);
    c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 3;
    for (let x = r.x + 40; x < r.x + r.w; x += 40) { c.beginPath(); c.moveTo(x, r.y); c.lineTo(x, r.y + r.h); c.stroke(); }
    c.fillStyle = "#31424c"; c.fillRect(r.x, r.y + 70, r.w, 26); c.fillRect(r.x, r.y + r.h - 110, r.w, 26);
    // chain, lifting with chainLift
    const lift = state.chainLift * 190;
    drawChain(c, r.x - 26, r.y + 150 - lift, r.x + r.w + 8, r.y + 300 - lift);
    drawChain(c, r.x - 26, r.y + 330 - lift, r.x + r.w + 8, r.y + 190 - lift);
    if (!state.locks.padlock) {
      const px = r.x + r.w / 2, py = r.y + 246;
      c.strokeStyle = "#d9b96a"; c.lineWidth = 9; c.beginPath(); c.arc(px, py - 22, 24, Math.PI, 0); c.stroke();
      c.fillStyle = "#c9a24e"; rr(c, px - 34, py - 24, 68, 58, 9); c.fill();
      c.fillStyle = "#43331c"; c.beginPath(); c.arc(px, py + 2, 9, 0, 7); c.fill(); c.fillRect(px - 4, py + 2, 8, 18);
      txt(c, "PADLOCK", px, py + 58, 15, "#ffe9b0", "center");
    } else if (state.chainLift > 0) {
      c.fillStyle = "rgba(8,18,26,.85)"; rr(c, r.x + 14, r.y + 108, r.w - 28, 36, 9); c.fill(); txt(c, "CHAIN " + Math.round(state.chainLift * 100) + "% LIFTED", r.x + r.w / 2, r.y + 127, 19, "#ffe9b0", "center");
    } else {
      txt(c, "padlock off — chain still holds", r.x + r.w / 2, r.y + 130, 15, "#ffe9b0", "center");
    }
  }
  badge(c, "LOCK 3", r.x + 8, r.y + 12, state.escaped);
  // winch socket + fitted crank
  const wx = 1014, wy = 508;
  c.fillStyle = "#26333a"; rr(c, wx - 42, wy - 52, 84, 104, 12); c.fill();
  c.strokeStyle = "#51636d"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#0f1a20"; c.beginPath(); c.arc(wx, wy - 8, 17, 0, 7); c.fill();
  if (state.crankFitted) drawCrankIcon(c, wx, wy - 8, 1.35, state.chainLift * Math.PI * 6 + now / 900 * (state.turning ? 1 : 0));
  txt(c, state.crankFitted ? "CRANK FITTED" : "WINCH SOCKET", wx, wy + 72, 14, "#f0d9a8", "center");
}

function drawChain(c, x1, y1, x2, y2) {
  const n = 15;
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n;
    c.strokeStyle = i % 2 ? "#9aa4ae" : "#d6dce2"; c.lineWidth = 5;
    c.beginPath(); c.ellipse(x, y, 11, 7, Math.atan2(y2 - y1, x2 - x1) + (i % 2 ? 0.7 : 0), 0, 7); c.stroke();
  }
}

function drawWater(c, tide, now) {
  const y = 648 - tide.water * 218;
  c.fillStyle = "rgba(18,96,128,.42)"; c.beginPath(); c.moveTo(0, y);
  for (let x = 0; x <= W; x += 16) c.lineTo(x, y + Math.sin(x / 46 + now / 380) * 6);
  c.lineTo(W, 648); c.lineTo(0, 648); c.closePath(); c.fill();
  c.strokeStyle = "rgba(190,235,240,.75)"; c.lineWidth = 3; c.beginPath();
  for (let x = 0; x <= W; x += 16) { const yy = y + Math.sin(x / 46 + now / 380) * 6; x === 0 ? c.moveTo(x, yy) : c.lineTo(x, yy); }
  c.stroke();
  c.fillStyle = "rgba(255,255,255,.5)";
  for (let i = 0; i < 22; i++) { const x = (i * 211 + now / 14) % W; c.beginPath(); c.arc(x, y + 18 + (i * 37) % 90, 3, 0, 7); c.fill(); }
}

function drawObjectiveBeacon(c, state, now) {
  // Pulsing ring on the next lock, so a first-time player (and the cover
  // screenshot) can see where the chain goes next without hovering around.
  const target = !state.locks.keypad ? { x: 346, y: 470, label: "NEXT · LOCK 1 KEYPAD" }
    : !state.locks.dial ? { x: 565, y: 494, label: "NEXT · LOCK 2 SAFE DIAL" }
    : { x: 1145, y: 300, label: "NEXT · LOCK 3 CHAINED DOOR" };
  const pulse = 1 + Math.sin(now / 260) * 0.08;
  c.strokeStyle = "rgba(255,217,119,.95)"; c.lineWidth = 4;
  c.beginPath(); c.arc(target.x, target.y, 52 * pulse, 0, 7); c.stroke();
  c.strokeStyle = "rgba(255,217,119,.45)"; c.lineWidth = 3;
  c.beginPath(); c.arc(target.x, target.y, 66 * pulse, 0, 7); c.stroke();
  const lx = Math.max(16, Math.min(target.x - 104, 1056)), ly = target.y + 74;
  c.fillStyle = "rgba(8,18,26,.92)"; rr(c, lx, ly, 208, 34, 9); c.fill();
  c.strokeStyle = "#ffd977"; c.lineWidth = 2; c.stroke();
  txt(c, target.label, lx + 104, ly + 18, 16, "#ffe9b0", "center");
}

function drawTopStrip(c, state, tide) {
  c.fillStyle = "#0b1a24"; c.fillRect(0, 0, W, 54);
  c.fillStyle = "#c9a24e"; c.fillRect(0, 54, W, 3);
  txt(c, "THE TIDE VAULT", 22, 28, 27, "#ffe9b0", "left", "bold", "Georgia");
  txt(c, "3 locks before the water", 292, 29, 17, "#9fc4c9", "left", "normal", "Georgia");
  const open = locksOpen(state);
  const cells = [
    ["LOCKS " + open + "/3", open === 3 ? "#7ee2a0" : "#ffd977"],
    ["WATER " + Math.round(tide.water * 100) + "%", tide.water > 0.75 ? "#ff9a8a" : "#8fd4e8"],
    ["TIDE IN " + formatClock(tide.left), tide.left < 60 ? "#ff9a8a" : "#ffe9b0"],
  ];
  cells.forEach(([s, col], i) => {
    const x = 640 + i * 212;
    c.fillStyle = "rgba(255,255,255,.07)"; rr(c, x, 9, 196, 37, 9); c.fill();
    txt(c, s, x + 98, 28, 22, col, "center");
  });
}

function drawBottomBar(c, state, now) {
  c.fillStyle = "#0b1a24"; c.fillRect(0, 648, W, 72);
  c.fillStyle = "#c9a24e"; c.fillRect(0, 648, W, 3);
  txt(c, "INVENTORY", 20, 664, 13, "#9fc4c9");
  inventorySlots(state).forEach((s, i) => {
    const x = 20 + i * 150, y = 676;
    c.fillStyle = s.selected ? "#3d3418" : "rgba(255,255,255,.06)"; rr(c, x, y, 140, 38, 9); c.fill();
    c.strokeStyle = s.selected ? "#ffd977" : "rgba(255,255,255,.22)"; c.lineWidth = s.selected ? 3 : 2; c.stroke();
    if (s.held) {
      if (s.id === "key") drawKeyIcon(c, x + 26, y + 19, 0.8);
      if (s.id === "note") drawNoteIcon(c, x + 26, y + 19, 0.75);
      if (s.id === "crank") drawCrankIcon(c, x + 24, y + 17, 0.58, 0.5);
      txt(c, s.slot + " " + s.name, x + 54, y + 20, 14.5, "#fff3cf");
    } else txt(c, s.slot + " · empty ·", x + 70, y + 20, 14, "rgba(255,255,255,.4)", "center");
  });
  const showHint = stalled(state, now) || state.hintUntil > now;
  const msg = showHint ? hintFor(state) : state.message;
  c.fillStyle = showHint ? "rgba(255,217,119,.14)" : "rgba(255,255,255,.05)";
  rr(c, 486, 660, 774, 50, 10); c.fill();
  wrapText(c, msg, 502, 677, 744, 17, showHint ? "#ffe9b0" : "#e6f0ee");
  txt(c, "click to examine/use · 1-3 select item · H hint · R restart · Esc close panel", 502, 704, 12.5, "rgba(200,220,225,.65)", "left", "normal");
}

function wrapText(c, s, x, y, maxW, size, color) {
  c.font = "bold " + size + "px Arial"; c.fillStyle = color; c.textAlign = "left"; c.textBaseline = "middle";
  const words = s.split(" "); let line = "", lines = [];
  for (const w of words) { if (c.measureText(line + w).width > maxW && line) { lines.push(line); line = ""; } line += w + " "; }
  lines.push(line);
  lines.slice(0, 2).forEach((l, i) => c.fillText(l.trim(), x, y + i * 20 - (lines.length > 1 ? 8 : 0)));
}

export function drawKeyIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = "#e8c25e"; c.lineWidth = 6;
  c.beginPath(); c.arc(-14, 0, 11, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(-3, 0); c.lineTo(26, 0); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(16, 0); c.lineTo(16, 10); c.moveTo(25, 0); c.lineTo(25, 13); c.stroke(); c.restore();
}
export function drawNoteIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.08);
  c.fillStyle = "#e8dcc0"; c.fillRect(-15, -19, 30, 38);
  c.strokeStyle = "#8a6a4a"; c.lineWidth = 2;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-10, -11 + i * 8); c.lineTo(10, -11 + i * 8); c.stroke(); }
  c.restore();
}
export function drawCrankIcon(c, x, y, s, angle) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(angle);
  c.strokeStyle = "#c8ccd2"; c.lineWidth = 8; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 0); c.lineTo(24, 0); c.lineTo(24, 20); c.stroke();
  c.fillStyle = "#8a5a34"; rr(c, 16, 18, 17, 12, 5); c.fill();
  c.fillStyle = "#51636d"; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.restore();
}

function panelShell(c, title, sub) {
  const p = LAYOUT.panel;
  c.fillStyle = "rgba(4,12,18,.45)"; c.fillRect(0, 54, W, 594);
  c.fillStyle = "#14262f"; rr(c, p.x, p.y, p.w, p.h, 18); c.fill();
  c.strokeStyle = "#c9a24e"; c.lineWidth = 3; c.stroke();
  txt(c, title, p.x + p.w / 2, p.y + 36, 25, "#ffe9b0", "center", "bold", "Georgia");
  txt(c, sub, p.x + p.w / 2, p.y + 68, 15, "#9fc4c9", "center", "normal", "Georgia");
  c.fillStyle = "#8c2f22"; c.beginPath(); c.arc(p.x + p.w - 28, p.y + 28, 17, 0, 7); c.fill();
  txt(c, "×", p.x + p.w - 28, p.y + 29, 22, "#fff", "center");
  return p;
}

function drawKeypadPanel(c, state) {
  const p = panelShell(c, "LOCK 1 · KEYPAD", "the chart drawer's brass keypad — 3 heights");
  c.fillStyle = "#0a1a22"; rr(c, p.x + 64, p.y + 92, 210, 58, 10); c.fill();
  c.strokeStyle = "#51636d"; c.lineWidth = 2; c.stroke();
  txt(c, state.locks.keypad ? "OPEN ✓" : state.keypadEntry.padEnd(3, "·").split("").join(" "),
      p.x + p.w / 2, p.y + 122, 34, state.locks.keypad ? "#7ee2a0" : "#ffd977", "center");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "<"];
  keys.forEach((k, i) => {
    const bx = p.x + 52 + (i % 3) * 82, by = p.y + 168 + Math.floor(i / 3) * 64;
    c.fillStyle = "#e8d9ae"; rr(c, bx, by, 70, 54, 12); c.fill();
    c.strokeStyle = "#8a6a34"; c.lineWidth = 2; c.stroke();
    txt(c, k, bx + 35, by + 28, 27, "#43331c", "center");
  });
  txt(c, state.locks.keypad ? "Drawer open: Brass Key + Tide Note in inventory."
      : "Clue in plain sight: the tide chart's circled heights.",
      p.x + p.w / 2, p.y + p.h - 24, 14.5, "#cfe0da", "center", "normal", "Georgia");
}

function drawDialPanel(c, state) {
  const p = panelShell(c, "LOCK 2 · SAFE DIAL", "click each number in the note's order");
  drawDialFace(c, p.x + p.w / 2, p.y + 222, 108, state.dialAngle, state.dialEntry.length);
  c.fillStyle = "#e8dcc0"; rr(c, p.x + 34, p.y + 376, p.w - 68, 42, 8); c.fill();
  txt(c, "Tide Note: “clock → painting → mirror”", p.x + p.w / 2, p.y + 398, 17, "#43331c", "center", "bold", "Georgia");
  txt(c, state.locks.dial ? "Safe open: Iron Crank in inventory." : "Seated: " + state.dialEntry.length + " of 3 — a wrong number resets the dial.",
      p.x + p.w / 2, p.y + p.h - 18, 14.5, "#cfe0da", "center", "normal", "Georgia");
}

function drawEndCard(c, state, tide) {
  c.fillStyle = "rgba(4,12,18,.55)"; c.fillRect(0, 54, W, 594);
  const x = 340, y = 196, w = 600, h = 250;
  c.fillStyle = "#10222c"; rr(c, x, y, w, h, 20); c.fill();
  c.strokeStyle = state.escaped ? "#7ee2a0" : "#ff9a8a"; c.lineWidth = 4; c.stroke();
  if (state.escaped) {
    txt(c, "YOU ESCAPED THE TIDE VAULT", x + w / 2, y + 58, 34, "#ffe9b0", "center", "bold", "Georgia");
    txt(c, "LOCKS 3/3 · WATER " + Math.round(tide.water * 100) + "% · " + formatClock(tide.left) + " TO SPARE",
        x + w / 2, y + 108, 22, "#7ee2a0", "center");
    txt(c, "Keypad heights, a dial that answered the room, a chain winched by hand.", x + w / 2, y + 150, 17, "#cfe0da", "center", "normal", "Georgia");
  } else {
    txt(c, "THE WATER TOOK THE VAULT", x + w / 2, y + 58, 34, "#ff9a8a", "center", "bold", "Georgia");
    txt(c, "LOCKS " + locksOpen(state) + "/3 · WATER 100%", x + w / 2, y + 108, 22, "#ffd977", "center");
    txt(c, "The tide does not negotiate. The clues are all still in plain sight.", x + w / 2, y + 150, 17, "#cfe0da", "center", "normal", "Georgia");
  }
  c.fillStyle = "#c9a24e"; rr(c, x + w / 2 - 130, y + 182, 260, 48, 12); c.fill();
  txt(c, "PLAY AGAIN  (R)", x + w / 2, y + 207, 20, "#2c2114", "center");
}

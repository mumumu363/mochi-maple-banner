// Heads-up display: the turn-order strip across the top (knights first,
// then crows, acted units greyed), the objective banner, the selected
// unit card, the combat preview with its honest numbers, and the log.

import { CLASSES, livingUnits } from "./units-classes.js";
import { PANEL_X, VIEW_W, roundRect } from "./render-board.js";

export const PANEL_W = VIEW_W - PANEL_X - 28;

export function actionRect(index) {
  return { x: PANEL_X, y: 592 + index * 52, w: PANEL_W, h: 46 };
}

function text(ctx, str, x, y, size, color, align = "left", weight = "bold") {
  ctx.fillStyle = color;
  ctx.font = weight + " " + size + "px Verdana, sans-serif";
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.font = "bold " + size + "px Verdana, sans-serif";
  const words = str.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, y + lines * lineHeight, size, color);
      line = word; lines++;
    } else line = test;
  }
  if (line) { text(ctx, line, x, y + lines * lineHeight, size, color); lines++; }
  return lines;
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = "#3d2a16";
  ctx.fillRect(0, 0, VIEW_W, 72);
  ctx.fillStyle = "#d94f30";
  ctx.fillRect(0, 72, VIEW_W, 5);
  text(ctx, "MOCHI AND THE MAPLE BANNER", 28, 26, 25, "#ffe9b8");
  text(ctx, state.map.name, 28, 54, 16, "#e8c98a");

  // Phase + turn, big enough to read in a thumbnail.
  const phaseLabel = state.phase === "player" ? "PLAYER PHASE" :
    state.phase === "enemy" ? "CROW PHASE" :
    state.phase === "won" ? "MAP CLEAR!" : "DEFEAT";
  const phaseColor = state.phase === "player" ? "#3ecf6e" : "#ff5a4d";
  roundRect(ctx, 560, 10, 250, 52, 12);
  ctx.fillStyle = "#241708"; ctx.fill();
  ctx.strokeStyle = phaseColor; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, phaseLabel, 685, 27, 22, phaseColor, "center");
  text(ctx, "Turn " + state.turn, 685, 51, 16, "#ffe9b8", "center");

  // Turn order: every living unit, knights then crows, acted = grey.
  text(ctx, "TURN ORDER", 838, 18, 13, "#e8c98a");
  const order = [
    ...livingUnits(state.units, "ally"),
    ...livingUnits(state.units, "enemy"),
  ];
  order.forEach((unit, i) => {
    const cx = 846 + i * 31, cy = 47;
    const c = CLASSES[unit.classKey];
    ctx.save();
    if (unit.acted) ctx.globalAlpha = 0.35;
    ctx.fillStyle = unit.side === "ally" ? "#fffaf0" : "#23202b";
    ctx.strokeStyle = state.selectedId === unit.id ? "#ffd94d" :
      unit.side === "ally" ? "#2563eb" : "#c81e2b";
    ctx.lineWidth = state.selectedId === unit.id ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, c.letter, cx, cy + 0.5, 14, unit.side === "ally" ? c.color : "#ffd94d", "center");
    ctx.restore();
  });
}

export function drawPanel(ctx, state) {
  const x = PANEL_X, w = PANEL_W;
  // Objective banner with the remaining enemy count.
  roundRect(ctx, x, 88, w, 64, 14);
  ctx.fillStyle = "#7c2d12"; ctx.fill();
  ctx.strokeStyle = "#ffb020"; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, "OBJECTIVE", x + 18, 108, 14, "#ffd94d");
  text(ctx, state.map.objective, x + 18, 134, 21, "#ffffff");
  const crowsLeft = livingUnits(state.units, "enemy").length;
  text(ctx, crowsLeft + " crows left", x + w - 18, 134, 17, "#ffd94d", "right");

  roundRect(ctx, x, 164, w, 300, 14);
  ctx.fillStyle = "#fff6e0"; ctx.fill();
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 3; ctx.stroke();

  if (state.preview) drawCombatPreview(ctx, state, x, w);
  else if (state.selected) drawUnitCard(ctx, state, x, w);
  else drawBriefing(ctx, state, x, w);

  // Battle log: the last three things that happened, newest first.
  roundRect(ctx, x, 476, w, 104, 14);
  ctx.fillStyle = "#3d2a16"; ctx.fill();
  text(ctx, "BATTLE LOG", x + 18, 494, 13, "#e8c98a");
  let logY = 516;
  for (let i = 0; i < Math.min(3, state.log.length); i++) {
    if (logY > 562) break;
    const used = wrapText(ctx, state.log[i], x + 18, logY, w - 36, 15,
      i === 0 ? "#ffffff" : "#d8c49a", 19);
    logY += used * 19 + 3;
  }

  state.actions.forEach((action, i) => {
    const r = actionRect(i);
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = !action.enabled ? "#9a8a70" :
      action.kind === "attack" ? "#c81e2b" :
      action.kind === "heal" ? "#1d9e63" :
      action.kind === "end" ? "#2563eb" : "#8a5a2b";
    ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, action.label, r.x + r.w / 2, r.y + r.h / 2, 21, "#ffffff", "center");
  });
}

function drawBriefing(ctx, state, x, w) {
  text(ctx, "HOW TO PLAY", x + 20, 192, 20, "#7c2d12");
  const lines = [
    "1. Click a knight: BLUE = move, RED = reach.",
    "2. Move, then click a crow to preview.",
    "3. Preview: HIT %, damage, and the counter.",
    "4. Spear shoves. Bows love hills.",
    "5. Healer mends. Rider charges for +3.",
    "6. Click a crow to see its danger zone.",
  ];
  lines.forEach((line, i) =>
    text(ctx, line, x + 20, 226 + i * 33, 16.5, "#3d2a16"));
  text(ctx, "Keys: arrows + Enter, Tab next, E end turn", x + 20, 414, 14.5, "#8a5a2b");
  wrapText(ctx, state.map.intro, x + 20, 440, w - 40, 14.5, "#7c2d12", 19);
}

function drawUnitCard(ctx, state, x, w) {
  const unit = state.selected;
  const c = CLASSES[unit.classKey];
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(x + 42, 206, 24, 0, Math.PI * 2); ctx.fill();
  text(ctx, c.letter, x + 42, 207, 24, "#ffffff", "center");
  text(ctx, unit.name + " - " + c.label, x + 78, 198, 22, "#3d2a16");
  text(ctx, "HP " + unit.hp + "/" + unit.maxHp + "   ATK " + c.atk +
    "   DEF " + c.def + "   MOVE " + c.move +
    "   RANGE " + c.minRange + "-" + c.maxRange, x + 78, 226, 16.5, "#7c2d12");
  wrapText(ctx, c.ability, x + 20, 262, w - 40, 16.5, "#3d2a16", 22);
  if (state.terrainNote) {
    roundRect(ctx, x + 16, 306, w - 32, 62, 10);
    ctx.fillStyle = "#f2d98c"; ctx.fill();
    text(ctx, "TERRAIN: " + state.terrainNote.name, x + 32, 326, 16, "#7c2d12");
    wrapText(ctx, state.terrainNote.note, x + 32, 350, w - 64, 15.5, "#3d2a16", 20);
  }
  const hint = state.stage === "moved"
    ? "Now click a RED crow to attack" +
      (unit.classKey === "healer" ? ", a GREEN ally to heal," : "") +
      " or press Wait."
    : "BLUE tiles: move there. RED ring: weapon reach from here.";
  wrapText(ctx, hint, x + 20, 404, w - 40, 17, "#2563eb", 23);
}

function drawCombatPreview(ctx, state, x, w) {
  const p = state.preview;
  if (p.kind === "heal") {
    text(ctx, "MEND PREVIEW", x + 20, 192, 20, "#1d9e63");
    text(ctx, p.attacker.name + " heals " + p.defender.name, x + 20, 230, 22, "#3d2a16");
    text(ctx, "+" + p.amount + " HP   (" + p.defender.hp + " -> " +
      (p.defender.hp + p.amount) + ")", x + 20, 272, 30, "#1d9e63");
    wrapText(ctx, "A mended knight keeps fighting. The healer's turn ends after mending.",
      x + 20, 320, w - 40, 16.5, "#3d2a16", 23);
    return;
  }
  const { strike, counter } = p.forecast;
  text(ctx, "COMBAT PREVIEW", x + 20, 190, 20, "#c81e2b");
  text(ctx, p.attacker.name + "  ->  " + p.defender.name, x + 20, 222, 21, "#3d2a16");
  // The two numbers that decide the move, huge.
  roundRect(ctx, x + 16, 242, 196, 86, 12);
  ctx.fillStyle = "#c81e2b"; ctx.fill();
  text(ctx, strike.hit + "% HIT", x + 114, 272, 34, "#ffffff", "center");
  text(ctx, strike.damage + " DAMAGE", x + 114, 306, 22, "#ffd94d", "center");
  roundRect(ctx, x + 228, 242, 196, 86, 12);
  ctx.fillStyle = counter ? "#3d2a16" : "#9a8a70"; ctx.fill();
  if (counter) {
    text(ctx, counter.hit + "% COUNTER", x + 326, 272, 24, "#ffffff", "center");
    text(ctx, counter.damage + " DAMAGE BACK", x + 326, 306, 19, "#ffb020", "center");
  } else {
    text(ctx, "NO COUNTER", x + 326, 272, 24, "#ffffff", "center");
    text(ctx, strike.kills ? "this strike defeats it" : "out of its range",
      x + 326, 306, 17, "#ffe9b8", "center");
  }
  text(ctx, p.defender.name + " HP " + p.defender.hp + " -> " +
    Math.max(0, p.defender.hp - strike.damage) +
    (strike.kills ? "   DEFEATED" : ""), x + 20, 352, 19, "#7c2d12");
  const notes = [...strike.notes, ...(counter ? counter.notes.map((n) => "counter: " + n) : [])];
  if (p.shove) notes.push("spear shove pushes it out of cover");
  wrapText(ctx, notes.length ? notes.join("  |  ") : "open ground, no terrain bonus",
    x + 20, 386, w - 40, 16, "#3d2a16", 22);
  text(ctx, "Click the crow again, or press ATTACK.", x + 20, 436, 16.5, "#2563eb");
}

export function drawOverlay(ctx, state) {
  if (!state.overlay) return;
  const o = state.overlay;
  ctx.fillStyle = "rgba(40,24,8,0.55)";
  ctx.fillRect(0, 77, 800, 643);
  roundRect(ctx, 120, 190, 560, 330, 24);
  ctx.fillStyle = "#fff6e0"; ctx.fill();
  ctx.strokeStyle = "#d94f30"; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, o.title, 400, 248, 46, "#7c2d12", "center");
  o.lines.forEach((line, i) =>
    text(ctx, line, 400, 306 + i * 36, 21, "#3d2a16", "center"));
  roundRect(ctx, 250, 436, 300, 56, 14);
  ctx.fillStyle = "#d94f30"; ctx.fill();
  text(ctx, o.button, 400, 465, 24, "#ffffff", "center");
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.banner.life);
  roundRect(ctx, 190, 330, 420, 76, 18);
  ctx.fillStyle = state.banner.color; ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, state.banner.text, 400, 369, 38, "#ffffff", "center");
  ctx.restore();
}

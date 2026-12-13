// Game state and flow: select a knight, move on blue, preview on red,
// commit, then watch the crows answer. Three maps, one stolen banner.

import { MAPS, terrainAt } from "./board-terrain.js";
import { CLASSES, spawnArmies, livingUnits, unitAt } from "./units-classes.js";
import { reachableTiles, tilesInWeaponRange, threatTiles, canHitFrom } from "./move-range.js";
import { combatPreview, resolveStrike, shoveTarget, healPreview } from "./combat-preview.js";
import { planCrowMove } from "./enemy-ai.js";
import { drawBoard, tileAtPixel, tileCenter, VIEW_W, VIEW_H } from "./render-board.js";
import { drawUnits } from "./render-units.js";
import { drawTopBar, drawPanel, drawOverlay, drawBanner, actionRect } from "./hud-turn-order.js";

export function createGame(mapIndex = 0) {
  const map = MAPS[mapIndex];
  const state = {
    mapIndex, map, units: spawnArmies(map),
    turn: 1, phase: "player", stage: "select",
    selectedId: null, selected: null, preview: null, previewTargetId: null,
    reachable: [], threat: [], healTiles: [], cursor: null,
    log: [map.intro], actions: [], terrainNote: null,
    overlay: null, banner: null, floaters: [], preMove: null,
    stats: { defeats: 0, heals: 0 },
  };
  refreshDerived(state);
  return state;
}

function selectedUnit(state) {
  return state.units.find((u) => u.id === state.selectedId && u.hp > 0) || null;
}

export function refreshDerived(state) {
  const unit = selectedUnit(state);
  state.selected = unit;
  state.reachable = [];
  state.threat = [];
  state.healTiles = [];
  state.terrainNote = unit ? terrainAt(state.map, unit.x, unit.y) : null;

  if (unit && state.phase === "player" && !unit.acted) {
    if (unit.side === "ally" && state.stage === "select") {
      state.reachable = [...reachableTiles(state.map, state.units, unit).values()];
    }
    state.threat = unit.side === "enemy"
      ? threatTiles(state.map, state.units, unit)
      : tilesInWeaponRange(state.map, unit, unit.x, unit.y);
    if (unit.classKey === "healer" && state.stage === "moved") {
      state.healTiles = livingUnits(state.units, "ally")
        .filter((a) => a.id !== unit.id && a.hp < a.maxHp &&
          Math.abs(a.x - unit.x) + Math.abs(a.y - unit.y) <= 2)
        .map((a) => ({ x: a.x, y: a.y }));
    }
  }

  state.actions = [];
  if (state.overlay) {
    state.actions.push({ id: "overlay", label: state.overlay.button, enabled: true, kind: "attack" });
  } else if (state.preview) {
    state.actions.push({
      id: "confirm",
      label: state.preview.kind === "heal" ? "MEND  (Enter)" : "ATTACK  (Enter)",
      enabled: true, kind: state.preview.kind === "heal" ? "heal" : "attack",
    });
    state.actions.push({ id: "back", label: "Back  (Esc)", enabled: true, kind: "plain" });
  } else if (state.phase === "player") {
    if (unit && unit.side === "ally" && !unit.acted) {
      state.actions.push({
        id: "wait",
        label: state.stage === "moved" ? "Wait here  (W)" : "Wait / stay  (W)",
        enabled: true, kind: "plain",
      });
    }
    state.actions.push({ id: "end", label: "END TURN  (E)", enabled: true, kind: "end" });
  } else {
    state.actions.push({ id: "none", label: "Crows are moving...", enabled: false, kind: "plain" });
  }
}

function log(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 6);
}

function floater(state, unit, text, color) {
  const { px, py } = tileCenter(unit.x, unit.y);
  state.floaters.push({ px, py: py - 44, text, color, life: 1.6 });
}

let audioCtx = null;
function beep(freq, dur = 0.09, type = "triangle") {
  try {
    if (typeof window === "undefined") return;
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch { /* sound is decoration, never a blocker */ }
}

export function selectUnit(state, unit) {
  state.selectedId = unit ? unit.id : null;
  state.preview = null;
  state.previewTargetId = null;
  state.stage = "select";
  state.preMove = null;
  if (unit) beep(520, 0.05);
  refreshDerived(state);
}

function moveSelectedTo(state, node) {
  const unit = selectedUnit(state);
  state.preMove = { x: unit.x, y: unit.y };
  unit.movedTiles = Math.max(0, node.path.length - 1);
  unit.x = node.x; unit.y = node.y;
  state.stage = "moved";
  beep(340, 0.07);
  log(state, unit.name + " moves to the " +
    terrainAt(state.map, unit.x, unit.y).name.toLowerCase() + ".");
  refreshDerived(state);
}

function openPreview(state, target) {
  const unit = selectedUnit(state);
  if (unit.classKey === "healer" && target.side === "ally") {
    const heal = healPreview(unit, target);
    state.preview = { kind: "heal", attacker: unit, defender: target, amount: heal.amount };
  } else {
    state.preview = {
      kind: "attack", attacker: unit, defender: target,
      forecast: combatPreview(state.map, unit, unit.x, unit.y, target),
      shove: !!shoveTarget(state.map, state.units, unit, target),
    };
  }
  state.previewTargetId = target.id;
  beep(660, 0.06);
  refreshDerived(state);
}

function finishUnitTurn(state, unit) {
  unit.acted = true;
  state.selectedId = null;
  state.preview = null;
  state.previewTargetId = null;
  state.stage = "select";
  state.preMove = null;
  refreshDerived(state);
  checkMapEnd(state);
}

export function confirmPreview(state) {
  const p = state.preview;
  if (!p) return;
  const unit = p.attacker, target = p.defender;
  if (p.kind === "heal") {
    target.hp = Math.min(target.maxHp, target.hp + p.amount);
    state.stats.heals++;
    floater(state, target, "+" + p.amount + " HP", "#3ecf6e");
    log(state, unit.name + " mends " + target.name + " for " + p.amount + " HP.");
    beep(880, 0.14, "sine");
    finishUnitTurn(state, unit);
    return;
  }
  const report = resolveStrike(state.map, unit, unit.x, unit.y, target);
  floater(state, target, report.text, report.hit ? "#ffd94d" : "#ffffff");
  log(state, unit.name + " strikes " + target.name + ": " + report.text + ".");
  beep(report.hit ? 180 : 240, 0.12, "square");
  if (report.defeated) state.stats.defeats++;

  if (report.hit && target.hp > 0) {
    const shove = shoveTarget(state.map, state.units, unit, target);
    if (shove) {
      target.x = shove.x; target.y = shove.y;
      floater(state, target, "SHOVED!", "#ffb020");
      log(state, "Shove! " + target.name + " is pushed out of cover.");
    }
  }
  if (target.hp > 0 && canHitFrom(state.map, target, target.x, target.y, unit)) {
    const counter = resolveStrike(state.map, target, target.x, target.y, unit);
    floater(state, unit, counter.text, counter.hit ? "#ff8a7a" : "#ffffff");
    log(state, target.name + " counters: " + counter.text + ".");
  }
  finishUnitTurn(state, unit);
}

function checkMapEnd(state) {
  if (state.overlay) return true;
  const crows = livingUnits(state.units, "enemy").length;
  const knights = livingUnits(state.units, "ally").length;
  if (crows === 0) {
    state.phase = "won";
    const last = state.mapIndex >= MAPS.length - 1;
    state.overlay = {
      title: last ? "BANNER RECOVERED!" : "MAP CLEAR!",
      lines: [
        "Cleared in " + state.turn + " turns",
        knights + " of 5 knights still standing",
        state.stats.defeats + " crows defeated, " + state.stats.heals + " mends cast",
        last ? "The autumn festival can begin!"
             : "The crows retreat deeper into the valley...",
      ],
      button: last ? "PLAY AGAIN" : "NEXT MAP  ->",
      next: last ? 0 : state.mapIndex + 1,
    };
    beep(784, 0.25, "sine");
    refreshDerived(state);
    return true;
  }
  if (knights === 0) {
    state.phase = "lost";
    state.overlay = {
      title: "THE KNIGHTS FALL",
      lines: [
        "The crows keep the banner... this time.",
        "Try holding forests and forts, shoving crows",
        "out of cover, and mending before you charge.",
      ],
      button: "RETRY MAP",
      next: state.mapIndex,
    };
    refreshDerived(state);
    return true;
  }
  return false;
}

function fortHealing(state, side) {
  for (const unit of livingUnits(state.units, side)) {
    if (terrainAt(state.map, unit.x, unit.y).name === "Old Fort" && unit.hp < unit.maxHp) {
      unit.hp = Math.min(unit.maxHp, unit.hp + 4);
      floater(state, unit, "+4 fort", "#3ecf6e");
      log(state, unit.name + " recovers 4 HP on the fort.");
    }
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function endPlayerTurn(state, redraw) {
  if (state.phase !== "player" || state.overlay) return;
  state.selectedId = null;
  state.preview = null;
  state.previewTargetId = null;
  state.phase = "enemy";
  state.banner = { text: "CROW PHASE", color: "#7c1d12", life: 1.2 };
  for (const u of livingUnits(state.units, "enemy")) u.acted = false;
  fortHealing(state, "enemy");
  refreshDerived(state);
  redraw();
  await sleep(650);

  for (const crow of livingUnits(state.units, "enemy")) {
    if (checkMapEnd(state)) { redraw(); return; }
    const plan = planCrowMove(state.map, state.units, crow);
    if (!plan) continue;
    crow.movedTiles = Math.max(0, plan.moveTo.path.length - 1);
    crow.x = plan.moveTo.x; crow.y = plan.moveTo.y;
    state.selectedId = crow.id;
    refreshDerived(state);
    redraw();
    await sleep(420);
    if (plan.target && plan.target.hp > 0 &&
        canHitFrom(state.map, crow, crow.x, crow.y, plan.target)) {
      const report = resolveStrike(state.map, crow, crow.x, crow.y, plan.target);
      floater(state, plan.target, report.text, report.hit ? "#ff8a7a" : "#ffffff");
      log(state, crow.name + " strikes " + plan.target.name + ": " + report.text + ".");
      beep(report.hit ? 150 : 220, 0.12, "square");
      redraw();
      await sleep(520);
      const target = plan.target;
      if (target.hp > 0 && canHitFrom(state.map, target, target.x, target.y, crow)) {
        const counter = resolveStrike(state.map, target, target.x, target.y, crow);
        floater(state, crow, counter.text, counter.hit ? "#ffd94d" : "#ffffff");
        log(state, target.name + " counters: " + counter.text + ".");
        if (counter.defeated) state.stats.defeats++;
        redraw();
        await sleep(460);
      }
    }
    crow.acted = true;
    if (checkMapEnd(state)) { redraw(); return; }
  }

  state.turn++;
  state.phase = "player";
  state.selectedId = null;
  state.banner = { text: "PLAYER PHASE - TURN " + state.turn, color: "#1d6e3e", life: 1.2 };
  for (const u of livingUnits(state.units, "ally")) { u.acted = false; u.movedTiles = 0; }
  fortHealing(state, "ally");
  log(state, "Turn " + state.turn + ". Your knights are ready.");
  refreshDerived(state);
  redraw();
}

export function handleBoardClick(state, tile, redraw) {
  if (state.phase !== "player" || state.overlay) return;
  state.cursor = tile;
  const clicked = unitAt(state.units, tile.x, tile.y);
  const unit = selectedUnit(state);

  if (state.preview && clicked && clicked.id === state.previewTargetId) {
    confirmPreview(state);
    redraw();
    return;
  }
  if (unit && unit.side === "ally" && !unit.acted && state.stage === "moved" && clicked) {
    const dist = Math.abs(clicked.x - unit.x) + Math.abs(clicked.y - unit.y);
    if (clicked.side === "enemy" && canHitFrom(state.map, unit, unit.x, unit.y, clicked)) {
      openPreview(state, clicked); redraw(); return;
    }
    if (unit.classKey === "healer" && clicked.side === "ally" &&
        clicked.id !== unit.id && dist <= 2 && clicked.hp < clicked.maxHp) {
      openPreview(state, clicked); redraw(); return;
    }
  }
  if (unit && unit.side === "ally" && !unit.acted && state.stage === "select") {
    const node = state.reachable.find((n) => n.x === tile.x && n.y === tile.y);
    if (node && (node.x !== unit.x || node.y !== unit.y)) {
      moveSelectedTo(state, node); redraw(); return;
    }
    if (node) { state.stage = "moved"; refreshDerived(state); redraw(); return; }
  }
  if (clicked) selectUnit(state, clicked);
  else selectUnit(state, null);
  redraw();
}

export function handleAction(state, actionId, redraw, restart) {
  if (actionId === "overlay" && state.overlay) { restart(state.overlay.next); return; }
  if (actionId === "confirm") { confirmPreview(state); redraw(); return; }
  if (actionId === "back") {
    state.preview = null; state.previewTargetId = null;
    refreshDerived(state); redraw(); return;
  }
  if (actionId === "wait") {
    const unit = selectedUnit(state);
    if (unit) { log(state, unit.name + " waits."); finishUnitTurn(state, unit); }
    redraw(); return;
  }
  if (actionId === "end") { endPlayerTurn(state, redraw); }
}

export function tick(state, dt) {
  for (const f of state.floaters) { f.life -= dt; f.py -= dt * 26; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 2);
  if (state.banner) {
    state.banner.life -= dt;
    if (state.banner.life <= 0) state.banner = null;
  }
}

export function drawGame(ctx, state) {
  ctx.fillStyle = "#f7e3b0";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBar(ctx, state);
  drawBoard(ctx, state);
  drawUnits(ctx, state);
  drawPanel(ctx, state);
  drawBanner(ctx, state);
  drawOverlay(ctx, state);
}

// ---- Screenshot scenes: real game states, arranged mid-story. ----
function place(state, side, index, x, y, hp) {
  const unit = state.units.filter((u) => u.side === side)[index];
  unit.x = x; unit.y = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

export function createScene(name) {
  if (name === "start") {
    const state = createGame(0);
    state.cursor = { x: 1, y: 3 };
    state.log = ["Turn 1. Click a knight to see BLUE move tiles and the RED weapon ring.",
      state.map.intro];
    refreshDerived(state);
    return state;
  }
  if (name === "combo") {
    const state = createGame(1);
    state.turn = 4;
    const spear = place(state, "ally", 0, 4, 4, 15);
    place(state, "ally", 1, 1, 5, 18);
    const healer = place(state, "ally", 2, 5, 5, 17);
    place(state, "ally", 3, 7, 5, 20);
    place(state, "ally", 4, 3, 5, 11);
    place(state, "enemy", 0, 2, 3, 9);
    place(state, "enemy", 1, 2, 1, 15);
    place(state, "enemy", 2, 5, 2, 22);
    place(state, "enemy", 3, 7, 3, 18);
    place(state, "enemy", 4, 7, 1, 12);
    place(state, "enemy", 5, 4, 1, 18);
    place(state, "enemy", 6, 6, 2, 30);
    spear.acted = true;
    selectUnit(state, healer);
    state.stage = "moved";
    const wounded = state.units.filter((u) => u.side === "ally")[4];
    wounded.x = 4; wounded.y = 5;
    openPreview(state, wounded);
    const crow = state.units.filter((u) => u.side === "enemy")[0];
    floater(state, crow, "MISS - forest cover", "#ffffff");
    state.floaters[0].life = 2;
    state.log = [
      "Mochi shoved the Crow Blade out of the forest - avoid bonus gone.",
      "Sora's arrow missed: MISS - forest cover. Shove first, shoot second.",
      "Yuki mends Hana so the line holds another turn.",
    ];
    refreshDerived(state);
    return state;
  }
  if (name === "victory") {
    const state = createGame(0);
    state.turn = 6;
    place(state, "ally", 0, 7, 3, 14);
    place(state, "ally", 1, 6, 2, 18);
    place(state, "ally", 2, 6, 4, 12);
    place(state, "ally", 3, 8, 4, 20);
    place(state, "ally", 4, 7, 5, 9);
    for (const crow of livingUnits(state.units, "enemy")) crow.hp = 0;
    state.stats = { defeats: 6, heals: 2 };
    state.log = ["The last crow flees over the river. The bridge is ours."];
    state.selectedId = state.units.filter((u) => u.side === "ally")[0].id;
    checkMapEnd(state);
    refreshDerived(state);
    return state;
  }
  // Cover: mid-battle on map 2, archer on a hill, preview open.
  const state = createGame(1);
  state.turn = 3;
  const spear = place(state, "ally", 0, 4, 4, 19);
  const archer = place(state, "ally", 1, 1, 5, 18);
  place(state, "ally", 2, 5, 6, 17);
  place(state, "ally", 3, 8, 5, 22);
  place(state, "ally", 4, 6, 5, 16);
  const targetCrow = place(state, "enemy", 0, 2, 4, 13);
  place(state, "enemy", 1, 2, 1, 15);
  place(state, "enemy", 2, 5, 2, 24);
  place(state, "enemy", 3, 7, 3, 18);
  place(state, "enemy", 4, 7, 1, 12);
  place(state, "enemy", 5, 4, 1, 18);
  place(state, "enemy", 6, 6, 2, 30);
  spear.acted = true;
  selectUnit(state, archer);
  state.stage = "moved";
  openPreview(state, targetCrow);
  // Show the move diamond too: the cover must prove movement at a glance.
  state.reachable = [...reachableTiles(state.map, state.units, archer).values()];
  state.log = [
    "Mochi shoved a crow out of the trees. Now Sora shoots from the hill.",
    "Hill: bow range 4, +8 HIT.",
    "Turn 3. Five knights, seven crows, one banner to win back.",
  ];
  const brute = state.units.filter((u) => u.side === "enemy")[2];
  floater(state, brute, "-6", "#ffd94d");
  state.floaters[0].life = 2;
  return state;
}

// ---- Browser boot (skipped when the screenshot tool imports this file). ----
if (typeof document !== "undefined") {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const params = new URLSearchParams(location.search);
  let state = params.get("shot")
    ? createScene(params.get("shot"))
    : createGame(0);
  const redraw = () => drawGame(ctx, state);
  const restart = (mapIndex) => { state = createGame(mapIndex); redraw(); };

  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (VIEW_W / rect.width);
    const py = (event.clientY - rect.top) * (VIEW_H / rect.height);
    for (let i = 0; i < state.actions.length; i++) {
      const r = actionRect(i);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        if (state.actions[i].enabled) handleAction(state, state.actions[i].id, redraw, restart);
        return;
      }
    }
    if (state.overlay && px >= 250 && px <= 550 && py >= 436 && py <= 492) {
      restart(state.overlay.next);
      return;
    }
    const tile = tileAtPixel(px, py);
    if (tile) handleBoardClick(state, tile, redraw);
  });

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "enter") {
      if (state.overlay) restart(state.overlay.next);
      else if (state.preview) { confirmPreview(state); redraw(); }
      else if (state.cursor) handleBoardClick(state, state.cursor, redraw);
    } else if (key === "escape") {
      handleAction(state, "back", redraw, restart);
      selectUnit(state, null); redraw();
    } else if (key === "e") {
      endPlayerTurn(state, redraw);
    } else if (key === "w") {
      handleAction(state, "wait", redraw, restart);
    } else if (key === "tab") {
      event.preventDefault();
      const ready = livingUnits(state.units, "ally").filter((u) => !u.acted);
      if (ready.length) {
        const idx = ready.findIndex((u) => u.id === state.selectedId);
        const next = ready[(idx + 1) % ready.length];
        state.cursor = { x: next.x, y: next.y };
        selectUnit(state, next);
        redraw();
      }
    } else if (key.startsWith("arrow")) {
      event.preventDefault();
      const cur = state.cursor || { x: 0, y: 0 };
      const dx = key === "arrowright" ? 1 : key === "arrowleft" ? -1 : 0;
      const dy = key === "arrowdown" ? 1 : key === "arrowup" ? -1 : 0;
      state.cursor = {
        x: Math.max(0, Math.min(9, cur.x + dx)),
        y: Math.max(0, Math.min(7, cur.y + dy)),
      };
      redraw();
    }
  });

  let last = performance.now();
  const frame = (now) => {
    tick(state, Math.min(0.05, (now - last) / 1000));
    last = now;
    redraw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Board rendering: a bright parchment valley, big readable tiles, and
// range overlays that tint the ground without ever hiding it. Blue is
// where you can walk, red is where you can strike, green is a heal.

import { COLS, ROWS, terrainKeyAt } from "./board-terrain.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 76;
export const BOARD_X = 28;
export const BOARD_Y = 88;
export const PANEL_X = 812;

export function tileCenter(x, y) {
  return { px: BOARD_X + x * TILE + TILE / 2, py: BOARD_Y + y * TILE + TILE / 2 };
}

export function tileAtPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

// Deterministic per-tile speckle so the meadow looks hand-painted but
// never flickers between frames or screenshots.
function speckle(x, y, n) {
  let s = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  s = (s ^ (s >> 13)) * 1274126177 >>> 0;
  return ((s ^ (s >> 16)) >>> 0) / 4294967295;
}

function drawMeadow(ctx, px, py, x, y) {
  ctx.fillStyle = (x + y) % 2 ? "#f2d98c" : "#eed184";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = "rgba(190,140,60,0.35)";
  for (let i = 0; i < 5; i++) {
    const sx = px + 8 + speckle(x, y, i) * (TILE - 16);
    const sy = py + 8 + speckle(y, x, i + 9) * (TILE - 16);
    ctx.fillRect(sx, sy, 7, 2.5);
  }
  if (speckle(x, y, 21) > 0.58) {
    ctx.fillStyle = "#e4572e";
    const fx = px + 14 + speckle(x, y, 22) * 44;
    const fy = py + 14 + speckle(x, y, 23) * 44;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath(); ctx.arc(fx, fy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawForest(ctx, px, py, x, y) {
  ctx.fillStyle = "#cfe3a0";
  ctx.fillRect(px, py, TILE, TILE);
  const trees = [[20, 24, 17], [52, 18, 14], [38, 48, 19], [62, 54, 13], [14, 58, 12]];
  for (const [ox, oy, r] of trees) {
    ctx.fillStyle = "#7a4a21";
    ctx.fillRect(px + ox - 3, py + oy + r - 4, 6, 10);
    const warm = speckle(x + ox, y + oy, 3);
    ctx.fillStyle = warm > 0.55 ? "#d94f30" : warm > 0.28 ? "#e8833a" : "#2e7d4f";
    ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,240,200,0.5)";
    ctx.beginPath(); ctx.arc(px + ox - r * 0.35, py + oy - r * 0.35, r * 0.42, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHill(ctx, px, py) {
  ctx.fillStyle = "#e8c98a";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = "#d9ae62";
  ctx.beginPath();
  ctx.moveTo(px + 4, py + TILE - 6);
  ctx.quadraticCurveTo(px + TILE / 2, py + 6, px + TILE - 4, py + TILE - 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(150,105,45,0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + 16, py + TILE - 18);
  ctx.quadraticCurveTo(px + TILE / 2, py + 24, px + TILE - 16, py + TILE - 18);
  ctx.stroke();
  ctx.fillStyle = "#fff7dd";
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2 - 10, py + 22);
  ctx.quadraticCurveTo(px + TILE / 2, py + 12, px + TILE / 2 + 10, py + 22);
  ctx.quadraticCurveTo(px + TILE / 2, py + 28, px + TILE / 2 - 10, py + 22);
  ctx.fill();
}

function drawRiver(ctx, px, py, x, y) {
  ctx.fillStyle = "#4aa3d8";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const wy = py + 16 + i * 22 + speckle(x, y, i) * 6;
    ctx.beginPath();
    ctx.moveTo(px + 8, wy);
    ctx.quadraticCurveTo(px + 26, wy - 7, px + 42, wy);
    ctx.quadraticCurveTo(px + 56, wy + 6, px + TILE - 8, wy - 2);
    ctx.stroke();
  }
}

function drawBridge(ctx, px, py) {
  drawRiver(ctx, px, py, 0, 0);
  ctx.fillStyle = "#a9743f";
  ctx.fillRect(px, py + 14, TILE, TILE - 28);
  ctx.fillStyle = "#c08a4e";
  for (let i = 0; i < 5; i++) ctx.fillRect(px + 3 + i * 15, py + 17, 11, TILE - 34);
  ctx.fillStyle = "#7a4a21";
  ctx.fillRect(px, py + 10, TILE, 7);
  ctx.fillRect(px, py + TILE - 17, TILE, 7);
}

function drawFort(ctx, px, py) {
  ctx.fillStyle = "#d8cfc0";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = "#b8ab94";
  ctx.fillRect(px + 8, py + 18, TILE - 16, TILE - 26);
  ctx.fillStyle = "#9a8a70";
  for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 16, py + 8, 11, 14);
  ctx.fillStyle = "#6e5f49";
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2 - 9, py + TILE - 8);
  ctx.lineTo(px + TILE / 2 - 9, py + 44);
  ctx.quadraticCurveTo(px + TILE / 2, py + 34, px + TILE / 2 + 9, py + 44);
  ctx.lineTo(px + TILE / 2 + 9, py + TILE - 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d94f30";
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2, py + 2);
  ctx.lineTo(px + TILE / 2 + 20, py + 8);
  ctx.lineTo(px + TILE / 2, py + 15);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#6e5f49"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px + TILE / 2, py + 2); ctx.lineTo(px + TILE / 2, py + 22); ctx.stroke();
}

const TILE_PAINTERS = {
  plain: drawMeadow, forest: drawForest, hill: drawHill,
  river: drawRiver, bridge: drawBridge, fort: drawFort,
};

export function drawBoard(ctx, state) {
  // Parchment frame with a stitched border.
  ctx.fillStyle = "#8a5a2b";
  roundRect(ctx, BOARD_X - 12, BOARD_Y - 12, COLS * TILE + 24, ROWS * TILE + 24, 18);
  ctx.fill();
  ctx.fillStyle = "#a9743f";
  roundRect(ctx, BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12, 12);
  ctx.fill();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      TILE_PAINTERS[terrainKeyAt(state.map, x, y)](ctx, px, py, x, y);
    }
  }

  // Range overlays: translucent tints plus a bold rim, board still visible.
  drawOverlay(ctx, state.reachable, "rgba(37,99,235,0.34)", "rgba(20,70,200,0.9)");
  drawOverlay(ctx, state.threat, "rgba(217,48,49,0.22)", "rgba(190,25,35,0.9)");
  drawOverlay(ctx, state.healTiles, "rgba(46,190,110,0.45)", "rgba(18,140,80,0.95)");
  // Blue rims again on top, so movement stays readable inside the red ring.
  for (const t of state.reachable || []) {
    ctx.strokeStyle = "rgba(20,70,200,0.95)";
    ctx.lineWidth = 3.5;
    ctx.strokeRect(BOARD_X + t.x * TILE + 3.5, BOARD_Y + t.y * TILE + 3.5, TILE - 7, TILE - 7);
  }

  // Grid lines last so every tile edge reads at thumbnail size.
  ctx.strokeStyle = "rgba(110,75,35,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= COLS; x++) {
    ctx.moveTo(BOARD_X + x * TILE, BOARD_Y);
    ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE);
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.moveTo(BOARD_X, BOARD_Y + y * TILE);
    ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE);
  }
  ctx.stroke();

  if (state.cursor) {
    const { px, py } = { px: BOARD_X + state.cursor.x * TILE, py: BOARD_Y + state.cursor.y * TILE };
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    ctx.strokeStyle = "#d94f30";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
  }
}

function drawOverlay(ctx, tiles, fill, rim) {
  if (!tiles || !tiles.length) return;
  for (const t of tiles) {
    const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
    ctx.fillStyle = fill;
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

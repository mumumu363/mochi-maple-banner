// Unit rendering. Knights are round white mochi with a class hat and a
// big weapon silhouette; crows are black teardrops with beaks and wings.
// Every unit carries a fat HP bar and a class letter badge, so the whole
// battle reads even when the screenshot is shrunk to a thumbnail.

import { CLASSES } from "./units-classes.js";
import { tileCenter, TILE } from "./render-board.js";

export function drawUnits(ctx, state) {
  const sorted = [...state.units].filter((u) => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, state, unit);
  for (const f of state.floaters) drawFloater(ctx, f);
}

function drawUnit(ctx, state, unit) {
  const { px, py } = tileCenter(unit.x, unit.y);
  const c = CLASSES[unit.classKey];
  const selected = state.selectedId === unit.id;
  const targeted = state.previewTargetId === unit.id;
  const dimmed = unit.side === "ally" && unit.acted && state.phase === "player";

  // Soft shadow and team ring.
  ctx.fillStyle = "rgba(90,60,20,0.30)";
  ctx.beginPath(); ctx.ellipse(px, py + 27, 27, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === "ally" ? "#2563eb" : "#c81e2b";
  ctx.lineWidth = selected || targeted ? 6 : 4;
  ctx.beginPath(); ctx.ellipse(px, py + 26, 30, 11, 0, 0, Math.PI * 2); ctx.stroke();
  if (selected) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, py - 2, 36, 0, Math.PI * 2); ctx.stroke();
  }
  if (targeted) {
    ctx.strokeStyle = "#ff2d2d";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(px, py - 2, 37, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.55;
  if (unit.side === "ally") drawKnight(ctx, px, py, unit, c);
  else drawCrow(ctx, px, py, unit, c);
  ctx.restore();

  if (unit.flash > 0) {
    ctx.fillStyle = "rgba(255,60,40," + (unit.flash * 0.45) + ")";
    ctx.beginPath(); ctx.arc(px, py - 2, 32, 0, Math.PI * 2); ctx.fill();
  }
  drawHpBar(ctx, px, py, unit, c);
}

function drawKnight(ctx, px, py, unit, c) {
  // Pony first for the rider, so the mochi sits on top of it.
  if (unit.classKey === "rider") {
    ctx.fillStyle = "#b07a45";
    ctx.beginPath(); ctx.ellipse(px, py + 16, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 26, py + 6, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7a4a21";
    ctx.beginPath(); ctx.ellipse(px - 28, py + 12, 7, 14, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(px - 20, py + 26, 7, 12);
    ctx.fillRect(px + 14, py + 26, 7, 12);
    ctx.fillStyle = "#2b2118";
    ctx.beginPath(); ctx.arc(px + 30, py + 4, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  const bodyY = unit.classKey === "rider" ? py - 10 : py;
  // Round mochi body with a warm outline.
  ctx.fillStyle = "#fffaf0";
  ctx.strokeStyle = "#8a5a2b";
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(px, bodyY, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Rosy cheeks and determined eyes.
  ctx.fillStyle = "rgba(244,130,130,0.75)";
  ctx.beginPath(); ctx.arc(px - 13, bodyY + 6, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 13, bodyY + 6, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath(); ctx.arc(px - 8, bodyY - 2, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 8, bodyY - 2, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#2b2118"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, bodyY + 4, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

  // Class hat + weapon: the silhouette that names the job.
  ctx.fillStyle = c.color;
  if (unit.classKey === "spear") {
    ctx.beginPath();
    ctx.moveTo(px - 17, bodyY - 16); ctx.lineTo(px, bodyY - 38); ctx.lineTo(px + 17, bodyY - 16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px + 14, bodyY + 22); ctx.lineTo(px + 34, bodyY - 30); ctx.stroke();
    ctx.fillStyle = "#d7dee8";
    ctx.beginPath();
    ctx.moveTo(px + 34, bodyY - 44); ctx.lineTo(px + 41, bodyY - 26); ctx.lineTo(px + 27, bodyY - 27);
    ctx.closePath(); ctx.fill();
  } else if (unit.classKey === "archer") {
    ctx.beginPath(); ctx.arc(px, bodyY - 15, 17, Math.PI, 0); ctx.fill();
    ctx.fillRect(px - 20, bodyY - 17, 40, 6);
    ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(px + 24, bodyY, 24, -1.15, 1.15); ctx.stroke();
    ctx.strokeStyle = "#fff7dd"; ctx.lineWidth = 2;
    const bx = px + 24 + Math.cos(1.15) * 24, by = bodyY + Math.sin(1.15) * 24;
    const tx = px + 24 + Math.cos(-1.15) * 24, ty = bodyY + Math.sin(-1.15) * 24;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = "#5b3a1a"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(px + 16, bodyY); ctx.lineTo(px + 48, bodyY); ctx.stroke();
    ctx.fillStyle = "#d7dee8";
    ctx.beginPath();
    ctx.moveTo(px + 56, bodyY); ctx.lineTo(px + 45, bodyY - 5); ctx.lineTo(px + 45, bodyY + 5);
    ctx.closePath(); ctx.fill();
  } else if (unit.classKey === "healer") {
    ctx.beginPath(); ctx.arc(px, bodyY - 14, 18, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(px, bodyY - 32, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px + 22, bodyY + 24); ctx.lineTo(px + 30, bodyY - 26); ctx.stroke();
    ctx.fillStyle = "rgba(255,217,77,0.35)";
    ctx.beginPath(); ctx.arc(px + 31, bodyY - 32, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(px + 31, bodyY - 32, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff7dd";
    ctx.fillRect(px + 28.5, bodyY - 38, 5, 12);
    ctx.fillRect(px + 25, bodyY - 34.5, 12, 5);
  } else if (unit.classKey === "rider") {
    ctx.beginPath(); ctx.arc(px, bodyY - 14, 18, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath();
    ctx.moveTo(px - 4, bodyY - 30); ctx.quadraticCurveTo(px - 26, bodyY - 40, px - 30, bodyY - 18);
    ctx.quadraticCurveTo(px - 14, bodyY - 24, px - 2, bodyY - 20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#5b3a1a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px + 16, bodyY + 10); ctx.lineTo(px + 44, bodyY - 8); ctx.stroke();
    ctx.fillStyle = "#d7dee8";
    ctx.beginPath();
    ctx.moveTo(px + 54, bodyY - 12); ctx.lineTo(px + 42, bodyY - 14); ctx.lineTo(px + 44, bodyY - 3);
    ctx.closePath(); ctx.fill();
  }
}

function drawCrow(ctx, px, py, unit, c) {
  const big = unit.classKey === "crowBrute" || unit.classKey === "boss" ? 1.18 : 1;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(big, big);
  // Wings spread behind the body.
  ctx.fillStyle = "#2e2a3a";
  ctx.beginPath(); ctx.ellipse(-24, 2, 16, 9, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(24, 2, 16, 9, 0.7, 0, Math.PI * 2); ctx.fill();
  // Teardrop body.
  ctx.fillStyle = c.color;
  ctx.strokeStyle = "#0b0910";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(24, -18, 22, 8);
  ctx.quadraticCurveTo(20, 28, 0, 30);
  ctx.quadraticCurveTo(-20, 28, -22, 8);
  ctx.quadraticCurveTo(-24, -18, 0, -30);
  ctx.fill(); ctx.stroke();
  // Belly sheen, angry eyes, orange beak.
  ctx.fillStyle = "rgba(140,130,180,0.35)";
  ctx.beginPath(); ctx.ellipse(0, 12, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath(); ctx.arc(-8, -12, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -12, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14101c";
  ctx.beginPath(); ctx.arc(-8, -12, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -12, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#14101c"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-4, -16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -20); ctx.lineTo(4, -16); ctx.stroke();
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(0, 6);
  ctx.closePath(); ctx.fill();
  // Red scarf for every bandit; a gold crown-band for the captain.
  ctx.fillStyle = unit.classKey === "boss" ? "#ffd94d" : "#c81e2b";
  ctx.fillRect(-15, -2, 30, 7);
  if (unit.classKey === "boss") {
    ctx.beginPath();
    ctx.moveTo(-14, -26); ctx.lineTo(-14, -38); ctx.lineTo(-6, -30);
    ctx.lineTo(0, -40); ctx.lineTo(6, -30); ctx.lineTo(14, -38); ctx.lineTo(14, -26);
    ctx.closePath(); ctx.fill();
  }
  if (unit.classKey === "crowBow") {
    ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(26, 0, 20, -1.1, 1.1); ctx.stroke();
  } else if (unit.classKey === "crowBlade" || unit.classKey === "boss") {
    ctx.strokeStyle = "#d7dee8"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(20, 14); ctx.lineTo(36, -12); ctx.stroke();
  } else if (unit.classKey === "crowBrute") {
    ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(22, 20); ctx.lineTo(34, -16); ctx.stroke();
    ctx.fillStyle = "#8d99ae";
    ctx.beginPath(); ctx.arc(35, -19, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawHpBar(ctx, px, py, unit, c) {
  const w = 58, h = 11, x = px - w / 2, y = py + TILE / 2 - 15;
  ctx.fillStyle = "rgba(30,20,10,0.85)";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  const ratio = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = ratio > 0.5 ? "#3ecf6e" : ratio > 0.25 ? "#ffb020" : "#ff4040";
  ctx.fillRect(x, y, w * ratio, h);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(unit.hp + "/" + unit.maxHp, px, y + h / 2 + 0.5);
  // Class letter badge, top-left of the tile.
  ctx.fillStyle = c.color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px - 27, py - 27, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillText(c.letter, px - 27, py - 26.5);
}

function drawFloater(ctx, f) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, f.life);
  ctx.font = "bold " + (f.text.length > 12 ? 23 : 30) + "px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(40,25,10,0.9)";
  ctx.strokeText(f.text, f.px, f.py);
  ctx.fillStyle = f.color;
  ctx.fillText(f.text, f.px, f.py);
  ctx.restore();
}

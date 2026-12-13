// Combat maths and the honest preview panel: before you commit, the game
// shows the hit chance, the damage, the counter, and exactly which piece
// of terrain is helping whom. A miss always explains itself.

import { terrainAt, terrainKeyAt } from "./board-terrain.js";
import { CLASSES } from "./units-classes.js";
import { canHitFrom } from "./move-range.js";

export function strikeForecast(map, attacker, ax, ay, defender) {
  const atkClass = CLASSES[attacker.classKey];
  const defClass = CLASSES[defender.classKey];
  const atkTerrain = terrainAt(map, ax, ay);
  const defTerrain = terrainAt(map, defender.x, defender.y);
  const notes = [];

  let power = atkClass.atk;
  if (terrainKeyAt(map, ax, ay) === "hill" && atkClass.maxRange > 1) {
    power += 1; notes.push("hill +1 ATK");
  }
  if (attacker.classKey === "rider" && attacker.movedTiles >= 4) {
    power += 3; notes.push("charge +3 ATK");
  }
  const guard = defClass.def + defTerrain.defense;
  if (defTerrain.defense > 0) notes.push(defTerrain.name + " +" + defTerrain.defense + " DEF");
  const damage = Math.max(1, power - guard);

  let hit = 92 - defTerrain.avoid;
  if (defTerrain.avoid > 0) notes.push(defTerrain.name + " avoid +" + defTerrain.avoid);
  if (attacker.classKey === "archer" && terrainKeyAt(map, ax, ay) === "hill") {
    hit += 8; notes.push("high shot +8 HIT");
  }
  hit = Math.max(35, Math.min(100, hit));
  return { damage, hit, notes, kills: damage >= defender.hp };
}

// Full exchange preview: your strike, then the counter if they survive
// and you are standing inside their weapon range.
export function combatPreview(map, attacker, ax, ay, defender) {
  const strike = strikeForecast(map, attacker, ax, ay, defender);
  let counter = null;
  if (!strike.kills && canHitFrom(map, defender, defender.x, defender.y, { x: ax, y: ay })) {
    counter = strikeForecast(map, defender, defender.x, defender.y, attacker);
  }
  return { strike, counter };
}

// Resolves one strike. Returns a report the UI turns into floating text:
// "HIT -7", or "MISS - forest cover" so a whiff never feels random-cruel.
export function resolveStrike(map, attacker, ax, ay, defender, roll) {
  const forecast = strikeForecast(map, attacker, ax, ay, defender);
  const r = roll === undefined ? Math.random() * 100 : roll;
  if (r >= forecast.hit) {
    const cover = terrainAt(map, defender.x, defender.y);
    const reason = cover.avoid > 0 ? cover.name.toLowerCase() + " cover" : "dodged";
    return { hit: false, damage: 0, text: "MISS - " + reason, forecast };
  }
  defender.hp = Math.max(0, defender.hp - forecast.damage);
  defender.flash = 1;
  return {
    hit: true, damage: forecast.damage, defeated: defender.hp <= 0,
    text: "-" + forecast.damage + (defender.hp <= 0 ? "  DEFEATED!" : ""),
    forecast,
  };
}

// Spear shove: after a hit, push the foe one tile directly away if that
// tile is free and walkable. Shoving a crow out of a forest drops its
// avoid bonus for the archer waiting behind you: the core combo.
export function shoveTarget(map, units, attacker, defender) {
  if (attacker.classKey !== "spear") return null;
  const dx = Math.sign(defender.x - attacker.x);
  const dy = Math.sign(defender.y - attacker.y);
  if (dx === 0 && dy === 0) return null;
  const nx = defender.x + dx, ny = defender.y + dy;
  const terrain = terrainAt(map, nx, ny);
  if (!terrain || terrain.moveCost >= 99) return null;
  if (units.some((u) => u.hp > 0 && u.x === nx && u.y === ny)) return null;
  return { x: nx, y: ny };
}

export const HEAL_AMOUNT = 10;

export function healPreview(healer, ally) {
  return {
    amount: Math.min(HEAL_AMOUNT, ally.maxHp - ally.hp),
    full: ally.hp >= ally.maxHp,
  };
}

// Movement and weapon ranges. Movement is a Dijkstra flood over terrain
// costs, so a forest really does slow a charge and a river really does
// force the whole army onto the bridge.

import { COLS, ROWS, terrainAt, terrainKeyAt } from "./board-terrain.js";
import { CLASSES, unitAt } from "./units-classes.js";

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Returns a Map of "x,y" -> {x, y, cost, path} for every tile the unit can
// stop on this turn. Allies may be passed through, enemies block the way.
export function reachableTiles(map, units, unit) {
  const budget = CLASSES[unit.classKey].move;
  const best = new Map();
  const startKey = unit.x + "," + unit.y;
  best.set(startKey, { x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] });
  const queue = [best.get(startKey)];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const terrain = terrainAt(map, nx, ny);
      const cost = cur.cost + terrain.moveCost;
      if (cost > budget) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const key = nx + "," + ny;
      if (best.has(key) && best.get(key).cost <= cost) continue;
      const node = { x: nx, y: ny, cost, path: [...cur.path, [nx, ny]] };
      best.set(key, node);
      queue.push(node);
    }
  }
  // A unit may pass through a friend but never share a tile with anyone.
  for (const [key, node] of [...best]) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant.id !== unit.id) best.delete(key);
  }
  return best;
}

// Weapon reach from a tile. An archer standing on a hill shoots one tile
// farther, which is why the high ground is worth fighting over.
export function weaponRangeAt(map, unit, x, y) {
  const c = CLASSES[unit.classKey];
  let max = c.maxRange;
  if (unit.classKey === "archer" && terrainKeyAt(map, x, y) === "hill") max += 1;
  if (unit.classKey === "crowBow" && terrainKeyAt(map, x, y) === "hill") max += 1;
  return { min: c.minRange, max };
}

export function tilesInWeaponRange(map, unit, x, y) {
  const { min, max } = weaponRangeAt(map, unit, x, y);
  const tiles = [];
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const d = Math.abs(tx - x) + Math.abs(ty - y);
      if (d >= min && d <= max) tiles.push({ x: tx, y: ty });
    }
  }
  return tiles;
}

// The red threat diamond shown around a selected unit: everywhere it could
// strike after moving, drawn as the union of weapon rings over its steps.
export function threatTiles(map, units, unit) {
  const seen = new Set();
  const tiles = [];
  for (const node of reachableTiles(map, units, unit).values()) {
    for (const t of tilesInWeaponRange(map, unit, node.x, node.y)) {
      const key = t.x + "," + t.y;
      if (!seen.has(key)) { seen.add(key); tiles.push(t); }
    }
  }
  return tiles;
}

export function canHitFrom(map, attacker, ax, ay, target) {
  const { min, max } = weaponRangeAt(map, attacker, ax, ay);
  const d = Math.abs(target.x - ax) + Math.abs(target.y - ay);
  return d >= min && d <= max;
}

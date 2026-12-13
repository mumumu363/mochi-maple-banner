// Crow AI. Each crow scores every tile it can reach: a killing blow is
// best, then raw damage, then hurting the frailest knight, with a small
// love of forests and forts. Archers keep their distance instead of
// walking into spear range, and nobody stands in the river.

import { terrainAt } from "./board-terrain.js";
import { livingUnits, manhattan } from "./units-classes.js";
import { reachableTiles, canHitFrom } from "./move-range.js";
import { strikeForecast } from "./combat-preview.js";

export function planCrowMove(map, units, crow) {
  const allies = livingUnits(units, "ally");
  if (!allies.length) return null;
  const reach = reachableTiles(map, units, crow);
  let best = null;

  for (const node of reach.values()) {
    for (const target of allies) {
      if (!canHitFrom(map, crow, node.x, node.y, target)) continue;
      const f = strikeForecast(map, crow, node.x, node.y, target);
      let score = f.damage * (f.hit / 100) * 10;
      if (f.kills) score += 500;
      score += (target.maxHp - target.hp) * 1.5;      // finish the wounded
      if (target.classKey === "healer") score += 25;  // silence the lantern
      const ground = terrainAt(map, node.x, node.y);
      score += ground.defense * 4 + ground.avoid * 0.15;
      if (!best || score > best.score) {
        best = { score, moveTo: node, target };
      }
    }
  }
  if (best) return best;

  // Nobody in reach: advance on the nearest knight, preferring cover,
  // and stop at the edge of weapon range rather than hugging a spear.
  const nearest = allies.reduce((a, b) =>
    manhattan(crow, a) <= manhattan(crow, b) ? a : b);
  let fallback = null;
  for (const node of reach.values()) {
    const d = Math.abs(node.x - nearest.x) + Math.abs(node.y - nearest.y);
    const ground = terrainAt(map, node.x, node.y);
    const score = -d * 10 + ground.defense * 3 + ground.avoid * 0.1;
    if (!fallback || score > fallback.score) {
      fallback = { score, moveTo: node, target: null };
    }
  }
  return fallback;
}

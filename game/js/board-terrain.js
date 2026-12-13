// Terrain definitions and the three campaign maps of the Maple Valley.
// Every tile type changes a plan: forests hide, hills extend bows,
// rivers funnel armies onto bridges, and forts mend whoever holds them.

export const COLS = 10;
export const ROWS = 8;

export const TERRAIN = {
  plain:  { name: "Meadow", moveCost: 1, defense: 0, avoid: 0,  note: "Open ground. No bonus." },
  forest: { name: "Maple Forest", moveCost: 2, defense: 2, avoid: 20, note: "DEF +2, avoid +20. Slow to cross." },
  hill:   { name: "Hill", moveCost: 2, defense: 1, avoid: 10, note: "DEF +1, avoid +10. Bows shoot +1 range." },
  river:  { name: "River", moveCost: 99, defense: 0, avoid: 0, note: "Cannot be crossed. Use a bridge." },
  bridge: { name: "Bridge", moveCost: 1, defense: 0, avoid: 0, note: "A narrow crossing. Hold it or lose it." },
  fort:   { name: "Old Fort", moveCost: 1, defense: 2, avoid: 15, note: "DEF +2, avoid +15. Heals 4 HP each turn." },
};

const TILE_BY_CHAR = {
  ".": "plain", F: "forest", H: "hill", "~": "river", B: "bridge", T: "fort",
};

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[TILE_BY_CHAR[map.grid[y][x]]];
}

export function terrainKeyAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TILE_BY_CHAR[map.grid[y][x]];
}

// Ally spawns are listed in class order: spear, archer, healer, rider, spear.
export const MAPS = [
  {
    name: "Map 1: Bridge of First Leaves",
    objective: "Defeat all 6 crows",
    intro: "The crow bandits hold the far bank. Cross the bridge, or shoot across the river from the hills.",
    grid: [
      "..F..~~.F.",
      ".H...~~...",
      "....FBB.F.",
      "..F...~~H.",
      ".H....~~..",
      "....F.BB..",
      "..F...~~.T",
      ".....H~~..",
    ],
    allies: [[1, 3], [0, 2], [0, 4], [1, 5], [2, 4]],
    enemies: [
      ["crowBlade", 7, 2], ["crowBow", 8, 1], ["crowBlade", 7, 5],
      ["crowBrute", 8, 4], ["crowBow", 9, 6], ["crowBlade", 8, 3],
    ],
  },
  {
    name: "Map 2: The Amber Hollow",
    objective: "Defeat all 7 crows",
    intro: "Maple forest and twin hills. Push crows out of cover with a spear, then let the bow finish them.",
    grid: [
      ".FF....FF.",
      ".F.H..H.F.",
      "....TT....",
      "H.F....F.H",
      "..F.FF.F..",
      ".H......H.",
      "..F.TT.F..",
      "....FF....",
    ],
    allies: [[4, 7], [3, 6], [5, 7], [6, 6], [4, 6]],
    enemies: [
      ["crowBlade", 3, 2], ["crowBow", 2, 1], ["crowBrute", 5, 2],
      ["crowBlade", 6, 3], ["crowBow", 7, 1], ["crowBlade", 4, 1],
      ["crowBrute", 6, 2],
    ],
  },
  {
    name: "Map 3: Roost of the Banner Thief",
    objective: "Defeat Captain Corvath and his band",
    intro: "The stolen festival banner flies over the old fort. Break the roost guard and take it back.",
    grid: [
      "F..TTTT..F",
      "..F.TT.F..",
      ".H......H.",
      "..FF..FF..",
      "....BB....",
      ".F.~~~~.F.",
      "..H.~~.H..",
      "....~~....",
    ],
    allies: [[3, 7], [2, 6], [4, 7], [6, 7], [5, 6]],
    enemies: [
      ["boss", 4, 0], ["crowBrute", 3, 1], ["crowBrute", 6, 1],
      ["crowBow", 2, 2], ["crowBow", 7, 2], ["crowBlade", 4, 3],
      ["crowBlade", 5, 3], ["crowBlade", 5, 0],
    ],
  },
];

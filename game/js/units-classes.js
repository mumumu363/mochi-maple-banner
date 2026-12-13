// Unit classes. Silhouette first: a spear is a long diagonal, a bow is an
// arc, a healer carries a glowing staff, a rider sits on a round pony,
// and every crow is a black teardrop with a beak.

export const CLASSES = {
  spear: {
    label: "Spear Knight", letter: "S", hp: 24, atk: 9, def: 4, move: 4,
    minRange: 1, maxRange: 1, color: "#d94f30",
    ability: "Shove: a hit pushes the foe 1 tile back, out of forest cover.",
  },
  archer: {
    label: "Maple Archer", letter: "A", hp: 18, atk: 8, def: 2, move: 4,
    minRange: 2, maxRange: 3, color: "#2e7d4f",
    ability: "High shot: +1 range from a hill. Cannot counter up close.",
  },
  healer: {
    label: "Lantern Healer", letter: "H", hp: 17, atk: 6, def: 2, move: 4,
    minRange: 1, maxRange: 2, color: "#7b4fa6",
    ability: "Mend: heal an ally for 10 HP at range 1-2, or cast a small bolt.",
  },
  rider: {
    label: "Pony Rider", letter: "R", hp: 22, atk: 8, def: 3, move: 6,
    minRange: 1, maxRange: 1, color: "#2563eb",
    ability: "Charge: +3 damage after moving 4 or more tiles.",
  },
  crowBlade: {
    label: "Crow Blade", letter: "C", hp: 18, atk: 8, def: 2, move: 4,
    minRange: 1, maxRange: 1, color: "#23202b",
    ability: "Quick and mean. Hunts your weakest knight.",
  },
  crowBow: {
    label: "Crow Archer", letter: "C", hp: 15, atk: 7, def: 1, move: 4,
    minRange: 2, maxRange: 3, color: "#3a3348",
    ability: "Shoots from the trees. Rush it to shut it down.",
  },
  crowBrute: {
    label: "Crow Brute", letter: "C", hp: 30, atk: 10, def: 5, move: 3,
    minRange: 1, maxRange: 1, color: "#17141f",
    ability: "A wall of feathers. Shove it, surround it, wear it down.",
  },
  boss: {
    label: "Captain Corvath", letter: "B", hp: 36, atk: 11, def: 5, move: 4,
    minRange: 1, maxRange: 2, color: "#0f0d16",
    ability: "The banner thief. Throws knives at range 1-2 and mends on his fort.",
  },
};

const ALLY_ORDER = ["spear", "archer", "healer", "rider", "spear"];
const ALLY_NAMES = ["Mochi", "Sora", "Yuki", "Ponta", "Hana"];

let nextId = 1;

export function makeUnit(classKey, side, x, y, name) {
  const c = CLASSES[classKey];
  return {
    id: nextId++, classKey, side, x, y,
    name: name || c.label,
    hp: c.hp, maxHp: c.hp,
    acted: false, movedTiles: 0, flash: 0,
  };
}

export function spawnArmies(map) {
  const allies = map.allies.map(([x, y], i) =>
    makeUnit(ALLY_ORDER[i], "ally", x, y, ALLY_NAMES[i]));
  const enemies = map.enemies.map(([classKey, x, y]) =>
    makeUnit(classKey, "enemy", x, y));
  return [...allies, ...enemies];
}

export function livingUnits(units, side) {
  return units.filter((u) => u.hp > 0 && (!side || u.side === side));
}

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

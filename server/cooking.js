// Cooking (HW-201): fish become meals. A meal restores health like bread, and leaves you well fed:
// a little more health and damage for half an hour.
export const WELL_FED = { delay: 8000, duration: 30 * 60000 };
// id: name, fish it takes, Cooking skill, level needed to eat it, health restored while sitting,
// the well-fed bonus, and what a merchant pays.
const MEALS = [
  ["perch-skewer", "Smoked perch skewer", { perch: 2 }, 1, 1, 110, { maxHp: 12, damage: 1 }, 3],
  ["carp-pie", "Miller’s carp pie", { carp: 2 }, 5, 6, 160, { maxHp: 22, damage: 2 }, 5],
  ["eel-stew", "Reedwatch eel stew", { eel: 2, carp: 1 }, 15, 9, 220, { maxHp: 28, damage: 2 }, 9],
  ["char-chowder", "Lodge char chowder", { char: 3 }, 25, 12, 280, { maxHp: 34, damage: 3 }, 13],
  ["trout-hash", "Holdfast trout hash", { trout: 3 }, 35, 15, 340, { maxHp: 40, damage: 3 }, 16],
  ["pike-roast", "Lantern-roasted pike", { pike: 3 }, 50, 22, 420, { maxHp: 54, damage: 4 }, 22],
  ["goldscale-rice", "Goldscale and saffron rice", { goldscale: 3 }, 60, 24, 470, { maxHp: 58, damage: 5 }, 25],
  ["starfin-broth", "Starfin broth", { starfin: 3 }, 70, 27, 520, { maxHp: 64, damage: 5 }, 28],
  ["ghostfish-feast", "Moorwarden’s ghostfish feast", { ghostfish: 3, starfin: 1 }, 80, 30, 600, { maxHp: 75, damage: 6 }, 42],
];
export const MEAL_ITEMS = Object.fromEntries(
  MEALS.map(([id, name, , , level, food, meal]) => [id, { name, slot: "consumable", rarity: "Uncommon", damage: 0, armor: 0, maxHp: 0, level, food, meal }]),
);
export const COOK_RECIPES = Object.fromEntries(MEALS.map(([id, name, fish, skill, level, , meal]) => [id, { name, fish, skill, level, meal }]));
export const MEAL_PRICES = Object.fromEntries(MEALS.map(([id, , , , , , , sell]) => [id, [null, sell]]));

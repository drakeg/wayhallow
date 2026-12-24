// Philtres (HW-213): brewed with Alchemy, drunk outside combat, and working for half an hour. One at a
// time, but alongside a good meal.
export const PHILTRE_TIME = 30 * 60000;
// id, name, herbs, Alchemy skill, level needed to drink it, the bonus, and what a merchant pays.
const LIST = [
  ["philtre-first-light", "Philtre of First Light", { amberroot: 3, starleaf: 2 }, 15, 6, { maxHp: 15, damage: 1 }, 10],
  ["philtre-crag", "Philtre of the Crag", { stonemoss: 3, frostbloom: 1 }, 45, 15, { armor: 4 }, 22],
  ["philtre-cinders", "Philtre of Cinders", { emberthorn: 3, stonemoss: 1 }, 55, 20, { damage: 5 }, 27],
  ["philtre-moor", "Philtre of the Moor", { gravelace: 3, starlily: 1 }, 88, 28, { maxHp: 90 }, 46],
  ["philtre-facets", "Philtre of Facets", { shardbloom: 3, gravelace: 2 }, 95, 32, { damage: 8, armor: 3 }, 60],
];
export const PHILTRE_ITEMS = Object.fromEntries(LIST.map(([id, name, , , level, philtre]) => [id, { name, slot: "consumable", rarity: level > 25 ? "Epic" : "Rare", damage: 0, armor: 0, maxHp: 0, level, philtre }]));
export const PHILTRE_RECIPES = Object.fromEntries(LIST.map(([id, name, herbs, skill, level, philtre]) => [id, { name, herbs, skill, level, philtre }]));
export const PHILTRE_PRICES = Object.fromEntries(LIST.map(([id, , , , , , sell]) => [id, [null, sell]]));
export const bonusText = (b) => [b.maxHp && `+${b.maxHp} health`, b.damage && `+${b.damage} damage`, b.armor && `+${b.armor} armor`].filter(Boolean).join(", ");

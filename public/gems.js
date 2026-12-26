// Gems (HW-241): one can be set in each piece of gear, for good. Three kinds in three grades. Shared by
// the server (which sets them) and the client (names, icons and the bags).
const GRADES = [
  { name: "Rough", rarity: "Uncommon", level: 1, cost: 10, sell: 12 },
  { name: "Cut", rarity: "Rare", level: 15, cost: 40, sell: 45 },
  { name: "Flawless", rarity: "Epic", level: 28, cost: 120, sell: 110 },
];
const KINDS = [
  { id: "garnet", name: "garnet", color: "#d8344a", key: "damage", label: "damage", values: [2, 4, 7] },
  { id: "jade", name: "jade", color: "#3fb27a", key: "maxHp", label: "health", values: [12, 28, 50] },
  { id: "beryl", name: "beryl", color: "#5aa9e6", key: "armor", label: "armor", values: [2, 4, 6] },
];
export const GEMS = {};
for (const [grade, g] of GRADES.entries())
  for (const k of KINDS) GEMS[`${g.name.toLowerCase()}-${k.id}`] = { id: `${g.name.toLowerCase()}-${k.id}`, name: `${g.name} ${k.name}`, grade, kind: k.id, color: k.color, rarity: g.rarity, level: g.level, cost: g.cost, sell: g.sell, bonus: { [k.key]: k.values[grade] }, text: `+${k.values[grade]} ${k.label}` };
export const gemsOfGrade = (grade) => Object.values(GEMS).filter((g) => g.grade === grade);
export const gradeFor = (level) => (level >= 27 ? 2 : level >= 15 ? 1 : 0);

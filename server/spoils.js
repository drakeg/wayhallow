// /spoils (HW-295): what every boss and named creature could give you, and what you already have.
import { DUNGEON_LIST } from "../public/dungeon-layout.js";
import { NAMED } from "../public/named.js";
import { ZONES } from "../public/world-config.js";
import { DUNGEON_LOOT, TROPHIES } from "./content-world.js";
import { ITEMS } from "./content.js";

export function spoils(world, p) {
  const have = new Set([...p.inventory, ...(p.vault?.items ?? [])].map((i) => i.template)),
    show = (t) => ({ name: ITEMS[t].name, slot: ITEMS[t].slot, level: ITEMS[t].level, have: have.has(t) }),
    places = [];
  for (const d of DUNGEON_LIST) {
    if (world.demo && !world.demo.dungeons.includes(d.id)) continue;
    // A raid's three bosses each have treasure of their own.
    const keys = d.raid ? Object.keys(DUNGEON_LOOT).filter((k) => k.startsWith(`${d.id}:`)) : [d.id];
    places.push({ name: d.name, level: d.levels[0], raid: !!d.raid, items: keys.flatMap((k) => DUNGEON_LOOT[k]).map(show) });
  }
  if (!world.demo && DUNGEON_LOOT["world-boss"]) places.push({ name: "Gharrowmaw, the Wandering Colossus", level: 35, raid: true, items: DUNGEON_LOOT["world-boss"].map(show) });
  const named = NAMED.filter((n) => !world.demo || world.demo.zones.includes(n.zone)).map((n) => ({ ...show(TROPHIES[n.id]), from: n.name, zone: ZONES[n.zone].name, level: n.level }));
  return { spoils: { level: p.level, places: places.sort((a, b) => a.level - b.level), named } };
}

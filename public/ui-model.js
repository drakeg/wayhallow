import { WORLD_HALF, WORLD_SIZE, WORLD_LIMIT, ZONES, zoneAt } from "./world-config.js";
import { REAGENTS, REAGENT_IDS, isFish, isOre } from "./reagents.js";
import { WATERS } from "./fishing.js";
import { COMPANIONS } from "./companions.js";
import { GEMS } from "./gems.js";
// The square each zone's map shows, and the middle of its land for its name on the world map.
let bounds = null;
export function zoneBounds() {
  if (bounds) return bounds;
  const pts = {},
    step = Math.max(20, Math.round(WORLD_LIMIT / 45));
  for (let x = -WORLD_LIMIT; x <= WORLD_LIMIT; x += step)
    for (let z = -WORLD_LIMIT; z <= WORLD_LIMIT; z += step) (pts[zoneAt(x, z)] ??= []).push([x, z]);
  bounds = {};
  // Trim the thin tips of each zone so its map stays close on the land that matters.
  const pct = (v, f) => v[Math.min(v.length - 1, Math.floor(v.length * f))];
  for (const id of Object.keys(ZONES)) {
    const p = pts[id];
    if (!p) continue;
    const xs = p.map((q) => q[0]).sort((a, b) => a - b),
      zs = p.map((q) => q[1]).sort((a, b) => a - b),
      minX = pct(xs, 0.04), maxX = pct(xs, 0.96), minZ = pct(zs, 0.04), maxZ = pct(zs, 0.96),
      cx = xs.reduce((a, b) => a + b) / xs.length,
      cz = zs.reduce((a, b) => a + b) / zs.length,
      // Centred on the heart of the zone, wide enough for most of it.
      span = Math.max(520, Math.min(1100, Math.max(maxX - minX, maxZ - minZ) * 0.72)),
      clamp = (v) => Math.max(-WORLD_HALF, Math.min(WORLD_HALF - span, v));
    bounds[id] = { originX: clamp(cx - span / 2), originZ: clamp(cz - span / 2), span, cx, cz };
  }
  return bounds;
}
export const BAR_KEYS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
  "-",
  "=",
  "G",
];
export function mapPoint(x, z) {
  return {
    x: Math.max(0, Math.min(100, ((x + WORLD_HALF) / WORLD_SIZE) * 100)),
    y: Math.max(0, Math.min(100, ((z + WORLD_HALF) / WORLD_SIZE) * 100)),
  };
}
export function filterQuests(
  definitions,
  progress,
  query = "",
  filter = "all",
) {
  const q = query.trim().toLowerCase();
  return Object.values(definitions).filter(
    (d) =>
      (filter === "all" ||
        (filter === "active"
          ? ["active", "ready"].includes(progress[d.id].status)
          : progress[d.id].status === filter)) &&
      `${d.name} ${d.objective} ${d.area}`.toLowerCase().includes(q),
  );
}
// Which creatures count for a quest (HW-198).
export const questCounts = (def, e) =>
  !!((def.named && e.named) || (def.kill && (def.kill.zone ? e.zoneId === def.kill.zone : e.kind === def.kill.kind)) || def.collect?.kinds.includes(e.kind));
// Where a quest's next step is, for the map and the quest log: a place or creature, or null when
// nothing for it is close enough to see (HW-198).
export function questPoint(s, def, progress) {
  const npc = (id) => s.npcs.find((n) => n.id === id) ?? null,
    { x, z } = s.self,
    nearest = (list) => list.reduce((best, o) => (!best || Math.hypot(o.x - x, o.z - z) < Math.hypot(best.x - x, best.z - z) ? o : best), null);
  if (def.deliver && progress.status === "ready") return npc(def.deliver.to);
  if (["ready", "offered"].includes(progress.status)) return npc(def.npc);
  if (def.id === "starleaf") return nearest(s.resources.filter((r) => r.available && (r.kind ?? "starleaf") === "starleaf"));
  // Any water your Fishing skill can manage, or the easiest if none (HW-200).
  if (def.fish) return s.self.instance ? null : nearest(WATERS.filter((w) => w.skill <= Math.max(1, s.self.professions?.fishing ?? 0)));
  // Any herb or ore ready nearby (HW-216).
  if (def.gather) return nearest(s.resources.filter((r) => r.available && isOre(r.kind) === (def.gather === "ore")));
  if (def.worldBoss) return s.worldBoss ?? null;
  if (def.boss && s.self.instance) return s.enemies.find((e) => e.boss && e.hp > 0) ?? null;
  if (def.boss) return s.portals.find((p) => p.type === "enter" && p.id === `${def.boss}-door`) ?? null;
  const alive = s.enemies.filter((e) => e.hp > 0);
  if (def.named) return nearest(alive.filter((e) => e.named)) ?? nearest(s.self.lairs ?? []);
  if (def.kill || def.collect) return nearest(alive.filter((e) => questCounts(def, e)));
  return nearest(alive);
}
export function bagCells(items, query = "", capacity = 60) {
  const q = query.trim().toLowerCase(),
    filtered = items.filter((i) =>
      `${i.name} ${i.slot} ${i.rarity}`.toLowerCase().includes(q),
    );
  return [
    ...filtered,
    ...Array(Math.max(0, capacity - filtered.length)).fill(null),
  ];
}

export function bagItems(inventory, materials) {
  return [
    ...inventory,
    ...REAGENT_IDS.filter((id) => materials?.[id] > 0).map((id) => ({
      id: `reagent-${id}`,
      kind: id,
      name: REAGENTS[id].name,
      slot: "reagent",
      rarity: "Reagent",
      count: materials[id],
    })),
  ];
}
// What the objectives list shows (HW-259): quests to hand in, quests under way, then up to four you could
// take from whoever's nearest. It used to list every quest in the game, finished and locked ones too.
export function trackedQuests(quests, definitions, npcs, self) {
  const ids = Object.keys(quests).filter((id) => definitions[id]),
    far = (id) => {
      const n = npcs.find((n) => n.id === definitions[id].npc);
      return n ? Math.hypot(n.x - self.x, n.z - self.z) : Infinity;
    },
    offered = ids.filter((id) => quests[id].status === "offered" && !quests[id].locked).map((id) => [far(id), id]).sort((a, b) => a[0] - b[0]),
    near = offered.filter(([d]) => d < 150);
  return [...ids.filter((id) => quests[id].status === "ready"), ...ids.filter((id) => quests[id].status === "active"), ...(near.length ? near.slice(0, 4) : offered.slice(0, 2)).map(([, id]) => id)];
}
export function questMarker(status, locked = false) {
  if (locked && status === "offered") return { symbol: "", label: "Not yet available", color: "#b8beb4" };
  if (status === "ready")
    return { symbol: "?", label: "Ready for turn-in", color: "#ffd200" };
  if (status === "offered")
    return { symbol: "!", label: "Quest available", color: "#ffd200" };
  if (status === "active")
    return { symbol: "?", label: "Quest in progress", color: "#b8beb4" };
  return { symbol: "", label: "", color: "#b8beb4" };
}

// Consumables stack in one bag slot (20 per stack in the server's slot count).
export function stackConsumables(items) {
  const out = [],
    stacks = new Map();
  for (const i of items) {
    if (i.slot !== "consumable") {
      out.push(i);
      continue;
    }
    let s = stacks.get(i.template);
    if (!s) {
      s = { ...i, count: 0, ids: [] };
      stacks.set(i.template, s);
      out.push(s);
    }
    s.count++;
    s.ids.push(i.id);
  }
  return out;
}
const svg = (body) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#1b140d'/>${body}</svg>`)}")`;
const flask = (liquid, glow) =>
  svg(`<radialGradient id='g' cx='.4' cy='.4'><stop offset='0' stop-color='${glow}'/><stop offset='1' stop-color='${liquid}'/></radialGradient><path d='M26 8h12v6h-2v10c8 3 14 10 14 19 0 10-8 17-18 17S14 53 14 43c0-9 6-16 14-19V14h-2z' fill='#d9e6ea' fill-opacity='.35' stroke='#e9f1f2' stroke-width='2'/><path d='M17 42c4-4 26-4 30 0 0 9-7 15-15 15s-15-6-15-15z' fill='url(#g)'/><rect x='25' y='4' width='14' height='6' rx='2' fill='#8a5a2b'/><circle cx='24' cy='40' r='3' fill='#fff' fill-opacity='.7'/>`);
export const ITEM_ICONS = {
  "healing-draught": flask("#a3121c", "#ff6a5a"),
  "greater-draught": flask("#5e1386", "#e38bff"),
  "travelers-bread": svg(`<ellipse cx='32' cy='38' rx='24' ry='15' fill='#b9772f'/><ellipse cx='32' cy='34' rx='22' ry='13' fill='#e0a95b'/><path d='M18 30l6 8M28 27l6 9M38 27l6 9' stroke='#a9682a' stroke-width='3' stroke-linecap='round'/>`),
  "spring-water": svg(`<path d='M20 16h24l-3 8c6 4 9 10 9 17 0 10-8 17-18 17s-18-7-18-17c0-7 3-13 9-17z' fill='#7b5432' stroke='#3a2614' stroke-width='2'/><path d='M18 40c4-3 24-3 28 0 0 8-6 13-14 13s-14-5-14-13z' fill='#3f8fd8'/><rect x='24' y='10' width='16' height='7' rx='2' fill='#c9b48a'/>`),
};
// Fish in the pouch, each in its own colour, and the meals made from them (HW-200, HW-201).
const PHILTRE_COLORS = { "philtre-first-light": ["#b8860b", "#fff0a0"], "philtre-crag": ["#5a6652", "#d6dcb6"], "philtre-cinders": ["#b03000", "#ffb050"], "philtre-moor": ["#1f6a52", "#b8ffe0"], "philtre-facets": ["#a02a5a", "#ffc0d8"], "gravelace-draught": ["#3e6a58", "#e2f4ea"], "shardbloom-draught": ["#8a2040", "#ff9ab8"] };
for (const [id, [liquid, glow]] of Object.entries(PHILTRE_COLORS)) ITEM_ICONS[id] = flask(liquid, glow);
// A companion's whistle, on a cord in that creature's colour (HW-220).
for (const c of COMPANIONS)
  ITEM_ICONS[c.whistle] = svg(`<path d='M14 10c4 18 26 8 30 24' stroke='${c.tint}' stroke-width='4' fill='none' stroke-linecap='round'/><path d='M12 38h30v-6h10v8c0 10-8 16-18 16s-16-6-16-12h-6z' fill='#d9bd84' stroke='#3a2614' stroke-width='2'/><circle cx='34' cy='44' r='5' fill='#1b140d'/>`);
ITEM_ICONS["treasure-map"] = svg(`<path d='M10 14l14-4 16 5 14-4v40l-14 4-16-5-14 4z' fill='#d9bd84' stroke='#6b4a22' stroke-width='2'/><path d='M24 10v40M40 15v40' stroke='#a98a55' stroke-width='1.5'/><path d='M15 44c6-10 10 2 16-8s4-6 9-9' stroke='#6b4a22' stroke-width='2.5' stroke-dasharray='4 3' fill='none'/><path d='M41 21l9 9M50 21l-9 9' stroke='#b3261e' stroke-width='4' stroke-linecap='round'/>`);
// A cut stone, larger and brighter with its grade (HW-241).
for (const g of Object.values(GEMS)) {
  const r = 15 + g.grade * 5;
  ITEM_ICONS[g.id] = svg(`<path d='M32 ${32 - r}l${r} ${r * 0.6}v${r * 0.7}l-${r} ${r * 0.8}-${r}-${r * 0.8}v-${r * 0.7}z' fill='${g.color}' stroke='#f3ead2' stroke-width='${1 + g.grade}'/><path d='M32 ${32 - r}v${r * 2.1}M${32 - r} ${32 - r * 0.4}h${r * 2}' stroke='#fff' stroke-opacity='.45' stroke-width='1.5'/>`);
}
const fishIcon = (color) =>
  svg(`<path d='M8 32c8-14 26-16 38-3l10-9c-3 8-3 16 0 24l-10-9c-12 13-30 11-38-3z' fill='${color}' stroke='#0d0a07' stroke-width='2'/><path d='M22 22c5 6 5 14 0 20M30 27c4 3 8 3 11 1M30 37c4-3 8-3 11-1' stroke='#0008' stroke-width='2' fill='none'/><circle cx='16' cy='29' r='2.4' fill='#0d0a07'/>`);
const mealIcon = (color) =>
  svg(`<ellipse cx='32' cy='42' rx='26' ry='11' fill='#7b5432' stroke='#3a2614' stroke-width='2'/><ellipse cx='32' cy='38' rx='21' ry='8' fill='#d9b27a'/><path d='M18 36c5-8 17-9 24-2l6-4c-1 4-1 7 0 10l-6-3c-7 6-19 6-24-1z' fill='${color}' stroke='#0009' stroke-width='1.5'/><path d='M24 20c-4-5 4-7 0-13M34 20c-4-5 4-7 0-13' stroke='#efe6d4' stroke-opacity='.6' stroke-width='2.5' fill='none' stroke-linecap='round'/>`);
for (const id of REAGENT_IDS) if (isFish(id)) ITEM_ICONS[id] = fishIcon(REAGENTS[id].bud);
for (const [meal, fish] of [["perch-skewer", "perch"], ["carp-pie", "carp"], ["eel-stew", "eel"], ["char-chowder", "char"], ["trout-hash", "trout"], ["pike-roast", "pike"], ["goldscale-rice", "goldscale"], ["starfin-broth", "starfin"], ["ghostfish-feast", "ghostfish"]])
  ITEM_ICONS[meal] = mealIcon(REAGENTS[fish].bud);
export function itemIconStyle(template) {
  const url = ITEM_ICONS[template];
  return url ? { backgroundImage: url, backgroundSize: "cover", backgroundPosition: "center" } : null;
}

// Applies the ranks an ability has reached at this level (shared by server and client).
export function ranked(ability, level) {
  const reached = (ability.ranks ?? []).filter((r) => level >= r.level);
  if (!reached.length) return ability;
  const out = { ...ability, rank: 1 + reached.length };
  for (const { set } of reached) {
    const { dot, shield, ...rest } = set;
    Object.assign(out, rest);
    if (dot) out.dot = { ...out.dot, ...dot };
    if (shield) out.shield = { ...out.shield, ...shield };
  }
  return out;
}
export const RANK_NAMES = ["", "I", "II", "III", "IV", "V"];

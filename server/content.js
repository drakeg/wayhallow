export const ITEMS = {
  ...GEAR,
  "ashbound-greatblade": {
    name: "Ashbound greatblade",
    slot: "weapon",
    rarity: "Epic",
    damage: 22,
    armor: 0,
    maxHp: 0,
  },
  "ashen-mantle": {
    name: "Mantle of the Ashen Warden",
    slot: "chest",
    rarity: "Epic",
    damage: 0,
    armor: 8,
    maxHp: 80,
  },
  "ember-of-vorlath": {
    name: "Ember of Vorlath",
    slot: "charm",
    rarity: "Epic",
    damage: 10,
    armor: 1,
    maxHp: 30,
  },
  "travelers-bread": {
    name: "Traveler’s bread",
    slot: "consumable",
    rarity: "Common",
    damage: 0,
    armor: 0,
    maxHp: 0,
    food: 90,
  },
  "spring-water": {
    name: "Stillwood spring water",
    slot: "consumable",
    rarity: "Common",
    damage: 0,
    armor: 0,
    maxHp: 0,
    drink: 90,
  },
  "healing-draught": {
    name: "Starleaf healing draught",
    slot: "consumable",
    rarity: "Common",
    damage: 0,
    armor: 0,
    maxHp: 0,
    heal: 60,
  },
  "greater-draught": {
    name: "Greater Starleaf draught",
    slot: "consumable",
    rarity: "Uncommon",
    damage: 0,
    armor: 0,
    maxHp: 0,
    heal: 110,
  },
  // Alchemy from the herbs of the wider world.
  "gravelace-draught": { name: "Gravelace draught", slot: "consumable", rarity: "Epic", damage: 0, armor: 0, maxHp: 0, heal: 540 },
  "shardbloom-draught": { name: "Shardbloom draught", slot: "consumable", rarity: "Epic", damage: 0, armor: 0, maxHp: 0, heal: 600 },
  "amber-tonic": { name: "Amberroot tonic", slot: "consumable", rarity: "Uncommon", damage: 0, armor: 0, maxHp: 0, heal: 150 },
  "mire-salve": { name: "Bog myrtle salve", slot: "consumable", rarity: "Uncommon", damage: 0, armor: 0, maxHp: 0, heal: 190 },
  "frostbloom-elixir": { name: "Frostbloom elixir", slot: "consumable", rarity: "Uncommon", damage: 0, armor: 0, maxHp: 0, heal: 230 },
  "stoneheart-draught": { name: "Stoneheart draught", slot: "consumable", rarity: "Rare", damage: 0, armor: 0, maxHp: 0, heal: 280 },
  "ember-draught": { name: "Emberthorn draught", slot: "consumable", rarity: "Rare", damage: 0, armor: 0, maxHp: 0, heal: 320 },
  "gloamcap-brew": { name: "Gloamcap brew", slot: "consumable", rarity: "Rare", damage: 0, armor: 0, maxHp: 0, heal: 370 },
  "sunpetal-cordial": { name: "Sunpetal cordial", slot: "consumable", rarity: "Rare", damage: 0, armor: 0, maxHp: 0, heal: 420 },
  "starlight-elixir": { name: "Starlight elixir", slot: "consumable", rarity: "Epic", damage: 0, armor: 0, maxHp: 0, heal: 480 },
  "warden-blade": {
    name: "Warden’s iron blade",
    slot: "weapon",
    damage: 8,
    maxHp: 0,
    armor: 0,
    rarity: "Uncommon",
  },
  "grove-coat": {
    name: "Grovekeeper’s coat",
    slot: "chest",
    damage: 0,
    maxHp: 30,
    armor: 3,
    rarity: "Uncommon",
  },
  "amber-charm": {
    name: "Amberroot talisman",
    slot: "charm",
    damage: 4,
    maxHp: 10,
    armor: 0,
    rarity: "Uncommon",
  },
  thornblade: {
    name: "Thorncarved longsword",
    slot: "weapon",
    damage: 14,
    maxHp: 0,
    armor: 0,
    rarity: "Rare",
  },
  "ironbark-mail": {
    name: "Ironbark mail",
    slot: "chest",
    damage: 0,
    maxHp: 50,
    armor: 5,
    rarity: "Rare",
  },
  moonstone: {
    name: "Moonstone pendant",
    slot: "charm",
    damage: 7,
    maxHp: 20,
    armor: 1,
    rarity: "Rare",
  },
};
import { TOWNS, MAX_LEVEL } from "../public/terrain.js";
import { REAGENT_IDS } from "../public/reagents.js";
import { talentMods, withTalents } from "../public/talents.js";
// The Hollow Crypt's Epics are boss treasure like every other dungeon's (they can't be mailed).
for (const k of DUNGEON_LOOT["hollow-crypt"]) ITEMS[k].dungeon ??= "hollow-crypt";
import { GEAR, LATE_ABILITIES, ABILITY_RANKS, WORLD_FOLK, WORLD_QUESTS, TRAVEL_FOLK, DUNGEON_LOOT } from "./content-world.js";
import { SETS, SET_BONUS } from "./content-world.js";
import { count as tally } from "./achievements.js";
import { WHISTLE_ITEMS } from "./companions.js";
import { ranked } from "../public/ui-model.js";
import { MEAL_ITEMS } from "./cooking.js";
import { PHILTRE_ITEMS } from "./philtres.js";
import { GEMS } from "../public/gems.js";
const GEM_ITEMS = Object.fromEntries(Object.values(GEMS).map((g) => [g.id, { name: g.name, slot: "consumable", rarity: g.rarity, damage: 0, armor: 0, maxHp: 0, gem: g.id, level: g.level }]));
Object.assign(ITEMS, MEAL_ITEMS, PHILTRE_ITEMS, WHISTLE_ITEMS, GEM_ITEMS, {
  "treasure-map": { name: "Weathered treasure map", slot: "consumable", rarity: "Rare", damage: 0, armor: 0, maxHp: 0, map: true },
});
const town = (id) => TOWNS.find((t) => t.id === id);
// Each town has a quest giver near its square and a provisioner beside the road.
const TOWN_FOLK = [
  ["harrowford", "Della Marsh", "Provisioner", null, "npc-town-f", "Bread, water and a dry roof. What can I get you?"],
  ["reedwatch", "Tobin Reed", "Provisioner", null, "npc-town", "Mind your boots. Everything here is wet, including the bread."],
  ["hollowfrost", "Marta Snow", "Provisioner", null, "npc-town-f", "Warm stew, hard bread, and water that hasn’t frozen yet."],
  ["cragmoor", "Jory Flint", "Provisioner", null, "npc-town", "Supplies for the climb. You’ll want plenty."],
  ["cinderhold", "Greta Ash", "Provisioner", null, "npc-town-f", "Water’s dear out here. So is everything else, but I’m fair."],
  ["duskhollow", "Hob Lantern", "Provisioner", null, "npc-town", "Bread, water, and a lantern if you’re going past the edge of the light."],
  ["sunmere", "Zahra Well", "Provisioner", null, "npc-town-f", "Drink before you’re thirsty. That’s the first rule of the dunes."],
  ["starfall", "Edwin Skye", "Provisioner", null, "npc-town", "Supplies for the high Reach. The air’s thin, but the bread’s thick."],
  ["lanternwatch", "Agnes Tallow", "Provisioner", null, "npc-town-f", "Bread, water and candles. Take more candles than you think you need."],
  ["brightcairn", "Marten Dace", "Provisioner", null, "npc-town", "Water first, then bread. The dust gets into everything else."],
].map(([townId, name, role, quest, look, text], i) => {
  const t = town(townId),
    giver = !!quest;
  return {
    id: `${townId}-${giver ? "quest" : "shop"}`,
    name,
    role: giver ? role : "Provisioner · Merchant",
    x: t.x + (giver ? 4 : -6),
    z: t.z + (giver ? -4 : 5),
    look,
    town: townId,
    ...(giver ? { quest } : { merchant: true }),
    text,
  };
});
export const NPCS = [
  {
    id: "warden",
    name: "Warden Elowen",
    role: "Keeper of the crossing",
    x: -4,
    z: 10,
    quest: "wildgrowth",
    text: "The woodland creatures have grown restless. Defeat three, then return to me. You can start beyond the arch; more creatures roam the distant woods and ridges.",
  },
  {
    id: "herbalist",
    merchant: true,
    trainer: true,
    name: "Herbalist Mira",
    role: "Herbalism & Alchemy trainer · Merchant",
    x: 4,
    z: 10,
    quest: "starleaf",
    text: "I need four starleaf sprigs for a restorative. Look for pale blue-green leaves and a glowing bud throughout the Stillwood, from the western banks to the eastern woods and northern ridges. Patches return in new places after a while. Gather four and bring them back to me.",
  },
  {
    id: "scout",
    name: "Scout Haldren",
    role: "Dawn & Moss scout",
    x: -44,
    z: 33.5,
    quest: "crypt",
    text: "Ashen raiders have dug into the old crypt beneath Amberwatch. Their warden, Vorlath, burns the dead to feed his ash. Go in with friends if you can — watch for his falling ash, and break his Soul Drain with a quick strike. Bring me word when he falls.",
  },
  {
    id: "registrar",
    name: "Registrar Corwin Hale",
    role: "Guild Registrar",
    x: -4.8,
    z: 16.5,
    registrar: true,
    text: "Every great company starts with a name and a few willing signatures. Buy a charter, gather signatures from two fellow adventurers of your faction, and bring it back to me to found your guild.",
  },
  {
    id: "merchant",
    name: "Torren the Provisioner",
    role: "Merchant · Buy & sell",
    x: 0,
    z: 18,
    merchant: true,
    text: "Welcome, traveler. I buy spare gear and herbs, and sell supplies. Mira teaches Herbalism and Alchemy nearby.",
  },
  ...TOWN_FOLK,
  ...WORLD_FOLK,
  ...TRAVEL_FOLK,
  {
    id: "smith",
    merchant: true,
    trainer: "smith",
    name: "Smith Bran Hollis",
    role: "Mining & Blacksmithing trainer · Merchant",
    x: 12,
    z: 12,
    text: "Ore runs in every land past the Stillwood: copper in the Downs and the Marsh, iron in the cold and the crags, and stranger metals out in the Outer Ring. Learn to mine and to smith from me, and the anvil will make you gear worth wearing.",
  },
  // Sprint 29: regular work at camp (HW-216).
  {
    id: "satchel",
    name: "Bettany Moss",
    role: "Satchel-bearer",
    x: 8.5,
    z: 13.2,
    quest: "fill-the-satchel",
    look: "npc-town-f",
    text: "Mira brews, I carry. Every town wants its draughts, and there’s never enough in the satchel. Pick me eight herbs a day, from anywhere you like. Keep the herbs: Mira only needs to know where they’re growing.",
  },
  {
    id: "tallier",
    name: "Dunstan Pike",
    role: "Ore-tallier",
    x: 14.8,
    z: 14,
    quest: "tally-the-ore",
    look: "npc-town",
    text: "Bran forges faster than anyone digs. Work six lots of ore out of the rock each day and give me the count. The ore’s yours; I just need to know the veins aren’t running dry.",
  },
  {
    id: "noticekeeper",
    name: "Notice-keeper Avis Rudd",
    role: "Keeper of the names",
    x: -3,
    z: 22.6,
    quest: "three-names",
    look: "npc-town-f",
    text: "Every zone has a creature folk have given a name, and that’s never a good sign. Strike three off my list each week, the same one twice if you must. They always come back.",
  },
  // Sprint 30: the peddler, with a different pack each day (HW-224).
  {
    id: "peddler",
    merchant: true,
    peddler: true,
    name: "Peddler Tibb Fennimore",
    role: "Peddler · Merchant",
    x: -7.4,
    z: 19.8,
    look: "npc-town",
    text: "Fresh pack every morning, and never the same one twice running. Good gear, a map I haven’t the knees to follow, and a whistle for something small that’ll love you. One of each to a customer. Prices are the prices.",
  },
  // Sprint 31: the bounty board (HW-231).
  {
    id: "bounties",
    bounties: true,
    name: "Bounty-clerk Orla Finch",
    role: "Keeper of the bounty board",
    x: 3.4,
    z: 22.4,
    look: "npc-town-f",
    text: "Three notices a day, for whatever’s been troubling folk near enough to your measure. No need to come back and tell me: word travels, and so does the money. Clear all three and there’s a bit extra.",
  },
  // Sprint 35: the order book (HW-273).
  {
    id: "orders",
    orders: true,
    name: "Quartermaster Hanne Birk",
    role: "Keeper of the order book",
    x: -7.6,
    z: 10.2,
    look: "npc-town-f",
    text: "Everybody out there needs something, and hardly any of them can make it. You can. One order a day from each craft you know, nothing beyond your skill, and I pay a sight better than the shops do.",
  },
  // Sprint 33: the garden (HW-253) and Linnet Wren's round (HW-254).
  {
    id: "gardener",
    garden: true,
    name: "Posy Underhill",
    role: "Keeper of the camp garden",
    x: -8,
    z: 7,
    look: "npc-town-f",
    text: "Four beds each, and nobody picks from anyone else’s. Give me a sprig of something, go and be brave for six hours, and there’ll be a handful waiting. Things want to grow, mostly. It’s only manners to let them.",
  },
  {
    id: "mapwright",
    name: "Linnet Wren",
    role: "Mapwright",
    x: 8,
    z: 7,
    quest: "round-copy",
    look: "npc-town-f",
    text: "My aunt walked the whole of the land and drew it true, and by the time she’d finished it was wrong. “Come and correct it,” she wrote. So I am. This is the first fair copy. Take it to Rafe Ollerby in Harrowford, and mind the corners. Then go on as he tells you: it’s a long round, and it comes back here.",
  },
  // Sprint 38: letters to whoever keeps the lamp, for levels 1 to 5 (HW-307).
  {
    id: "letters-camp",
    name: "Kit Larkin",
    role: "Runs messages, mostly",
    x: 3.4,
    z: 6.6,
    quest: "letters-satchel",
    look: "npc-town",
    text: "I found a bundle of letters behind the meal chest, ever so old, and they’re all addressed to “Whoever keeps the lamp”. Nobody’s opened one. I was going to ask around, only I put the satchel down by the arch and the bramblelings had it. They like the glue. Could you get four back?",
  },
  {
    id: "letters-pond",
    name: "Marl Tansy",
    role: "Eel-catcher",
    x: -25,
    z: -14,
    quest: "letters-stone",
    look: "npc-town-f",
    text: "That’s pond-damp on that paper. He wrote it here, then, on the flat stone. A tall fellow, never said much. He’d sit till dark and look across at the lamp in your camp. The prowlers have that stone now and I can’t get near it. Move four along, and I’ll tell you which way he went.",
  },
  {
    id: "letters-ridge",
    name: "Orrin Gant",
    role: "Charcoal-burner",
    x: 36,
    z: -40,
    quest: "letters-seals",
    look: "npc-town",
    text: "You can see the lamp from up here as well, on a clear night. I said to him, go down, they’ll feed you. He said he wouldn’t know what to say. So I gave him my good wax, and he wrote it down instead. Ashen raiders and cutthroats have pinched the rest. Four seals, and I’ll know how many he sent.",
  },
  {
    id: "letters-ruins",
    name: "Hild Amory",
    role: "Picker-over of ruins",
    x: -38,
    z: 30,
    quest: "letters-wall",
    look: "npc-town-f",
    text: "He leaned on my wall to write one. Told me that lamp had walked him home across the whole Stillwood once, in the snow, and he’d never found out whose it was to thank them. He’d still be here if it weren’t for the hexers. They don’t like people looking at lights. See off four, would you?",
  },
  {
    id: "letters-path",
    name: "Tam Farrow",
    role: "Waiting for a friend",
    x: -44,
    z: -36,
    quest: "letters-way",
    look: "npc-town",
    text: "He’s in the grove. He’s been three days in the grove, sitting by the well with a pen, because every time he makes up his mind to walk down to camp there’s something with teeth on the path. Clear eight of anything you meet in the Stillwood, and I’ll tell him he’s run out of excuses.",
  },
  {
    id: "letters-grove",
    name: "Wystan Reed",
    role: "Writer of letters",
    x: -50,
    z: -44,
    quest: "letters-home",
    look: "npc-town",
    text: "You read them? Oh. Well, no, that’s what they’re for. This one’s the last, and it only says thank you, which is all any of them said. Would you carry it to the boy? I’ll be along behind you. I will. I just want it to get there first.",
  },
  {
    id: "angler",
    merchant: true,
    trainer: "angler",
    name: "Angler Josse Tarrow",
    role: "Fishing & Cooking trainer · Merchant",
    x: -6.5,
    z: 12.8,
    quest: "days-catch",
    text: "Every water has something in it, bar the ones on fire. I’ll teach you to fish and to cook what you catch, free of charge. Then bring in five fish a day, from any water you like, and the camp eats well.",
  },
];
// Provisioners double as innkeepers: you can make their town your waystone home.
for (const n of NPCS) if (n.merchant) n.inn = n.town ?? "camp";
export const QUESTS = {
  ...Object.fromEntries(Object.entries(WORLD_QUESTS).map(([id, q]) => [id, { id, ...q }])),
  // Sprint 38: letters to whoever keeps the lamp (HW-307).
  "letters-satchel": { id: "letters-satchel", name: "They Like the Glue", npc: "letters-camp", required: 4, reward: 15, xp: 70, objective: "Get the letters back from bramblelings", area: "The Stillwood · just past the arch", collect: { kinds: ["brambleling"], chance: 0.75, item: "Chewed letter" } },
  "letters-stone": { id: "letters-stone", name: "The Flat Stone", npc: "letters-pond", required: 4, reward: 20, xp: 110, objective: "Move Mossback prowlers along", area: "The Stillwood · around Stillwater Pond and the woods beyond", requires: "letters-satchel", minLevel: 2, kill: { kind: "prowler" } },
  "letters-seals": { id: "letters-seals", name: "My Good Wax", npc: "letters-ridge", required: 4, reward: 30, xp: 170, objective: "Recover wax seals from Ashen raiders and cutthroats", area: "The Stillwood · the far woods and ridges", requires: "letters-stone", minLevel: 3, collect: { kinds: ["ashen-raider", "ashen-cutthroat"], chance: 0.75, item: "Wax seal" } },
  "letters-wall": { id: "letters-wall", name: "People Looking at Lights", npc: "letters-ruins", required: 4, reward: 40, xp: 240, objective: "See off Ashen hexers", area: "The Stillwood · Amberwatch Ruins and the far woods", requires: "letters-seals", minLevel: 4, kill: { kind: "ashen-hexer" } },
  "letters-way": { id: "letters-way", name: "Out of Excuses", npc: "letters-path", required: 8, reward: 50, xp: 300, objective: "Clear the paths of the Stillwood", area: "The Stillwood · anywhere in the woods", requires: "letters-wall", minLevel: 4, kill: { zone: "stillwood" } },
  "letters-home": { id: "letters-home", name: "Whoever Keeps the Lamp", npc: "letters-grove", required: 1, reward: 60, xp: 320, objective: "Carry the last letter to Kit Larkin", area: "Wayfarer’s Camp · back through the arch", requires: "letters-way", minLevel: 5, deliver: { to: "letters-camp" } },
  wildgrowth: {
    id: "wildgrowth",
    name: "A thorn in the wood",
    npc: "warden",
    required: 3,
    reward: 30,
    objective: "Defeat woodland creatures",
    area: "The Stillwood · creatures across the woods and ridges",
  },
  crypt: {
    id: "crypt",
    boss: "hollow-crypt",
    name: "Ashes beneath Amberwatch",
    npc: "scout",
    required: 1,
    reward: 80,
    objective: "Defeat Vorlath the Ashen Warden",
    xp: 250,
    area: "The Hollow Crypt · beneath Amberwatch Ruins · group recommended, level 4+",
  },
  starleaf: {
    id: "starleaf",
    name: "A remedy for the grove",
    npc: "herbalist",
    required: 4,
    reward: 25,
    objective: "Gather starleaf",
    area: "The Stillwood · western banks, eastern woods and northern ridges",
  },
};
// The matched set they're wearing two or three pieces of, and what it adds (HW-221).
export function wornSet(p) {
  const counts = {};
  for (const id of Object.values(p.equipment ?? {})) {
    const set = ITEMS[p.inventory.find((i) => i.id === id)?.template]?.set;
    if (set) counts[set] = (counts[set] ?? 0) + 1;
  }
  const [id, pieces] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  return pieces > 1 ? { id, name: SETS[id].name, pieces, bonus: SET_BONUS[pieces] } : { id: null, pieces: 0, bonus: {} };
}
// Remembers that they've worn all three pieces of a set, for the achievement (HW-228).
export function noteSet(p) {
  if (wornSet(p).pieces === 3 && !p.tally?.matched) tally(p, "matched");
}
export function stats(p) {
  const result = {
    damage: 20 + ((p.level ?? 1) - 1) * 2,
    maxHp: 100 + ((p.level ?? 1) - 1) * 10,
    armor: 0,
  };
  for (const id of Object.values(p.equipment ?? {})) {
    const instance = p.inventory.find((i) => i.id === id),
      item = ITEMS[instance?.template];
    if (item) for (const key of Object.keys(result)) result[key] += item[key] + gearBonus(item, instance, key);
  }
  // So does a matched set (HW-221).
  const { bonus } = wornSet(p);
  for (const key of Object.keys(bonus)) result[key] = Math.round(result[key] * (1 + bonus[key]));
  // Talents add a share on top of level and gear.
  const mods = talentMods(p.classId, p.talents);
  for (const key of Object.keys(result)) if (mods[key]) result[key] = Math.round(result[key] * (1 + mods[key]));
  // A good meal adds a little more on top (HW-201). The world clears it when it wears off.
  const meal = ITEMS[p.wellFed?.template]?.meal;
  if (meal) for (const key of Object.keys(meal)) result[key] += meal[key];
  // And so does a philtre (HW-213).
  const philtre = ITEMS[p.philtre?.template]?.philtre;
  if (philtre) for (const key of Object.keys(philtre)) result[key] += philtre[key];
  // Keeping pace with a friend (HW-300): no stronger than somebody well turned out at their level.
  if (p.pace) {
    const most = paceCap(p.pace.level);
    for (const key of Object.keys(result)) result[key] = Math.min(result[key], most[key]);
  }
  return result;
}
// What an adventurer of a level has in the best Rare gear they could wear.
const paceCaps = new Map();
export function paceCap(level) {
  if (!paceCaps.has(level)) {
    const cap = { damage: 20 + (level - 1) * 2, maxHp: 100 + (level - 1) * 10, armor: 0 };
    for (const key of Object.keys(cap))
      for (const slot of ["weapon", "chest", "charm"])
        cap[key] += Math.max(0, ...Object.values(ITEMS).filter((i) => i.slot === slot && i.rarity !== "Epic" && i.level <= level).map((i) => i[key]));
    paceCaps.set(level, cap);
  }
  return paceCaps.get(level);
}
// Tempered gear (HW-212): each step adds 4% to whatever a piece gives, and at least 1.
export const temperBonus = (value, steps = 0) => (value > 0 && steps > 0 ? Math.max(steps, Math.round(value * 0.04 * steps)) : 0);
// Everything worked into a piece: its temper, and the gem set in it (HW-241).
const gearBonus = (def, i, key) => temperBonus(def[key], i.temper) + (GEMS[i.jewel]?.bonus[key] ?? 0);
// Something to wear, rather than a supply.
export const isGear = (def) => ["weapon", "chest", "charm"].includes(def?.slot);
export const itemName = (i) => `${ITEMS[i.template]?.name ?? "an item"}${i.temper ? ` +${i.temper}` : ""}${i.jewel ? " ◆" : ""}`;
export function describeItem(i) {
  const base = ITEMS[i.template],
    def = base?.set ? { ...base, setName: SETS[base.set].name } : base;
  if (!(i.temper || i.jewel) || !def) return { ...i, ...def };
  return { ...i, ...def, name: itemName(i), ...Object.fromEntries(["damage", "armor", "maxHp"].map((k) => [k, def[k] + gearBonus(def, i, k)])) };
}
export function initAdventure(p) {
  p.classId ??= "warrior";
  p.gender ??= "male";
  p.level ??= 1;
  p.xp ??= 0;
  p.power ??= p.classId === "warrior" ? 0 : 100;
  p.cooldowns ??= {};
  p.inventory ??= [];
  p.equipment ??= {};
  p.professions ??= { herbalism: 0, alchemy: 0 };
  p.professions.mining ??= 0;
  p.professions.blacksmithing ??= 0;
  p.professions.fishing ??= 0;
  p.professions.cooking ??= 0;
  p.buyback ??= [];
  p.potionReadyAt ??= 0;
  p.materials ??= {};
  for (const id of REAGENT_IDS) p.materials[id] ??= 0;
  p.quests ??= {
    wildgrowth: { status: "offered", progress: 0 },
    starleaf: { status: "offered", progress: 0 },
  };
  for (const id of Object.keys(QUESTS)) p.quests[id] ??= { status: "offered", progress: 0 };
  p.explored ??= [];
  p.rested ??= 0;
  if (["active", "ready"].includes(p.quests.starleaf?.status)) {
    p.quests.starleaf.progress = Math.min(4, p.materials.starleaf);
    p.quests.starleaf.status = p.materials.starleaf >= 4 ? "ready" : "active";
  }
  return p;
}
export const CLASSES = {
  // swing: auto-attack weapon speed (ms); gcd: shared global cooldown (ms).
  warrior: { name: "Warrior", resource: "Rage", regen: 0, color: "#c79c6e", swing: 2400, gcd: 1500 },
  warlock: { name: "Warlock", resource: "Mana", regen: 6, color: "#8788ee", swing: 2000, gcd: 1500 },
  druid: { name: "Druid", resource: "Mana", regen: 7, color: "#ff7c0a", swing: 2200, gcd: 1500 },
  rogue: { name: "Rogue", resource: "Energy", regen: 12, color: "#fff468", swing: 1700, gcd: 1000 },
};
export const ABILITIES = {
  warrior: [
    {
      id: "iron-cut",
      name: "Iron cut",
      key: 1,
      level: 1,
      range: 3.2,
      cooldown: 1000,
      cost: 0,
      gain: 15,
      multiplier: 1,
      description: "A melee cut that builds 15 Rage.",
    },
    {
      id: "crushing-blow",
      name: "Crushing blow",
      key: 2,
      level: 1,
      range: 3.2,
      cooldown: 4000,
      cost: 25,
      multiplier: 1.9,
      interrupt: true,
      description: "Spend Rage for a powerful melee blow. Interrupts spellcasting.",
    },
    {
      id: "rally",
      name: "Rally",
      key: 3,
      level: 2,
      range: 0,
      cooldown: 14000,
      cost: 20,
      heal: 45,
      description: "Restore 45 health.",
    },
    {
      id: "earthbreaker",
      name: "Earthbreaker",
      key: 4,
      level: 3,
      range: 5,
      cooldown: 8000,
      cost: 30,
      multiplier: 1.6,
      aoe: true,
      description: "Strike enemies within 5 paces.",
    },
  ],
  warlock: [
    {
      id: "cinder-bolt",
      name: "Cinder bolt",
      key: 1,
      level: 1,
      range: 18,
      cooldown: 1400,
      castTime: 1100,
      cost: 12,
      multiplier: 1.3,
      description: "Cast a ranged bolt of cinder magic.",
    },
    {
      id: "soul-scorch",
      name: "Soul scorch",
      key: 2,
      level: 1,
      range: 18,
      cooldown: 5000,
      cost: 20,
      multiplier: 1.8,
      interrupt: true,
      description: "Instant ranged shadow damage. Interrupts spellcasting.",
    },
    {
      id: "siphon",
      name: "Siphon",
      key: 3,
      level: 2,
      range: 16,
      cooldown: 7000,
      cost: 15,
      multiplier: 1,
      heal: 18,
      description: "Damage your target and restore health.",
    },
    {
      id: "dread-wave",
      name: "Dread wave",
      key: 4,
      level: 3,
      range: 8,
      cooldown: 10000,
      cost: 30,
      multiplier: 2,
      aoe: true,
      description: "Release shadow magic around you.",
    },
  ],
  druid: [
    {
      id: "thorn-bolt",
      name: "Thorn bolt",
      key: 1,
      level: 1,
      range: 16,
      cooldown: 1200,
      castTime: 800,
      cost: 10,
      multiplier: 1.2,
      description: "Cast a thorn bolt at range.",
    },
    {
      id: "mending",
      name: "Mending",
      key: 2,
      level: 1,
      range: 0,
      cooldown: 5000,
      cost: 18,
      heal: 40,
      description: "Restore your health with grove magic.",
    },
    {
      id: "feral-rake",
      name: "Feral rake",
      key: 3,
      level: 2,
      range: 3.2,
      cooldown: 3000,
      cost: 15,
      multiplier: 1.7,
      interrupt: true,
      description: "A close-range feral strike. Interrupts spellcasting.",
    },
    {
      id: "wild-bloom",
      name: "Wild bloom",
      key: 4,
      level: 3,
      range: 0,
      cooldown: 14000,
      cost: 35,
      heal: 75,
      description: "A powerful restorative bloom.",
    },
  ],
  rogue: [
    {
      id: "quick-cut",
      name: "Quick cut",
      key: 1,
      level: 1,
      range: 3.2,
      cooldown: 900,
      cost: 20,
      multiplier: 1.1,
      description: "A fast melee strike.",
    },
    {
      id: "venom-edge",
      name: "Venom edge",
      key: 2,
      level: 1,
      range: 3.2,
      cooldown: 3500,
      cost: 30,
      multiplier: 1.8,
      interrupt: true,
      description: "A strong poisoned blade strike. Interrupts spellcasting.",
    },
    {
      id: "recuperate",
      name: "Recuperate",
      key: 3,
      level: 2,
      range: 0,
      cooldown: 12000,
      cost: 25,
      heal: 35,
      description: "Catch your breath and restore health.",
    },
    {
      id: "shadow-flurry",
      name: "Shadow flurry",
      key: 4,
      level: 3,
      range: 3.2,
      cooldown: 7000,
      cost: 40,
      multiplier: 2.5,
      description: "A rapid series of blade strikes.",
    },
  ],
};
for (const [classId, list] of Object.entries(LATE_ABILITIES)) ABILITIES[classId].push(...list);
for (const [classId, list] of Object.entries(ABILITY_RANKS))
  for (const { ability, level, set, text } of list) {
    const a = ABILITIES[classId].find((b) => b.id === ability);
    (a.ranks ??= []).push({ level, set, text });
  }
// A druid's healing can go to anyone in the group (HW-270).
export const ALLY_RANGE = 25;
for (const a of ABILITIES.druid) if (a.heal) a.ally = ALLY_RANGE;
// An ability as this character uses it, with every rank they have reached.
export const abilityFor = (p, ability) => withTalents(ranked(ability, p.level ?? 1), p.classId, p.talents);
// Starter gear is wearable from level 1 (Uncommon) and 3 (Rare); the Hollow Crypt's Epics from 6.
for (const item of Object.values(ITEMS))
  if (item.slot && item.slot !== "consumable" && item.level === undefined)
    item.level = item.rarity === "Epic" ? 6 : item.rarity === "Rare" ? 3 : 1;
// At the true level cap, experience that would be wasted becomes gold instead (HW-168).
// The free edition's cap of 10 doesn't convert: it's a stopping point, not the end of the road.
export const XP_PER_GOLD = 100;
export function addExperience(p, amount, cap = MAX_LEVEL) {
  if (cap >= MAX_LEVEL && p.level >= cap) {
    const gold = Math.floor(((p.xpSpare ?? 0) + amount) / XP_PER_GOLD);
    p.xpSpare = ((p.xpSpare ?? 0) + amount) % XP_PER_GOLD;
    p.coins = (p.coins ?? 0) + gold;
    p.xp = 0;
    return gold;
  }
  p.xp += amount;
  while (p.level < cap && p.xp >= p.level * 100) {
    p.xp -= p.level * 100;
    p.level++;
    p.levelPlayed = 0;
    p.hp = stats(p).maxHp;
    p.power = 100;
  }
  if (p.level >= cap) p.xp = 0;
  return 0;
}
// A daily quest finished on an earlier day is offered again (HW-169).
export const questDay = (now) => new Date(now).toDateString();
// Weekly quests reset at midnight going into Monday, host computer's local time (HW-177).
export function questWeek(now) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `week of ${d.toDateString()}`;
}
export const questPeriod = (q, now) => (q.weekly ? questWeek(now) : questDay(now));
export function refreshDailies(p, now) {
  for (const [id, q] of Object.entries(QUESTS))
    if ((q.daily || q.weekly) && p.quests[id]?.status === "complete" && p.quests[id].day !== questPeriod(q, now))
      p.quests[id] = { status: "offered", progress: 0 };
}

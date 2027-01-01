// Content for the wider world: zone gear tiers, abilities to level 20, the Outer Ring (levels 20–30), the Shardfields (31–35), and each town's
// quest givers and quest chains. All names and text are original to Wayhallow.
import { TOWNS } from "../public/terrain.js";
import { DUNGEONS } from "../public/dungeon-layout.js";
import { NAMED } from "../public/named.js";

// ---------- Gear ----------
// Each zone has an Uncommon and a Rare tier of weapon, chest and charm. Stats follow the
// required level so that every few levels brings a meaningful upgrade.
const TIERS = [
  {
    zone: "downs",
    levels: [6, 8],
    names: {
      Uncommon: ["Harrowford militia sword", "Gorsefield jerkin", "Harvest-knot charm"],
      Rare: ["Bristleback cleaver", "Wheatgold brigandine", "Millstone amulet"],
    },
  },
  {
    zone: "marsh",
    levels: [9, 11],
    names: {
      Uncommon: ["Reedcutter blade", "Bogwalker hauberk", "Peat-wrapped charm"],
      Rare: ["Mirefang kris", "Fenwarden scale", "Blackwater locket"],
    },
  },
  {
    zone: "frost",
    levels: [12, 14],
    names: {
      Uncommon: ["Rimeforged axe", "Snowpelt coat", "Frostbead pendant"],
      Rare: ["Frostfang glaive", "Hollowfrost hauberk", "Heart of the Glassmere"],
    },
  },
  {
    zone: "crags",
    levels: [15, 18],
    names: {
      Uncommon: ["Greyspire sabre", "Cragplate cuirass", "Stonecaller’s sigil"],
      Rare: ["Ridgebreaker maul", "Greyspire warplate", "Eye of the Tarn"],
    },
  },
  // The Outer Ring.
  {
    zone: "ember",
    levels: [21, 23],
    names: {
      Uncommon: ["Cinderhold war-axe", "Ashwalker’s mail", "Coal-ember token"],
      Rare: ["Emberback splitter", "Slagforged plate", "Heart of the Cinder Pools"],
    },
  },
  {
    zone: "gloam",
    levels: [23, 25],
    names: {
      Uncommon: ["Duskhollow longknife", "Mossweave jerkin", "Gloamcap charm"],
      Rare: ["Thornweaver’s crook", "Barkhide hauberk", "Lantern of the Deep Wood"],
    },
  },
  {
    zone: "dunes",
    levels: [25, 27],
    names: {
      Uncommon: ["Sunmere scimitar", "Dunewalker’s robes", "Scarab of the Sands"],
      Rare: ["Sunscale khopesh", "Mirage-silk raiment", "Eye of the Oasis"],
    },
  },
  {
    zone: "reach",
    levels: [28, 30],
    names: {
      Uncommon: ["Starfall sabre", "Skywatch coat", "Shard of fallen star"],
      Rare: ["Voidmaw fang", "Starwoven mantle", "Lens of the Long Night"],
    },
  },
  {
    zone: "moor",
    levels: [29, 30],
    names: {
      Uncommon: ["Lanternwatch longsword", "Peatcutter’s jerkin", "Mourner’s candle-charm"],
      Rare: ["Wraithbane blade", "Mistwoven hauberk", "Lantern of the Long Watch"],
    },
  },
  // Past level 30.
  {
    zone: "shard",
    levels: [32, 35],
    names: {
      Uncommon: ["Brightcairn warblade", "Shardscale vest", "Rosequartz charm"],
      Rare: ["Prismfang greatsword", "Glassback carapace", "Heart of the Shardfields"],
    },
  },
];
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const GEAR = {};
// Matched sets (HW-221): wear pieces that belong together for a little more than their sum.
export const SETS = {};
export const SET_BONUS = { 2: { maxHp: 0.04 }, 3: { maxHp: 0.04, damage: 0.04 } };
const SET_NAMES = { downs: "Harrowford", marsh: "Reedwatch", frost: "Hollowfrost", crags: "Cragmoor", ember: "Cinderhold", gloam: "Duskhollow", dunes: "Sunmere", reach: "Starfall", moor: "Lanternwatch", shard: "Brightcairn" };
export const GEAR_PRICES = {};
for (const tier of TIERS)
  for (const [i, rarity] of ["Uncommon", "Rare"].entries()) {
    const level = tier.levels[i],
      boost = rarity === "Rare" ? 1.3 : 1,
      [weapon, chest, charm] = tier.names[rarity];
    // A zone's three Uncommon or three Rare pieces make a matched set (HW-221).
    const set = `${tier.zone}-${rarity.toLowerCase()}`;
    SETS[set] = { name: `${SET_NAMES[tier.zone]}${rarity === "Rare" ? " finery" : " garb"}` };
    const add = (name, slot, damage, armor, maxHp) => {
      const id = slug(name);
      GEAR[id] = { name, slot, rarity, level, set, zone: tier.zone, damage: Math.round(damage), armor: Math.round(armor), maxHp: Math.round(maxHp) };
      // Gear from the wider world sells to merchants but isn't stocked by them.
      GEAR_PRICES[id] = [null, Math.round(level * level * 0.6 * boost + 8)];
    };
    add(weapon, "weapon", (8 + level * 2.1) * boost, 0, 0);
    add(chest, "chest", 0, (3 + level * 0.7) * boost, (30 + level * 11) * boost);
    add(charm, "charm", (2 + level * 0.7) * boost, (1 + level * 0.25) * boost, (14 + level * 5) * boost);
  }

// ---------- Abilities from level 6 to 18 ----------
// They sit on action bar keys 9, 0, - and = (slots 9–12). New effects:
//   shield — absorbs damage for a while; dot — damage over time; stun — the target can't act.
export const LATE_ABILITIES = {
  warrior: [
    { id: "shield-wall", name: "Shield wall", key: 9, level: 6, range: 0, cooldown: 30000, cost: 15, shield: { base: 40, perLevel: 6, duration: 10000 }, description: "Raise your guard, absorbing damage for 10 seconds." },
    { id: "cleaving-sweep", name: "Cleaving sweep", key: 10, level: 10, range: 5, cooldown: 9000, cost: 25, multiplier: 2.2, aoe: true, description: "A wide sweep that strikes every enemy within 5 paces." },
    { id: "thunder-slam", name: "Thunder slam", key: 11, level: 14, range: 3.2, cooldown: 20000, cost: 20, multiplier: 1.4, stun: 3000, interrupt: true, description: "Slam your target, stunning it for 3 seconds. Interrupts spellcasting." },
    { id: "titans-strike", name: "Titan’s strike", key: 12, level: 18, range: 3.2, cooldown: 15000, cost: 35, multiplier: 3.6, description: "A devastating two-handed blow." },
    { id: "earthsplitter", name: "Earthsplitter", key: 13, level: 32, range: 7, cooldown: 16000, cost: 40, multiplier: 3, aoe: true, description: "Split the ground open, striking every enemy within 7 paces." },
  ],
  warlock: [
    { id: "wither", name: "Wither", key: 9, level: 6, range: 18, cooldown: 8000, cost: 15, dot: { ticks: 6, every: 2000, multiplier: 0.45 }, description: "Afflict your target with withering shadow, dealing damage every 2 seconds for 12 seconds." },
    { id: "bone-ward", name: "Bone ward", key: 10, level: 10, range: 0, cooldown: 30000, cost: 20, shield: { base: 35, perLevel: 7, duration: 12000 }, description: "Wrap yourself in a ward of bone that absorbs damage for 12 seconds." },
    { id: "paralysing-hex", name: "Paralysing hex", key: 11, level: 14, range: 16, cooldown: 25000, cost: 25, stun: 4000, interrupt: true, description: "Freeze your target in place for 4 seconds. Interrupts spellcasting." },
    { id: "cataclysm", name: "Cataclysm", key: 12, level: 18, range: 20, cooldown: 12000, castTime: 2000, cost: 40, multiplier: 4.2, description: "Call down a storm of cinders after a 2-second cast." },
    { id: "soul-rend", name: "Soul rend", key: 13, level: 32, range: 20, cooldown: 14000, cost: 35, multiplier: 2.4, dot: { ticks: 4, every: 2000, multiplier: 0.9 }, description: "Tear at your target’s soul, then keep tearing every 2 seconds for 8 seconds." },
  ],
  druid: [
    { id: "thornsnare", name: "Thornsnare", key: 9, level: 6, range: 16, cooldown: 20000, cost: 15, stun: 3500, interrupt: true, description: "Thorny vines hold your target fast for 3.5 seconds. Interrupts spellcasting." },
    { id: "oakhide", name: "Oakhide", key: 10, level: 10, range: 0, cooldown: 30000, cost: 20, shield: { base: 40, perLevel: 6, duration: 12000 }, description: "Your skin hardens like old oak, absorbing damage for 12 seconds." },
    { id: "sunlance", name: "Sunlance", key: 11, level: 14, range: 18, cooldown: 6000, castTime: 1500, cost: 25, multiplier: 2.6, description: "A searing lance of sunlight after a 1.5-second cast." },
    { id: "verdant-tide", name: "Verdant tide", key: 12, level: 18, range: 0, cooldown: 25000, cost: 40, heal: 220, description: "A great surge of grove magic restores 220 health." },
    { id: "moonfall", name: "Moonfall", key: 13, level: 32, range: 22, cooldown: 15000, castTime: 1800, cost: 40, multiplier: 4.6, description: "Call a shaft of moonlight down on your target after a 1.8-second cast." },
  ],
  rogue: [
    { id: "bleeding-gash", name: "Bleeding gash", key: 9, level: 6, range: 3.2, cooldown: 6000, cost: 25, multiplier: 0.6, dot: { ticks: 5, every: 2000, multiplier: 0.5 }, description: "A deep cut that keeps bleeding for 10 seconds." },
    { id: "hilt-strike", name: "Hilt strike", key: 10, level: 10, range: 3.2, cooldown: 18000, cost: 30, multiplier: 0.8, stun: 3000, interrupt: true, description: "Crack your target with the hilt, stunning it for 3 seconds. Interrupts spellcasting." },
    { id: "smoke-veil", name: "Smoke veil", key: 11, level: 14, range: 0, cooldown: 30000, cost: 25, shield: { base: 30, perLevel: 7, duration: 8000 }, description: "Vanish into smoke, absorbing damage for 8 seconds." },
    { id: "heartseeker", name: "Heartseeker", key: 12, level: 18, range: 3.2, cooldown: 14000, cost: 45, multiplier: 4, description: "A precise strike aimed at the heart." },
    { id: "fan-of-blades", name: "Fan of blades", key: 13, level: 32, range: 6, cooldown: 12000, cost: 40, multiplier: 2.4, aoe: true, description: "Throw a fan of knives at every enemy within 6 paces." },
  ],
};

// ---------- Town folk and quest chains ----------
const town = (id) => TOWNS.find((t) => t.id === id);
// [town, id, name, role, look, dx, dz, text, quest]
const FOLK = [
  // Harrowford — the Amber Downs (levels 6–10).
  ["harrowford", "harrowford-quest", "Captain Bram Tolliver", "Captain of the Harrowford watch", "npc-captain", 4, -4,
    "Bandits and hungry hounds have the farms of the Downs on edge. Thin them out — eight should do — and the farmers will sleep easier.", "harrow"],
  ["harrowford", "harrowford-farmer", "Widow Hesketh", "Farmer", "npc-town-f", -3, -10,
    "The Harrow bandits took every sack of seed grain from my barn. Without it, there’s no harvest next year.", "seed-grain"],
  ["harrowford", "harrowford-hunter", "Old Garrow", "Hunter", "npc-town", 11, 4,
    "Those Bristlebacks are tearing up the fields. Bring me their tusks and I’ll make it worth your while.", "bristle-tusks"],
  ["harrowford", "harrowford-courier", "Pell Ashby", "Courier", "npc-town", -12, -2,
    "I’ve a sealed letter for Warden Isolde Fen at Reedwatch, but my knees won’t take the marsh road. Would you carry it south?", "letter-reedwatch"],
  ["harrowford", "harrowford-reeve", "Reeve Linnet Oakes", "Reeve of the hedges", "npc-town-f", 12, -6,
    "The hedges need walking every day, or the hounds are in the barley by nightfall. Clear eight of whatever you find out there and I’ll see you paid. Come back tomorrow and I’ll say the same.", "walk-the-hedges"],
  // Reedwatch — Saltreed Marsh (levels 9–13).
  ["reedwatch", "reedwatch-quest", "Warden Isolde Fen", "Keeper of the marsh road", "npc-captain", 4, -4,
    "Something stirs in the Blackwater Pools. Cultists chant in the fog and the lurkers grow bold. Drive back eight of them.", "fog"],
  ["reedwatch", "reedwatch-herbalist", "Marrow Quill", "Bog herbalist", "npc-town-f", -10, -4,
    "Mire cultists carry ritual idols carved from bog oak. Bring me some and I’ll learn what they’re worshipping.", "bog-idols"],
  ["reedwatch", "reedwatch-scout", "Sedge Harlow", "Marsh scout", "npc-town", 10, 6,
    "The witches lead the cultists. Break their circle — five of them should scatter the rest.", "witch-circle"],
  ["reedwatch", "reedwatch-courier", "Ferris Wade", "Ferryman", "npc-town", -2, 12,
    "Huntmaster Brae at Hollowfrost Lodge asked for news of the marsh. Carry this report north for me?", "report-hollowfrost"],
  ["reedwatch", "reedwatch-dykes", "Dyke-warden Posy Larch", "Keeper of the dykes", "npc-town-f", 12, -6,
    "The lurkers burrow into the dykes at night, and by morning the road’s under water. Clear eight of the marsh’s creatures each day and we might stay dry.", "keep-the-dykes"],
  // Hollowfrost Lodge — Frostmere Vale (levels 12–16).
  ["hollowfrost", "hollowfrost-quest", "Huntmaster Oswin Brae", "Hollowfrost hunters’ lodge", "npc-captain", 4, -4,
    "The pale wolves have come down from the high snow, and the reavers follow them. Bring down eight and the lodge will remember it.", "hunt"],
  ["hollowfrost", "hollowfrost-tanner", "Ylva Stormhand", "Tanner", "npc-town-f", -11, 0,
    "A Rime wolf pelt keeps a lodge warm through the worst storm. I need six for the winter.", "rime-pelts"],
  ["hollowfrost", "hollowfrost-elder", "Elder Aksel", "Lodge elder", "npc-town", 9, 8,
    "The Frostfang alphas lead the packs. Fell four of them and the packs will scatter for a season.", "alpha-hunt"],
  ["hollowfrost", "hollowfrost-courier", "Brin Halloway", "Trapper", "npc-town", -5.5, 12.5,
    "Captain Hedda Stone at Cragmoor Hold needs to hear what we’ve seen in the high passes. Take her this map?", "map-cragmoor"],
  ["hollowfrost", "hollowfrost-warden", "Snow-warden Kettil Arn", "Keeper of the snow road", "npc-captain", 12, -6,
    "Snow covers the tracks each night, and each morning there are new ones. Eight fewer things making them, once a day. That’s all I ask.", "fresh-tracks"],
  // Cragmoor Hold — Greyspire Crags (levels 15–20).
  ["cragmoor", "cragmoor-quest", "Captain Hedda Stone", "Commander of Cragmoor Hold", "npc-captain", 4, -4,
    "Greyspire brigands hold the high passes, and their stonecallers wake things best left sleeping. Break eight of them.", "brigands"],
  ["cragmoor", "cragmoor-quartermaster", "Quartermaster Lusk", "Quartermaster", "npc-town", -10, -4,
    "The brigands stole our supply crates on the pass road. Recover what you can.", "stolen-supplies"],
  ["cragmoor", "cragmoor-sage", "Sage Orla Venn", "Stone-reader", "npc-town-f", 10, 6,
    "The Stonecallers carve runestones to wake the mountain. Bring me six before they finish whatever they’ve started.", "runestones"],
  ["cragmoor", "cragmoor-sergeant", "Sergeant Dunmore", "Hold sergeant", "npc-captain", -5.5, 12.5,
    "Crag stalkers have been taking our sentries. Hunt eight of them down.", "stalker-hunt"],
  ["cragmoor", "cragmoor-courier", "Ada Wren", "Hold courier", "npc-town-f", 12, -6,
    "Past the black ridges to the north-west is Cinderhold, the last forge before the waste. Its marshal needs our dispatch. Will you carry it?", "dispatch-cinderhold"],
  ["cragmoor", "cragmoor-pass", "Pass-warden Ruel Gantry", "Keeper of the high pass", "npc-captain", -12, 8,
    "A pass is only open if someone opens it every morning. Eight of whatever’s blocking it, once a day, and the wagons get through.", "clear-the-pass"],
  // Cinderhold — the Emberwaste (levels 20–23).
  ["cinderhold", "cinderhold-quest", "Marshal Varra Kell", "Marshal of Cinderhold", "npc-captain", 4, -4,
    "The waste breeds hounds of living coal, and the Ashbound preach fire to anyone who’ll listen. Put down eight of them.", "ashen-waste"],
  ["cinderhold", "cinderhold-smith", "Smith Torvald", "Forge-master", "npc-town", -10, -4,
    "The Emberbacks carry slag cores hot enough to work the old steel. Bring me six and I’ll forge you something worth carrying.", "slag-cores"],
  ["cinderhold", "cinderhold-preacher", "Sister Calla", "Keeper of the cold flame", "npc-town-f", 10, 6,
    "The Ashbound zealots lead the young ones into the pools. Stop six of them before they lead more.", "zealot-hunt"],
  ["cinderhold", "cinderhold-courier", "Bryn Coalfoot", "Courier", "npc-town", -5.5, 12.5,
    "Warden Ysolde at Duskhollow is waiting on news from the waste. The south road through the Crags will get you there.", "news-duskhollow"],
  ["cinderhold", "cinderhold-ashwatch", "Ash-watch Ilka Soame", "Keeper of the ash line", "npc-town-f", 12, -6,
    "We draw a line in the ash every dawn, and every dusk something has crossed it. Put eight of them back on the far side, once a day.", "hold-the-ash-line"],
  // Duskhollow — Gloamwood (levels 22–25).
  ["duskhollow", "duskhollow-bearer", "Isaura Finch", "Lantern-bearer", "npc-town-f", 12, -6,
    "I walk the lanterns out at dusk and count them back at dawn. The count’s been short. Thin the wood by eight each day, and I might get a full one.", "count-the-lanterns"],
  ["duskhollow", "duskhollow-quest", "Warden Ysolde Thorn", "Warden of the Gloamwood", "npc-captain", 4, -4,
    "The wood has woken, and none of it is friendly. Thin the stalkers and the wardens of the hollow — eight of them.", "gloam-wake"],
  ["duskhollow", "duskhollow-herbalist", "Old Mother Fen", "Herbalist", "npc-town-f", -10, -4,
    "Thornweavers carry seeds of the heartbriar. Bring me six before they plant them, and I’ll brew you something for the road.", "heartbriar-seeds"],
  ["duskhollow", "duskhollow-hunter", "Rook Halloran", "Hunter", "npc-town", 10, 6,
    "Duskfangs hunt in packs at the edge of the lanterns. Bring down eight, and the paths will be safe again.", "duskfang-hunt"],
  ["duskhollow", "duskhollow-courier", "Pip Larkin", "Courier", "npc-town", -5.5, 12.5,
    "There’s a caravan stuck in Sunmere waiting on our letters. Take them east along the south road?", "letters-sunmere"],
  // Sunmere — the Sunscar Dunes (levels 24–27).
  ["sunmere", "sunmere-quest", "Emir Kasim al-Raad", "Lord of the oasis", "npc-captain", 4, -4,
    "Sandreavers raid our wells and jackals pick off the stragglers. Clear eight from the dunes and Sunmere will drink in peace.", "dune-raiders"],
  ["sunmere", "sunmere-scholar", "Scholar Imra", "Tomb scholar", "npc-town-f", -10, -4,
    "The Dune mystics carry tablets from the old sun-temples. I must read them. Bring me six.", "sun-tablets"],
  ["sunmere", "sunmere-warden", "Captain Halim", "Captain of the wells", "npc-captain", 10, 6,
    "The Sunscale prowlers nest near the oasis. Hunt eight before they take another caravan.", "sunscale-hunt"],
  ["sunmere", "sunmere-courier", "Nadia Sand", "Caravan scout", "npc-town-f", -5.5, 12.5,
    "Starfall Rest sits high in the north-east, where the stars came down. Take them this map of the wells?", "map-starfall"],
  ["sunmere", "sunmere-wells", "Well-warden Samir Qadan", "Keeper of the outer wells", "npc-town", 12, -6,
    "There are nine wells between here and the ruins, and something sits on each one by sundown. Clear eight of the dunes’ creatures a day, and people can drink.", "watch-the-wells"],
  // Starfall Rest — Starfall Reach (levels 27–30).
  ["starfall", "starfall-quest", "Seer Aldric Vane", "Keeper of the Rest", "npc-captain", 4, -4,
    "Since the stars fell, the Reach has filled with hungry things. Drive back eight of them.", "starfall-hunger"],
  ["starfall", "starfall-collector", "Tamsin Glass", "Starstone cutter", "npc-town-f", -10, -4,
    "Star lynxes swallow shards of starstone — it’s what makes them glow. Bring me six shards.", "starstone-shards"],
  ["starfall", "starfall-sentinel", "Commander Eira Holt", "Commander of the Rest", "npc-captain", 10, 6,
    "The Voidmaws come through the cracks in the sky. Close them for good — eight should do.", "voidmaw-hunt"],
  ["starfall", "starfall-archivist", "Archivist Wend", "Keeper of the lens-glass", "npc-town", -5.5, 12.5,
    "The Astral seekers carry fragments of the great lens they broke. Bring me six, and perhaps one day we can mend it.", "lens-fragments"],
  ["starfall", "starfall-skywarden", "Skywarden Tamsin Rourke", "Watcher of the wells", "npc-captain", -12, 8,
    "The sky keeps cracking, and the Reach keeps filling. Once a day, clear ten of the things that come through and tell me the wells still stand.", "hold-the-reach"],
  ["starfall", "starfall-runner", "Bram Ollery", "Lamp-oil runner", "npc-town", 4, 9,
    "West along the north road, where the mist sits on the moor, Lanternwatch keeps its lamps lit against the dead. Take them this oil?", "oil-lanternwatch"],
  // Lanternwatch — the Wraithmoor (levels 28–30).
  ["lanternwatch", "lanternwatch-quest", "Warden Isolde Marr", "Warden of the Lamps", "npc-captain", 4, -4,
    "Every night the dead walk closer to our lamps. Put eight of the moor’s horrors back in the ground.", "moor-dead"],
  ["lanternwatch", "lanternwatch-keeper", "Lampkeeper Odran", "Keeper of the lamps", "npc-town", -10, -4,
    "The Lanternless cultists smash our lamps and carry off the glass. Bring me six pieces and I’ll have them burning again.", "lantern-glass"],
  ["lanternwatch", "lanternwatch-hunter", "Fenn Corrick", "Moor hunter", "npc-town", 10, 6,
    "Barrow hounds dig at the old graves and drag out what they find. Hunt eight of them.", "barrow-hounds"],
  ["lanternwatch", "lanternwatch-sexton", "Sexton Maud Avery", "Gravekeeper", "npc-town-f", -5.5, 12.5,
    "The peat shamblers rise wherever the bog takes a body. Lay eight of them to rest, and mind the deep pools.", "shambler-rest"],
  ["lanternwatch", "lanternwatch-lamplighter", "Lamplighter Bess Carrow", "Keeper of the nightly lamps", "npc-town-f", -12, 8,
    "Every night the dead creep closer to the lamps. Once a day, thin them out on the moor: ten of them, and I can keep the wicks burning.", "lamps-lit"],
  ["lanternwatch", "lanternwatch-candlewright", "Candlewright Nessa Thrale", "Maker of the long candles", "npc-town-f", 0, 14,
    "Ossian drinks the light below the moor, and every candle I make burns shorter for it. Once a day, take four friends into the Catacombs and douse him.", "douse-dark"],
  ["lanternwatch", "lanternwatch-courier", "Pip Hartley", "Lamp-runner", "npc-town", 12, -6,
    "Brightcairn, away south past the Dunes, sends for oil and candles every season and never says why. Take them this crate, and see what they’re fighting.", "crate-brightcairn"],
  // Brightcairn — the Shardfields (levels 31–35).
  ["brightcairn", "brightcairn-quest", "Captain Rhosyn Vale", "Captain of the Cairn", "npc-captain", 4, -4,
    "The crystal grows, and everything that lives near it grows wrong. Cut down eight of the Shardfields’ creatures before they reach our walls.", "shard-wilds"],
  ["brightcairn", "brightcairn-cutter", "Ilse Varrow", "Crystal cutter", "npc-town-f", -10, -4,
    "The Prism seers carve shards from the mesas and bind them to their staves. Take six of those shards back before they learn to use them.", "prism-shards"],
  ["brightcairn", "brightcairn-hunter", "Corin Ashby", "Mesa hunter", "npc-town", 10, 6,
    "Glassback basilisks bask on the mesa tops, and their hides turn arrows. Hunt eight of them.", "glassback-hunt"],
  ["brightcairn", "brightcairn-sergeant", "Sergeant Tova Reed", "Wall sergeant", "npc-captain", -5.5, 12.5,
    "The Shardbound raid our caravans for the crystal they carry. Break eight of them, and the road south stays open.", "shardbound-raiders"],
  ["brightcairn", "brightcairn-watch", "Watch-warden Ebba Lusk", "Keeper of the daily watch", "npc-town-f", 12, -6,
    "The crystal never stops growing, so the watch never stops either. Once a day, cut down ten of the Shardfields’ creatures and report back. The Cairn pays well for steady hands.", "cairn-watch"],
  ["brightcairn", "brightcairn-delver", "Cutter Aldo Penn", "Delve-cutter", "npc-town", -12, 8,
    "Corundra grows her glass back every night. Bring her down once a day and the seam stays safe to cut. Take friends: she doesn’t fall to one blade.", "glass-mother-daily"],
  ["brightcairn", "brightcairn-raidwarden", "Raid-warden Hollis Crane", "Keeper of the weekly tithe", "npc-captain", 9, 8,
    "The Molten Crown wakes again every week, and every week the Cairn pays for it to sleep. Gather a raid, bring its king down, and the tithe is yours.", "crown-tithe"],
  ["brightcairn", "brightcairn-bounty", "Bounty-keeper Rhea Morrow", "Keeper of the Colossus bounty", "npc-captain", 12, -2,
    "Gharrowmaw walks the roads and flattens whatever it finds. The towns pool a bounty each week for anyone who helps bring it down. Find it, fight it, and come back.", "colossus-bounty"],
  ["brightcairn", "brightcairn-spirescout", "Spire-scout Neve Holt", "Watcher of the Spire", "npc-town-f", -3, -10,
    "The Sundered Spire rebuilds itself stone by stone. Once a week, climb it with a full company and break whatever sits at the top.", "spire-due"],
  // Sprint 33: Linnet Wren's round, from camp to the moor and home again (HW-254). Each one names the next.
  ["harrowford", "round-harrowford", "Chainman Rafe Ollerby", "Surveyor’s chainman", "npc-town", 3, 11,
    "Linnet’s copy says the road runs straight here. It did, until the bandits pulled up her aunt’s marker posts and set them where the ambushes are better. Fetch me six and I’ll put them back. After that, look for Edda Sallow in Reedwatch: she’s got the marsh to draw, poor soul.", "round-posts"],
  ["reedwatch", "round-reedwatch", "Punt-pilot Edda Sallow", "Pilot of the pools", "npc-town-f", 2, 4,
    "The old map has us in pencil, and quite right. I can sound the new channels, but not with something chewing on the pole. Clear me eight of the marsh’s creatures. Then take yourself north to the Lodge and ask for Torvi Lind.", "round-soundings"],
  ["hollowfrost", "round-hollowfrost", "Lamp-minder Torvi Lind", "Minder of the second lantern", "npc-town-f", 2, 4,
    "There’s a lantern in the pines that a surveyor once left hers beside. I keep it filled. The reavers have been stealing the oil, five flasks so far, and I’ll not have it go out while I’m the one minding it. When it’s burning, there’s a mason at Cragmoor who’ll want to know: Hale Brannock.", "round-lantern"],
  ["cragmoor", "round-cragmoor", "Mason Hale Brannock", "Cutter of waystones", "npc-town", 3, 11,
    "My grandfather took toll on that pass until a woman drew him a mountain of his own. He hung it over the fire and never charged another soul. The new lot aren’t so easily moved. Move eight of them for me. Then go down to Duskhollow, where Ansel Thread keeps the old lines.", "round-toll"],
  ["duskhollow", "round-duskhollow", "Ansel Thread", "Keeper of the lines", "npc-town", 3, 11,
    "People used to tie a thread to the last post and walk out along it. The Thornweavers cut them, every one. Bring me six spools and I’ll string the paths again, properly this time. And if you’re going as far as Lanternwatch, there’s someone there you ought to meet: Old Wenna.", "round-threads"],
  ["lanternwatch", "round-lanternwatch", "Old Wenna", "Walker, retired", "npc-town-f", 2, 4,
    "So Linnet’s drawing it again. Good. Tell her the arch is taller on the side you’re leaving from: that’s all it ever was. Here, take her this lantern. It hasn’t any oil in it. She’ll manage. No, I shan’t come. I’ve only gone on a little way ahead.", "round-home"],
  // Sprint 34: What the Glass Remembers (HW-266), for levels 29 to 35.
  ["lanternwatch", "glass-lanternwatch", "Glazier Imre Holt", "Mender of lamp-glass", "npc-town", 6, 2,
    "Put your ear to this pane. No, closer. It’s humming, isn’t it? It never used to. Every lamp the Lanternless break, they carry off the pieces that hum. Get me six of those back, and take one to Odile Marsh at Starfall Rest. She grinds lenses. She’ll know what note it is.", "glass-hum"],
  ["starfall", "glass-starfall", "Odile Marsh", "Lens-grinder", "npc-town-f", -3, 9,
    "It’s not a note. It’s half of one. Glass keeps whatever it hears while it’s cooling, and this heard somebody singing. The Astral seekers have tuned lenses that could play me the rest. Bring me six. Then go and ask Tobin Raske in Sunmere where the sand came from.", "glass-lens"],
  ["sunmere", "glass-sunmere", "Tobin Raske", "Sand-sifter", "npc-town", -3, 9,
    "Best sand in the world, ours. My grandmother sold a cartload to a cutter from Brightcairn, a woman called Corundra, who sang while she worked. Lightning-glass is the same sand, and the Sandreavers wear it for luck. Six pieces will do. Take the tune to Hesper Lusk at the Cairn, and mind how you say that name there.", "glass-sand"],
  ["brightcairn", "glass-brightcairn", "Hesper Lusk", "Listener at the seam", "npc-town-f", 6, 2,
    "Corundra. Yes. She was a cutter before she was anything else. The seam took her voice first and the rest of her after, and the Prism seers have been teaching it her songs ever since. Take the singing shards off eight of them. I want to hear the last verse before you do what you’ll have to do.", "glass-seers"],
  ["brightcairn", "glass-seamwarden", "Seam-warden Joss Farrow", "Keeper of the Delve door", "npc-captain", -3, 5,
    "I was her apprentice. I shut the door on her. Hesper’s heard the end of the song now and it isn’t a threat, it’s a lullaby: she’s been trying to get herself to sleep for a hundred years. Go down with friends, and help her.", "glass-mother"],
  ["brightcairn", "glass-chandler", "Wick Farrow", "Chandler’s boy", "npc-town", 5, 10,
    "Dad says it’s quiet down there now. He cried a bit. There’s one pane left that hums, only it’s the whole tune now, and it’s nice. He says it ought to go in a lamp, somewhere people can hear it. Would you take it to the glazier at Lanternwatch? It’s a long way and I’m not allowed.", "glass-home"],
  // Sprint 35: The Drowned Bell (HW-275), for levels 11 to 20.
  ["reedwatch", "bell-reedwatch", "Nan Aldous", "Bell-ringer, once", "npc-town-f", -2, 8.4,
    "Hush a moment. There. Did you hear it? I rang that bell for thirty years, until the chapel went down into the mire and took it along. It’s been ringing again since the new moon, and there’s nobody down there to pull the rope. The Bog lurkers have dragged bits of it up. Bring me five lengths, and I’ll know if it’s mine.", "bell-rope"],
  ["reedwatch", "bell-sexton", "Perrin Loam", "Sexton without a chapel", "npc-town", 8.5, 1,
    "It’s Nan’s rope, right enough. My knots are in it. If the bell’s ringing then it’s Mother Sallow at it, calling folk to a service that never ends. Go down and stop her. Then look up at the bell-frame for me. I’ve a horrible feeling it’s empty.", "bell-chapel"],
  ["hollowfrost", "bell-hollowfrost", "Runa Falk", "Ice-cutter", "npc-town-f", 2, 10,
    "An empty frame, and a bell you can hear from here to the marsh? I’ll tell you where it went. The reavers sledged it over my ice in the autumn, and it cracked the lake from bank to bank. They’ve all got a splinter of the bronze, for luck. Take six off them, and see which way they ring.", "bell-splinters"],
  ["hollowfrost", "bell-diver", "Colm Varr", "Diver, retired", "npc-town", 8, 1,
    "There’s a door at the bottom of Glassmere. I touched it once, and I’ve kept to dry land since. Your splinters all lean towards it. Hrimgar’s hung the bell down there, I think, to keep himself company in the cold. End his winter, and bring up what’s left of it.", "bell-door"],
  ["cragmoor", "bell-cragmoor", "Maud Kettering", "Bell-founder", "npc-town-f", 8, 0.5,
    "Cracked clean through, poor thing. I can cast it again, but not from this alone. The Stonecallers sing to the rock with old bronze tuning-rods, and they’ve no right to the half of them. Six should do it. A bell ought to have a bit of the mountain in it.", "bell-bronze"],
  ["cragmoor", "bell-striker", "Wat Kettering", "Founder’s striker", "npc-town", 2, 4.5,
    "She’s cooled, she’s tuned, and Mam’s cut a line around the rim: “I was lost and I kept ringing.” Nan ought to have it. It’s only hand-bell size now, that’s all the bronze there was, but listen to it. You’d hear that across any amount of water.", "bell-home"],
  // Sprint 36: A Place Laid (HW-280), for levels 20 to 27.
  ["cinderhold", "place-cinderhold", "Marit Osk", "Cook at the long table", "npc-town-f", 2, 10,
    "Sit, there’s plenty. Not that chair. That’s my brother Joren’s. He walked out into the ash two winters back with the Ashbound singing in his ears, and I’ve laid his place every night since. They hang a clay token on everyone who joins. Bring me five, and I’ll see whether one of them’s his.", "place-tokens"],
  ["cinderhold", "place-forge", "Dorn Hask", "Bellows-hand, escaped", "npc-town", 8, 1,
    "Osk? I knew an Osk. He worked the bellows beside me in the Cinderforge, and when they beat a man for falling asleep he’d stand in the way. He got eleven of us out, and went back for the twelfth. I’ve not had the courage to go and look. You might, if you brought friends. And if Ashkar’s in your road, so much the better.", "place-forge"],
  ["duskhollow", "place-duskhollow", "Elspet Rowe", "Innkeeper of the last lamp", "npc-town-f", -3, 9,
    "He slept here a night, your Joren. He was thin as a rail and wouldn’t say his name, but it was scratched on his spoon. He asked which way was darkest. The Hollow wardens take a ring of plaited grass from everyone who goes in under the trees. Fetch me six and I’ll know if they took his.", "place-rings"],
  ["duskhollow", "place-gloam", "Garran Lisle", "Woodsman, half remembered", "npc-town", 8, 1,
    "That’s his plait. He does it left over right. I was in there with him. She sings, the Briar Queen, and you forget whatever hurts, and then you forget the rest. He was still saying one word when I got out. “Supper.” That’s all. Go and stop her singing, and take company. You’ll want somebody to say your name.", "place-song"],
  ["sunmere", "place-sunmere", "Yusra Tam", "Keeper of the guest-house", "npc-town-f", 2, 10,
    "When the singing stopped they came out of the trees in dozens, and a good many walked south, because it’s bright. Most got their names back. One hasn’t, and he sells his sleep to the Dune mystics for beads. Bring me back six of their sleep-beads. I’ll break them open under his window, and we’ll see what he dreams.", "place-beads"],
  ["sunmere", "place-joren", "Joren Osk", "Water-carrier", "npc-town", 8, 1,
    "I dreamed about a table. There was a chair at it nobody would sit in. Marit did that? Every night? I was going to go home when I’d something to show for it, and then I’d been gone too long to go home at all. Will you take her my spoon? Tell her I’m on the road behind you. I’m slow, that’s all. Tell her not to clear the place.", "place-home"],
  // Sprint 37: the last eight bars, from Harrowford to Reedwatch and back (HW-294).
  ["harrowford", "tune-harrowford", "Tilda Crewe", "Fiddler, no fiddle", "npc-town-f", 5, 3,
    "My father played one tune at every wedding on the Downs, and nobody knows how it ends. He never wrote the finish down. He said I’d hear it at mine. Then the bandits had our cart over, and they’ve been whittling his fiddle pegs into dice. Bring me five of anything peg-shaped, and I’ll make a start.", "tune-pegs"],
  ["harrowford", "tune-luthier", "Jory Pell", "Thatcher, sometimes luthier", "npc-town", -4, 11,
    "Crewe’s girl, is it? I can string a fiddle as well as thatch a barn, and it’s much the same work. What I can’t do is a bow without hair, and there isn’t a white horse left this side of the camp. Bristleback will have to do. Six good lengths, from the neck, and don’t tell her what it came off.", "tune-bow"],
  ["harrowford", "tune-drummer", "Hob Crewe", "Drummer, out of practice", "npc-town", 10, 10.5,
    "I drummed for my brother for twenty years. He did keep a tune-book, whatever he told Tilda, and it was in that cart. Gorran Blackhook has it now. They say he makes his lads dance to it, down in the barrow, and hits the ones who stop when the page does. Go and close the dance, would you? Take a friend.", "tune-book"],
  ["reedwatch", "tune-reedwatch", "Piper Lowen Marsh", "Cutter of reeds", "npc-town", 5.5, 10.5,
    "That’s his hand. And there’s the last page torn out, the old devil. I piped beside him the summer he made it. I could find you the end if I’d a pipe that held a note, but the best reeds grow in the deep beds, and the Reedfangs have moved in. Clear me eight, and I’ll cut one.", "tune-reeds"],
  ["reedwatch", "tune-mother", "Ada Crewe", "Ferry-cook", "npc-town-f", -11, 2,
    "He tore it out himself, and gave it to me the day I left. I was going to send it home. The Mire witches had it off my washing line. It’s in pieces, and they sing it backwards to sour the milk. Five scraps should be the whole of it. I’ll not go back with you. But she ought to have the end.", "tune-scraps"],
  ["reedwatch", "tune-ferry", "Little Wat Marsh", "Lowen’s grandson", "npc-town", 7, 13,
    "Grandad’s put the pages together and he’s played it through, and then he went and looked at the water for a bit. It doesn’t finish sad at all. It goes round and comes in at the beginning again. Ada says to tell Tilda that. She says that’s the whole trick of it. Here, don’t fold it!", "tune-home"],
];
export const WORLD_FOLK = FOLK.map(([townId, id, name, role, look, dx, dz, text, quest]) => {
  const t = town(townId);
  return { id, name, role, x: t.x + dx, z: t.z + dz, look, town: townId, quest, text };
});
// Quest kinds: kill (by zone or creature kind), collect (a drop from certain creatures),
// and deliver (carry something to another town's NPC). `requires` makes a chain.
export const WORLD_QUESTS = {
  // The Amber Downs.
  harrow: { name: "Trouble on the Downs", npc: "harrowford-quest", required: 8, reward: 120, xp: 650, objective: "Defeat creatures of the Amber Downs", area: "The Amber Downs · east of the Stillwood · levels 6–10", kill: { zone: "downs" } },
  "seed-grain": { name: "Seed for Next Year", npc: "harrowford-farmer", required: 6, reward: 100, xp: 600, objective: "Recover sacks of seed grain from Harrow bandits", area: "The Amber Downs · bandit camps", collect: { kinds: ["harrow-bandit", "downs-poacher"], chance: 0.6, item: "Sack of seed grain" } },
  "bristle-tusks": { name: "Tusks for Old Garrow", npc: "harrowford-hunter", required: 5, reward: 110, xp: 650, objective: "Collect Bristleback tusks", area: "The Amber Downs · open fields", requires: "harrow", collect: { kinds: ["bristleback"], chance: 0.7, item: "Bristleback tusk" } },
  "letter-reedwatch": { name: "The Marsh Road", npc: "harrowford-courier", required: 1, reward: 60, xp: 500, objective: "Deliver Pell’s letter to Warden Isolde Fen in Reedwatch", area: "Reedwatch · follow the ring road south", deliver: { to: "reedwatch-quest" }, minLevel: 8 },
  // Saltreed Marsh.
  fog: { name: "Fog over the Pools", npc: "reedwatch-quest", required: 8, reward: 160, xp: 950, objective: "Defeat creatures of Saltreed Marsh", area: "Saltreed Marsh · south of the Stillwood · levels 9–13", kill: { zone: "marsh" } },
  "bog-idols": { name: "Idols of the Mire", npc: "reedwatch-herbalist", required: 6, reward: 150, xp: 950, objective: "Recover bog-oak idols from Mire cultists", area: "Saltreed Marsh · Blackwater Pools", collect: { kinds: ["mire-cultist", "mire-witch"], chance: 0.55, item: "Bog-oak idol" } },
  "witch-circle": { name: "Break the Circle", npc: "reedwatch-scout", required: 5, reward: 180, xp: 1000, objective: "Defeat Mire witches", area: "Saltreed Marsh", requires: "bog-idols", kill: { kind: "mire-witch" } },
  "report-hollowfrost": { name: "News for the Lodge", npc: "reedwatch-courier", required: 1, reward: 80, xp: 800, objective: "Carry Ferris’s report to Huntmaster Oswin Brae at Hollowfrost Lodge", area: "Hollowfrost Lodge · far to the north", deliver: { to: "hollowfrost-quest" }, minLevel: 11 },
  // Frostmere Vale.
  hunt: { name: "The Pale Hunt", npc: "hollowfrost-quest", required: 8, reward: 200, xp: 1250, objective: "Defeat creatures of Frostmere Vale", area: "Frostmere Vale · north of the Stillwood · levels 12–16", kill: { zone: "frost" } },
  "rime-pelts": { name: "Pelts for the Winter", npc: "hollowfrost-tanner", required: 6, reward: 190, xp: 1250, objective: "Collect Rime wolf pelts", area: "Frostmere Vale · pine forests", collect: { kinds: ["rime-wolf"], chance: 0.65, item: "Rime wolf pelt" } },
  "alpha-hunt": { name: "Lead the Pack No More", npc: "hollowfrost-elder", required: 4, reward: 230, xp: 1350, objective: "Defeat Frostfang alphas", area: "Frostmere Vale", requires: "rime-pelts", kill: { kind: "frostfang" } },
  "map-cragmoor": { name: "The High Passes", npc: "hollowfrost-courier", required: 1, reward: 100, xp: 1100, objective: "Take Brin’s map to Captain Hedda Stone at Cragmoor Hold", area: "Cragmoor Hold · west along the ring road", deliver: { to: "cragmoor-quest" }, minLevel: 14 },
  // Greyspire Crags.
  brigands: { name: "Brigands of Greyspire", npc: "cragmoor-quest", required: 8, reward: 260, xp: 1650, objective: "Defeat creatures of Greyspire Crags", area: "Greyspire Crags · west of the Stillwood · levels 15–20", kill: { zone: "crags" } },
  "stolen-supplies": { name: "Stolen Supplies", npc: "cragmoor-quartermaster", required: 6, reward: 250, xp: 1650, objective: "Recover supply crates from Greyspire brigands", area: "Greyspire Crags · pass roads", collect: { kinds: ["greyspire-brigand"], chance: 0.6, item: "Cragmoor supply crate" } },
  runestones: { name: "Waking the Mountain", npc: "cragmoor-sage", required: 6, reward: 280, xp: 1800, objective: "Take runestones from Stonecallers", area: "Greyspire Crags · high ridges", requires: "stolen-supplies", collect: { kinds: ["stonecaller"], chance: 0.6, item: "Carved runestone" } },
  "stalker-hunt": { name: "Sentries Lost", npc: "cragmoor-sergeant", required: 8, reward: 270, xp: 1750, objective: "Defeat Crag stalkers", area: "Greyspire Crags", kill: { kind: "crag-stalker" } },
  "dispatch-cinderhold": { name: "Beyond the Ridges", npc: "cragmoor-courier", required: 1, reward: 140, xp: 1500, objective: "Carry Ada’s dispatch to Marshal Varra Kell in Cinderhold", area: "Cinderhold · north-west, past the Crags", deliver: { to: "cinderhold-quest" }, minLevel: 19 },
  // The Emberwaste.
  "ashen-waste": { name: "The Burning Waste", npc: "cinderhold-quest", required: 8, reward: 330, xp: 2300, objective: "Defeat creatures of the Emberwaste", area: "The Emberwaste · north-west · levels 20–23", kill: { zone: "ember" } },
  "slag-cores": { name: "Steel from Slag", npc: "cinderhold-smith", required: 6, reward: 320, xp: 2300, objective: "Collect slag cores from Emberbacks", area: "The Emberwaste · ash flats", collect: { kinds: ["emberback"], chance: 0.65, item: "Slag core" } },
  "zealot-hunt": { name: "The Cold Flame", npc: "cinderhold-preacher", required: 6, reward: 350, xp: 2450, objective: "Defeat Ashbound zealots", area: "The Emberwaste · near the Cinder Pools", requires: "ashen-waste", kill: { kind: "ashbound-zealot" } },
  "news-duskhollow": { name: "Word for the Wood", npc: "cinderhold-courier", required: 1, reward: 160, xp: 2000, objective: "Take Bryn’s news to Warden Ysolde Thorn in Duskhollow", area: "Duskhollow · south along the outer road", deliver: { to: "duskhollow-quest" }, minLevel: 21 },
  // Gloamwood.
  "gloam-wake": { name: "The Wood Awakes", npc: "duskhollow-quest", required: 8, reward: 380, xp: 2800, objective: "Defeat creatures of Gloamwood", area: "Gloamwood · south-west · levels 22–25", kill: { zone: "gloam" } },
  "heartbriar-seeds": { name: "Seeds of the Heartbriar", npc: "duskhollow-herbalist", required: 6, reward: 370, xp: 2800, objective: "Take heartbriar seeds from Thornweavers", area: "Gloamwood · deep hollows", collect: { kinds: ["thornweaver"], chance: 0.6, item: "Heartbriar seed" } },
  "duskfang-hunt": { name: "Beyond the Lanterns", npc: "duskhollow-hunter", required: 8, reward: 390, xp: 2900, objective: "Defeat Duskfangs", area: "Gloamwood", requires: "heartbriar-seeds", kill: { kind: "duskfang" } },
  "letters-sunmere": { name: "Letters for the Oasis", npc: "duskhollow-courier", required: 1, reward: 180, xp: 2400, objective: "Deliver Pip’s letters to Emir Kasim al-Raad in Sunmere", area: "Sunmere · east along the outer road", deliver: { to: "sunmere-quest" }, minLevel: 23 },
  // The Sunscar Dunes.
  "dune-raiders": { name: "Raiders of the Wells", npc: "sunmere-quest", required: 8, reward: 430, xp: 3300, objective: "Defeat creatures of the Sunscar Dunes", area: "The Sunscar Dunes · south-east · levels 24–27", kill: { zone: "dunes" } },
  "sun-tablets": { name: "Tablets of the Sun", npc: "sunmere-scholar", required: 6, reward: 420, xp: 3300, objective: "Recover sun-temple tablets from Dune mystics", area: "The Sunscar Dunes · ruined temples", collect: { kinds: ["dune-mystic"], chance: 0.6, item: "Sun-temple tablet" } },
  "sunscale-hunt": { name: "Nests by the Water", npc: "sunmere-warden", required: 8, reward: 440, xp: 3400, objective: "Defeat Sunscale prowlers", area: "The Sunscar Dunes · near the oasis", requires: "dune-raiders", kill: { kind: "sunscale" } },
  "map-starfall": { name: "A Map of the Wells", npc: "sunmere-courier", required: 1, reward: 200, xp: 2800, objective: "Take Nadia’s map to Seer Aldric Vane at Starfall Rest", area: "Starfall Rest · north along the outer road", deliver: { to: "starfall-quest" }, minLevel: 26 },
  // Starfall Reach.
  "starfall-hunger": { name: "Hungers from the Sky", npc: "starfall-quest", required: 8, reward: 480, xp: 3800, objective: "Defeat creatures of Starfall Reach", area: "Starfall Reach · north-east · levels 27–30", kill: { zone: "reach" } },
  "starstone-shards": { name: "Starstone", npc: "starfall-collector", required: 6, reward: 470, xp: 3800, objective: "Collect starstone shards from Star lynxes", area: "Starfall Reach · high meadows", collect: { kinds: ["star-lynx"], chance: 0.65, item: "Starstone shard" } },
  "lens-fragments": { name: "Fragments of the Lens", npc: "starfall-archivist", required: 6, reward: 490, xp: 3900, objective: "Recover lens fragments from Astral seekers", area: "Starfall Reach · around the observatory", collect: { kinds: ["astral-seeker"], chance: 0.6, item: "Lens fragment" } },
  "oil-lanternwatch": { name: "Oil for the Lamps", npc: "starfall-runner", required: 1, reward: 220, xp: 3200, objective: "Take Bram’s lamp oil to Warden Isolde Marr at Lanternwatch", area: "Lanternwatch · west along the outer road, then north onto the moor", deliver: { to: "lanternwatch-quest" }, minLevel: 27 },
  // The Wraithmoor.
  "moor-dead": { name: "The Restless Moor", npc: "lanternwatch-quest", required: 8, reward: 520, xp: 4200, objective: "Defeat creatures of the Wraithmoor", area: "The Wraithmoor · north · levels 28–30", kill: { zone: "moor" } },
  "lantern-glass": { name: "Broken Lamps", npc: "lanternwatch-keeper", required: 6, reward: 510, xp: 4200, objective: "Recover lantern-glass from Lanternless cultists", area: "The Wraithmoor · around the standing stones", collect: { kinds: ["lanternless"], chance: 0.6, item: "Shard of lantern-glass" } },
  "barrow-hounds": { name: "Diggers in the Dark", npc: "lanternwatch-hunter", required: 8, reward: 530, xp: 4300, objective: "Defeat Barrow hounds", area: "The Wraithmoor · the old graves", requires: "moor-dead", kill: { kind: "barrow-hound" } },
  "shambler-rest": { name: "What the Bog Keeps", npc: "lanternwatch-sexton", required: 8, reward: 540, xp: 4300, objective: "Defeat Peat shamblers", area: "The Wraithmoor · near Greywater Mere", requires: "lantern-glass", kill: { kind: "peat-shambler" } },
  "crate-brightcairn": { name: "South to the Shardfields", npc: "lanternwatch-courier", required: 1, reward: 300, xp: 4600, objective: "Take Pip’s crate to Captain Rhosyn Vale at Brightcairn", area: "Brightcairn · the far south, past the Sunscar Dunes", deliver: { to: "brightcairn-quest" }, minLevel: 30 },
  // The Shardfields.
  "shard-wilds": { name: "Wrong Growth", npc: "brightcairn-quest", required: 8, reward: 600, xp: 5200, objective: "Defeat creatures of the Shardfields", area: "The Shardfields · south · levels 31–35", kill: { zone: "shard" } },
  "prism-shards": { name: "Stolen Light", npc: "brightcairn-cutter", required: 6, reward: 600, xp: 5200, objective: "Recover bound shards from Prism seers", area: "The Shardfields · the mesa tops", collect: { kinds: ["prism-seer"], chance: 0.6, item: "Bound prism shard" } },
  "glassback-hunt": { name: "Hides Like Glass", npc: "brightcairn-hunter", required: 8, reward: 620, xp: 5400, objective: "Defeat Glassback basilisks", area: "The Shardfields · the mesas", requires: "shard-wilds", kill: { kind: "glassback" } },
  "shardbound-raiders": { name: "Keep the Road Open", npc: "brightcairn-sergeant", required: 8, reward: 640, xp: 5600, objective: "Defeat Shardbound marauders", area: "The Shardfields · near the road", requires: "prism-shards", kill: { kind: "shardbound" } },
  // A daily quest for the level cap: it can be done again each day (server's local date).
  "cairn-watch": { name: "The Cairn’s Watch", npc: "brightcairn-watch", required: 10, reward: 450, xp: 6000, objective: "Defeat creatures of the Shardfields (daily)", area: "The Shardfields · south · resets each day", kill: { zone: "shard" }, minLevel: 35, daily: true },
  "glass-mother-daily": { name: "Cut Back the Glass", npc: "brightcairn-delver", required: 1, reward: 600, xp: 9000, objective: "Defeat Corundra, the Glass Mother, in the Heartglass Delve (daily)", area: "The Heartglass Delve · east of Brightcairn · resets each day", boss: "heartglass", minLevel: 35, daily: true },
  // Sprint 27: dailies for the road up, long before the cap (HW-191).
  "walk-the-hedges": { name: "Walk the Hedges", npc: "harrowford-reeve", required: 8, reward: 80, xp: 450, objective: "Defeat creatures of the Amber Downs (daily)", area: "The Amber Downs · east of the Stillwood · resets each day", kill: { zone: "downs" }, minLevel: 7, daily: true },
  "fresh-tracks": { name: "Fresh Tracks", npc: "hollowfrost-warden", required: 8, reward: 140, xp: 900, objective: "Defeat creatures of Frostmere Vale (daily)", area: "Frostmere Vale · north of the Stillwood · resets each day", kill: { zone: "frost" }, minLevel: 13, daily: true },
  "count-the-lanterns": { name: "Count the Lanterns", npc: "duskhollow-bearer", required: 8, reward: 260, xp: 2000, objective: "Defeat creatures of Gloamwood (daily)", area: "Gloamwood · south-west · resets each day", kill: { zone: "gloam" }, minLevel: 22, daily: true },
  // Sprint 28: the towns between them get one too, and the camp's angler wants fish (HW-200, HW-202).
  "keep-the-dykes": { name: "Keep the Dykes", npc: "reedwatch-dykes", required: 8, reward: 110, xp: 650, objective: "Defeat creatures of Saltreed Marsh (daily)", area: "Saltreed Marsh · south of the Stillwood · resets each day", kill: { zone: "marsh" }, minLevel: 10, daily: true },
  "clear-the-pass": { name: "Clear the Pass", npc: "cragmoor-pass", required: 8, reward: 190, xp: 1250, objective: "Defeat creatures of Greyspire Crags (daily)", area: "Greyspire Crags · west of the Stillwood · resets each day", kill: { zone: "crags" }, minLevel: 16, daily: true },
  "hold-the-ash-line": { name: "Hold the Ash Line", npc: "cinderhold-ashwatch", required: 8, reward: 235, xp: 1700, objective: "Defeat creatures of the Emberwaste (daily)", area: "The Emberwaste · north-west · resets each day", kill: { zone: "ember" }, minLevel: 20, daily: true },
  "watch-the-wells": { name: "Watch the Wells", npc: "sunmere-wells", required: 8, reward: 300, xp: 2400, objective: "Defeat creatures of the Sunscar Dunes (daily)", area: "The Sunscar Dunes · south-east · resets each day", kill: { zone: "dunes" }, minLevel: 25, daily: true },
  "days-catch": { name: "The Day’s Catch", npc: "angler", required: 5, reward: 35, xp: 150, objective: "Catch fish (daily)", area: "Any pond, lake or mere · Stillwater Pond is just north-west of camp · resets each day", fish: true, minLevel: 3, daily: true },
  // Sprint 29: gathering and named-creature work from the folk at camp (HW-216).
  "fill-the-satchel": { name: "Fill the Satchel", npc: "satchel", required: 8, reward: 40, xp: 200, objective: "Gather herbs of any kind (daily)", area: "Anywhere herbs grow · turn on Herbs & ore on the map · resets each day", gather: "herb", minLevel: 4, daily: true },
  "tally-the-ore": { name: "Tally the Ore", npc: "tallier", required: 6, reward: 75, xp: 400, objective: "Mine ore of any kind (daily)", area: "Every zone past the Stillwood · Smith Bran teaches Mining · resets each day", gather: "ore", minLevel: 7, daily: true },
  "three-names": { name: "Three Names", npc: "noticekeeper", required: 3, reward: 300, xp: 1400, objective: "Bring down named creatures (weekly)", area: "One lair in every zone · /named lists them · resets each Monday", named: true, minLevel: 8, weekly: true },
  // Sprint 25: a Wraithmoor daily, and weekly raid quests that reset each Monday (HW-176, HW-177).
  "lamps-lit": { name: "Keep the Lamps Lit", npc: "lanternwatch-lamplighter", required: 10, reward: 380, xp: 5000, objective: "Defeat creatures of the Wraithmoor (daily)", area: "The Wraithmoor · north · resets each day", kill: { zone: "moor" }, minLevel: 35, daily: true },
  "crown-tithe": { name: "The Crown’s Tithe", npc: "brightcairn-raidwarden", required: 1, reward: 1500, xp: 15000, objective: "Defeat the final boss of the Molten Crown (weekly)", area: "The Molten Crown · raid · resets each Monday", boss: "molten-crown", minLevel: 35, weekly: true },
  "spire-due": { name: "The Spire’s Due", npc: "brightcairn-spirescout", required: 1, reward: 1400, xp: 14000, objective: "Defeat the final boss of the Sundered Spire (weekly)", area: "The Sundered Spire · raid · resets each Monday", boss: "sundered-spire", minLevel: 35, weekly: true },
  // Sprint 26: two more dailies and a weekly world-boss bounty at the cap (HW-181, HW-182, HW-183).
  "douse-dark": { name: "Douse the Dark", npc: "lanternwatch-candlewright", required: 1, reward: 550, xp: 8000, objective: "Defeat Ossian in the Gravelight Catacombs (daily)", area: "The Gravelight Catacombs · beneath the Wraithmoor · resets each day", boss: "gravelight", minLevel: 35, daily: true },
  "hold-the-reach": { name: "Hold the Reach", npc: "starfall-skywarden", required: 10, reward: 400, xp: 5500, objective: "Defeat creatures of Starfall Reach (daily)", area: "Starfall Reach · north-east · resets each day", kill: { zone: "reach" }, minLevel: 35, daily: true },
  "colossus-bounty": { name: "The Colossus Bounty", npc: "brightcairn-bounty", required: 1, reward: 1200, xp: 12000, objective: "Help defeat Gharrowmaw, the Wandering Colossus (weekly)", area: "Gharrowmaw · roams the Outer Ring · resets each Monday", worldBoss: true, minLevel: 35, weekly: true },
  "voidmaw-hunt": { name: "Cracks in the Sky", npc: "starfall-sentinel", required: 8, reward: 500, xp: 4000, objective: "Defeat Voidmaws", area: "Starfall Reach", requires: "starstone-shards", kill: { kind: "voidmaw" } },
  // The Wayfinder's Round (HW-254): seven quests, each opened by the one before.
  "round-copy": { name: "Come and Correct It", npc: "mapwright", required: 1, reward: 50, xp: 400, objective: "Carry the fair copy to Chainman Rafe Ollerby in Harrowford", area: "Harrowford · east along the road", deliver: { to: "round-harrowford" }, minLevel: 5 },
  "round-posts": { name: "A Road That Moved", npc: "round-harrowford", required: 6, reward: 130, xp: 700, objective: "Recover marker posts from the Downs’ bandits and poachers", area: "The Amber Downs · bandit camps", requires: "round-copy", minLevel: 7, collect: { kinds: ["harrow-bandit", "downs-poacher"], chance: 0.65, item: "Marker post" } },
  "round-soundings": { name: "Pencil, Not Ink", npc: "round-reedwatch", required: 8, reward: 170, xp: 1000, objective: "Defeat creatures of Saltreed Marsh", area: "Saltreed Marsh · south of the Stillwood · levels 9–13", requires: "round-posts", minLevel: 10, kill: { zone: "marsh" } },
  "round-lantern": { name: "The Second Lantern", npc: "round-hollowfrost", required: 5, reward: 210, xp: 1300, objective: "Take back flasks of lamp oil from Hollowfrost reavers", area: "Frostmere Vale · pine forests", requires: "round-soundings", minLevel: 13, collect: { kinds: ["frost-reaver"], chance: 0.65, item: "Flask of lamp oil" } },
  "round-toll": { name: "A Smaller Mountain", npc: "round-cragmoor", required: 8, reward: 280, xp: 1800, objective: "Defeat Greyspire brigands", area: "Greyspire Crags · pass roads", requires: "round-lantern", minLevel: 16, kill: { kind: "greyspire-brigand" } },
  "round-threads": { name: "Old Threads", npc: "round-duskhollow", required: 6, reward: 400, xp: 2900, objective: "Recover spools of thread from Thornweavers", area: "Gloamwood · deep hollows", requires: "round-toll", minLevel: 22, collect: { kinds: ["thornweaver"], chance: 0.65, item: "Spool of old thread" } },
  "round-home": { name: "A Little Way Ahead", npc: "round-lanternwatch", required: 1, reward: 700, xp: 5000, objective: "Carry Old Wenna’s lantern to Linnet Wren at Wayfarer’s Camp", area: "Wayfarer’s Camp · the long way home", requires: "round-threads", minLevel: 28, deliver: { to: "mapwright" } },
  // The Drowned Bell (HW-275): six quests, each opened by the one before.
  "bell-rope": { name: "Nobody on the Rope", npc: "bell-reedwatch", required: 5, reward: 165, xp: 1000, objective: "Recover lengths of bell-rope from Bog lurkers", area: "Saltreed Marsh · Blackwater Pools", minLevel: 11, collect: { kinds: ["bog-lurker"], chance: 0.65, item: "Length of bell-rope" } },
  "bell-chapel": { name: "An Empty Frame", npc: "bell-sexton", required: 1, reward: 280, xp: 2000, objective: "Silence Mother Sallow in the Drowned Chapel", area: "The Drowned Chapel · Saltreed Marsh · bring a friend", requires: "bell-rope", minLevel: 12, boss: "drowned-chapel" },
  "bell-splinters": { name: "Which Way They Ring", npc: "bell-hollowfrost", required: 6, reward: 220, xp: 1400, objective: "Take bronze splinters from Hollowfrost reavers", area: "Frostmere Vale · pine forests", requires: "bell-chapel", minLevel: 13, collect: { kinds: ["frost-reaver"], chance: 0.65, item: "Bronze splinter" } },
  "bell-door": { name: "The Door in the Lake", npc: "bell-diver", required: 1, reward: 350, xp: 2700, objective: "End Hrimgar’s winter in Glassmere Depths", area: "Glassmere Depths · beneath the frozen lake · bring a friend", requires: "bell-splinters", minLevel: 15, boss: "glassmere-depths" },
  "bell-bronze": { name: "A Bit of the Mountain", npc: "bell-cragmoor", required: 6, reward: 290, xp: 1900, objective: "Take bronze tuning-rods from Stonecallers", area: "Greyspire Crags · high ridges", requires: "bell-door", minLevel: 16, collect: { kinds: ["stonecaller"], chance: 0.65, item: "Bronze tuning-rod" } },
  "bell-home": { name: "I Kept Ringing", npc: "bell-striker", required: 1, reward: 400, xp: 2800, objective: "Carry the bell home to Nan Aldous in Reedwatch", area: "Reedwatch · south of the Stillwood", requires: "bell-bronze", minLevel: 16, deliver: { to: "bell-reedwatch" } },
  // A Place Laid (HW-280): six quests, each opened by the one before.
  "place-tokens": { name: "Not That Chair", npc: "place-cinderhold", required: 5, reward: 340, xp: 2300, objective: "Take clay tokens from Ashbound zealots", area: "The Emberwaste · around the Cinder Pools", minLevel: 20, collect: { kinds: ["ashbound-zealot"], chance: 0.65, item: "Clay token" } },
  "place-forge": { name: "Eleven Out", npc: "place-forge", required: 1, reward: 480, xp: 3900, objective: "Defeat Forgelord Ashkar in the Cinderforge", area: "The Cinderforge · the Emberwaste · bring friends", requires: "place-tokens", minLevel: 21, boss: "cinderforge" },
  "place-rings": { name: "Which Way Was Darkest", npc: "place-duskhollow", required: 6, reward: 390, xp: 2800, objective: "Recover plaited grass rings from Hollow wardens", area: "Gloamwood · under the oldest trees", requires: "place-forge", minLevel: 22, collect: { kinds: ["gloam-warden"], chance: 0.65, item: "Ring of plaited grass" } },
  "place-song": { name: "One Word", npc: "place-gloam", required: 1, reward: 530, xp: 4400, objective: "Silence Morwen the Briar Queen in Thornheart Hollow", area: "Thornheart Hollow · Gloamwood · bring friends", requires: "place-rings", minLevel: 23, boss: "thornheart" },
  "place-beads": { name: "Sold Sleep", npc: "place-sunmere", required: 6, reward: 430, xp: 3300, objective: "Take sleep-beads from Dune mystics", area: "The Sunscar Dunes · among the high dunes", requires: "place-song", minLevel: 24, collect: { kinds: ["dune-mystic"], chance: 0.65, item: "Sleep-bead" } },
  "place-home": { name: "Don’t Clear the Place", npc: "place-joren", required: 1, reward: 620, xp: 4200, objective: "Carry Joren’s spoon to Marit Osk in Cinderhold", area: "Cinderhold · north-west, the long way round", requires: "place-beads", minLevel: 24, deliver: { to: "place-cinderhold" } },
  // The Last Eight Bars (HW-294), for levels 6 to 10. The first three are in the free edition.
  "tune-pegs": { name: "Dice, Formerly Pegs", npc: "tune-harrowford", required: 5, reward: 90, xp: 550, objective: "Recover fiddle pegs from Harrow bandits", area: "The Amber Downs · bandit camps", minLevel: 6, collect: { kinds: ["harrow-bandit"], chance: 0.65, item: "Fiddle peg" } },
  "tune-bow": { name: "Much the Same Work", npc: "tune-luthier", required: 6, reward: 105, xp: 650, objective: "Collect long bristles from Bristlebacks", area: "The Amber Downs · open fields", requires: "tune-pegs", minLevel: 7, collect: { kinds: ["bristleback"], chance: 0.65, item: "Long bristle" } },
  "tune-book": { name: "When the Page Stops", npc: "tune-drummer", required: 1, reward: 200, xp: 1400, objective: "Defeat Gorran Blackhook in the Barrow of Harrow Hill", area: "The Barrow of Harrow Hill · the Amber Downs · bring a friend", requires: "tune-bow", minLevel: 8, boss: "harrow-barrow" },
  "tune-reeds": { name: "A Pipe That Holds a Note", npc: "tune-reedwatch", required: 8, reward: 150, xp: 950, objective: "Clear Reedfangs from the deep beds", area: "Saltreed Marsh · among the reeds", requires: "tune-book", minLevel: 9, kill: { kind: "reedfang" } },
  "tune-scraps": { name: "Sour Milk", npc: "tune-mother", required: 5, reward: 165, xp: 1000, objective: "Take scraps of the last page from Mire witches", area: "Saltreed Marsh · around the pools", requires: "tune-reeds", minLevel: 10, collect: { kinds: ["mire-witch"], chance: 0.65, item: "Scrap of a tune" } },
  "tune-home": { name: "In at the Beginning", npc: "tune-ferry", required: 1, reward: 220, xp: 1500, objective: "Carry the last page to Tilda Crewe in Harrowford", area: "Harrowford · back along the ring road", requires: "tune-scraps", minLevel: 10, deliver: { to: "tune-harrowford" } },
  // What the Glass Remembers (HW-266): six quests, each opened by the one before.
  "glass-hum": { name: "A Pane That Hums", npc: "glass-lanternwatch", required: 6, reward: 530, xp: 4300, objective: "Recover humming glass from Lanternless cultists", area: "The Wraithmoor · around the standing stones", minLevel: 29, collect: { kinds: ["lanternless"], chance: 0.65, item: "Piece of humming glass" } },
  "glass-lens": { name: "Half a Note", npc: "glass-starfall", required: 6, reward: 540, xp: 4500, objective: "Take tuned lenses from Astral seekers", area: "Starfall Reach · around the observatory", requires: "glass-hum", minLevel: 29, collect: { kinds: ["astral-seeker"], chance: 0.65, item: "Tuned lens" } },
  "glass-sand": { name: "Where the Sand Came From", npc: "glass-sunmere", required: 6, reward: 540, xp: 4600, objective: "Collect lightning-glass from Sandreavers", area: "The Sunscar Dunes · the old wells", requires: "glass-lens", minLevel: 30, collect: { kinds: ["sandreaver"], chance: 0.65, item: "Lightning-glass" } },
  "glass-seers": { name: "The Last Verse", npc: "glass-brightcairn", required: 8, reward: 640, xp: 5600, objective: "Take singing shards from Prism seers", area: "The Shardfields · the mesa tops", requires: "glass-sand", minLevel: 32, collect: { kinds: ["prism-seer"], chance: 0.65, item: "Singing shard" } },
  "glass-mother": { name: "Lullaby", npc: "glass-seamwarden", required: 1, reward: 900, xp: 9000, objective: "Lay Corundra, the Glass Mother, to rest in the Heartglass Delve", area: "The Heartglass Delve · east of Brightcairn · bring a group", requires: "glass-seers", minLevel: 33, boss: "heartglass" },
  "glass-home": { name: "Somewhere People Can Hear It", npc: "glass-chandler", required: 1, reward: 800, xp: 7000, objective: "Carry the singing pane to Glazier Imre Holt at Lanternwatch", area: "Lanternwatch · the far north, across the whole of the land", requires: "glass-mother", minLevel: 33, deliver: { to: "glass-lanternwatch" } },
};

// ---------- Travel folk ----------
// Stablemasters teach riding; caravan masters carry you along the roads to towns you've found.
const CAMP = { x: 0, z: 0 };
const at = (townId) => (townId === "camp" ? CAMP : town(townId));
export const TRAVEL_FOLK = [
  { id: "camp-stable", name: "Wren Halloway", role: "Stablemaster", place: "camp", dx: 5.5, dz: 21, look: "npc-town-f", stable: true,
    text: "Every rider starts somewhere. Reach level 10 and bring 50 gold, and I’ll teach you to ride. Your mount will carry you half again as fast." },
  { id: "harrowford-stable", name: "Tam Rook", role: "Stablemaster", place: "harrowford", dx: 8, dz: -12, look: "npc-town", stable: true,
    text: "Fine riding country, the Downs. I can teach you, if you’re ready." },
  { id: "camp-caravan", name: "Odo Barrow", role: "Caravan master", place: "camp", dx: 6.5, dz: 15, look: "npc-town", caravan: "camp",
    text: "The caravan runs the roads to every town you’ve visited. Pay the fare and sit back." },
  { id: "cinderhold-stable", name: "Hessa Grael", role: "Stablemaster", place: "cinderhold", dx: 8, dz: -12, look: "npc-town-f", stable: true,
    text: "Our foxes are bred for hot ground. I’ll teach you to ride, if you haven’t learned yet." },
  ...["harrowford", "reedwatch", "hollowfrost", "cragmoor", "cinderhold", "duskhollow", "sunmere", "starfall", "lanternwatch", "brightcairn"].map((id, i) => ({
    id: `${id}-caravan`,
    name: ["Mabel Thorne", "Gil Pike", "Runa Ashby", "Corin Vale", "Dag Emberly", "Wyn Mallow", "Farah Dunes", "Orrin Skye", "Hettie Graves", "Sella Brack"][i],
    role: "Caravan master",
    place: id,
    dx: 1,
    dz: -8,
    look: i % 2 ? "npc-town" : "npc-town-f",
    caravan: id,
    text: "Wagons leave whenever you’re ready. I can take you to any town you’ve already found.",
  })),
].map(({ place, dx, dz, ...n }) => ({ ...n, x: at(place).x + dx, z: at(place).z + dz, town: place === "camp" ? undefined : place }));

// ---------- Dungeons: Epic rewards, door scouts and boss quests ----------
const EPIC_NAMES = {
  "harrow-barrow": ["Blackhook’s cleaver", "Bandit King’s greatcoat", "Gorran’s lucky coin"],
  "drowned-chapel": ["Mirewood greatstaff", "Vestments of the Drowned", "Mother Sallow’s rosary"],
  "glassmere-depths": ["Frostbound warhammer", "Glassmere icemail", "Shard of the Frozen Heart"],
  "hollow-peak": ["Varkesh’s runeblade", "Mountain-heart plate", "Summit runestone"],
  cinderforge: ["Ashkar’s forge-hammer", "Molten-heart breastplate", "Ember of the First Forge"],
  thornheart: ["Briar Queen’s scythe", "Crown-of-thorns mantle", "Heartbriar bloom"],
  "sun-tomb": ["Azhar’s sunblade", "Gilded raiment of the Sun-King", "Scarab of the Eternal Noon"],
  observatory: ["Velia’s starcaller", "Robes of the Shattered Sky", "Eye of the Orrery"],
  gravelight: ["Ossian’s gravecleaver", "Shroud of the Lightless Vault", "The Last Candle"],
  heartglass: ["Corundra’s faceted glaive", "Mantle of the Living Geode", "Heartglass of the Mother"],
};
// The Gravelight Catacombs and the Heartglass Delve lead up to the raids, so their Epics are a step stronger.
const EPIC_BOOST = { gravelight: 1.75, heartglass: 1.8 };
// Each boss drops one of its dungeon's three Epics (the Hollow Crypt's are defined in content.js).
export const DUNGEON_LOOT = { "hollow-crypt": ["ashbound-greatblade", "ashen-mantle", "ember-of-vorlath"] };
// The Sundered Spire: each of its three bosses has three Epics of its own, stronger than any dungeon's.
const RAID_NAMES = {
  "sundered-spire:0": ["Gatekeeper’s warhammer", "Spireguard aegis-plate", "Keystone of the Gate"],
  "sundered-spire:1": ["Lightbinder’s prism-staff", "Raiment of Binding Light", "Seraphel’s halo-shard"],
  "sundered-spire:2": ["Voidheart, the Unmaker", "Mantle of the Swallowed Stars", "Heart of Nythera"],
  "molten-crown:0": ["Emberjaw’s bellows-hammer", "Furnace-warden’s plate", "Coal of the First Fire"],
  "molten-crown:1": ["Flame-speaker’s brand", "Vestments of the Living Flame", "Cindra’s ember-song"],
  "molten-crown:2": ["Crownfire, Edge of the King", "Mantle of the Molten Throne", "Heart of Vulcaris"],
};
for (const [id, names] of Object.entries(EPIC_NAMES)) {
  const level = DUNGEONS[id].levels[1],
    boost = EPIC_BOOST[id] ?? 1.6;
  DUNGEON_LOOT[id] = [];
  names.forEach((name, i) => {
    const key = slug(name),
      slot = ["weapon", "chest", "charm"][i];
    GEAR[key] =
      slot === "weapon"
        ? { name, slot, rarity: "Epic", level, dungeon: id, damage: Math.round((8 + level * 2.1) * boost), armor: 0, maxHp: 0 }
        : slot === "chest"
          ? { name, slot, rarity: "Epic", level, dungeon: id, damage: 0, armor: Math.round((3 + level * 0.7) * boost), maxHp: Math.round((30 + level * 11) * boost) }
          : { name, slot, rarity: "Epic", level, dungeon: id, damage: Math.round((2 + level * 0.7) * boost), armor: Math.round((1 + level * 0.25) * boost), maxHp: Math.round((14 + level * 5) * boost) };
    GEAR_PRICES[key] = [null, Math.round(level * level * 1.2 + 30)];
    DUNGEON_LOOT[id].push(key);
  });
}
for (const [spec, names] of Object.entries(RAID_NAMES)) {
  const id = spec.split(":")[0],
    level = DUNGEONS[id].levels[1],
    boost = 1.95;
  DUNGEON_LOOT[spec] = names.map((name, i) => {
    const key = slug(name),
      slot = ["weapon", "chest", "charm"][i];
    GEAR[key] =
      slot === "weapon"
        ? { name, slot, rarity: "Epic", level, dungeon: id, raid: true, damage: Math.round((8 + level * 2.1) * boost), armor: 0, maxHp: 0 }
        : slot === "chest"
          ? { name, slot, rarity: "Epic", level, dungeon: id, raid: true, damage: 0, armor: Math.round((3 + level * 0.7) * boost), maxHp: Math.round((30 + level * 11) * boost) }
          : { name, slot, rarity: "Epic", level, dungeon: id, raid: true, damage: Math.round((2 + level * 0.7) * boost), armor: Math.round((1 + level * 0.25) * boost), maxHp: Math.round((14 + level * 5) * boost) };
    GEAR_PRICES[key] = [null, 1400];
    return key;
  });
}
DUNGEON_LOOT["sundered-spire"] = DUNGEON_LOOT["sundered-spire:2"];
DUNGEON_LOOT["molten-crown"] = DUNGEON_LOOT["molten-crown:2"];
// Gharrowmaw, the world boss that roams the Outer Ring, carries Epics of its own, tuned for level 35 (HW-163).
DUNGEON_LOOT["world-boss"] = ["Colossus-bone maul", "Hide of the Wanderer", "Gharrowmaw’s tusk"].map((name, i) => {
  const key = slug(name),
    level = 35,
    boost = 1.8,
    slot = ["weapon", "chest", "charm"][i];
  GEAR[key] =
    slot === "weapon"
      ? { name, slot, rarity: "Epic", level, dungeon: "world-boss", damage: Math.round((8 + level * 2.1) * boost), armor: 0, maxHp: 0 }
      : slot === "chest"
        ? { name, slot, rarity: "Epic", level, dungeon: "world-boss", damage: 0, armor: Math.round((3 + level * 0.7) * boost), maxHp: Math.round((30 + level * 11) * boost) }
        : { name, slot, rarity: "Epic", level, dungeon: "world-boss", damage: Math.round((2 + level * 0.7) * boost), armor: Math.round((1 + level * 0.25) * boost), maxHp: Math.round((14 + level * 5) * boost) };
  GEAR_PRICES[key] = [null, 1100];
  return key;
});
// Named creatures carry a trophy each: an Epic between the zone's Rares and its dungeon's Epics (HW-190).
export const TROPHIES = {};
for (const { id, level, trophy } of NAMED) {
  const { name, slot } = trophy,
    key = slug(name),
    boost = 1.45,
    n = (v) => Math.round(v * boost);
  GEAR[key] = {
    name, slot, rarity: "Epic", level, trophy: true,
    damage: slot === "weapon" ? n(8 + level * 2.1) : slot === "charm" ? n(2 + level * 0.7) : 0,
    armor: slot === "chest" ? n(3 + level * 0.7) : slot === "charm" ? n(1 + level * 0.25) : 0,
    maxHp: slot === "chest" ? n(30 + level * 11) : slot === "charm" ? n(14 + level * 5) : 0,
  };
  GEAR_PRICES[key] = [null, Math.round(level * level + 25)];
  TROPHIES[id] = key;
}
// The Hollow Crypt's Epics are defined in content.js; merchants buy them like any other dungeon's (HW-197).
for (const key of DUNGEON_LOOT["hollow-crypt"]) GEAR_PRICES[key] = [null, 73];
const SCOUTS = {
  "harrow-barrow": ["barrow", "Ranger Tess Mallory", "The Harrow bandits have dug into the old barrow on the hill, and their king holds court in the deepest hall. Bring down Gorran Blackhook and the Downs will breathe again."],
  "drowned-chapel": ["chapel", "Brother Ennis", "My chapel sank into the mire a generation ago. Now something sings beneath the water. Silence Mother Sallow, I beg you."],
  "glassmere-depths": ["depths", "Huntress Sigrun", "Beneath the frozen lake sleeps Hrimgar the Frostbound, and the pale wolves gather to him. Go down into the Depths and end his long winter."],
  "hollow-peak": ["peak", "Warden Kael Thorne", "Varkesh and her Stonecallers have hollowed out the mountain to wake whatever lies at its heart. Climb to the summit chamber and stop her."],
  cinderforge: ["forge", "Smith’s-mate Ilse", "Forgelord Ashkar has relit the First Forge beneath the waste, and every hound of coal answers its bellows. Bank its fires for good."],
  thornheart: ["hollow", "Ranger Aedan Moss", "At the heart of the wood sleeps the Briar Queen, and she is waking. Go down through the roots and put her back to sleep — forever."],
  "sun-tomb": ["tomb", "Scholar Rashid", "The tomb of Sun-King Azhar has opened, and he walks again among his treasures. A king long dead should stay that way."],
  "sundered-spire": ["spire", "Archon Maelis", "The Spire was built to hold the void shut, and now it has cracked. Gather ten of the bravest you know, climb past the Gatekeeper and the Lightbinder, and close the Heart of the Void before it swallows the Reach."],
  "molten-crown": ["caldera", "Flamewarden Oriel", "Beneath the Emberwaste, Vulcaris has crowned himself in living fire, and every cinder-reaver answers his call. Gather ten who can stand the heat, break the Furnace-Warden and the Flame-Speaker, and topple the Molten King."],
  gravelight: ["gravelight", "Lampwarden Sorcha", "Ossian was the first keeper of the lamps. Now he hoards the dark beneath the moor and drinks the light of anyone who comes down. Gather four friends, go below, and put him out for good."],
  heartglass: ["heartglass", "Cutter Wenna Hale", "We cut the glass for a hundred years and never asked what it was growing around. Now Corundra wakes in the heart of it, and every crystal in the Shardfields hums her song. Take four friends down and silence her."],
  observatory: ["observatory", "Starwatcher Lune", "Astromancer Velia broke the great lens to call the stars down, and she isn’t finished. Climb to the shattered dome and stop her before the sky comes with them."],
};
for (const [id, [short, name, text]] of Object.entries(SCOUTS)) {
  const d = DUNGEONS[id];
  TRAVEL_FOLK.push({ id: `${short}-scout`, dungeon: id, name, role: `Watcher at ${d.name}`, x: d.door.x + 4, z: d.door.z + 2.5, look: "npc-scout", quest: `${short}-boss`, text });
  WORLD_QUESTS[`${short}-boss`] = {
    name: `Into ${d.name}`,
    npc: `${short}-scout`,
    required: 1,
    reward: d.levels[1] * 24,
    xp: d.levels[1] * 220,
    objective: `Defeat ${d.boss.name} in ${d.name}`,
    area: `${d.name} · dungeon · levels ${d.levels[0]}–${d.bossLevel} · bring a group`,
    boss: id,
    minLevel: d.levels[0] - 2,
  };
}

// Ability ranks for the Outer Ring: at levels 22, 24, 26, 28 and 30 each class sharpens one of its
// abilities to Rank II. `set` replaces the ability's numbers once the character reaches the level.
const rank = (ability, level, set, text) => ({ ability, level, set, text });
export const ABILITY_RANKS = {
  warrior: [
    rank("crushing-blow", 22, { multiplier: 2.5 }, "Hits for 2.5× weapon damage (was 1.9×)."),
    rank("earthbreaker", 24, { multiplier: 2.1, range: 6, description: "Strike enemies within 6 paces." }, "Hits for 2.1× and reaches 6 m (was 1.6×, 5 m)."),
    rank("rally", 26, { heal: 90, cooldown: 10000, description: "Restore 90 health." }, "Heals for 90 and recharges in 10 s (was 45, 14 s)."),
    rank("thunder-slam", 28, { multiplier: 2, stun: 4000, description: "Slam your target, stunning it for 4 seconds. Interrupts spellcasting." }, "Hits for 2× and stuns for 4 s (was 1.4×, 3 s)."),
    rank("titans-strike", 30, { multiplier: 4.8, cooldown: 12000 }, "Hits for 4.8× and recharges in 12 s (was 3.6×, 15 s)."),
    rank("shield-wall", 34, { shield: { base: 120 } }, "Absorbs 120 + 6 per level (was 40 + 6)."),
  ],
  warlock: [
    rank("cinder-bolt", 22, { multiplier: 1.7, castTime: 900 }, "Hits for 1.7× with a 0.9 s cast (was 1.3×, 1.1 s)."),
    rank("wither", 24, { dot: { multiplier: 0.7 } }, "Each tick deals 0.7× weapon damage (was 0.45×)."),
    rank("siphon", 26, { multiplier: 1.4, heal: 40 }, "Hits for 1.4× and heals you for 40 (was 1×, 18)."),
    rank("dread-wave", 28, { multiplier: 2.7, range: 10 }, "Hits for 2.7× out to 10 m (was 2×, 8 m)."),
    rank("cataclysm", 30, { multiplier: 5.6 }, "Hits for 5.6× weapon damage (was 4.2×)."),
    rank("bone-ward", 34, { shield: { base: 110 } }, "Absorbs 110 + 7 per level (was 35 + 7)."),
  ],
  druid: [
    rank("mending", 22, { heal: 80 }, "Heals for 80 (was 40)."),
    rank("thorn-bolt", 24, { multiplier: 1.6 }, "Hits for 1.6× weapon damage (was 1.2×)."),
    rank("wild-bloom", 26, { heal: 140, cooldown: 11000 }, "Heals for 140 and recharges in 11 s (was 75, 14 s)."),
    rank("sunlance", 28, { multiplier: 3.4, castTime: 1200, description: "A searing lance of sunlight after a 1.2-second cast." }, "Hits for 3.4× with a 1.2 s cast (was 2.6×, 1.5 s)."),
    rank("verdant-tide", 30, { heal: 380, description: "A great surge of grove magic restores 380 health." }, "Heals for 380 (was 220)."),
    rank("oakhide", 34, { shield: { base: 120 } }, "Absorbs 120 + 6 per level (was 40 + 6)."),
  ],
  rogue: [
    rank("venom-edge", 22, { multiplier: 2.4 }, "Hits for 2.4× weapon damage (was 1.8×)."),
    rank("bleeding-gash", 24, { dot: { multiplier: 0.8 } }, "Each tick deals 0.8× weapon damage (was 0.5×)."),
    rank("recuperate", 26, { heal: 80 }, "Heals for 80 (was 35)."),
    rank("shadow-flurry", 28, { multiplier: 3.3, cost: 35 }, "Hits for 3.3× and costs 35 Energy (was 2.5×, 40)."),
    rank("heartseeker", 30, { multiplier: 5.4 }, "Hits for 5.4× weapon damage (was 4×)."),
    rank("smoke-veil", 34, { shield: { base: 100 } }, "Absorbs 100 + 7 per level (was 30 + 7)."),
  ],
};

// ---------- Blacksmithing ----------
// Each ore makes a weapon, a chest piece and a charm (HW-214), a little better than the zone's Rare gear at that
// level. Smiths improve as they forge.
export const SMITH_TIERS = [
  { ore: "copper", level: 6, skill: 1, extra: null, names: ["Copper-forged blade", "Copper scale vest", "Copper knotwork charm"] },
  { ore: "iron", level: 13, skill: 20, extra: ["copper", 2], names: ["Ironbound longsword", "Iron-riveted hauberk", "Iron warding-ring"] },
  { ore: "emberite", level: 21, skill: 40, extra: ["iron", 3], names: ["Emberite cleaver", "Emberite breastplate", "Emberite ember-stone"] },
  { ore: "duskiron", level: 24, skill: 55, extra: ["emberite", 2], names: ["Duskiron sabre", "Duskiron mail", "Duskiron nightlight"] },
  { ore: "sunsteel", level: 27, skill: 70, extra: ["duskiron", 2], names: ["Sunsteel glaive", "Sunsteel cuirass", "Sunsteel sun-disc"] },
  { ore: "starmetal", level: 30, skill: 85, extra: ["sunsteel", 2], names: ["Starmetal greatsword", "Starmetal aegis", "Starmetal compass"] },
  // The Shardfields (HW-164): the last tier, for the level cap.
  { ore: "rosecore", level: 34, skill: 95, extra: ["starmetal", 2], names: ["Rosecore warblade", "Rosecore carapace", "Rosecore heartstone"] },
];
export const SMITH_RECIPES = {};
for (const t of SMITH_TIERS) {
  SETS[`forged-${t.ore}`] = { name: `${t.names[0].split(/[- ]/)[0]} forgework` };
  t.names.forEach((name, i) => {
    const id = slug(name),
      slot = ["weapon", "chest", "charm"][i],
      boost = 1.38;
    GEAR[id] =
      slot === "weapon"
        ? { name, slot, rarity: "Rare", level: t.level, crafted: true, damage: Math.round((8 + t.level * 2.1) * boost), armor: 0, maxHp: 0 }
        : slot === "chest"
          ? { name, slot, rarity: "Rare", level: t.level, crafted: true, damage: 0, armor: Math.round((3 + t.level * 0.7) * boost), maxHp: Math.round((30 + t.level * 11) * boost) }
          : { name, slot, rarity: "Rare", level: t.level, crafted: true, damage: Math.round((2 + t.level * 0.7) * boost), armor: Math.round((1 + t.level * 0.25) * boost), maxHp: Math.round((14 + t.level * 5) * boost) };
    GEAR_PRICES[id] = [null, Math.round(t.level * t.level * 0.5 + 10)];
    SMITH_RECIPES[id] = { name, ores: { [t.ore]: [6, 8, 5][i], ...(t.extra ? { [t.extra[0]]: t.extra[1] } : {}) }, skill: t.skill, level: t.level, slot };
    GEAR[id].set = `forged-${t.ore}`;
  });
}

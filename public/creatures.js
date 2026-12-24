// The creatures of the open world, by zone. Shared by the server (which spawns them) and the client
// (the bestiary, HW-225).
export const BEASTS = [
  { kind: "brambleling", name: "Brambleling" },
  { kind: "prowler", name: "Mossback prowler" },
  { kind: "thornhide", name: "Thornhide" },
];
// The Ashen are a band of raiders holed up in the ruins and the far reaches.
export const UNDEAD = [
  { kind: "ashen-cutthroat", name: "Ashen cutthroat" },
  { kind: "ashen-raider", name: "Ashen raider" },
  { kind: "ashen-stalker", name: "Ashen stalker" },
  { kind: "ashen-hexer", name: "Ashen hexer" },
];
// The wider world's creatures, by zone. Beasts and people alternate by spawn slot.
export const ZONE_CREATURES = {
  stillwood: [BEASTS[1], UNDEAD[1], BEASTS[2], UNDEAD[3], UNDEAD[0]],
  downs: [
    { kind: "gorse-hound", name: "Gorsefield hound" },
    { kind: "harrow-bandit", name: "Harrow bandit" },
    { kind: "bristleback", name: "Bristleback" },
    { kind: "downs-poacher", name: "Downs poacher" },
  ],
  marsh: [
    { kind: "bog-lurker", name: "Bog lurker" },
    { kind: "mire-cultist", name: "Mire cultist" },
    { kind: "reedfang", name: "Reedfang" },
    { kind: "mire-witch", name: "Mire witch" },
  ],
  frost: [
    { kind: "rime-wolf", name: "Rime wolf" },
    { kind: "frost-reaver", name: "Hollowfrost reaver" },
    { kind: "frostfang", name: "Frostfang alpha" },
  ],
  crags: [
    { kind: "crag-stalker", name: "Crag stalker" },
    { kind: "greyspire-brigand", name: "Greyspire brigand" },
    { kind: "stonecaller", name: "Stonecaller" },
  ],
  // The Outer Ring.
  ember: [
    { kind: "cinder-hound", name: "Cinder hound" },
    { kind: "cinder-reaver", name: "Cinderhold reaver" },
    { kind: "emberback", name: "Emberback" },
    { kind: "ashbound-zealot", name: "Ashbound zealot" },
  ],
  gloam: [
    { kind: "gloam-stalker", name: "Gloam stalker" },
    { kind: "thornweaver", name: "Thornweaver" },
    { kind: "duskfang", name: "Duskfang" },
    { kind: "gloam-warden", name: "Hollow warden" },
  ],
  dunes: [
    { kind: "dune-jackal", name: "Dune jackal" },
    { kind: "sandreaver", name: "Sandreaver" },
    { kind: "sunscale", name: "Sunscale prowler" },
    { kind: "dune-mystic", name: "Dune mystic" },
  ],
  reach: [
    { kind: "star-lynx", name: "Star lynx" },
    { kind: "astral-seeker", name: "Astral seeker" },
    { kind: "voidmaw", name: "Voidmaw" },
    { kind: "starfall-sentinel", name: "Starfall sentinel" },
  ],
  moor: [
    { kind: "moor-wraith", name: "Moor wraith" },
    { kind: "barrow-hound", name: "Barrow hound" },
    { kind: "lanternless", name: "Lanternless cultist" },
    { kind: "peat-shambler", name: "Peat shambler" },
  ],
  shard: [
    { kind: "shardbound", name: "Shardbound marauder" },
    { kind: "prism-seer", name: "Prism seer" },
    { kind: "glassback", name: "Glassback basilisk" },
    { kind: "shardfang", name: "Shardfang prowler" },
  ],
};

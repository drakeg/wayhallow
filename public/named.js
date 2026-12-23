// Named creatures (HW-190): one well-known beast or brigand per zone, tougher than its kin, with a
// lair of its own. Shared by the server (which runs them) and the client (achievements).
// `kind` is one of the zone's creatures, so quests for that kind or zone count them too.
// `trophy` is the Epic only this creature carries.
export const NAMED = [
  { id: "stillwood", name: "Old Snaggletusk", kind: "thornhide", zone: "stillwood", level: 6, trophy: { name: "Snaggletusk’s broken tusk", slot: "charm" } },
  { id: "downs", name: "Redmane of the Gorse", kind: "gorse-hound", zone: "downs", level: 10, trophy: { name: "Redmane pelt-coat", slot: "chest" } },
  { id: "marsh", name: "Mother Mudjaw", kind: "bog-lurker", zone: "marsh", level: 13, trophy: { name: "Mudjaw’s hooked fang", slot: "weapon" } },
  { id: "frost", name: "Whitewake", kind: "rime-wolf", zone: "frost", level: 16, trophy: { name: "Whitewake’s winter ruff", slot: "chest" } },
  { id: "crags", name: "Hask the Tollkeeper", kind: "greyspire-brigand", zone: "crags", level: 20, trophy: { name: "Tollkeeper’s maul", slot: "weapon" } },
  { id: "ember", name: "Cinderlung", kind: "emberback", zone: "ember", level: 23, trophy: { name: "Cinderlung’s last breath", slot: "charm" } },
  { id: "gloam", name: "The Lantern-Eater", kind: "duskfang", zone: "gloam", level: 25, trophy: { name: "Swallowed lantern", slot: "charm" } },
  { id: "dunes", name: "Sirrakh the Buried", kind: "sunscale", zone: "dunes", level: 27, trophy: { name: "Sirrakh’s scale-hauberk", slot: "chest" } },
  { id: "reach", name: "Palestar", kind: "star-lynx", zone: "reach", level: 30, trophy: { name: "Palestar’s claw", slot: "weapon" } },
  { id: "moor", name: "Widow Grayle", kind: "moor-wraith", zone: "moor", level: 31, trophy: { name: "Widow Grayle’s mourning veil", slot: "charm" } },
  { id: "shard", name: "Facet-King Orrim", kind: "shardbound", zone: "shard", level: 35, trophy: { name: "Orrim’s crystal greatblade", slot: "weapon" } },
];
export const namedDefeated = (p) => NAMED.filter((n) => (p.tally?.[`named:${n.id}`] ?? 0) > 0);

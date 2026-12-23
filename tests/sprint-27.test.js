// Sprint 27: names on the list.
// HW-190 named creatures · HW-191 dailies on the road up · HW-192 achievements · HW-193 rested experience
// HW-194 ready checks · HW-195 sell spare gear · HW-196 abandon a quest · HW-197 to HW-199 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { World, RESTED } from "../server/world.js";
import { ITEMS, NPCS, QUESTS } from "../server/content.js";
import { PRICES } from "../server/commerce.js";
import { DUNGEON_LOOT, TROPHIES } from "../server/content-world.js";
import { createNamed, LAIRS, NAMED_RULES } from "../server/named.js";
import { ZONE_CREATURES, killExperience } from "../server/combat.js";
import { NAMED } from "../public/named.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { ZONES, dryLand, zoneAt } from "../public/world-config.js";
import { MAX_LEVEL, insideHouse } from "../public/terrain.js";
import { questPoint } from "../public/ui-model.js";
import { READY_TIME } from "../server/party.js";

const T0 = new Date(2026, 11, 22, 12).getTime(),
  HOUR = 3600 * 1000;
function hero(w, name, now = T0) {
  const a = w.join({ name, faction: "dawnward", classId: "warrior" }),
    p = w.players.get(a.id);
  p.seen = now;
  return { a, p };
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const named = (w, id) => w.enemies.find((e) => e.named === id);
function slay(w, p, e, now = T0) {
  Object.assign(p, { x: e.x, z: e.z });
  w.damageEnemy(p, e, e.hp, now);
}

test("HW-190: every zone has one named creature, with a lair in its own open ground", () => {
  assert.deepEqual(NAMED.map((n) => n.zone).sort(), Object.keys(ZONES).sort());
  for (const n of NAMED) {
    const at = LAIRS[n.id];
    assert.equal(zoneAt(at.x, at.z), n.zone, n.name);
    assert.ok(dryLand(at.x, at.z), n.name);
    assert.ok(ZONE_CREATURES[n.zone].some((c) => c.kind === n.kind), `${n.kind} lives in ${n.zone}`);
    const trophy = ITEMS[TROPHIES[n.id]];
    assert.deepEqual([trophy.rarity, trophy.level, trophy.slot], ["Epic", n.level, n.trophy.slot]);
    assert.ok(PRICES[TROPHIES[n.id]][1] > 0);
  }
});

test("HW-190: a named creature pays out, stays down for a while, and keeps its name", () => {
  for (const [dice, trophy] of [[0.1, true], [0.9, false]]) {
    const w = new World({}),
      { p } = hero(w, "Hunter"),
      e = named(w, "downs");
    w.random = () => dice;
    p.level = 10;
    p.quests.harrow = { status: "active", progress: 0 };
    slay(w, p, e);
    assert.equal(p.tally["named:downs"], 1);
    assert.equal(p.quests.harrow.progress, 1, "it counts for its zone's quests");
    const item = w.loot.at(-1).items[0].template;
    assert.equal(item === TROPHIES.downs, trophy);
    assert.equal(ITEMS[item].rarity, trophy ? "Epic" : "Rare");
    assert.ok(e.respawnAt >= T0 + NAMED_RULES.respawnMin && e.respawnAt <= T0 + NAMED_RULES.respawnMax);
    assert.ok(said(p, /brought down Redmane/));
    // The timer survives a restart; then it returns as itself.
    const w2 = new World(JSON.parse(JSON.stringify(w.save())));
    assert.deepEqual([named(w2, "downs").hp, named(w2, "downs").respawnAt], [0, e.respawnAt]);
    w2.tick(0.05, e.respawnAt + 1);
    const back = named(w2, "downs");
    assert.deepEqual([back.name, back.level, back.hp], ["Redmane of the Gorse", 10, back.maxHp]);
  }
  assert.equal(createNamed().length, NAMED.length);
});

test("HW-190: /named lists them all and marks the ones you've beaten", () => {
  const w = new World({}),
    { a, p } = hero(w, "Lister");
  p.tally = { "named:moor": 2 };
  const { named: list } = w.act(a.token, { type: "named" }, T0);
  assert.deepEqual(list.filter((n) => n.defeated).map((n) => n.name), ["Widow Grayle"]);
  assert.ok(said(p, /1 of 11 defeated/));
});

test("HW-191: dailies on the way up, from givers with room around them", () => {
  for (const [id, zone, level] of [["walk-the-hedges", "downs", 7], ["fresh-tracks", "frost", 13], ["count-the-lanterns", "gloam", 22]]) {
    const q = QUESTS[id],
      n = NPCS.find((x) => x.id === q.npc);
    assert.deepEqual([q.daily, q.kill.zone, q.minLevel, n.quest], [true, zone, level, id]);
    assert.ok(!insideHouse(n.x, n.z), n.name);
    for (const o of NPCS) if (o !== n) assert.ok(Math.hypot(o.x - n.x, o.z - n.z) >= 2, `${n.id} is too close to ${o.id}`);
  }
});

test("HW-192: achievements for three named creatures, and for all of them", () => {
  const tally = (n) => ({ tally: Object.fromEntries(NAMED.slice(0, n).map((c) => [`named:${c.id}`, 1])) });
  assert.equal(ACHIEVEMENT["named-3"].progress(tally(3)), 3);
  assert.equal(ACHIEVEMENT["named-all"].progress(tally(NAMED.length)), ACHIEVEMENT["named-all"].goal);
  assert.equal(ACHIEVEMENT["named-all"].title, "the Name-Taker");
});

test("HW-193: rest builds up in town, more slowly in the wilds, and never past its limit", () => {
  const w = new World({}),
    { a, p } = hero(w, "Sleeper"),
    full = 100 * RESTED.levels;
  w.state(a.token, 0, T0);
  assert.equal(p.rested, 0);
  w.state(a.token, 0, T0 + 12 * HOUR); // logged out at camp
  assert.ok(Math.abs(p.rested - full / 2) < 0.01);
  w.state(a.token, 0, T0 + 100 * HOUR);
  assert.equal(p.rested, full);
  const saved = new World(JSON.parse(JSON.stringify(w.save()))).players.get(p.id);
  assert.deepEqual([saved.rested, saved.restAt], [full, T0 + 100 * HOUR]);
  Object.assign(p, { x: 70, z: 0, rested: 0 });
  const t = T0 + 100 * HOUR;
  w.state(a.token, 0, t + 5000);
  assert.equal(p.rested, 0, "no rest while out adventuring");
  w.state(a.token, 0, t + 5000 + 12 * HOUR);
  assert.ok(Math.abs(p.rested - full / 8) < 0.01);
  p.level = MAX_LEVEL;
  w.state(a.token, 0, t + 30 * HOUR);
  assert.equal(p.rested, 0, "nothing to rest for at the cap");
});

test("HW-193: kills earn double until the rest runs out", () => {
  const w = new World({}),
    { p } = hero(w, "Rested"),
    e = w.enemies.find((x) => x.id === "bramble-0"),
    base = killExperience(e.level, 1);
  p.rested = base + 5.5;
  slay(w, p, e);
  assert.equal(p.xp, base * 2);
  assert.equal(p.rested, 5.5);
  assert.equal(w.events.findLast((x) => x.kind === "xp").rested, base);
  const e2 = w.enemies.find((x) => x.id === "bramble-1");
  p.xp = 0;
  slay(w, p, e2);
  assert.equal(p.xp, killExperience(e2.level, 1) + 5);
});

function group(w, ...names) {
  const all = names.map((n) => hero(w, n));
  for (const m of all.slice(1)) {
    w.act(all[0].a.token, { type: "party", op: "invite", name: m.p.name }, T0);
    w.act(m.a.token, { type: "party", op: "accept" }, T0);
  }
  return all;
}
test("HW-194: a ready check asks everyone and tells the group", () => {
  const w = new World({}),
    [lead, two, three] = group(w, "Lead", "Two", "Three"),
    ready = (m, now, answer) => w.act(m.a.token, { type: "party", op: "ready", ...(answer !== undefined && { answer }) }, now);
  assert.throws(() => ready(two, T0), /Only the group leader/);
  assert.throws(() => ready(lead, T0, false), /no ready check/);
  ready(lead, T0);
  assert.equal(w.parties.view(lead.p, T0).ready.answered, true);
  assert.equal(w.parties.view(two.p, T0).ready.answered, false);
  ready(two, T0);
  ready(three, T0);
  assert.ok(said(lead.p, /everyone is ready/));
  assert.equal(w.parties.view(lead.p, T0).ready, null);
  // Someone says no, someone never answers.
  ready(lead, T0 + 1000);
  ready(two, T0 + 1000, false);
  for (const m of [lead, two, three]) m.p.seen = T0 + READY_TIME;
  w.parties.tick(T0 + READY_TIME);
  assert.ok(w.parties.of(lead.p).ready, "still waiting for Three");
  w.parties.tick(T0 + 1000 + READY_TIME);
  assert.ok(said(three.p, /not ready: Two · no answer: Three/));
});

test("HW-195: selling spare gear keeps what you wear and anything better, and can be undone", () => {
  const w = new World({}),
    { a, p } = hero(w, "Seller"),
    npc = NPCS.find((n) => n.merchant),
    item = (id, template) => ({ id, template });
  Object.assign(p, { x: npc.x, z: npc.z, talkedNpc: npc.id, coins: 0 });
  p.inventory = [item("worn", "warden-blade"), item("rare", "thornblade"), item("drink", "healing-draught"), ...Array.from({ length: 12 }, (_, i) => item(`c${i}`, "grove-coat"))];
  p.equipment = { weapon: "worn" };
  const r = w.act(a.token, { type: "sell", vendor: npc.id, spare: true }, T0);
  assert.match(r.message, /Sold 12 Uncommon items for 96 gold/);
  assert.deepEqual(p.inventory.map((i) => i.id), ["worn", "rare", "drink"]);
  assert.deepEqual([p.coins, p.buyback.length], [96, 12]);
  w.act(a.token, { type: "buyback", vendor: npc.id, item: "c11" }, T0);
  assert.equal(p.coins, 88);
  p.inventory = [item("worn", "warden-blade")];
  assert.throws(() => w.act(a.token, { type: "sell", vendor: npc.id, spare: true }, T0), /no spare Uncommon/);
});

test("HW-196: a quest can be abandoned from anywhere and taken again", () => {
  const w = new World({}),
    { a, p } = hero(w, "Quitter"),
    drop = (quest) => w.act(a.token, { type: "quest", quest, operation: "abandon" }, T0);
  p.quests.harrow = { status: "active", progress: 5 };
  assert.match(drop("harrow").message, /Abandoned “Trouble on the Downs”/);
  assert.deepEqual(p.quests.harrow, { status: "offered", progress: 0 });
  assert.throws(() => drop("harrow"), /don’t have that quest/);
  p.quests.harrow = { status: "complete", progress: 8 };
  assert.throws(() => drop("harrow"), /don’t have that quest/);
});

test("HW-197: everything you can wear has a price, and the bag knows it", () => {
  for (const [id, def] of Object.entries(ITEMS)) if (def.slot !== "consumable") assert.ok(PRICES[id]?.[1] > 0, id);
  const w = new World({}),
    { a, p } = hero(w, "Pricer");
  p.inventory = [{ id: "x", template: DUNGEON_LOOT["hollow-crypt"][0] }, { id: "y", template: "harrowford-militia-sword" }];
  for (const i of w.state(a.token, 0, T0).self.inventory) assert.equal(i.sell, PRICES[i.template][1]);
});

test("HW-198: the quest log points at the right creature, door or person", () => {
  const s = {
      self: { x: 0, z: 0 }, npcs: NPCS, resources: [], worldBoss: null,
      portals: [{ id: "gravelight-door", type: "enter", x: 5, z: 5 }],
      enemies: [
        { id: "near", kind: "brambleling", hp: 5, x: 1, z: 0 },
        { id: "dead", kind: "glassback", zoneId: "shard", hp: 0, x: 2, z: 0 },
        { id: "far", kind: "glassback", zoneId: "shard", hp: 5, x: 30, z: 0 },
      ],
    },
    at = (id, status = "active") => questPoint(s, QUESTS[id], { status })?.id ?? null;
  assert.equal(at("glassback-hunt"), "far");
  assert.equal(at("cairn-watch"), "far");
  assert.equal(at("hunt"), null);
  assert.equal(at("douse-dark"), "gravelight-door");
  assert.equal(at("douse-dark", "ready"), "lanternwatch-candlewright");
  assert.equal(at("letter-reedwatch", "ready"), "reedwatch-quest");
  assert.equal(at("colossus-bounty"), null);
  assert.equal(at("wildgrowth"), "near");
});

test("HW-199: nearby chat stays inside your own copy of a dungeon", () => {
  const w = new World({}),
    [one, two, three] = ["One", "Two", "Three"].map((n) => hero(w, n));
  one.p.instance = two.p.instance = "copy-a";
  three.p.instance = "copy-b";
  w.act(one.a.token, { type: "chat", channel: "nearby", text: "Mind the fire." }, T0);
  assert.ok(said(two.p, /Mind the fire/));
  assert.ok(!said(three.p, /Mind the fire/));
});

test("HW-199: no two people share a name", () => {
  const bare = NPCS.map((n) => n.name.replace(/^(Skywarden|Candlewright|Sage|Captain|Warden|Sergeant) /, ""));
  assert.deepEqual(bare.filter((n, i) => bare.indexOf(n) !== i), []);
});

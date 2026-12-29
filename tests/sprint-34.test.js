// Sprint 34: good standing.
// HW-260 standing · HW-261 parcels · HW-262 practice posts · HW-263 strongboxes · HW-264 shared meals
// HW-265 wisps · HW-266 What the Glass Remembers · HW-267 /assist and /follow · HW-268 achievements · HW-269 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { World } from "../server/world.js";
import { ITEMS, NPCS, QUESTS, stats } from "../server/content.js";
import { PRICES } from "../server/commerce.js";
import { STANDING, gainStanding } from "../server/standing.js";
import { PARCEL, parcelFor } from "../server/parcels.js";
import { POSTS } from "../server/practice.js";
import { STRONGBOX, boxSpot } from "../server/strongbox.js";
import { WISP } from "../server/wisps.js";
import { FIGHT_GAP } from "../server/fight.js";
import { WELL_FED } from "../server/cooking.js";
import { caravanFare, route, stopById } from "../server/travel.js";
import { toWorld } from "../server/crypt.js";
import { PLACES, RANKS, placeOf, priceFor, rankAt } from "../public/standing.js";
import { PRACTICE } from "../public/practice.js";
import { CAMPFIRE } from "../public/campfire.js";
import { DUNGEON_LIST, walkableIn } from "../public/dungeon-layout.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { DEMO, TOWNS, dryLand, inCamp } from "../public/world-config.js";
import { insideHouse } from "../public/terrain.js";

const T0 = new Date(2027, 0, 5, 12).getTime(),
  DAY = 86400000;
function hero(w, name, level = 1, classId = "warrior", now = T0) {
  const a = w.join({ name, faction: "dawnward", classId }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level, restAt: now });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => ((p.seen = t), w.act(a.token, x, t)) };
}
// Always clear and always day, unless the test says otherwise; and no wisps but those it asks for.
function world(options = {}) {
  const w = new World({}, options);
  w.weather = () => ({ id: "clear", until: T0 + DAY });
  w.isNight = () => false;
  w.wispRandom = () => 0.999;
  return w;
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o, dx = 0) => Object.assign(p, { x: o.x + dx, z: o.z });
const reload = (w) => new World(JSON.parse(JSON.stringify(w.save())));
const npc = (id) => NPCS.find((n) => n.id === id);
const group = (w, ...ps) => {
  const g = { id: "g", leader: ps[0].id, members: new Set(ps.map((p) => p.id)) };
  w.parties.byId.set("g", g);
  for (const p of ps) p.partyId = "g";
};
const second = (w, p, now) => ((p.seen = now), (w.finderAt = 0), w.tick(0.05, now));

test("HW-260: every quest counts towards the place it's handed in, and ranks are told once", () => {
  assert.deepEqual(PLACES.map((x) => x.id), ["camp", ...TOWNS.map((t) => t.id)]);
  assert.equal(placeOf(npc("warden")), "camp");
  assert.equal(placeOf(npc("harrowford-quest")), "harrowford");
  assert.equal(placeOf(npc("barrow-scout")), "harrowford", "a watcher at a dungeon door speaks for the nearest town");
  assert.deepEqual([0, 59, 60, 200, 500, 5000].map(rankAt), [0, 0, 1, 2, 3, 4]);
  const w = world(),
    { p, act } = hero(w, "Regular", 9);
  p.quests.harrow = { status: "ready", progress: 8 };
  at(p, npc("harrowford-quest"));
  act({ type: "talk", target: "harrowford-quest" });
  act({ type: "quest", quest: "harrow", operation: "complete" });
  assert.equal(p.standing.harrowford, STANDING.quest);
  // A delivery counts for the town that receives it.
  p.quests["letter-reedwatch"] = { status: "ready", progress: 0 };
  at(p, npc("reedwatch-quest"));
  act({ type: "talk", target: "reedwatch-quest" });
  act({ type: "quest", quest: "letter-reedwatch", operation: "complete" });
  assert.equal(p.standing.reedwatch, STANDING.quest);
  gainStanding(w, p, "harrowford", 45, T0);
  gainStanding(w, p, "harrowford", 5, T0);
  assert.equal(p.messages.filter((m) => /You are now Known in Harrowford/.test(m.text)).length, 1);
  assert.equal(reload(w).players.get(p.id).standing.harrowford, 65);
  act({ type: "standing" });
  assert.ok(said(p, /Harrowford: Known · 5% off · 65 \/ 200/));
});

test("HW-260: standing takes something off prices and fares, and never opens a way to profit", () => {
  const w = world(),
    { p, act } = hero(w, "Bargainer", 12);
  p.standing = { camp: 1000 };
  p.coins = 1000;
  at(p, npc("merchant"));
  act({ type: "talk", target: "merchant" });
  act({ type: "buy", vendor: "merchant", template: "greater-draught", quantity: 5 });
  assert.equal(p.coins, 1000 - 14 * 5, "18 gold, less a fifth, five times");
  for (const [id, [buy, sell]] of Object.entries(PRICES)) if (buy !== null) assert.ok(priceFor(buy, p, "camp") > (sell ?? 0) || buy <= sell, id);
  p.explored.push("Harrowford");
  at(p, npc("camp-caravan"));
  const talk = act({ type: "talk", target: "camp-caravan" }),
    fare = talk.destinations.find((d) => d.id === "harrowford").fare,
    before = p.coins;
  assert.equal(fare, Math.max(1, Math.round(caravanFare(route("camp", "harrowford").length) * 0.8)));
  act({ type: "travel", to: "harrowford" });
  assert.equal(p.coins, before - fare);
});

test("HW-260: older characters are credited for what they've done", () => {
  const w = world(),
    { p } = hero(w, "Veteran", 20);
  p.quests.harrow = { status: "complete", progress: 8 };
  p.tally = { "stray:downs": 3 };
  const save = JSON.parse(JSON.stringify(w.save()));
  delete save.players[0].standing;
  const q = new World(save).players.get(p.id);
  assert.equal(q.standing.harrowford, STANDING.quest + 3 * STANDING.stray);
  // And only the once.
  assert.equal(new World(JSON.parse(JSON.stringify(new World(save).save()))).players.get(p.id).standing.harrowford, q.standing.harrowford);
});

test("HW-261: a parcel carried by hand pays in full, three a day", () => {
  const w = world(),
    { p, act } = hero(w, "Carrier", 10),
    offer = parcelFor(w, p, "camp", T0);
  assert.ok(offer && offer.to !== "camp");
  at(p, npc("camp-caravan"));
  assert.equal(act({ type: "talk", target: "camp-caravan" }).parcel.offer.to, offer.to);
  act({ type: "parcel", op: "take" });
  assert.throws(() => act({ type: "parcel", op: "take" }), /already carrying/);
  assert.throws(() => act({ type: "parcel", op: "deliver" }), /This parcel is for/);
  // The road, 20 paces at a time.
  const to = npc(`${offer.to}-caravan`),
    from = { x: p.x, z: p.z },
    steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 20);
  let now = T0;
  for (let i = 1; i <= steps; i++) {
    Object.assign(p, { x: from.x + ((to.x - from.x) * i) / steps, z: from.z + ((to.z - from.z) * i) / steps, hp: 1e6 });
    second(w, p, (now += 1000));
  }
  assert.equal(p.parcel.eased, undefined);
  at(p, to);
  assert.equal(act({ type: "talk", target: to.id }, now).parcel.here, true);
  const coins = p.coins;
  act({ type: "parcel", op: "deliver" }, now);
  assert.equal(p.coins, coins + offer.gold);
  assert.equal(p.standing[offer.to], STANDING.parcel);
  assert.equal(p.parcel, null);
  for (let i = 0; i < PARCEL.perDay - 1; i++) act({ type: "parcel", op: "take" }, now), act({ type: "parcel", op: "drop" }, now);
  assert.throws(() => act({ type: "parcel", op: "take" }, now), /all the parcels for today/);
  act({ type: "parcel", op: "take" }, now + DAY);
  assert.equal(reload(w).players.get(p.id).parcel.to, p.parcel.to);
});

test("HW-261: carried by caravan or waystone it pays half; and nothing is offered beyond you", () => {
  const w = world(),
    { p, act } = hero(w, "Idler", 10);
  at(p, npc("camp-caravan"));
  act({ type: "talk", target: "camp-caravan" });
  const offer = parcelFor(w, p, "camp", T0);
  act({ type: "parcel", op: "take" });
  const to = npc(`${offer.to}-caravan`);
  at(p, to);
  second(w, p, T0 + 1000);
  assert.ok(p.parcel.eased && said(p, /easy ride/));
  act({ type: "talk", target: to.id }, T0 + 1000);
  const coins = p.coins;
  act({ type: "parcel", op: "deliver" }, T0 + 1000);
  assert.equal(p.coins, coins + Math.round(offer.gold / 2));
  assert.equal(parcelFor(w, { level: 1 }, "camp", T0), null);
  const free = world({ demo: true });
  for (let d = 0; d < 6; d++) for (const s of ["camp", "harrowford"]) assert.ok(DEMO.zones.includes(parcelFor(free, { level: 9 }, s, T0 + d * DAY).zone));
});

test("HW-262: practice posts take a beating and give nothing back", () => {
  const w = world(),
    { p, act } = hero(w, "Sparrer", 10),
    post = w.enemies.find((e) => e.kind === PRACTICE);
  assert.equal(w.enemies.filter((e) => e.practice).length, POSTS.length);
  for (const o of POSTS) assert.ok(inCamp(o) && NPCS.every((n) => Math.hypot(n.x - o.x, n.z - o.z) > 2.5), "clear of everybody");
  at(p, post, 1);
  let now = T0;
  act({ type: "ability", ability: "iron-cut", target: post.id });
  for (let i = 0; i < 100; i++) (p.seen = now += 100), w.tick(0.1, now);
  assert.ok(p.fight.damage > 100 && post.hp === post.maxHp && p.kills === 0 && p.xp === 0);
  assert.equal(p.hp, stats(p).maxHp);
  act({ type: "autoattack", stop: true }, now);
  second(w, p, now + FIGHT_GAP + 1500);
  assert.ok(said(p, /Your last fight/) && p.tally.practice === 1);
  assert.ok(!w.save().enemies.some((e) => e.id.startsWith("post-")));
});
test("HW-262: a post bleeds like anything else", () => {
  const w = world(),
    { p, act } = hero(w, "Hexer", 22, "warlock"),
    post = w.enemies.find((e) => e.practice);
  at(p, post, 5);
  act({ type: "ability", ability: "wither", target: post.id });
  let now = T0;
  for (let i = 0; i < 200; i++) (p.seen = now += 100), w.tick(0.1, now);
  assert.ok(p.fight.damage > 0);
  assert.equal(post.dots.length, 0);
});

test("HW-263: a strongbox in every dungeon, somewhere you can stand, moving each day", () => {
  for (const d of DUNGEON_LIST.filter((d) => !d.raid)) {
    const spots = new Set();
    for (let i = 0; i < 20; i++) {
      const s = boxSpot(d, T0 + i * DAY);
      assert.ok(s && walkableIn(d, s.x, s.z), d.id);
      spots.add(`${s.x},${s.z}`);
    }
    assert.ok(spots.size > 4, `${d.id} moves about`);
  }
});
test("HW-263: it opens once a day, when nothing near is left to object", () => {
  const w = world(),
    { p, act } = hero(w, "Picker", 12),
    d = DUNGEON_LIST.find((d) => d.id === "harrow-barrow");
  at(p, d.door);
  act({ type: "enter" });
  assert.throws(() => act({ type: "strongbox" }), /no strongbox within reach/);
  const s = boxSpot(d, T0);
  Object.assign(p, toWorld(s.x, s.z, d));
  const inst = w.crypts.instances.get(p.instance);
  Object.assign(inst.enemies[0], { x: p.x + 3, z: p.z });
  assert.throws(() => act({ type: "strongbox" }), /still guarding/);
  for (const e of inst.enemies) e.hp = 0;
  p.inventory = Array.from({ length: 60 }, () => ({ id: randomUUID(), template: "warden-blade" }));
  assert.throws(() => act({ type: "strongbox" }), /room in your bags/);
  p.inventory = [];
  const coins = p.coins;
  act({ type: "strongbox" });
  assert.equal(p.coins, coins + STRONGBOX.gold(d.levels[1]));
  assert.equal(p.inventory.length, 1);
  assert.equal(p.tally.strongboxKinds, 1);
  assert.throws(() => act({ type: "strongbox" }), /no strongbox within reach/);
  assert.deepEqual(reload(w).players.get(p.id).strongboxes.ids, [d.id]);
});

test("HW-264: a meal by the fire feeds the group sitting close", () => {
  const w = world(),
    { p, act } = hero(w, "Cook", 12),
    { p: q } = hero(w, "Guest", 12),
    { p: small } = hero(w, "Sprat", 3),
    { p: passer } = hero(w, "Passer", 12);
  group(w, p, q, small);
  for (const o of [p, q, small, passer]) Object.assign(o, { x: 30, z: -30 });
  act({ type: "campfire" });
  p.inventory.push({ id: "m", template: "char-chowder" });
  act({ type: "consume", item: "m" });
  const now = T0 + WELL_FED.delay + 100;
  for (const o of [p, q, small, passer]) o.seen = now;
  w.tick(0.1, now);
  assert.equal(q.wellFed.template, "char-chowder");
  assert.equal(q.wellFed.until, now + WELL_FED.duration * CAMPFIRE.meal);
  assert.ok(!small.wellFed, "too rich for level 3");
  assert.ok(!passer.wellFed, "not in the group");
  assert.equal(p.tally.potsShared, 1);
});

test("HW-265: a wisp leads you on by night and leaves something behind", () => {
  const w = world(),
    { p } = hero(w, "Follower", 8);
  Object.assign(p, { x: 60, z: -60, hp: 1e6 });
  w.enemies = [];
  w.wispRandom = () => 0;
  second(w, p, T0);
  assert.equal(p.wisp ?? null, null, "never by day");
  w.isNight = () => true;
  let now = T0 + 1000;
  second(w, p, now);
  assert.ok(p.wisp && said(p, /wants? following|want following/));
  const coins = p.coins;
  let hops = 0;
  while (p.wisp && hops < 20) {
    assert.ok(dryLand(p.wisp.x, p.wisp.z) && !insideHouse(p.wisp.x, p.wisp.z));
    Object.assign(p, { x: p.wisp.x, z: p.wisp.z });
    hops++;
    second(w, p, (now += 1000));
  }
  assert.ok(hops <= WISP.hops && p.coins > coins && p.tally.wisps === 1);
  assert.ok(p.inventory.some((i) => i.template === "treasure-map"));
  // Three a day, and one left behind goes out.
  second(w, p, (now += 1000));
  assert.ok(p.wisp);
  p.x += WISP.lost * 2;
  second(w, p, (now += 1000));
  assert.ok(!p.wisp && said(p, /goes out behind you/));
  second(w, p, (now += 1000));
  p.x += WISP.lost * 2;
  second(w, p, (now += 1000));
  second(w, p, (now += 1000));
  assert.equal(p.wisps.n, WISP.perDay);
  assert.ok(!p.wisp);
});

test("HW-266: What the Glass Remembers runs in order, with everyone standing clear", () => {
  const chain = ["hum", "lens", "sand", "seers", "mother", "home"].map((id) => QUESTS[`glass-${id}`]);
  chain.forEach((q, i) => {
    assert.equal(q.requires, i ? chain[i - 1].id : undefined);
    const n = npc(q.npc);
    assert.equal(n.quest, q.id);
    assert.ok(!insideHouse(n.x, n.z), n.name);
    for (const o of NPCS) if (o !== n) assert.ok(Math.hypot(o.x - n.x, o.z - n.z) > 2.5, `${n.name} and ${o.name}`);
    if (i) assert.ok(q.minLevel >= chain[i - 1].minLevel);
  });
  assert.equal(chain.at(-1).deliver.to, chain[0].npc);
  const p = { quests: Object.fromEntries(chain.map((q) => [q.id, { status: "complete" }])) };
  assert.equal(ACHIEVEMENT.glass.progress(p), 6);
});

test("HW-267: /assist finds what your group is fighting", () => {
  const w = world(),
    { p, act } = hero(w, "Helper", 8),
    { p: q } = hero(w, "Leader", 8);
  assert.throws(() => act({ type: "assist" }), /aren’t in a group/);
  group(w, q, p);
  const e = w.enemies.find((e) => !e.practice && !e.named);
  at(p, e, 3);
  at(q, e, 1);
  assert.throws(() => act({ type: "assist" }), /isn’t fighting/);
  w.damageEnemy(q, e, 1, T0);
  assert.equal(act({ type: "assist" }).target, e.id);
  assert.equal(act({ type: "assist", name: "leader" }).target, e.id);
  assert.throws(() => act({ type: "assist", name: "nobody" }), /Nobody by that name/);
});

test("HW-268: the new achievements can all be earned", () => {
  const p = { standing: Object.fromEntries(PLACES.slice(0, 5).map((x) => [x.id, RANKS[3].at])), tally: { parcels: 40, strongboxKinds: 11, wisps: 5, potsShared: 1 }, quests: {} };
  for (const id of ["standing-1", "standing-5", "parcels-5", "parcels-40", "strongbox-1", "strongbox-all", "wisps-5", "pot"]) assert.ok(ACHIEVEMENT[id].progress(p) >= ACHIEVEMENT[id].goal, id);
});

test("HW-269: a shield's share isn't shown as damage, and a shield doesn't outlive you", () => {
  const w = world(),
    { p } = hero(w, "Shielded", 5),
    e = w.enemies.find((e) => !e.practice && !e.named);
  Object.assign(p, { x: 60, z: -60, shield: { amount: 1e6, until: T0 + DAY } });
  Object.assign(e, { x: 61, z: -60, homeX: 61, homeZ: -60, lastAttack: 0 });
  w.addThreat(e, p, 1, T0);
  p.seen = T0;
  w.tick(0.05, T0);
  const hit = w.events.find((x) => x.kind === "hit" && x.to === p.id);
  assert.equal(hit.damage, 0);
  w.killPlayer(p, T0);
  assert.equal(p.shield, null);
});
test("HW-269: a dungeon is sized for those who are there, not for everyone on the list", () => {
  const w = world(),
    { p, act } = hero(w, "Present", 12),
    away = ["Gone One", "Gone Two", "Gone Three", "Gone Four"].map((n) => hero(w, n.replace("Gone ", "Gone"), 12).p);
  group(w, p, ...away);
  for (const q of away) q.seen = -Infinity;
  at(p, DUNGEON_LIST.find((d) => d.id === "harrow-barrow").door);
  act({ type: "enter" });
  assert.equal(w.crypts.instances.get(p.instance).factor, 0.45);
});
test("HW-260 to HW-269: the client knows the new things", () => {
  const game = readFileSync(new URL("../public/game.js", import.meta.url), "utf8");
  for (const s of ['"strongbox"', '"parcel"', '"standing"', '"assist"', "function follow(", "wispModels", "postModel"]) assert.ok(game.includes(s), s);
  const w = world(),
    { a } = hero(w, "Viewer", 5),
    s = w.state(a.token, 0, T0);
  assert.deepEqual([s.self.standing, s.self.parcel, s.self.wisp, s.strongboxes], [{}, null, null, []]);
  assert.ok(ITEMS && stopById("camp"));
});

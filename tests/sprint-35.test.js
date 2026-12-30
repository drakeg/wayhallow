// Sprint 35: one for another.
// HW-270 healing others · HW-271 helping up the fallen · HW-272 the guild vault · HW-273 the order book
// HW-274 lanterns · HW-275 The Drowned Bell · HW-276 one stoop · HW-277 the lead passes on · HW-278 achievements · HW-279 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { World, SWEEP } from "../server/world.js";
import { ALLY_RANGE, ITEMS, NPCS, QUESTS, stats } from "../server/content.js";
import { PRICES } from "../server/commerce.js";
import { LEAD_WAIT } from "../server/party.js";
import { GUILD_VAULT } from "../server/guild-vault.js";
import { ORDER, ORDER_CRAFTS, orderFor } from "../server/orders.js";
import { RAISE } from "../public/raise.js";
import { REAGENTS } from "../public/reagents.js";
import { ACHIEVEMENT, ACHIEVEMENTS } from "../public/achievements.js";
import { DEMO, inCamp } from "../public/world-config.js";
import { insideHouse } from "../public/terrain.js";
import { ZONE_CREATURES } from "../public/creatures.js";
import { DUNGEONS } from "../public/dungeon-layout.js";

const T0 = new Date(2027, 0, 5, 12).getTime(),
  DAY = 86400000;
function hero(w, name, level = 1, classId = "warrior", now = T0) {
  const a = w.join({ name, faction: "dawnward", classId }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level, restAt: now });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => ((p.seen = t), w.act(a.token, x, t)) };
}
function world(options = {}) {
  const w = new World({}, options);
  w.weather = () => ({ id: "clear", until: T0 + DAY });
  w.isNight = () => false;
  w.wispRandom = () => 0.999;
  w.combatRandom = () => 0.5;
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
  return g;
};
const guild = (w, ...ps) => {
  const g = { id: "guild", name: "The Lamplighters", faction: "dawnward", created: 0, motd: "", members: new Map(ps.map((p, i) => [p.id, { rank: i, joined: i }])) };
  w.guilds.byId.set(g.id, g);
  for (const p of ps) p.guildId = g.id;
  return g;
};
const tick = (w, now, ...ps) => {
  for (const p of ps) p.seen = now;
  w.finderAt = 0;
  w.tick(0.05, now);
};
const foe = (w, p) => Object.assign(w.enemies.find((e) => !e.practice && !e.named), { x: p.x + 2, z: p.z, homeX: p.x + 2, homeZ: p.z, hp: 5000, maxHp: 5000, level: 1 });
const open = { x: 300, z: 300 };

test("HW-270: a druid's healing goes to whoever in the group they choose", () => {
  const w = world(),
    d = hero(w, "Mender", 20, "druid"),
    f = hero(w, "Front", 20),
    s = hero(w, "Stranger", 20);
  for (const q of [d, f, s]) at(q.p, open);
  group(w, d.p, f.p);
  f.p.hp = 10;
  d.p.hp = 50;
  const r = d.act({ type: "ability", ability: "mending", ally: f.p.id });
  assert.match(r.message, /Front/);
  assert.ok(f.p.hp > 10);
  assert.equal(d.p.hp, 50, "and not to the druid as well");
  assert.equal(d.p.tally.mended, Math.round(f.p.hp - 10));
  assert.ok(w.events.some((e) => e.kind === "heal" && e.from === d.p.id && e.to === f.p.id));
  // Not to strangers, the far away or the fallen; and a refusal costs nothing.
  const later = T0 + 60000;
  for (const q of [d, f, s]) q.p.seen = later;
  const { power } = d.p;
  assert.throws(() => d.act({ type: "ability", ability: "mending", ally: s.p.id }, later), /in your group/);
  at(f.p, open, ALLY_RANGE + 1);
  assert.throws(() => d.act({ type: "ability", ability: "mending", ally: f.p.id }, later), /too far/);
  at(f.p, open);
  f.p.dead = true;
  assert.throws(() => d.act({ type: "ability", ability: "mending", ally: f.p.id }, later), /has fallen/);
  assert.equal(d.p.power, power);
  // Without a choice it's your own, as ever.
  d.act({ type: "ability", ability: "mending" }, later);
  assert.ok(d.p.hp > 50);
});

test("HW-270: healing someone in a fight counts, and draws the creature's eye; other classes heal only themselves", () => {
  const w = world(),
    d = hero(w, "Mender", 20, "druid"),
    f = hero(w, "Front", 20);
  at(d.p, open, -6);
  at(f.p, open);
  group(w, d.p, f.p);
  const e = foe(w, f.p);
  w.addThreat(e, f.p, 100, T0);
  f.p.hp = 5;
  d.act({ type: "ability", ability: "mending", ally: f.p.id });
  assert.ok(e.threat.get(d.p.id) > 0);
  assert.ok(d.p.combatUntil > T0);
  assert.ok(d.p.fight.healing > 0, "the fight meter saw it");
  f.p.power = 100;
  f.p.hp = 5;
  d.p.hp = 5;
  f.act({ type: "ability", ability: "rally", ally: d.p.id });
  assert.equal(d.p.hp, 5);
  assert.ok(f.p.hp > 5);
});

test("HW-271: help someone up where they fell, once the fight is over", () => {
  const w = world(),
    a = hero(w, "Kind", 10),
    b = hero(w, "Fallen", 10);
  w.enemies = [];
  at(a.p, open);
  at(b.p, open, 2);
  group(w, a.p, b.p);
  assert.throws(() => a.act({ type: "raise", target: b.p.id }), /nobody within reach/);
  w.killPlayer(b.p, T0);
  a.p.combatUntil = T0 + 1000;
  assert.throws(() => a.act({ type: "raise", target: b.p.id }), /fight is over/);
  a.p.combatUntil = 0;
  a.act({ type: "raise", target: b.p.id });
  assert.ok(said(b.p, /helping you up/));
  tick(w, T0 + RAISE.time - 100, a.p, b.p);
  assert.ok(b.p.dead, "not before time");
  tick(w, T0 + RAISE.time, a.p, b.p);
  assert.ok(!b.p.dead);
  assert.ok(Math.abs(b.p.hp - stats(b.p).maxHp * RAISE.health) < 3);
  assert.equal(b.p.x, open.x + 2, "right where they were");
  assert.equal(a.p.casting, null);
  assert.equal(a.p.tally.raised, 1);
});

test("HW-271: moving, a fight, or their spirit leaving puts a stop to it", () => {
  const w = world(),
    a = hero(w, "Kind", 10),
    b = hero(w, "Fallen", 10);
  w.enemies = [];
  at(a.p, open);
  at(b.p, open, 2);
  const start = (now) => {
    a.p.seen = b.p.seen = now;
    at(b.p, a.p, 2);
    w.killPlayer(b.p, now);
    a.act({ type: "raise", target: b.p.id }, now);
  };
  start(T0);
  a.act({ type: "input", x: 1, z: 0 }, T0 + 100);
  tick(w, T0 + 150, a.p, b.p);
  assert.equal(a.p.casting, null);
  start(T0 + 10000);
  a.p.combatUntil = T0 + 20000;
  tick(w, T0 + 10100, a.p, b.p);
  assert.equal(a.p.casting, null);
  a.p.combatUntil = 0;
  start(T0 + 30000);
  b.act({ type: "release" }, T0 + 30100);
  tick(w, T0 + 35100, a.p, b.p);
  assert.equal(a.p.casting, null);
  assert.equal(a.p.tally?.raised ?? 0, 0);
  // Not the other faction.
  const c = w.join({ name: "Other", faction: "mossbound", classId: "rogue" }),
    q = w.players.get(c.id);
  Object.assign(q, { x: a.p.x, z: a.p.z, dead: true, seen: T0 + 40000 });
  assert.throws(() => a.act({ type: "raise", target: q.id }, T0 + 40000), /nobody within reach/);
});

test("HW-272: a guild shares a vault, and rank decides who takes from it", () => {
  const w = world(),
    [gm, officer, member, initiate, outsider] = ["Master", "Officer", "Member", "Newcomer", "Outsider"].map((n) => hero(w, n, 10)),
    shop = npc("harrowford-shop");
  for (const q of [gm, officer, member, initiate, outsider]) at(q.p, shop);
  guild(w, gm.p, officer.p, member.p, initiate.p);
  const put = (q, item, quantity) => q.act({ type: "guild-vault", op: "store", item, quantity }),
    take = (q, item, quantity) => q.act({ type: "guild-vault", op: "take", item, quantity });
  assert.throws(() => put(outsider, "gold", 1), /aren’t in a guild/);
  initiate.p.coins = 100;
  put(initiate, "gold", 60);
  assert.equal(initiate.p.coins, 40);
  assert.throws(() => put(initiate, "gold", 41), /don’t have/);
  assert.throws(() => put(initiate, "gold", -5), /whole number/);
  assert.throws(() => take(member, "gold", 10), /Only officers/);
  assert.throws(() => take(officer, "gold", 61), /doesn’t have/);
  take(officer, "gold", 10);
  assert.equal(officer.p.coins, 10);
  initiate.p.materials.copper = 30;
  put(initiate, "reagent-copper");
  assert.equal(initiate.p.materials.copper, 0);
  assert.throws(() => take(initiate, "reagent-copper"), /Initiates/);
  take(member, "reagent-copper", 12);
  assert.equal(member.p.materials.copper, 12);
  const blade = { id: randomUUID(), template: "warden-blade" },
    epic = { id: randomUUID(), template: Object.keys(ITEMS).find((k) => ITEMS[k].dungeon) };
  member.p.inventory.push(blade, epic);
  assert.throws(() => put(member, epic.id), /stays with whoever won it/);
  blade.keep = true;
  assert.throws(() => put(member, blade.id), /marked that to keep/);
  delete blade.keep;
  member.p.equipment.weapon = blade.id;
  assert.throws(() => put(member, blade.id), /Take that off/);
  delete member.p.equipment.weapon;
  put(member, blade.id);
  assert.ok(!member.p.inventory.includes(blade));
  take(officer, blade.id);
  assert.throws(() => take(gm, blade.id), /taken that already/);
  assert.equal(officer.p.inventory.length, 1);
  const view = w.state(gm.a.token, 0, T0).self.guildVault;
  assert.equal(view.gold, 50);
  assert.equal(view.pouch.copper, 18);
  assert.match(view.log[0].what, /blade/i);
  assert.equal(view.log[0].name, "Officer");
  assert.equal(w.state(outsider.a.token, 0, T0).self.guildVault, null);
  // Away from a counter there's nothing to see or reach.
  at(gm.p, open);
  assert.equal(w.state(gm.a.token, 0, T0).self.guildVault, null);
  assert.throws(() => take(gm, "gold", 1), /Find a merchant/);
});

test("HW-272: supplies move twenty at a time, the vault has limits, and it's saved and never lost by accident", () => {
  const w = world(),
    { p, act } = hero(w, "Keeper", 10),
    g = guild(w, p);
  at(p, npc("harrowford-shop"));
  p.inventory = Array.from({ length: 30 }, () => ({ id: randomUUID(), template: "healing-draught" }));
  act({ type: "guild-vault", op: "store", item: p.inventory[0].id });
  assert.equal(p.inventory.length, 10);
  assert.equal(g.vault.items.length, 20);
  g.vault.items.push(...Array.from({ length: GUILD_VAULT.slots - 1 }, () => ({ id: randomUUID(), template: "warden-blade" })));
  const extra = { id: randomUUID(), template: "warden-blade" };
  p.inventory.push(extra);
  assert.throws(() => act({ type: "guild-vault", op: "store", item: extra.id }), /full/);
  assert.throws(() => act({ type: "guild", op: "leave" }), /Empty the guild vault/);
  assert.throws(() => act({ type: "guild", op: "disband", confirm: g.name }), /Empty the guild vault/);
  const again = reload(w).guilds.byId.get(g.id);
  assert.equal(again.vault.items.length, g.vault.items.length);
  assert.equal(again.vault.log.length, 1);
  g.vault.items = [];
  act({ type: "guild", op: "disband", confirm: g.name });
  assert.equal(p.guildId, null);
});

test("HW-273: an order a day for each craft you know, within your skill", () => {
  const w = world(),
    { p, act } = hero(w, "Maker", 12),
    clerk = npc("orders");
  assert.ok(inCamp(clerk));
  at(p, clerk);
  assert.deepEqual(act({ type: "talk", target: "orders" }).orders, []);
  Object.assign(p.professions, { alchemy: 30, blacksmithing: 30 });
  const list = act({ type: "talk", target: "orders" }).orders;
  assert.deepEqual(list.map((o) => o.craft), ["alchemy", "blacksmithing"]);
  const [o] = list;
  assert.throws(() => act({ type: "orders", op: "fill", craft: "alchemy" }), /You have 0 to spare/);
  p.inventory.push(...Array.from({ length: o.n }, () => ({ id: randomUUID(), template: o.template })));
  const { coins } = p;
  act({ type: "orders", op: "fill", craft: "alchemy" });
  assert.equal(p.coins, coins + o.gold);
  assert.equal(p.inventory.length, 0);
  assert.ok(p.standing.camp > 0);
  assert.throws(() => act({ type: "orders", op: "fill", craft: "alchemy" }), /filled/);
  assert.throws(() => act({ type: "orders", op: "fill", craft: "fishing" }), /no order/);
  // A forged piece you're wearing, keeping or have tempered isn't handed over.
  const forged = list[1],
    piece = { id: randomUUID(), template: forged.template, temper: 1 };
  p.inventory.push(piece);
  assert.throws(() => act({ type: "orders", op: "fill", craft: "blacksmithing" }), /to spare/);
  delete piece.temper;
  p.equipment[ITEMS[forged.template].slot] = piece.id;
  assert.throws(() => act({ type: "orders", op: "fill", craft: "blacksmithing" }), /to spare/);
  // Practice today doesn't change today's page; tomorrow has a new one. It survives a restart.
  p.professions.alchemy = 90;
  assert.equal(act({ type: "orders" }).orders[0].template, o.template);
  assert.ok(reload(w).players.get(p.id).orders.list[0].done);
  assert.equal(act({ type: "orders" }, T0 + DAY).orders[0].done, false);
});

test("HW-273: every order can be made, pays better than a merchant, and stays inside the free edition's borders", () => {
  for (const demo of [false, true]) {
    const w = world({ demo }),
      { p } = hero(w, "Any", 5);
    for (const c of ORDER_CRAFTS)
      for (const skill of demo ? [1, 25, 50] : [1, 15, 40, 65, 100]) {
        p.professions[c.id] = skill;
        const seen = new Set();
        for (let d = 0; d < 8; d++) {
          const o = orderFor(w, p, c, T0 + d * DAY);
          if (!o) {
            assert.ok(demo || Object.values(c.recipes).every((r) => r.skill > skill), `${c.id} ${skill}`);
            continue;
          }
          seen.add(o.template);
          assert.ok(c.recipes[o.template].skill <= skill);
          assert.ok(o.gold > PRICES[o.template][1] * o.n);
          if (demo) for (const k of Object.keys(c.recipes[o.template][c.needs])) if (REAGENTS[k].type !== "fish") assert.ok((REAGENTS[k].zones ?? [REAGENTS[k].zone]).some((z) => DEMO.zones.includes(z)), k);
        }
        if (!demo && skill >= 40) assert.ok(seen.size > 1, "not the same thing every day");
      }
  }
  assert.equal(ORDER.gold(10, 4), 125);
});

test("HW-274: a lantern others can see, still lit when you come back", () => {
  const w = world(),
    a = hero(w, "Lamp"),
    b = hero(w, "Moth");
  assert.equal(w.pub(a.p).lantern, false);
  a.act({ type: "lantern" });
  assert.ok(w.state(b.a.token, 0, T0).players.find((q) => q.id === a.p.id).lantern);
  assert.ok(reload(w).players.get(a.p.id).lantern);
  assert.match(a.act({ type: "lantern" }).message, /put out/);
});

const BELL = ["rope", "chapel", "splinters", "door", "bronze", "home"].map((id) => `bell-${id}`);
test("HW-275: The Drowned Bell is six quests, each opened by the last, that can all be done", () => {
  let level = 0;
  BELL.forEach((id, i) => {
    const q = QUESTS[id],
      giver = npc(q.npc);
    assert.equal(q.requires, i ? BELL[i - 1] : undefined);
    assert.ok(q.minLevel >= level);
    level = q.minLevel;
    assert.equal(giver.quest, id);
    assert.ok(!insideHouse(giver.x, giver.z), giver.name);
    for (const n of NPCS) assert.ok(n === giver || Math.hypot(n.x - giver.x, n.z - giver.z) > 2, `${giver.name} and ${n.name}`);
    if (q.boss) assert.ok(DUNGEONS[q.boss]);
    if (q.collect) for (const k of q.collect.kinds) assert.ok(Object.values(ZONE_CREATURES).flat().some((c) => c.kind === k), k);
    if (q.deliver) assert.ok(npc(q.deliver.to));
  });
  // From the first to the last, handed in where it says.
  const w = world(),
    { p, act } = hero(w, "Ringer", 20);
  for (const id of BELL) {
    const q = QUESTS[id];
    at(p, npc(q.npc));
    act({ type: "talk", target: q.npc });
    act({ type: "quest", quest: id, operation: "accept" });
    if (!q.deliver) Object.assign(p.quests[id], { status: "ready", progress: q.required });
    const to = q.deliver?.to ?? q.npc;
    at(p, npc(to));
    act({ type: "talk", target: to });
    act({ type: "quest", quest: id, operation: "complete" });
  }
  assert.equal(ACHIEVEMENT.bell.progress(p), ACHIEVEMENT.bell.goal);
});

test("HW-276: one stoop gathers everything of yours close by, and nothing else", () => {
  const w = world(),
    { p, act } = hero(w, "Picker"),
    { p: q } = hero(w, "Other");
  at(p, open);
  const drop = (o, dx, coins, items = [], zone = null) => {
    const l = { id: randomUUID(), ownerId: o.id, x: open.x + dx, z: open.z, coins, items, expiresAt: T0 + 60000, zone };
    w.loot.push(l);
    return l;
  };
  const water = () => ({ id: randomUUID(), template: "spring-water" }),
    near = drop(p, 1, 5, [{ id: randomUUID(), template: "warden-blade" }, water()]);
  drop(p, SWEEP - 1, 7, [water()]);
  const far = drop(p, SWEEP + 1, 11),
    theirs = drop(q, 1, 13),
    below = drop(p, 1, 17, [], "hollow-crypt:x");
  const r = act({ type: "loot", target: near.id, sweep: true });
  assert.match(r.message, /12 gold/);
  assert.match(r.message, /spring water ×2/i, "the same thing twice is listed once");
  assert.equal(p.coins, 12);
  assert.equal(p.inventory.length, 3);
  assert.deepEqual(w.loot, [far, theirs, below]);
  // A full bag takes the gold and leaves the rest where it lay.
  p.inventory = Array.from({ length: 60 }, () => ({ id: randomUUID(), template: "warden-blade" }));
  const one = drop(p, 1, 3),
    two = drop(p, 2, 4, [{ id: randomUUID(), template: "warden-blade" }]);
  act({ type: "loot", target: one.id, sweep: true });
  assert.equal(p.coins, 19);
  assert.ok(!w.loot.includes(one));
  assert.equal(two.coins, 0);
  assert.equal(two.items.length, 1);
  assert.throws(() => act({ type: "loot", target: two.id, sweep: true }), /bag is full/);
});

test("HW-277: when a leader has been gone two minutes, the lead passes on", () => {
  const w = world(),
    [a, b, c] = ["Gone", "Next", "Third"].map((n) => hero(w, n).p),
    g = group(w, a, b, c);
  a.seen = -Infinity;
  tick(w, T0, b, c);
  tick(w, T0 + LEAD_WAIT - 1000, b, c);
  assert.equal(g.leader, a.id);
  // Coming back in time keeps it.
  tick(w, T0 + LEAD_WAIT - 500, a, b, c);
  a.seen = -Infinity;
  tick(w, T0 + LEAD_WAIT + 1000, b, c);
  assert.equal(g.leader, a.id);
  tick(w, T0 + LEAD_WAIT * 2 + 1000, b, c);
  assert.equal(g.leader, b.id);
  assert.ok(said(c, /Next now leads/));
  // With nobody about, it waits.
  b.seen = c.seen = -Infinity;
  tick(w, T0 + LEAD_WAIT * 5);
  tick(w, T0 + LEAD_WAIT * 7);
  assert.equal(g.leader, b.id);
});

test("HW-278: seven achievements, with titles of their own", () => {
  const p = { tally: { raised: 25, orders: 50, mended: 5000, guildStored: 1 }, quests: Object.fromEntries(BELL.map((id) => [id, { status: "complete" }])) };
  for (const id of ["raise-1", "raise-25", "orders-5", "orders-50", "mend-5000", "guild-vault", "bell"]) assert.ok(ACHIEVEMENT[id].progress(p) >= ACHIEVEMENT[id].goal, id);
  const titles = ACHIEVEMENTS.map((a) => a.title).filter(Boolean);
  assert.equal(new Set(titles).size, titles.length);
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, new RegExp(`${ACHIEVEMENTS.length} goals`));
});

test("HW-279: falling doesn't spoil a parcel, and your poisons don't bring the creature after your spirit", () => {
  const w = world(),
    { p, act } = hero(w, "Porter", 12, "warlock");
  at(p, open);
  p.parcel = { to: "harrowford", zone: "downs", length: 500, x: p.x, z: p.z };
  const e = foe(w, p);
  e.dots = [{ from: p.id, ability: "wither", amount: 5, ticks: 9, every: 1000, nextAt: T0 + 1000 }, { from: "somebody else", ability: "wither", amount: 5, ticks: 9, every: 1000, nextAt: T0 + 1000 }];
  w.addThreat(e, p, 50, T0);
  w.killPlayer(p, T0);
  assert.equal(e.dots.length, 1, "only your own");
  tick(w, T0 + 1000, p);
  act({ type: "release" }, T0 + 1500);
  assert.ok(Math.hypot(p.x - open.x, p.z - open.z) > 30);
  tick(w, T0 + 2500, p);
  assert.ok(!e.threat.has(p.id));
  assert.equal(p.combatUntil, 0);
  assert.ok(!p.parcel.eased);
  // A caravan or a waystone is still an easy ride.
  p.x += 200;
  tick(w, T0 + 3500, p);
  assert.ok(p.parcel.eased);
});

// Sprint 32: after dark.
// HW-240 strays · HW-241 gems · HW-242 heaviest fish · HW-243 night · HW-244 omens · HW-245 best times
// HW-246 guild work · HW-247 pings · HW-248 achievements · HW-249 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { World } from "../server/world.js";
import { ITEMS, NPCS, describeItem, stats } from "../server/content.js";
import { STRAY, followHome, straySpot } from "../server/strays.js";
import { GEM_CHANCE } from "../server/gems.js";
import { WORK, workGold } from "../server/guild.js";
import { PING_TIME } from "../server/party.js";
import { SMITH_TIERS, DUNGEON_LOOT } from "../server/content-world.js";
import { spareGear } from "../server/commerce.js";
import { mobStats } from "../server/combat.js";
import { STRAYS } from "../public/strays.js";
import { GEMS, gradeFor } from "../public/gems.js";
import { OMENS, OMEN_PURSE, omenAt } from "../public/omens.js";
import { DAY_MS, NIGHT, dayPhase, isNight, skyAt } from "../public/sky.js";
import { FISH, FISH_WEIGHT, WATERS } from "../public/fishing.js";
import { DUNGEONS } from "../public/dungeon-layout.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { DEMO, TOWNS, ZONES, dryLand, inSanctuary, zoneAt } from "../public/world-config.js";

const DAY = 86400000,
  // Noon on a Tuesday by the calendar, moved on to daylight in the world.
  T0 = (() => {
    let t = new Date(2026, 11, 29, 12).getTime();
    while (Math.abs(dayPhase(t) - 0.5) > 0.02) t += 60000;
    return t;
  })(),
  NIGHTFALL = T0 + DAY_MS / 2;
function hero(w, name, level = 1, now = T0) {
  const a = w.join({ name, faction: "dawnward", classId: "warrior" }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => w.act(a.token, x, t) };
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o) => Object.assign(p, { x: o.x, z: o.z });
const reload = (w) => new World(JSON.parse(JSON.stringify(w.save())));
const creature = (p, more = {}) => ({ id: `e${Math.random()}`, name: "Thing", kind: "bristleback", level: p.level, x: p.x, z: p.z, homeX: p.x, homeZ: p.z, hp: 0, maxHp: 60, zoneId: "nowhere", contributors: new Set([p.id]), threat: new Map(), ...more });
const guild = (w, ...members) => {
  const g = { id: "g", name: "Many Hands", faction: "dawnward", created: 0, motd: "", members: new Map(members.map((p, i) => [p.id, { rank: i ? 2 : 0, joined: i }])) };
  w.guilds.byId.set(g.id, g);
  for (const p of members) p.guildId = g.id;
  return g;
};

test("HW-240: every zone loses somebody new each day, on open ground a walk from town", () => {
  assert.deepEqual(STRAYS.map((s) => s.zone).sort(), Object.keys(ZONES).sort());
  for (let d = 0; d < 40; d++)
    for (const { zone } of STRAYS) {
      const s = straySpot(zone, T0 + d * DAY),
        town = TOWNS.find((t) => t.zone === zone) ?? { x: 0, z: 14 },
        far = Math.hypot(s.x - town.x, s.z - town.z);
      assert.ok(zoneAt(s.x, s.z) === zone && dryLand(s.x, s.z) && !inSanctuary(s) && far >= STRAY.near - 2 && far <= STRAY.far + 2, `${zone} day ${d}`);
    }
  assert.notDeepEqual(straySpot("downs", T0), straySpot("downs", T0 + DAY));
});

test("HW-240: a stray follows on foot to the town of its zone, once a day", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Guide", 8),
    town = TOWNS.find((t) => t.zone === "downs"),
    spot = straySpot("downs", T0);
  assert.throws(() => act({ type: "stray" }), /nobody lost/);
  at(p, spot);
  assert.equal(w.state(a.token, 0, T0).strays[0].name, "Loveday Barrow");
  p.combatUntil = T0 + 1;
  assert.throws(() => act({ type: "stray" }), /fight first/);
  p.combatUntil = 0;
  assert.match(act({ type: "stray" }).message, /Loveday Barrow: .*Walk them to Harrowford/);
  assert.equal(w.state(a.token, 0, T0).self.leading, "downs");
  assert.equal(w.state(a.token, 0, T0).strays.length, 0, "they're with you now");
  // Walk there, a second at a time.
  const steps = Math.ceil(Math.hypot(town.x - p.x, town.z - p.z) / 5),
    from = { ...spot };
  for (let i = 1; i <= steps && p.leading; i++) {
    at(p, { x: from.x + ((town.x - from.x) * i) / steps, z: from.z + ((town.z - from.z) * i) / steps });
    followHome(w, p, T0);
  }
  assert.deepEqual([p.leading, p.coins, p.tally.strays, p.tally.strayZones], [null, STRAY.gold("downs"), 1, 1]);
  assert.ok(said(p, /our very own gate/));
  at(p, spot);
  assert.throws(() => act({ type: "stray" }), /nobody lost/);
  act({ type: "strays" });
  assert.ok(said(p, /1 of 11 seen home/));
  const w2 = reload(w),
    q = w2.players.get(p.id);
  assert.deepEqual(q.strays.zones, ["downs"]);
  at(q, straySpot("downs", T0 + DAY));
  q.seen = T0 + DAY;
  w2.act(a.token, { type: "stray" }, T0 + DAY);
  assert.equal(q.leading.zone, "downs");
});

test("HW-240: riding, falling or vanishing loses them, and another town won't do", () => {
  const w = new World({}),
    { p, act } = hero(w, "Hasty", 35),
    begin = () => (at(p, straySpot("downs", T0)), act({ type: "stray" }));
  for (const [change, undo, why] of [
    [{ mounted: true }, { mounted: false }, /rode on ahead/],
    [{ dead: true }, { dead: false }, /you fell/],
    [{ x: 0, z: 14 }, {}, /vanished/],
  ]) {
    begin();
    Object.assign(p, change);
    followHome(w, p, T0);
    assert.ok(!p.leading && said(p, why), String(why));
    Object.assign(p, undo);
  }
  begin();
  const other = TOWNS.find((t) => t.zone === "marsh");
  at(p, other);
  Object.assign(p.leading, { x: other.x, z: other.z });
  followHome(w, p, T0);
  assert.ok(p.leading && !p.tally?.strays);
  const free = new World({}, { demo: true }),
    f = hero(free, "Free", 5);
  at(f.p, straySpot("shard", T0));
  assert.throws(() => f.act({ type: "stray" }), /nobody lost/);
  assert.equal(f.act({ type: "strays" }).strays.length, DEMO.zones.length);
});

test("HW-241: a gem adds what it says to one piece, and stays with it", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Setter", 35),
    blade = DUNGEON_LOOT.heartglass.find((k) => ITEMS[k].slot === "weapon");
  p.inventory = [
    { id: "blade", template: blade, temper: 1 },
    { id: "old", template: "warden-blade" },
    { id: "g1", template: "flawless-garnet" },
    { id: "g2", template: "flawless-jade" },
    { id: "g3", template: "rough-garnet" },
  ];
  p.equipment.weapon = "blade";
  p.coins = 1000;
  const before = stats(p);
  assert.throws(() => act({ type: "gem", item: "old", gem: "g1" }), /level 28 or higher/);
  assert.throws(() => act({ type: "gem", item: "g2", gem: "g1" }), /piece of gear/);
  assert.throws(() => act({ type: "gem", item: "blade", gem: "old" }), /Choose a gem/);
  assert.throws(() => act({ type: "consume", item: "g1" }), /piece of gear in your bags/);
  act({ type: "gem", item: "blade", gem: "g1" });
  assert.equal(p.coins, 1000 - GEMS["flawless-garnet"].cost);
  assert.ok(!p.inventory.some((i) => i.id === "g1"));
  // Matched sets don't come into it with one piece on, so the bonus shows whole.
  assert.equal(stats(p).damage, before.damage + 7);
  const shown = w.state(a.token, 0, T0).self.inventory.find((i) => i.id === "blade");
  assert.equal(shown.damage, describeItem({ template: blade, temper: 1 }).damage + 7);
  act({ type: "gem", item: "blade", gem: "g2" });
  assert.deepEqual([stats(p).damage, stats(p).maxHp], [before.damage, before.maxHp + 50]);
  assert.equal(reload(w).players.get(p.id).inventory.find((i) => i.id === "blade").jewel, "flawless-jade");
  // Gear with a gem in it isn't spare, and salvaging gives the gem back.
  act({ type: "gem", item: "old", gem: "g3" });
  assert.equal(spareGear(p).length, 0);
  p.professions.blacksmithing = 1;
  assert.match(act({ type: "salvage", item: "old" }).message, /and the rough garnet set in it/);
  assert.ok(p.inventory.some((i) => i.template === "rough-garnet"));
});

test("HW-241: ore gives up gems of its own grade, now and then", () => {
  assert.deepEqual([6, 13, 21, 24, 27, 34].map(gradeFor), [0, 0, 1, 1, 2, 2]);
  for (const { ore } of SMITH_TIERS) {
    const w = new World({}),
      { p, act } = hero(w, "Miner", 35),
      vein = w.resources.find((r) => r.kind === ore);
    p.professions.mining = 1;
    at(p, vein);
    w.random = () => GEM_CHANCE / 2;
    assert.match(act({ type: "gather", target: vein.id }).message, /falls loose/, ore);
    assert.equal(GEMS[p.inventory[0].template].grade, gradeFor(SMITH_TIERS.find((t) => t.ore === ore).level), ore);
    Object.assign(vein, { depleted: false });
    p.inventory = [];
    w.random = () => 0.9;
    act({ type: "gather", target: vein.id });
    assert.equal(p.inventory.length, 0);
  }
});

test("HW-242: catches are weighed, and the heaviest is remembered", () => {
  assert.deepEqual(Object.keys(FISH_WEIGHT).sort(), [...FISH].sort());
  const w = new World({}),
    x = hero(w, "Angler", 10),
    y = hero(w, "Rival", 10),
    [lo, hi] = FISH_WEIGHT.perch,
    land = ({ p, act }, size, now) => {
      p.professions.fishing = 1;
      p.seen = now;
      at(p, { x: WATERS[0].x, z: WATERS[0].z + WATERS[0].r + 2 });
      w.random = () => 0.5;
      act({ type: "fish" }, now);
      w.random = () => size;
      w.tick(0.05, p.fishing.endsAt);
    };
  land(x, 0.5, T0);
  assert.equal(x.p.fishRecords.perch, Math.round((lo + (hi - lo) * 0.125) * 100) / 100);
  assert.ok(!said(y.p, /heaviest/), "the first is nothing to shout about");
  land(y, 0.95, T0 + 1000);
  assert.ok(said(x.p, /Rival lands the heaviest Stillwater perch .*It was Angler’s/) && y.p.tally.bigFish === 1);
  land(x, 0.6, T0 + 20000);
  assert.ok(said(x.p, /Your heaviest Stillwater perch yet/));
  const again = reload(w);
  assert.equal(again.fishRecords.perch.name, "Rival");
  x.act({ type: "records" });
  assert.ok(said(x.p, /Stillwater perch: .* lb · .* lb, Rival/));
});

test("HW-243: kills out in the open pay more after dark, and creatures notice more", () => {
  assert.ok(!isNight(T0) && isNight(NIGHTFALL));
  for (let p = 0.005; p < 1; p += 0.01) assert.equal(isNight((p - 0.35 + 1) * DAY_MS), !skyAt(p).day, `phase ${p}`);
  const w = new World({}),
    { a, p } = hero(w, "Owl", 10);
  w.random = () => 0.5;
  const pay = (now, more) => {
    p.seen = now;
    w.loot = [];
    p.xp = 0;
    w.defeat(creature(p, more), now);
    return [w.loot[0].coins, p.xp];
  };
  const day = pay(T0),
    night = pay(NIGHTFALL);
  assert.ok(Math.abs(night[0] - day[0] * NIGHT.bonus) <= 1 && Math.abs(night[1] - day[1] * NIGHT.bonus) <= 1);
  assert.equal(p.tally.nightKills, 1);
  assert.equal(w.state(a.token, 0, NIGHTFALL).night, true);
  // The same creature, just past its daytime reach.
  const notices = (now) => {
    const e = { ...creature(p, { hp: 60, level: 10 }), x: p.x + 7.8, homeX: p.x + 7.8, lastAttack: 0, dots: [] };
    w.enemies = [e];
    p.seen = now;
    at(p, { x: 300, z: 60 });
    Object.assign(e, { x: 307.8, z: 60, homeX: 307.8, homeZ: 60 });
    w.tick(0.001, now);
    return e.threat.size;
  };
  assert.deepEqual([notices(T0), notices(NIGHTFALL)], [0, 1]);
  assert.ok(said(p, /Night falls/));
  notices(NIGHTFALL + DAY_MS / 2);
  assert.ok(said(p, /The sun is up/));
});

test("HW-244: each week's omen changes the deep descent, and nothing else", () => {
  const monday = new Date(2026, 11, 28).getTime();
  assert.equal(omenAt(monday), omenAt(monday + 6.9 * DAY));
  assert.notEqual(omenAt(monday), omenAt(monday - 1));
  assert.equal(new Set(OMENS.map((_, i) => omenAt(monday + i * 7 * DAY + DAY / 2).id)).size, OMENS.length);
  const w = new World({}),
    { p, act } = hero(w, "Seer", 35);
  p.deep = true;
  OMENS.forEach((_, i) => {
    const now = T0 + i * 7 * DAY,
      omen = omenAt(now);
    p.seen = now;
    at(p, DUNGEONS["harrow-barrow"].door);
    assert.ok(act({ type: "enter" }, now).message.includes(omen.name));
    const inst = w.crypts.instances.get(p.instance),
      { boss } = inst,
      pack = inst.enemies.find((e) => !e.boss);
    assert.ok(Math.abs(pack.maxHp - mobStats(35).maxHp * inst.factor * 1.15 * (omen.hp ?? 1)) <= 1);
    assert.equal(pack.damage ?? mobStats(35).damage, Math.round(mobStats(35).damage * (omen.damage ?? 1)));
    w.crypts.telegraph(inst, boss, { radius: 4, delay: 1, times: 2, name: "x" }, 0, 0, now);
    assert.equal(inst.telegraphs[0].radius, 4 * (omen.radius ?? 1));
    boss.threat.set(p.id, 1);
    at(p, boss);
    w.crypts.tickBoss(inst, boss, [p], now);
    boss.timers[0] = now;
    w.crypts.tickBoss(inst, boss, [p], now);
    assert.equal(boss.timers[0] - now, 11000 * (omen.every ?? 1));
    // Two clears in a week pay the purse once.
    const gold = p.coins;
    w.omenPurse(p, inst, now);
    w.omenPurse(p, inst, now);
    assert.equal(p.coins, gold + OMEN_PURSE);
    w.crypts.leave(p);
    w.crypts.instances.clear();
  });
  assert.equal(p.tally.omens, OMENS.length);
  p.deep = false;
  at(p, DUNGEONS["harrow-barrow"].door);
  act({ type: "enter" });
  assert.equal(w.crypts.instances.get(p.instance).omen, null);
});

test("HW-245: dungeon times are kept, best first", () => {
  const w = new World({}),
    { p, act } = hero(w, "Sprinter", 35),
    run = (start, ms) => {
      p.seen = start;
      at(p, DUNGEONS["hollow-crypt"].door);
      act({ type: "enter" }, start);
      const { boss } = w.crypts.instances.get(p.instance);
      at(p, boss);
      p.seen = start + ms;
      boss.contributors.add(p.id);
      boss.hp = 0;
      w.defeat(boss, start + ms);
      w.crypts.instances.clear();
      w.crypts.leave(p);
    };
  run(T0, 300000);
  assert.ok(said(p, /The Hollow Crypt finished in 5 minutes, 0 seconds\.$/));
  run(T0 + 400000, 360000);
  assert.ok(said(p, /Your best is 5 minutes/) && !p.tally.bestTimes);
  run(T0 + 800000, 240000);
  assert.ok(said(p, /Your best yet/) && p.tally.bestTimes === 1);
  assert.deepEqual(reload(w).players.get(p.id).times, { "hollow-crypt": 240000 });
  assert.equal(act({ type: "times" }).times[0].time, 240000);
});

test("HW-246: a guild's weekly work is shared, saved, and pays those who did their part", () => {
  const w = new World({}),
    [x, y, z] = ["Ada", "Bo", "Cy"].map((n) => hero(w, n, 10)),
    g = guild(w, x.p, y.p, z.p);
  let now = T0;
  // Find the week that asks for kills; the kinds take turns.
  const kinds = WORK.map((_, i) => (w.guilds.work(g, T0 + i * 7 * DAY), g.work.kind));
  assert.equal(new Set(kinds).size, WORK.length);
  now += kinds.indexOf("kills") * 7 * DAY;
  for (const { p } of [x, y, z]) p.seen = now;
  g.work = null;
  const kills = WORK[0],
    goal = kills.base + 3 * kills.each;
  w.defeat(creature(x.p), now);
  const view = w.state(x.a.token, 0, now).self.guildInfo.work;
  assert.deepEqual([view.goal, view.done, view.mine], [goal, 1, 1]);
  w.guilds.helped(y.p, "gathered", 50, now);
  assert.equal(g.work.done, 1, "only what the week asks for");
  w.guilds.helped(y.p, "kills", kills.share - 1, now);
  // The count survives a restart.
  assert.deepEqual([...reload(w).guilds.byId.get("g").work.helped], [...g.work.helped]);
  const before = [x, y, z].map((h) => h.p.coins);
  w.guilds.helped(x.p, "kills", goal, now);
  w.guilds.helped(x.p, "kills", goal, now);
  assert.deepEqual([x, y, z].map((h, i) => h.p.coins - before[i]), [workGold(10), 0, 0]);
  assert.ok(g.work.finished && g.work.done === goal && x.p.tally.guildWork === 1);
  w.guilds.work(g, now + 7 * DAY);
  assert.deepEqual([g.work.done, g.work.finished], [0, false]);
});

test("HW-247: /ping marks the group's maps for a minute", () => {
  const w = new World({}),
    x = hero(w, "Lead"),
    y = hero(w, "Friend");
  assert.throws(() => x.act({ type: "party", op: "ping" }), /aren’t in a group/);
  x.act({ type: "party", op: "invite", name: "Friend" });
  y.act({ type: "party", op: "accept" });
  at(x.p, { x: 100, z: 0 });
  at(y.p, { x: 0, z: 0 });
  x.act({ type: "party", op: "ping" });
  assert.ok(said(y.p, /Lead marks a spot on your map: 100 paces to the east/));
  assert.throws(() => x.act({ type: "party", op: "ping" }), /moment to look/);
  const seen = (now) => w.state(y.a.token, 0, now).self.party.members.find((m) => m.name === "Lead").ping;
  assert.deepEqual(seen(T0 + 1000), { x: 100, z: 0 });
  assert.equal(seen(T0 + PING_TIME), null);
});

test("HW-248: the new achievements count what they say", () => {
  const p = { level: 35, tally: { strays: 1, strayZones: 11, nightKills: 100, omens: 4, bestTimes: 1, gemsSet: 1, bigFish: 1, guildWork: 1 } };
  for (const id of ["stray-1", "strays-all", "night-100", "omen-4", "best-time", "gem-1", "big-fish", "guild-work"]) assert.ok(ACHIEVEMENT[id].progress(p) >= ACHIEVEMENT[id].goal, id);
});

test("HW-249: a plain swing gets you off your mount, and nobody fights or picks herbs from a caravan", () => {
  const w = new World({}),
    { p, act } = hero(w, "Lancer", 10),
    e = { ...creature(p, { hp: 60 }), x: p.x + 1 };
  w.enemies = [e];
  Object.assign(p, { mounted: true, eating: { until: T0 + 9000 } });
  act({ type: "autoattack", target: e.id });
  assert.ok(!p.mounted && !p.eating && p.autoAttack === e.id);
  p.autoAttack = null;
  p.travel = { to: "x" };
  assert.throws(() => act({ type: "autoattack", target: e.id }), /from a caravan/);
  const herb = w.resources.find((r) => r.kind === "starleaf");
  at(p, herb);
  assert.throws(() => act({ type: "gather", target: herb.id }), /riding with the caravan/);
  p.travel = null;
  p.mounted = true;
  act({ type: "gather", target: herb.id });
  assert.equal(p.mounted, false);
});

test("HW-249: a catch-up release never takes the place of a newer one", () => {
  const yml = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");
  assert.match(yml, /--latest="\$LATEST"/);
});

// Sprint 33: weather and stone.
// HW-250 trial stones · HW-251 weather · HW-252 campfires · HW-253 the garden · HW-254 Linnet Wren's round
// HW-255 lost property · HW-256 the fight meter · HW-257 map marks · HW-258 achievements · HW-259 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { World } from "../server/world.js";
import { ITEMS, NPCS, QUESTS, stats } from "../server/content.js";
import { STONES, TRIAL } from "../server/trials.js";
import { SHRINES } from "../server/shrines.js";
import { LAIRS } from "../server/named.js";
import { GEM_CHANCE, strikeGem } from "../server/gems.js";
import { FISHING, cast } from "../server/fishing.js";
import { byFire } from "../server/campfire.js";
import { FIGHT_GAP } from "../server/fight.js";
import { LOST } from "../server/lost.js";
import { MAIL } from "../server/mail.js";
import { WELL_FED } from "../server/cooking.js";
import { aggroRadius } from "../server/combat.js";
import { CLIMATE, SPELL, THICK_NOTICE, WEATHER, weatherAt } from "../public/weather.js";
import { CAMPFIRE } from "../public/campfire.js";
import { GARDEN, gardenYield } from "../public/garden.js";
import { TRIAL_NAMES, TRIAL_WAVES } from "../public/trials.js";
import { GEMS } from "../public/gems.js";
import { WATERS } from "../public/fishing.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { weatherAmbience } from "../public/audio.js";
import { trackedQuests } from "../public/ui-model.js";
import { DEMO, ZONES, dryLand, zoneAt } from "../public/world-config.js";

const T0 = new Date(2026, 11, 29, 12).getTime(),
  DAY = 86400000;
function hero(w, name, level = 1, classId = "warrior", now = T0) {
  const a = w.join({ name, faction: "dawnward", classId }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level, restAt: now });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => w.act(a.token, x, t) };
}
// A world where the sky is what the test says it is, and it's always day.
function world(sky = "clear", options = {}) {
  const w = new World({}, options);
  w.weather = () => ({ id: sky, until: T0 + SPELL });
  w.isNight = () => false;
  return w;
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o, dx = 0) => Object.assign(p, { x: o.x + dx, z: o.z });
const reload = (w) => new World(JSON.parse(JSON.stringify(w.save())));
const stone = (zone) => STONES.find((s) => s.zone === zone);
const npc = (id) => NPCS.find((n) => n.id === id);
const group = (w, ...ps) => {
  const g = { id: "g", leader: ps[0].id, members: new Set(ps.map((p) => p.id)) };
  w.parties.byId.set("g", g);
  for (const p of ps) p.partyId = "g";
};

test("HW-250: every zone has a trial stone, clear of its shrine and its named creature", () => {
  assert.deepEqual(STONES.map((s) => s.zone).sort(), Object.keys(ZONES).sort());
  assert.deepEqual(Object.keys(TRIAL_NAMES).sort(), Object.keys(ZONES).sort());
  for (const s of STONES) {
    const far = (o) => Math.hypot(s.x - o.x, s.z - o.z);
    assert.ok(zoneAt(s.x, s.z) === s.zone && dryLand(s.x, s.z) && far(LAIRS[s.zone]) > 70 && far(SHRINES.find((x) => x.zone === s.zone)) > 50, s.zone);
  }
});

// Beats each wave as it comes; returns how many each held.
function stand(w, p, now, partner) {
  const sizes = [];
  for (let i = 0; i < 40 && w.trials.active.size; i++) {
    now += 1000;
    p.seen = now;
    if (partner) partner.seen = now;
    w.trials.tick(now);
    const t = [...w.trials.active.values()][0],
      up = t?.enemies.filter((e) => e.hp > 0) ?? [];
    if (!up.length) continue;
    sizes.push(up.length);
    for (const e of up) {
      e.contributors.add(p.id);
      e.hp = 0;
      w.defeat(e, now);
    }
  }
  return { sizes, now };
}

test("HW-250: three waves, a champion last, and pay once a day", () => {
  const w = world(),
    { a, p, act } = hero(w, "Stander", 8),
    s = stone("downs"),
    wild = w.enemies.length;
  assert.throws(() => act({ type: "trial" }), /no trial stone/);
  at(p, s, 2);
  assert.equal(w.state(a.token, 0, T0).trials[0].name, "The Threshing Stone");
  p.combatUntil = T0 + 1;
  assert.throws(() => act({ type: "trial" }), /fight you’re in/);
  p.combatUntil = 0;
  assert.match(act({ type: "trial" }).message, /Three waves/);
  assert.throws(() => act({ type: "trial" }), /already awake/);
  assert.deepEqual(w.state(a.token, 0, T0).self.trial, { name: s.name, wave: 0, of: TRIAL_WAVES, left: 0 });
  // The first wave comes for you at once, and is as hard as you are.
  w.trials.tick(T0 + TRIAL.pause);
  const [first] = w.trials.active.get("downs").enemies;
  assert.ok(first.threat.has(p.id) && first.level === 8 && w.enemies.includes(first));
  const { sizes, now } = stand(w, p, T0 + TRIAL.pause);
  assert.deepEqual(sizes, [1, 2, 1]);
  assert.ok(said(p, /its champion/));
  assert.equal(w.enemies.length, wild, "nothing is left behind");
  assert.deepEqual([p.coins >= TRIAL.gold(8), p.tally.trials, p.tally.trialZones], [true, 1, 1]);
  assert.equal(p.inventory.filter((i) => GEMS[i.template]).length, 1, "a gem, the first time");
  p.combatUntil = 0;
  assert.throws(() => act({ type: "trial" }, now), /today/);
  act({ type: "trials" }, now);
  assert.ok(said(p, /1 of 11 satisfied/) && said(p, /Threshing Stone.*done today/));
  // It's remembered, and pays again tomorrow, without the gem.
  const w2 = reload(w),
    q = w2.players.get(p.id);
  w2.weather = w.weather;
  assert.equal(w2.trials.known(q, now)[0].ready, false);
  q.seen = now + DAY;
  assert.match(w2.act(a.token, { type: "trial" }, now + DAY).message, /Three waves/);
  stand(w2, q, now + DAY);
  assert.deepEqual([q.tally.trials, q.tally.trialZones, q.inventory.filter((i) => GEMS[i.template]).length], [2, 1, 1]);
});

test("HW-250: a group faces more, falling ends it, and saves never hold a trial", () => {
  const w = world(),
    one = hero(w, "One", 8),
    two = hero(w, "Two", 8),
    s = stone("downs");
  group(w, one.p, two.p);
  at(one.p, s, 2);
  at(two.p, s, -2);
  one.act({ type: "trial" });
  assert.ok(said(two.p, /One wakes/));
  w.trials.tick(T0 + TRIAL.pause);
  assert.equal(w.trials.active.get("downs").enemies.length, 2);
  assert.ok(!w.save().enemies.some((e) => String(e.id).startsWith("trial")));
  one.p.dead = true;
  w.trials.tick(T0 + TRIAL.pause + 1000);
  assert.equal(w.trials.active.size, 1, "one still stands");
  two.p.x += 100;
  w.trials.tick(T0 + TRIAL.pause + 2000);
  assert.equal(w.trials.active.size, 0);
  assert.ok(!w.enemies.some((e) => e.trial) && said(two.p, /goes quiet/));
  at(two.p, s);
  two.p.combatUntil = 0;
  assert.throws(() => two.act({ type: "trial" }, T0 + 8000), /still settling/);
  assert.match(two.act({ type: "trial" }, T0 + 8000 + TRIAL.quiet).message, /Three waves/);
  // Running out the clock ends it too.
  Object.assign(two.p, { seen: T0 + 9000 + TRIAL.quiet + TRIAL.time });
  w.trials.tick(T0 + 9000 + TRIAL.quiet + TRIAL.time);
  assert.equal(w.trials.active.size, 0);
  const free = world("clear", { demo: true }),
    f = hero(free, "Free", 5);
  at(f.p, stone("shard"));
  assert.throws(() => f.act({ type: "trial" }), /no trial stone/);
  assert.equal(f.act({ type: "trials" }).trials.length, DEMO.zones.length);
});

test("HW-250: every class can stand its trial alone, at the zone's levels", () => {
  // Plays each fight out: an attack whenever one is ready, healing when it's needed.
  for (const [zone, level] of [["downs", 8], ["ember", 22], ["shard", 35]])
    for (const classId of ["warrior", "warlock", "druid", "rogue"]) {
      let wins = 0;
      for (let round = 0; round < 3; round++) {
        let seed = 77 + round * 1013;
        const w = world("clear", { random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) }),
          { a, p, act } = hero(w, "Solo", level, classId),
          s = stone(zone),
          near = Object.keys(ITEMS).filter((k) => ITEMS[k].rarity === "Uncommon" && ITEMS[k].slot !== "consumable" && ITEMS[k].level <= level && !ITEMS[k].crafted);
        w.enemies = [];
        // Ordinary Uncommon gear for the level, and nothing better.
        for (const slot of ["weapon", "chest", "charm"]) {
          const best = near.filter((k) => ITEMS[k].slot === slot).sort((x, y) => ITEMS[y].level - ITEMS[x].level)[0];
          p.inventory.push({ id: slot, template: best });
          p.equipment[slot] = slot;
        }
        p.hp = stats(p).maxHp;
        p.power = 100;
        at(p, s, 1);
        act({ type: "trial" });
        for (let now = T0; now < T0 + TRIAL.time && !p.dead && !p.tally?.trials; now += 100) {
          p.seen = now;
          w.tick(0.1, now);
          const foe = w.enemies.filter((e) => e.hp > 0).sort((x, y) => x.hp - y.hp)[0];
          if (!foe) continue;
          const abilities = w.state(a.token, 0, now).abilities,
            low = p.hp < stats(p).maxHp * 0.6;
          for (const b of [...abilities].sort((x, y) => (low ? (y.heal ?? 0) - (x.heal ?? 0) : 0) || (y.multiplier ?? 0) - (x.multiplier ?? 0))) {
            if (b.heal && !b.multiplier && !low) continue;
            try {
              act({ type: "ability", ability: b.id, target: foe.id }, now);
              break;
            } catch {}
          }
        }
        if (p.tally?.trials) wins++;
      }
      assert.ok(wins >= 2, `${classId} at ${level} in ${zone}: ${wins} of 3`);
    }
});

test("HW-251: weather is the same for everyone, changes by the spell, and suits the zone", () => {
  for (const zone of Object.keys(ZONES)) {
    const seen = {};
    for (let i = 0; i < 4000; i++) {
      const w = weatherAt(zone, T0 + i * SPELL);
      assert.ok(w.until > T0 + i * SPELL && w.until <= T0 + (i + 1) * SPELL);
      seen[w.id] = (seen[w.id] ?? 0) + 1;
    }
    for (const [id, chance] of Object.entries(CLIMATE[zone])) assert.ok(Math.abs(seen[id] / 40 - chance) < 4, `${zone} ${id}: ${seen[id] / 40}% for ${chance}%`);
    assert.ok(Object.keys(seen).every((id) => id === "clear" || CLIMATE[zone][id]));
  }
  // Not all at once.
  const flips = new Set(Object.keys(ZONES).map((z) => weatherAt(z, T0).until));
  assert.equal(flips.size, Object.keys(ZONES).length);
});

test("HW-251: fish bite sooner in rain, falling stars loosen gems, and fog hides you", () => {
  const time = (sky) => {
    const w = world(sky),
      { p } = hero(w, "Angler");
    w.random = () => 0.5;
    p.professions.fishing = 100;
    at(p, WATERS[0]);
    cast(w, p, T0, (no, why) => assert.ok(!no, why));
    return p.fishing.endsAt - T0;
  };
  assert.ok(time("clear") >= FISHING.castMin && Math.abs(time("rain") / time("clear") - WEATHER.rain.bite) < 0.01);
  const w = world("stars"),
    { p } = hero(w, "Miner");
  w.random = () => GEM_CHANCE * 1.5;
  assert.equal(strikeGem(w, p, "copper"), null);
  assert.ok(strikeGem(w, p, "copper", WEATHER.stars.gems));
  for (const [sky, noticed] of [["clear", true], ["fog", false], ["rain", true]]) {
    const w = world(sky),
      { p } = hero(w, "Walker", 8);
    at(p, stone("downs"));
    const r = aggroRadius(8, 8) * (1 + THICK_NOTICE) * 0.5,
      e = { id: "e", kind: "bristleback", name: "Bristleback", zoneId: "downs", level: 8, x: p.x + r, z: p.z, homeX: p.x + r, homeZ: p.z, hp: 100, maxHp: 100, lastAttack: 0, contributors: new Set(), threat: new Map() };
    w.enemies = [e];
    w.tick(0.01, T0);
    assert.equal(e.threat.has(p.id), noticed, sky);
  }
});

test("HW-251: /weather tells you here, next and elsewhere, and rain has a sound", () => {
  const w = new World({}),
    { a, p, act } = hero(w, "Watcher", 8);
  at(p, stone("downs"));
  assert.deepEqual(w.state(a.token, 0, T0).weather, weatherAt("downs", T0));
  assert.equal(Object.keys(act({ type: "weather" }).weather).length, 11);
  assert.ok(said(p, /^The Amber Downs: .*In \d+ min: /) && said(p, /^Elsewhere/));
  const mood = { wind: 0.4, birds: 0.8 };
  assert.ok(weatherAmbience(mood, "rain").rain > 0 && weatherAmbience(mood, "rain").birds === 0);
  assert.equal(weatherAmbience(mood, "clear"), mood);
});

test("HW-252: a campfire mends, rests and feeds, for anybody", () => {
  const w = world(),
    { a, p, act } = hero(w, "Camper", 10, "druid"),
    guest = hero(w, "Guest", 10).p;
  at(p, { x: 0, z: 14 });
  assert.throws(() => act({ type: "campfire" }), /hearths enough/);
  at(p, stone("downs"));
  at(guest, p, 3);
  assert.match(act({ type: "campfire" }).message, /light a campfire/);
  assert.equal(w.state(a.token, 0, T0).fires[0].name, "Camper");
  assert.ok(byFire(w, guest, T0) && !byFire(w, guest, T0 + CAMPFIRE.time));
  assert.throws(() => act({ type: "campfire" }), /fire here already/);
  w.enemies = [];
  p.hp = guest.hp = 10;
  p.power = 0;
  w.tick(0.1, T0);
  const gain = guest.hp - 10;
  assert.ok(Math.abs(gain - stats(guest).maxHp * CAMPFIRE.heal * 0.1) < 0.01 && p.power > 0.5);
  // Rest builds as it does in town.
  p.rested = 0;
  w.rest(p, T0 + 3600000 / 60, false);
  assert.ok(p.rested > 0);
  // A meal here lasts twice as long.
  p.inventory.push({ id: "meal", template: "perch-skewer" });
  act({ type: "consume", item: "meal" });
  for (let t = T0; t <= T0 + WELL_FED.delay; t += 1000) (p.seen = t), w.tick(0.1, t);
  assert.equal(p.wellFed.until, T0 + WELL_FED.delay + WELL_FED.duration * CAMPFIRE.meal);
  assert.equal(p.tally.firesideMeals, 1);
  // One each, and not too often.
  p.x += 30;
  assert.throws(() => act({ type: "campfire" }, T0 + 20000), /kindling/);
  act({ type: "campfire" }, T0 + CAMPFIRE.wait);
  assert.equal(w.fires.length, 1);
  p.combatUntil = T0 + 10 * CAMPFIRE.wait;
  assert.throws(() => act({ type: "campfire" }, T0 + 3 * CAMPFIRE.wait), /combat/);
});

test("HW-253: a bed gives back several of what it was given, six hours on", () => {
  const w = world(),
    { a, p, act } = hero(w, "Grower", 5),
    posy = npc("gardener");
  assert.throws(() => act({ type: "garden", op: "plant", kind: "starleaf" }), /Speak to Posy/);
  at(p, posy, 1);
  assert.equal(act({ type: "talk", target: "gardener" }).garden.known, false);
  assert.throws(() => act({ type: "garden", op: "plant", kind: "starleaf" }), /Learn Herbalism/);
  p.professions.herbalism = 60;
  Object.assign(p.materials, { starleaf: 9, amberroot: 1, copper: 5 });
  for (const kind of ["copper", "perch", "nonsense", null]) assert.throws(() => act({ type: "garden", op: "plant", kind }), /Choose a herb/);
  act({ type: "garden", op: "plant", kind: "amberroot" });
  assert.throws(() => act({ type: "garden", op: "plant", kind: "amberroot" }), /to spare/);
  for (let i = 1; i < GARDEN.beds; i++) act({ type: "garden", op: "plant", kind: "starleaf" });
  assert.throws(() => act({ type: "garden", op: "plant", kind: "starleaf" }), /beds are full/);
  assert.throws(() => act({ type: "garden", op: "pick" }, T0 + GARDEN.time - 1), /ready yet/);
  // It grows while you're away, through a restart, and what won't fit stays in the ground.
  const w2 = reload(w),
    q = w2.players.get(p.id),
    later = T0 + GARDEN.time;
  q.seen = later;
  q.materials.starleaf = 99;
  const again = (x) => w2.act(a.token, x, later);
  again({ type: "talk", target: "gardener" });
  assert.match(again({ type: "garden", op: "pick" }).message, /Amberroot ×5/);
  assert.equal(gardenYield(60), 5);
  assert.deepEqual([q.materials.amberroot, q.garden.length, q.tally.gardened], [5, 3, 5]);
  assert.throws(() => again({ type: "garden", op: "pick" }), /too full/);
  q.materials.starleaf = 0;
  again({ type: "garden", op: "pick" });
  assert.deepEqual([q.materials.starleaf, q.garden.length], [15, 0]);
});

test("HW-254: Linnet Wren's round goes out from camp and comes home", () => {
  const ids = ["copy", "posts", "soundings", "lantern", "toll", "threads", "home"].map((id) => `round-${id}`),
    w = world(),
    { p, act } = hero(w, "Rounder", 35);
  assert.throws(() => (at(p, npc("round-lanternwatch"), 1), act({ type: "talk", target: "round-lanternwatch" }), act({ type: "quest", quest: "round-home", operation: "accept" })), /complete “Old Threads”/);
  ids.forEach((id, i) => {
    const q = QUESTS[id],
      giver = npc(q.npc);
    assert.equal(giver.quest, id);
    assert.equal(q.requires, i ? ids[i - 1] : undefined);
    at(p, giver, 1);
    act({ type: "talk", target: giver.id });
    act({ type: "quest", quest: id, operation: "accept" });
    if (!q.deliver) {
      const kind = q.collect?.kinds[0] ?? q.kill.kind ?? "reedfang";
      for (let n = 0; n < 200 && p.quests[id].status === "active"; n++) w.defeat({ id: `x${n}`, name: "Foe", kind, zoneId: q.kill?.zone ?? "nowhere", level: 30, x: p.x, z: p.z, hp: 0, maxHp: 1, contributors: new Set([p.id]), threat: new Map() }, T0);
    }
    const end = npc(q.deliver?.to ?? q.npc);
    at(p, end, 1);
    act({ type: "talk", target: end.id });
    act({ type: "quest", quest: id, operation: "complete" });
    assert.equal(p.quests[id].status, "complete", id);
  });
  assert.equal(ACHIEVEMENT.round.progress(p), ACHIEVEMENT.round.goal);
});

test("HW-255: Rare and Epic things left behind come by mail; the rest is gone", () => {
  const w = world(),
    { p } = hero(w, "Careless", 20),
    pick = (rarity) => Object.keys(ITEMS).find((k) => ITEMS[k].rarity === rarity && ITEMS[k].slot === "weapon"),
    drop = (items, more = {}) => w.loot.push({ id: `l${Math.random()}`, ownerId: p.id, x: 0, z: 0, coins: 50, items, expiresAt: T0 - 1, zone: "gone", ...more });
  drop([{ id: "r", template: pick("Rare") }, { id: "u", template: pick("Uncommon") }, { id: "e", template: pick("Epic"), temper: 1 }]);
  drop([{ id: "u2", template: pick("Uncommon") }]);
  drop([{ id: "later", template: pick("Rare") }], { expiresAt: T0 + 1000 });
  w.tick(0.1, T0);
  assert.deepEqual(p.mail.map((m) => [m.from, m.item.id, m.coins]), [[LOST.from, "r", 0], [LOST.from, "e", 0]]);
  assert.equal(w.loot.length, 1);
  assert.ok(said(p, /waiting in your mailbox/) && p.coins === 0);
  // Taken like any letter, temper and all.
  at(p, npc("merchant"), 1);
  w.mail.act(p, { op: "take", id: p.mail[1].id }, T0, (no, why) => assert.ok(!no, why));
  assert.equal(p.inventory.find((i) => i.id === "e").temper, 1);
  // It never fills the mailbox, or upsets a full one.
  for (let i = 0; i < 60; i++) drop([{ id: `m${i}`, template: pick("Rare") }]);
  w.tick(0.1, T0);
  assert.equal(p.mail.filter((m) => m.lost && m.item).length, LOST.waiting);
  assert.ok(LOST.waiting < MAIL.maxLetters);
  drop([{ id: "z", template: pick("Rare") }], { ownerId: "nobody" });
  w.tick(0.1, T0);
});

test("HW-256: the fight meter counts the fight you're in, and your group's", () => {
  const w = world(),
    one = hero(w, "One", 10),
    two = hero(w, "Two", 10);
  assert.deepEqual(one.act({ type: "fight" }).fight, []);
  group(w, one.p, two.p);
  at(two.p, one.p, 2);
  const foe = { id: "foe", name: "Foe", kind: "bristleback", zoneId: "downs", level: 10, x: one.p.x, z: one.p.z, hp: 100, maxHp: 100, contributors: new Set(), threat: new Map() };
  w.damageEnemy(one.p, foe, 60, T0);
  w.damageEnemy(two.p, foe, 20, T0 + 4000);
  one.p.hp = 50;
  w.healPlayer(one.p, 15, T0 + 4000);
  w.hurtPlayer(one.p, 30, T0 + 4000, foe, "Slam");
  // Only what it had left counts.
  w.damageEnemy(one.p, foe, 500, T0 + 5000);
  const { fight } = one.act({ type: "fight" }, T0 + 5000);
  assert.deepEqual(fight.map((r) => [r.name, r.damage, r.healing]), [["One", 80, 15], ["Two", 20, 0]]);
  assert.ok(fight[0].taken > 0 && fight[0].perSecond === 16 && fight[0].share === 0.8);
  assert.ok(said(one.p, /One: 80 damage \(16 a second, 80%\)/));
  // The next fight starts from nothing.
  const next = { ...foe, id: "next", hp: 100, contributors: new Set(), threat: new Map() };
  w.damageEnemy(one.p, next, 10, T0 + 5000 + FIGHT_GAP + 1);
  assert.deepEqual(one.act({ type: "fight" }, T0 + 5001 + FIGHT_GAP).fight.map((r) => [r.name, r.damage]), [["One", 10]]);
});

test("HW-258: the new achievements are earned by the counters that feed them", () => {
  const w = world("fog"),
    { p } = hero(w, "Collector", 10);
  Object.assign(p.tally ?? (p.tally = {}), { trials: 1, trialZones: 11, firesideMeals: 1, gardened: 50, rainFish: 10, thickKills: 24 });
  w.defeat({ id: "x", name: "Foe", kind: "bristleback", zoneId: "downs", level: 10, x: p.x, z: p.z, hp: 0, maxHp: 1, contributors: new Set([p.id]), threat: new Map() }, T0);
  for (const id of ["trial-1", "trial-all", "fireside", "garden-50", "rain-fish", "thick-25"]) assert.ok(ACHIEVEMENT[id].progress(p) >= ACHIEVEMENT[id].goal, id);
  assert.deepEqual(["trial-all", "garden-50", "round"].map((id) => ACHIEVEMENT[id].title), ["the Tried", "the Gardener", "the Wayfinder"]);
});

test("HW-259: setting off ends whatever you were casting", () => {
  for (const [name, go] of [
    ["mount", (h) => h.act({ type: "mount" })],
    ["waystone", (h) => h.act({ type: "waystone" })],
    ["caravan", (h) => (h.act({ type: "talk", target: "harrowford-caravan" }), h.act({ type: "travel", to: "camp" }))],
  ]) {
    const w = world(),
      h = hero(w, "Hasty", 20, "warlock");
    at(h.p, npc("harrowford-caravan"), 1);
    Object.assign(h.p, { riding: true, coins: 500, casting: { ability: "cinder-bolt", target: "x", startedAt: T0, endsAt: T0 + 1000 } });
    go(h);
    assert.equal(h.p.casting, null, name);
  }
});

test("HW-257 and HW-259: the map takes a mark anywhere, and the quest log finds quests by name", () => {
  const hud = readFileSync(new URL("../public/hud.js", import.meta.url), "utf8"),
    game = readFileSync(new URL("../public/game.js", import.meta.url), "utf8");
  assert.match(hud, /waypoint = \{ x, z \}/);
  assert.ok(!/quest-list"\)\.children\[/.test(game) && /data-quest=/.test(game));
});

test("HW-259: the objectives list shows what matters now, not every quest in the game", () => {
  const w = world(),
    { a, p, act } = hero(w, "Tidy", 12);
  at(p, npc("warden"), 1);
  const list = () => ((s) => trackedQuests(s.self.quests, s.questDefinitions, s.npcs, s.self))(w.state(a.token, 0, T0));
  assert.ok(list().includes("wildgrowth") && list().length <= 4);
  act({ type: "talk", target: "warden" });
  act({ type: "quest", quest: "wildgrowth", operation: "accept" });
  p.quests.harrow = { status: "ready", progress: 8 };
  p.quests.starleaf = { status: "complete", progress: 4 };
  assert.deepEqual(list().slice(0, 2), ["harrow", "wildgrowth"]);
  assert.ok(!list().includes("starleaf") && !list().includes("round-posts"), "finished and locked ones stay out");
  // Far from anybody, only the nearest couple.
  at(p, { x: 1400, z: 700 });
  assert.ok(list().length >= 3);
});

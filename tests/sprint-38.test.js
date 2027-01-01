// Sprint 38: at your own pace.
// HW-300 keeping pace · HW-301 running courses · HW-302 two sets of talents · HW-303 map notes · HW-304 /show
// HW-305 /bosses · HW-306 text size · HW-307 whoever keeps the lamp · HW-308 achievements · HW-309 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { World } from "../server/world.js";
import { ITEMS, NPCS, QUESTS, paceCap, stats } from "../server/content.js";
import { COURSES, RUN } from "../server/courses.js";
import { NOTES } from "../server/notes.js";
import { LAIRS } from "../server/named.js";
import { SHRINES } from "../server/shrines.js";
import { STONES } from "../server/trials.js";
import { RIDING } from "../server/travel.js";
import { COURSE, clockText, medalFor } from "../public/courses.js";
import { TALENTS } from "../public/talents.js";
import { DUNGEON_LIST } from "../public/dungeon-layout.js";
import { ACHIEVEMENT, ACHIEVEMENTS } from "../public/achievements.js";
import { ZONES, insideHouse, lakeAt, zoneAt } from "../public/terrain.js";
import { ZONE_CREATURES } from "../public/creatures.js";
import { TEXT_SIZES, loadTextSize } from "../public/text-size.js";

const T0 = new Date(2027, 0, 5, 12).getTime(),
  DAY = 86400000;
function hero(w, name, level = 1, classId = "warrior", now = T0, faction = "dawnward") {
  const a = w.join({ name, faction, classId }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level, restAt: now, coins: 1000 });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => ((p.seen = t), w.act(a.token, x, t)) };
}
function world(options = {}, saved = {}) {
  const w = new World(saved, options);
  w.weather = () => ({ id: "clear", until: T0 + DAY });
  w.isNight = () => false;
  w.wispRandom = () => 0.999;
  w.richRandom = () => 0.999;
  w.combatRandom = () => 0.5;
  return w;
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o, dx = 0) => Object.assign(p, { x: o.x + dx, z: o.z });
const reload = (w) => world({}, JSON.parse(JSON.stringify(w.save())));
const give = (p, template, extra = {}) => {
  const i = { id: randomUUID(), template, ...extra };
  p.inventory.push(i);
  return i;
};
const pick = (rarity, slot, level) => Object.keys(ITEMS).filter((k) => ITEMS[k].rarity === rarity && ITEMS[k].slot === slot && ITEMS[k].level <= level).sort((a, b) => ITEMS[b].level - ITEMS[a].level)[0];
function group(w, lead, ...rest) {
  for (const q of rest) {
    lead.act({ type: "party", op: "invite", name: q.p.name });
    q.act({ type: "party", op: "accept" });
  }
}
function pair() {
  const w = world(),
    old = hero(w, "Elder", 30),
    young = hero(w, "Sprout", 5);
  for (const slot of ["weapon", "chest", "charm"]) old.p.equipment[slot] = give(old.p, pick("Epic", slot, 30)).id;
  old.p.hp = stats(old.p).maxHp;
  group(w, old, young);
  return { w, old, young };
}

test("HW-300: keeping pace brings you down to a friend's strength, and back", () => {
  const { w, old, young } = pair(),
    full = { ...stats(old.p) };
  assert.match(old.act({ type: "pace", name: "sprout" }).message, /fight at level 5/);
  const low = stats(old.p),
    cap = paceCap(5);
  for (const k of ["damage", "maxHp", "armor"]) assert.ok(low[k] <= cap[k] && low[k] < full[k], k);
  assert.equal(old.p.hp, low.maxHp, "a full measure of health stays full");
  assert.ok(said(young.p, /keeping pace with you/));
  assert.equal(w.state(old.a.token, 0, T0).self.pace.level, 5);
  assert.match(old.act({ type: "pace" }).message, /your own strength/);
  assert.deepEqual(stats(old.p), full);
  assert.equal(old.p.hp, full.maxHp);
});
test("HW-300: only down, only in your group, and never in the middle of a fight", () => {
  const { w, old, young } = pair(),
    other = hero(w, "Stranger", 3);
  assert.throws(() => old.act({ type: "pace", name: "Stranger" }), /in your group/);
  assert.throws(() => young.act({ type: "pace", name: "Elder" }), /lower level/);
  assert.throws(() => old.act({ type: "pace" }), /Say who/);
  old.p.combatUntil = T0 + 5000;
  assert.throws(() => old.act({ type: "pace", name: "Sprout" }), /fight you’re in/);
  assert.ok(other.p);
});
test("HW-300: kills pay as they would at that level, but only beside your friend", () => {
  const { w, old, young } = pair();
  old.act({ type: "pace", name: "Sprout" });
  const kill = () => {
    const e = w.enemies.find((e) => String(e.id).startsWith("wild-") && e.zoneId === "stillwood" && e.hp > 0);
    e.level = 5;
    at(old.p, e, 1);
    const before = old.p.xp;
    e.contributors = new Set([old.p.id]);
    e.hp = 0;
    w.defeat(e, T0);
    return old.p.xp - before;
  };
  Object.assign(young.p, { x: 900, z: 900 });
  assert.equal(kill(), 0, "a friend on the far side of the land is no company");
  const e = w.enemies.find((e) => String(e.id).startsWith("wild-") && e.zoneId === "stillwood" && e.hp > 0);
  at(young.p, e, 2);
  assert.ok(kill() > 0);
  assert.equal(old.p.tally.paced, 1);
});
test("HW-300: the pace follows your friend's level, and ends when they go", () => {
  const { w, old, young } = pair();
  old.act({ type: "pace", name: "Sprout" });
  const tick = (t) => {
    old.p.seen = t;
    w.tick(0.05, t);
  };
  young.p.level = 6;
  tick(T0 + 1000);
  assert.equal(old.p.pace.level, 6);
  old.p.combatUntil = T0 + 30000;
  young.p.seen = -Infinity;
  tick(T0 + 20000);
  assert.ok(old.p.pace, "nothing changes in a fight");
  tick(T0 + 40000);
  assert.equal(old.p.pace, null);
  assert.ok(said(old.p, /no longer keeping pace/));
});

test("HW-301: a course in every zone, on open ground, the same in every world", () => {
  assert.deepEqual(COURSES.map((c) => c.zone).sort(), Object.keys(ZONES).sort());
  for (const c of COURSES) {
    assert.equal(c.gates.length, COURSE.gates);
    const loop = [c, ...c.gates];
    for (const g of loop) assert.ok(zoneAt(g.x, g.z) === c.zone && !lakeAt(g.x, g.z, 2) && !insideHouse(g.x, g.z), c.name);
    loop.forEach((g, i) => assert.ok(Math.hypot(g.x - loop[(i + 1) % loop.length].x, g.z - loop[(i + 1) % loop.length].z) > COURSE.reach * 3, "flags stand well apart"));
    assert.ok(Math.hypot(c.x - LAIRS[c.zone].x, c.z - LAIRS[c.zone].z) > 30);
    for (const s of [...SHRINES, ...STONES]) assert.ok(Math.hypot(c.x - s.x, c.z - s.z) > 10, "F means one thing at a post");
  }
});
// Runs a course from flag to flag in a straight line, as the game itself moves you.
function race(w, h, c, t, { ride = false } = {}) {
  at(h.p, c);
  h.p.mounted = ride;
  w.enemies.forEach((e) => (e.hp = 0));
  h.act({ type: "course", op: "start" }, t);
  const start = t;
  while (h.p.run && t < start + 600000) {
    const { next } = w.state(h.a.token, 0, t).self.run,
      d = Math.hypot(next.x - h.p.x, next.z - h.p.z);
    h.act({ type: "input", x: (next.x - h.p.x) / d, z: (next.z - h.p.z) / d }, t);
    for (let i = 0; i < 4 && h.p.run; i++) w.tick(0.05, (t += 50));
  }
  return t;
}
test("HW-301: run it, and your time, a medal and the day's pay are yours", () => {
  const w = world(),
    h = hero(w, "Runner", 3),
    friend = hero(w, "Watcher", 3, "druid", T0 + 80000),
    c = COURSES.find((c) => c.zone === "stillwood"),
    t = race(w, h, c, T0);
  assert.equal(h.p.run, null);
  const time = h.p.courseTimes["foot:stillwood"];
  assert.ok(time > (c.length / RUN.speed) * 700 && time <= (c.length / RUN.speed) * 1100, String(time));
  assert.equal(h.p.courseMedals.stillwood, 3);
  assert.deepEqual(w.courseRecords["foot:stillwood"], { name: "Runner", time });
  assert.equal(h.p.coins, 1000 + RUN.gold("stillwood"));
  assert.ok(h.p.xp > 0);
  assert.ok(said(friend.p, /faster than anybody/));
  // Again the same day: no more pay, and the times stay after a restart.
  race(w, h, c, t + 1000);
  assert.equal(h.p.coins, 1000 + RUN.gold("stillwood"));
  assert.equal(h.p.tally.courses, 2);
  assert.equal(h.p.tally.courseZones, 1);
  const w2 = reload(w),
    p2 = [...w2.players.values()].find((p) => p.name === "Runner");
  assert.equal(p2.courseMedals.stillwood, 3);
  assert.equal(w2.courseRecords["foot:stillwood"].name, "Runner");
});
test("HW-301: the saddle has times of its own", () => {
  const w = world(),
    h = hero(w, "Rider", 12),
    c = COURSES.find((c) => c.zone === "downs");
  h.p.riding = true;
  race(w, h, c, T0, { ride: true });
  assert.ok(h.p.courseTimes["ride:downs"] && !h.p.courseTimes["foot:downs"]);
  assert.ok(h.p.courseTimes["ride:downs"] > (c.length / (RUN.speed * RIDING.speed)) * 700);
});
test("HW-301: no shortcuts", () => {
  const w = world(),
    h = hero(w, "Cheat", 3),
    c = COURSES.find((c) => c.zone === "stillwood"),
    step = (t) => ((h.p.seen = t), w.tick(0.05, t));
  assert.throws(() => h.act({ type: "course", op: "start" }), /within reach/);
  at(h.p, c);
  h.act({ type: "course", op: "start" });
  step(T0 + 100);
  assert.equal(h.p.run.next, 0, "standing at the post passes nothing");
  at(h.p, c.gates[0]);
  step(T0 + 200);
  assert.equal(h.p.run, null, "a leap ends it");
  assert.ok(said(h.p, /left the course/));
  at(h.p, c);
  h.act({ type: "course", op: "start" }, T0 + 1000);
  step(T0 + 1000 + (c.length / RUN.speed) * 1000 * RUN.give + 1000);
  assert.ok(said(h.p, /flags are coming in/));
  at(h.p, c);
  h.act({ type: "course", op: "start" }, T0 + 900000);
  assert.match(h.act({ type: "course", op: "stop" }, T0 + 900000).message, /step off/);
});
test("HW-301: medals, the clock, and the free edition's own courses", () => {
  assert.deepEqual([1, 1.2, 1.5, 3].map((x) => medalFor(x * 1000, 1000)), [3, 2, 1, 0]);
  assert.equal(clockText(67450), "1:07.4");
  const w = world({ demo: true }),
    h = hero(w, "Guest", 3);
  assert.deepEqual(h.act({ type: "course" }).courses.map((c) => c.zone).sort(), ["downs", "stillwood"]);
});

test("HW-302: two sets of talents, changed in town and kept apart", () => {
  const w = world(),
    h = hero(w, "Twofold", 20, "druid"),
    [a, b] = TALENTS.druid[10];
  h.act({ type: "talent", tier: 10, id: a.id });
  at(h.p, { x: 300, z: 300 });
  assert.throws(() => h.act({ type: "talent", op: "swap" }), /in a town/);
  at(h.p, { x: 0, z: 14 });
  assert.match(h.act({ type: "talent", op: "swap" }).message, /second set.*nothing chosen/);
  assert.deepEqual(h.p.talents, {});
  h.act({ type: "talent", tier: 10, id: b.id });
  const p2 = [...reload(w).players.values()][0];
  assert.deepEqual([p2.talents, p2.talentsOther, p2.talentSet], [{ 10: b.id }, { 10: a.id }, 1]);
  h.act({ type: "talent", op: "swap" });
  assert.deepEqual(h.p.talents, { 10: a.id });
  // Forgetting one set leaves the other alone.
  h.act({ type: "talent", op: "reset" });
  assert.deepEqual(h.p.talentsOther, { 10: b.id });
  h.p.combatUntil = T0 + 1000;
  assert.throws(() => h.act({ type: "talent", op: "swap" }), /Finish/);
  assert.throws(() => hero(w, "Novice", 5).act({ type: "talent", op: "swap" }), /level 10/);
});

test("HW-303: notes on your own map", () => {
  const w = world(),
    h = hero(w, "Scribe"),
    other = hero(w, "Nosy");
  at(h.p, { x: 20.4, z: -30.2 });
  h.act({ type: "note", text: "  good eels  " });
  h.act({ type: "note", text: "meet here", x: 400, z: 100 });
  assert.deepEqual(h.p.notes.map(({ x, z, text }) => [x, z, text]), [[20, -30, "good eels"], [400, 100, "meet here"]]);
  assert.equal(w.state(h.a.token, 0, T0).self.notes.length, 2);
  assert.deepEqual(w.state(other.a.token, 0, T0).self.notes, []);
  for (const bad of [{ text: "" }, { text: "x".repeat(NOTES.text + 1) }, { text: 4 }, { text: "a", x: 1 }, { text: "a", x: 1e9, z: 0 }, { text: "a", x: "1", z: 2 }]) assert.throws(() => h.act({ type: "note", ...bad }));
  const [first] = h.p.notes;
  assert.throws(() => other.act({ type: "note", op: "remove", id: first.id }), /isn’t on your map/);
  h.act({ type: "note", op: "remove", id: first.id });
  assert.equal([...reload(w).players.values()][0].notes[0].text, "meet here");
  while (h.p.notes.length < NOTES.most) h.act({ type: "note", text: "more" });
  assert.throws(() => h.act({ type: "note", text: "one too many" }), /room for/);
});

test("HW-304: show what you've found, in the server's own words", () => {
  const w = world(),
    h = hero(w, "Finder", 20),
    near = hero(w, "Near"),
    foe = hero(w, "Foe", 1, "warrior", T0, "mossbound"),
    i = give(h.p, pick("Rare", "weapon", 20), { temper: 2 });
  at(near.p, h.p, 2);
  at(foe.p, h.p, 2);
  h.act({ type: "show", item: i.id });
  const m = near.p.messages.at(-1);
  assert.match(m.text, /\+2 · Rare weapon · level \d+ · \+\d+ damage/);
  assert.equal(m.item.rarity, "Rare");
  assert.ok(m.text.startsWith(m.item.name));
  assert.ok(!foe.p.messages.some((m) => m.item), "the other side doesn't see it");
  assert.throws(() => h.act({ type: "show", item: "nope" }, T0 + 5000), /not in your bag/);
  assert.throws(() => h.act({ type: "show", item: i.id, channel: "whisper" }, T0 + 5000), /nearby/);
  // Nobody can dress up their own words as the real thing.
  h.act({ type: "chat", channel: "nearby", text: "Sword · Epic", item: { name: "Sword", rarity: "Epic" } }, T0 + 9000);
  assert.ok(!near.p.messages.at(-1).item);
});

test("HW-305: the book of bosses says what every one of them does", () => {
  const w = world(),
    h = hero(w, "Reader", 1, "rogue"),
    { bosses } = h.act({ type: "bosses" });
  assert.deepEqual(bosses.map((b) => b.place), DUNGEON_LIST.map((d) => d.name));
  for (const b of bosses) {
    assert.equal(b.fights.length, b.raid ? 3 : 1);
    for (const f of b.fights) for (const n of f.notes) assert.ok(n.name && n.text && !/undefined|NaN/.test(n.text), `${f.name}: ${n.text}`);
  }
  assert.ok(bosses[0].fights[0].notes.some((n) => /heals it\. Break it with/.test(n.text)));
  const free = hero(world({ demo: true }), "Guest").act({ type: "bosses" }).bosses;
  assert.equal(free.length, 2);
});

test("HW-306: three sizes of text, and a saved one that makes no sense is left out", () => {
  assert.equal(TEXT_SIZES.length, 3);
  const store = (v) => ({ getItem: () => v });
  assert.equal(loadTextSize(store("large")), "large");
  assert.equal(loadTextSize(store("vast")), "normal");
  assert.equal(loadTextSize({ getItem: () => { throw Error("blocked"); } }), "normal");
});

const LETTERS = ["satchel", "stone", "seals", "wall", "way", "home"].map((x) => `letters-${x}`);
test("HW-307: six linked quests for levels 1 to 5, all in the Stillwood", () => {
  const w = world({ demo: true }),
    h = hero(w, "Newcomer", 1),
    kinds = new Set([...ZONE_CREATURES.stillwood.map((c) => c.kind), ...w.enemies.filter((e) => e.zoneId === "stillwood").map((e) => e.kind)]);
  LETTERS.forEach((id, i) => {
    const q = QUESTS[id],
      npc = NPCS.find((n) => n.id === q.npc);
    assert.equal(npc.quest, id);
    assert.equal(zoneAt(npc.x, npc.z), "stillwood");
    assert.ok(!lakeAt(npc.x, npc.z, 0) && !insideHouse(npc.x, npc.z), npc.name);
    assert.equal(q.requires, LETTERS[i - 1]);
    for (const k of [...(q.collect?.kinds ?? []), ...(q.kill?.kind ? [q.kill.kind] : [])]) assert.ok(kinds.has(k), k);
    h.p.level = Math.max(h.p.level, q.minLevel ?? 1);
    at(h.p, npc);
    h.act({ type: "talk", target: npc.id });
    h.act({ type: "quest", quest: id, operation: "accept" });
    if (!q.deliver) Object.assign(h.p.quests[id], { status: "ready", progress: q.required });
    const to = NPCS.find((n) => n.id === (q.deliver?.to ?? q.npc));
    at(h.p, to);
    h.act({ type: "talk", target: to.id });
    h.act({ type: "quest", quest: id, operation: "complete" });
    assert.equal(h.p.quests[id].status, "complete");
  });
  assert.equal(ACHIEVEMENT.letters.progress(h.p), 6);
});

test("HW-308: seven achievements, four with titles of their own", () => {
  const ids = ["course-1", "course-gold", "course-all", "letters", "pace-50", "pace-dungeon", "show-1"];
  for (const id of ids) assert.ok(ACHIEVEMENT[id], id);
  assert.equal(ids.filter((id) => ACHIEVEMENT[id].title).length, 4);
  assert.equal(ACHIEVEMENT["course-all"].goal, COURSES.length);
  const titles = ACHIEVEMENTS.map((a) => a.title).filter(Boolean);
  assert.equal(new Set(titles).size, titles.length);
  assert.match(readFileSync(new URL("../README.md", import.meta.url), "utf8"), new RegExp(`${ACHIEVEMENTS.length} goals`));
});

test("HW-309: lying there doesn't stop you looking things up, but it does stop you acting", () => {
  const w = world(),
    h = hero(w, "Fallen", 5);
  w.killPlayer(h.p, T0);
  for (const type of ["who", "played", "today", "spoils", "bosses", "fight", "roll"]) assert.ok(h.act({ type }), type);
  for (const a of [{ type: "course", op: "start" }, { type: "mount" }, { type: "fish" }, { type: "gather" }, { type: "pace" }]) assert.throws(() => h.act(a), /You are dead/);
});
test("HW-309: a quest finished by fighting says so", () => {
  const w = world(),
    h = hero(w, "Hunter", 3);
  h.p.quests["letters-way"] = { status: "active", progress: QUESTS["letters-way"].required - 1 };
  const e = w.enemies.find((e) => e.zoneId === "stillwood" && e.hp > 0);
  at(h.p, e, 1);
  e.contributors = new Set([h.p.id]);
  e.hp = 0;
  w.defeat(e, T0);
  assert.equal(h.p.quests["letters-way"].status, "ready");
  assert.ok(said(h.p, /“Out of Excuses” is ready to hand in/));
});

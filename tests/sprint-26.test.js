// Sprint 26: old haunts at the cap.
// HW-181 Douse the Dark · HW-182 Hold the Reach · HW-183 the Colossus Bounty · HW-184 Tithes Paid
// HW-185 friends · HW-186 /me · HW-187 /reset · HW-188 /inspect
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { QUESTS, NPCS, refreshDailies, XP_PER_GOLD } from "../server/content.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { DUNGEONS } from "../public/dungeon-layout.js";
import { MAX_LEVEL } from "../public/terrain.js";

const DAY = 24 * 3600 * 1000;
const T0 = new Date(2026, 11, 19, 12).getTime(); // Saturday midday, local time

function hero(w, name, faction = "dawnward", now = T0) {
  const a = w.join({ name, faction, classId: "warrior" }),
    p = w.players.get(a.id);
  p.seen = now;
  return { a, p };
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));

test("HW-181, HW-182: two new dailies at the cap", () => {
  const dark = QUESTS["douse-dark"],
    reach = QUESTS["hold-the-reach"];
  assert.deepEqual([dark.daily, dark.boss, dark.minLevel], [true, "gravelight", MAX_LEVEL]);
  assert.ok(DUNGEONS.gravelight);
  assert.deepEqual([reach.daily, reach.kill.zone, reach.minLevel, reach.required], [true, "reach", MAX_LEVEL, 10]);
  assert.ok(NPCS.some((n) => n.id === "lanternwatch-candlewright" && n.quest === "douse-dark"));
  assert.ok(NPCS.some((n) => n.id === "starfall-skywarden" && n.quest === "hold-the-reach"));
});

test("HW-181 to HW-183: the new quest givers don't stand on anyone", () => {
  for (const id of ["lanternwatch-candlewright", "starfall-skywarden", "brightcairn-bounty"]) {
    const n = NPCS.find((x) => x.id === id);
    assert.ok(n, id);
    for (const o of NPCS) if (o !== n) assert.ok(Math.hypot(o.x - n.x, o.z - n.z) >= 2, `${id} is too close to ${o.id}`);
  }
});

test("HW-183: the Colossus Bounty is ready when Gharrowmaw falls, and resets on Monday", () => {
  const w = new World({}),
    { a, p } = hero(w, "Hunter"),
    npc = NPCS.find((n) => n.quest === "colossus-bounty");
  assert.ok(QUESTS["colossus-bounty"].weekly && QUESTS["colossus-bounty"].worldBoss);
  p.level = MAX_LEVEL;
  Object.assign(p, { x: npc.x + 1, z: npc.z });
  w.act(a.token, { type: "talk", target: npc.id }, T0);
  w.act(a.token, { type: "quest", quest: "colossus-bounty", operation: "accept" }, T0);
  assert.equal(p.quests["colossus-bounty"].status, "active");
  const boss = { id: "gharrowmaw-test", name: "Gharrowmaw", worldBoss: true, level: 37, x: p.x, z: p.z, contributors: new Set([p.id]), threat: new Map(), zoneId: null };
  w.worldBoss.fallen = () => {};
  w.rollLoot = () => null;
  w.defeat(boss, T0 + 1000);
  assert.equal(p.quests["colossus-bounty"].status, "ready");
  const coins = p.coins;
  w.act(a.token, { type: "quest", quest: "colossus-bounty", operation: "complete" }, T0 + 2000);
  assert.equal(p.coins, coins + 1200 + Math.floor(12000 / XP_PER_GOLD));
  assert.equal(p.tally["weekly:colossus-bounty"], 1);
  refreshDailies(p, T0 + DAY);
  assert.equal(p.quests["colossus-bounty"].status, "complete");
  refreshDailies(p, T0 + 2 * DAY);
  assert.equal(p.quests["colossus-bounty"].status, "offered");
});

test("HW-184: Tithes Paid needs all three weekly quests", () => {
  const ach = ACHIEVEMENT["tithes-paid"];
  assert.equal(ach.goal, 3);
  assert.equal(ach.progress({ tally: { "weekly:crown-tithe": 2, "weekly:spire-due": 1 } }), 2);
  assert.equal(ach.progress({ tally: { "weekly:crown-tithe": 1, "weekly:spire-due": 1, "weekly:colossus-bounty": 1 } }), 3);
});

test("HW-185: /friend, /friends and /unfriend, with an online notice", () => {
  const w = new World({}),
    { a, p } = hero(w, "Host"),
    { a: b, p: pal } = hero(w, "Buddy");
  hero(w, "Stranger", "mossbound");
  assert.throws(() => w.act(a.token, { type: "friend", name: "Host" }, T0), /yourself/);
  assert.throws(() => w.act(a.token, { type: "friend", name: "Nobody" }, T0), /No adventurer/);
  assert.throws(() => w.act(a.token, { type: "friend", name: "Stranger" }, T0), /your faction/);
  assert.deepEqual(w.act(a.token, { type: "friend", name: "buddy" }, T0).friends, ["Buddy"]);
  assert.throws(() => w.act(a.token, { type: "friend", name: "Buddy" }, T0), /already/);
  const list = w.act(a.token, { type: "friend", name: "" }, T0).friends;
  assert.equal(list[0].online, true);
  assert.ok(said(p, /Friends \(1 of 1 online\)/) && said(p, /Buddy · level 1/));
  pal.seen = T0 - 60000; // Buddy was away, and comes back
  w.state(b.token, 0, T0 + 1000);
  assert.ok(said(p, /Your friend Buddy has come online\./));
  const saved = JSON.parse(JSON.stringify(w.save()));
  assert.deepEqual(new World(saved).players.get(p.id).friends, ["buddy"]);
  w.act(a.token, { type: "friend", name: "Buddy", remove: true }, T0 + 2000);
  assert.deepEqual(p.friends, []);
  assert.throws(() => w.act(a.token, { type: "friend", name: "Buddy", remove: true }, T0 + 2000), /isn’t on your friends list/);
});

test("HW-186: /me sends an emote to those nearby", () => {
  const w = new World({}),
    { a, p } = hero(w, "Dancer"),
    { p: near } = hero(w, "Watcher"),
    { p: far } = hero(w, "Distant");
  Object.assign(near, { x: p.x + 2, z: p.z });
  Object.assign(far, { x: p.x + 60, z: p.z });
  w.act(a.token, { type: "chat", channel: "emote", text: "dances a jig." }, T0);
  const m = near.messages.find((x) => x.channel === "emote");
  assert.deepEqual([m.from, m.text], ["Dancer", "dances a jig."]);
  assert.ok(!far.messages.some((x) => x.channel === "emote"));
});

test("HW-187: /reset says when dailies and weeklies come back", () => {
  const w = new World({}),
    { a, p } = hero(w, "Clock");
  const r = w.act(a.token, { type: "resets" }, T0);
  assert.equal(r.daily, new Date(2026, 11, 20).getTime(), "midnight tonight");
  assert.equal(r.weekly, new Date(2026, 11, 21).getTime(), "midnight going into Monday");
  assert.ok(said(p, /Daily quests reset in 12 hours/));
  assert.ok(said(p, /Weekly quests reset in 1 day, 12 hours/));
});

test("HW-188: /inspect shows a nearby adventurer's level, class and gear", () => {
  const w = new World({}),
    { a, p } = hero(w, "Looker"),
    { p: other } = hero(w, "Shiny");
  Object.assign(other, { x: p.x + 3, z: p.z });
  const r = w.act(a.token, { type: "inspect", name: "shiny" }, T0);
  assert.equal(r.name, "Shiny");
  assert.deepEqual(r.gear.map((g) => g.slot), ["weapon", "chest", "charm"]);
  assert.ok(said(p, /^Shiny · level 1 Warrior/));
  other.x = p.x + 40;
  assert.throws(() => w.act(a.token, { type: "inspect", name: "Shiny" }, T0), /Get within 18 paces/);
  assert.throws(() => w.act(a.token, { type: "inspect", name: "Nobody" }, T0), /No adventurer/);
});

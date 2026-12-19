// Sprint 24: life at the level cap.
// HW-165 achievements · HW-166 /roll · HW-167 /who · HW-168 experience becomes gold at the cap
// HW-169 the Cairn's Watch daily · HW-170 Brightcairn's caravan master · HW-171 Cut Back the Glass daily
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "../server/world.js";
import { QUESTS, NPCS, addExperience, refreshDailies, XP_PER_GOLD } from "../server/content.js";
import { TRAVEL_FOLK } from "../server/content-world.js";
import { ACHIEVEMENT } from "../public/achievements.js";
import { MAX_LEVEL } from "../public/terrain.js";

const DAY = 24 * 3600 * 1000;
const T0 = new Date(2026, 11, 19, 12).getTime(); // midday, local time

function hero(w, name, faction = "dawnward", now = T0) {
  const a = w.join({ name, faction, classId: "warrior" }),
    p = w.players.get(a.id);
  p.seen = now;
  return { a, p };
}
const at = (p, npc) => Object.assign(p, { x: npc.x + 1, z: npc.z });

test("HW-165: new achievements for the cap", () => {
  assert.equal(ACHIEVEMENT["level-35"].goal, MAX_LEVEL);
  assert.ok(ACHIEVEMENT["level-35"].title);
  assert.equal(ACHIEVEMENT["talents-35"].progress({ talents: { 10: "a", 20: "b", 30: "c", 35: "d" } }), 4);
  const p = { quests: Object.fromEntries(["shard-wilds", "prism-shards", "glassback-hunt", "shardbound-raiders"].map((id) => [id, { status: "complete" }])) };
  assert.equal(ACHIEVEMENT["cairn-friend"].progress(p), 4);
  assert.equal(ACHIEVEMENT["cairn-friend"].progress({ ...p, tally: { cairnWatch: 3 } }), 5);
});

test("HW-166: /roll is rolled by the server and shown to your group", () => {
  const w = new World({}),
    { a, p } = hero(w, "Roller"),
    { p: far } = hero(w, "Faraway");
  w.random = () => 0.5;
  far.x = p.x + 300;
  const r = w.act(a.token, { type: "roll" }, T0 + 10);
  assert.deepEqual(r, { result: 51, max: 100 });
  assert.ok(p.messages.some((m) => m.channel === "system" && m.text === "Roller rolls 51 (1–100)."));
  assert.ok(!far.messages.some((m) => /rolls/.test(m.text)));
  assert.throws(() => w.act(a.token, { type: "roll", max: 6 }, T0 + 20), /wait/);
  assert.equal(w.act(a.token, { type: "roll", max: 6 }, T0 + 2000).max, 6);
  for (const max of [1, 2.5, "x", 2e6]) assert.throws(() => w.act(a.token, { type: "roll", max }, T0 + 9000), /Roll between/);
});

test("HW-167: /who lists your faction online, highest level first", () => {
  const w = new World({}),
    { a, p } = hero(w, "Asker"),
    { p: friend } = hero(w, "Friend"),
    { p: other } = hero(w, "Stranger", "mossbound");
  friend.level = 20;
  const r = w.act(a.token, { type: "who" }, T0 + 10);
  assert.equal(r.total, 2);
  assert.deepEqual(r.players.map((q) => q.name), ["Friend", "Asker"]);
  assert.ok(!r.players.some((q) => q.name === other.name));
  assert.ok(p.messages.some((m) => /Friend · level 20 Warrior/.test(m.text)));
});

test("HW-168: at the cap spare experience becomes gold, but not in the free edition", () => {
  const p = { level: MAX_LEVEL, xp: 0, coins: 0 };
  assert.equal(addExperience(p, 250, MAX_LEVEL), 2);
  assert.equal(p.coins, 2);
  assert.equal(addExperience(p, 50, MAX_LEVEL), 1, "leftovers carry over");
  assert.equal(p.coins, 3);
  assert.equal(p.xp, 0);
  const demo = { level: 10, xp: 0, coins: 0 };
  assert.equal(addExperience(demo, 5000, 10), 0);
  assert.equal(demo.coins, 0);
  const below = { level: 34, xp: 0, coins: 0 };
  addExperience(below, 100, MAX_LEVEL);
  assert.equal(below.coins, 0);
  assert.equal(XP_PER_GOLD, 100);
});

test("HW-169: the Cairn's Watch can be done once a day at level 35", () => {
  const q = QUESTS["cairn-watch"];
  assert.ok(q.daily && q.kill.zone === "shard" && q.minLevel === MAX_LEVEL);
  const w = new World({}),
    { a, p } = hero(w, "Watcher"),
    npc = NPCS.find((n) => n.id === "brightcairn-watch");
  assert.ok(npc);
  at(p, npc);
  w.act(a.token, { type: "talk", target: npc.id }, T0);
  assert.throws(() => w.act(a.token, { type: "quest", quest: "cairn-watch", operation: "accept" }, T0), /level 35/);
  p.level = MAX_LEVEL;
  w.act(a.token, { type: "quest", quest: "cairn-watch", operation: "accept" }, T0);
  Object.assign(p.quests["cairn-watch"], { progress: 10, status: "ready" });
  const coins = p.coins;
  w.act(a.token, { type: "quest", quest: "cairn-watch", operation: "complete" }, T0 + 1000);
  assert.equal(p.quests["cairn-watch"].status, "complete");
  assert.equal(p.coins, coins + q.reward + Math.floor(q.xp / XP_PER_GOLD));
  assert.equal(p.tally.cairnWatch, 1);
  refreshDailies(p, T0 + 3600 * 1000);
  assert.equal(p.quests["cairn-watch"].status, "complete", "still done today");
  w.state(a.token, 0, T0 + DAY);
  assert.equal(p.quests["cairn-watch"].status, "offered", "offered again the next day");
});

test("HW-170: every caravan master has a name, Brightcairn's included", () => {
  for (const n of TRAVEL_FOLK) assert.ok(n.name, n.id);
  assert.equal(TRAVEL_FOLK.find((n) => n.id === "brightcairn-caravan").name, "Sella Brack");
});

test("HW-171: Cut Back the Glass completes when Corundra falls, once a day", () => {
  const q = QUESTS["glass-mother-daily"];
  assert.deepEqual([q.boss, q.daily, q.minLevel, q.required], ["heartglass", true, MAX_LEVEL, 1]);
  assert.ok(NPCS.some((n) => n.id === "brightcairn-delver" && n.quest === "glass-mother-daily"));
  const p = { quests: { "glass-mother-daily": { status: "complete", progress: 1, day: new Date(T0).toDateString() } } };
  refreshDailies(p, T0 + 2 * DAY);
  assert.deepEqual(p.quests["glass-mother-daily"], { status: "offered", progress: 0 });
});

test("HW-168: discovering a place at the cap pays gold, not experience", () => {
  const w = new World({}),
    { p } = hero(w, "Explorer"),
    npc = NPCS.find((n) => n.id === "brightcairn-watch");
  p.level = MAX_LEVEL;
  at(p, npc);
  const coins = p.coins;
  w.explore(p, T0);
  assert.ok(p.coins > coins);
  assert.ok(p.messages.some((m) => /Discovered: .*gold\)/.test(m.text)));
  assert.ok(!p.messages.some((m) => /experience\)/.test(m.text)));
});

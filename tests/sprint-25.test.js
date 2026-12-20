// Sprint 25: friends, foes and the weekly raid.
// HW-172 /ignore · HW-173 /afk and /dnd · HW-174 /r · HW-175 /played
// HW-176 Keep the Lamps Lit daily · HW-177 weekly raid quests · HW-178 Steady Hands · HW-180 saved fields
import test from "node:test";
import assert from "node:assert/strict";
import { World, playedText } from "../server/world.js";
import { QUESTS, NPCS, refreshDailies, questWeek, addExperience, XP_PER_GOLD } from "../server/content.js";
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
const at = (p, npc) => Object.assign(p, { x: npc.x + 1, z: npc.z });
const said = (p, re) => p.messages.some((m) => re.test(m.text));

test("HW-172: /ignore hides someone's chat, whispers and rolls", () => {
  const w = new World({}),
    { a, p } = hero(w, "Quiet"),
    { a: b, p: loud } = hero(w, "Loud");
  loud.x = p.x;
  loud.z = p.z;
  assert.throws(() => w.act(a.token, { type: "ignore", name: "Quiet" }, T0), /yourself/);
  assert.throws(() => w.act(a.token, { type: "ignore", name: "Nobody" }, T0), /No adventurer/);
  assert.deepEqual(w.act(a.token, { type: "ignore", name: "loud" }, T0).ignored, ["loud"]);
  assert.throws(() => w.act(a.token, { type: "ignore", name: "Loud" }, T0), /already/);
  w.act(b.token, { type: "chat", channel: "nearby", text: "hello there" }, T0 + 1000);
  assert.ok(!p.messages.some((m) => m.text === "hello there"));
  assert.ok(loud.messages.some((m) => m.text === "hello there"), "the speaker still sees their own line");
  assert.throws(() => w.act(b.token, { type: "chat", channel: "whisper", to: "Quiet", text: "psst" }, T0 + 2000), /isn’t accepting/);
  w.act(b.token, { type: "roll" }, T0 + 3000);
  assert.ok(!said(p, /Loud rolls/));
  w.act(a.token, { type: "ignore" }, T0 + 3000);
  assert.ok(said(p, /Ignoring: Loud\./));
  w.act(a.token, { type: "ignore", name: "Loud", remove: true }, T0 + 4000);
  w.act(b.token, { type: "chat", channel: "nearby", text: "can you hear me" }, T0 + 5000);
  assert.ok(p.messages.some((m) => m.text === "can you hear me"));
  assert.throws(() => w.act(a.token, { type: "ignore", name: "Loud", remove: true }, T0 + 5000), /aren’t ignoring/);
});

test("HW-173: /afk and /dnd answer whispers and show in /who", () => {
  const w = new World({}),
    { a, p } = hero(w, "Napper"),
    { a: b, p: friend } = hero(w, "Pal");
  w.act(a.token, { type: "away", kind: "afk", message: "making coffee" }, T0);
  assert.deepEqual(p.away, { kind: "afk", message: "making coffee" });
  w.act(b.token, { type: "chat", channel: "whisper", to: "Napper", text: "you there?" }, T0 + 1000);
  assert.ok(p.messages.some((m) => m.text === "you there?"), "the whisper is still delivered");
  assert.ok(said(friend, /Napper is away: making coffee/));
  const who = w.act(b.token, { type: "who" }, T0 + 1000);
  assert.equal(who.players.find((q) => q.name === "Napper").away, "afk");
  assert.ok(said(friend, /Napper <Away> · level/));
  w.act(a.token, { type: "input", x: 1, z: 0 }, T0 + 2000);
  assert.equal(p.away, null, "moving ends AFK");
  w.act(a.token, { type: "away", kind: "dnd" }, T0 + 3000);
  w.act(a.token, { type: "input", x: 1, z: 0 }, T0 + 4000);
  assert.equal(p.away.kind, "dnd", "busy stays until turned off");
  w.act(b.token, { type: "chat", channel: "whisper", to: "Napper", text: "raid?" }, T0 + 5000);
  assert.ok(said(friend, /Napper does not wish to be disturbed: Do not disturb/));
  w.act(a.token, { type: "away", kind: "dnd" }, T0 + 6000);
  assert.equal(p.away, null, "the same command again turns it off");
  assert.throws(() => w.act(a.token, { type: "away", kind: "nap" }, T0 + 7000), /afk or dnd/);
  assert.throws(() => w.act(a.token, { type: "away", kind: "afk", message: "x".repeat(121) }, T0 + 7000), /120/);
});

test("HW-174: /r replies to whoever whispered you last", () => {
  const w = new World({}),
    { a, p } = hero(w, "Asked"),
    { a: b, p: asker } = hero(w, "Asker");
  assert.throws(() => w.act(a.token, { type: "chat", channel: "whisper", text: "hi", reply: true }, T0), /No one has whispered/);
  w.act(b.token, { type: "chat", channel: "whisper", to: "asked", text: "need a hand?" }, T0 + 1000);
  assert.equal(p.replyTo, "Asker");
  w.act(a.token, { type: "chat", channel: "whisper", text: "yes please", reply: true }, T0 + 2000);
  const m = asker.messages.find((x) => x.text === "yes please");
  assert.ok(m);
  assert.equal(m.to, "Asker");
});

test("HW-175: /played counts connected time, in total and at this level", () => {
  assert.equal(playedText(0), "0 seconds");
  assert.equal(playedText(61000), "1 minute, 1 second");
  assert.equal(playedText(DAY + 2 * 3600 * 1000), "1 day, 2 hours, 0 minutes, 0 seconds");
  const w = new World({}),
    { a, p } = hero(w, "Timer");
  for (let i = 1; i <= 10; i++) w.state(a.token, 0, T0 + i * 1000);
  w.state(a.token, 0, T0 + 60 * 1000); // a long gap is time away, not time played
  assert.equal(p.played, 10000);
  const r = w.act(a.token, { type: "played" }, T0 + 61000);
  assert.equal(r.played, 11000);
  assert.ok(said(p, /Total time played: 11 seconds\./));
  addExperience(p, 100, MAX_LEVEL);
  assert.equal(p.levelPlayed, 0, "a new level starts its own count");
});

test("HW-176: Keep the Lamps Lit is a Wraithmoor daily at the cap", () => {
  const q = QUESTS["lamps-lit"];
  assert.deepEqual([q.daily, q.kill.zone, q.minLevel, q.required], [true, "moor", MAX_LEVEL, 10]);
  assert.ok(NPCS.some((n) => n.id === "lanternwatch-lamplighter" && n.quest === "lamps-lit"));
});

test("HW-177: weekly raid quests reset each Monday", () => {
  for (const [id, raid] of [["crown-tithe", "molten-crown"], ["spire-due", "sundered-spire"]]) {
    const q = QUESTS[id];
    assert.ok(q.weekly && q.boss === raid && DUNGEONS[raid] && q.minLevel === MAX_LEVEL, id);
    assert.ok(NPCS.some((n) => n.quest === id), id);
  }
  assert.equal(questWeek(T0), questWeek(T0 + DAY), "Saturday and Sunday are the same week");
  assert.notEqual(questWeek(T0 + DAY), questWeek(T0 + 2 * DAY), "Monday starts a new week");
  const w = new World({}),
    { a, p } = hero(w, "Raider"),
    npc = NPCS.find((n) => n.quest === "crown-tithe");
  p.level = MAX_LEVEL;
  at(p, npc);
  w.act(a.token, { type: "talk", target: npc.id }, T0);
  w.act(a.token, { type: "quest", quest: "crown-tithe", operation: "accept" }, T0);
  Object.assign(p.quests["crown-tithe"], { progress: 1, status: "ready" });
  const coins = p.coins;
  w.act(a.token, { type: "quest", quest: "crown-tithe", operation: "complete" }, T0 + 1000);
  assert.equal(p.coins, coins + 1500 + Math.floor(15000 / XP_PER_GOLD));
  assert.equal(p.tally.weeklies, 1);
  refreshDailies(p, T0 + DAY);
  assert.equal(p.quests["crown-tithe"].status, "complete", "still done on Sunday");
  refreshDailies(p, T0 + 2 * DAY);
  assert.equal(p.quests["crown-tithe"].status, "offered", "offered again on Monday");
});

test("HW-177: the new quest givers don't stand on anyone", () => {
  for (const id of ["lanternwatch-lamplighter", "brightcairn-raidwarden", "brightcairn-spirescout"]) {
    const n = NPCS.find((x) => x.id === id);
    for (const o of NPCS) if (o !== n) assert.ok(Math.hypot(o.x - n.x, o.z - n.z) >= 2, `${id} is too close to ${o.id}`);
  }
});

test("HW-178: Steady Hands counts daily and weekly quests", () => {
  const ach = ACHIEVEMENT["steady-hands"];
  assert.equal(ach.goal, 10);
  assert.equal(ach.progress({ tally: { cairnWatch: 4, dailies: 3, weeklies: 3 } }), 10);
});

test("HW-180: ignores, time played and spare experience survive a restart", () => {
  const w = new World({}),
    { a, p } = hero(w, "Keeper");
  hero(w, "Pest");
  w.act(a.token, { type: "ignore", name: "Pest" }, T0);
  Object.assign(p, { played: 5000, levelPlayed: 2000, xpSpare: 42 });
  const saved = JSON.parse(JSON.stringify(w.save()));
  const back = new World(saved).players.get(p.id);
  assert.deepEqual([back.ignored, back.played, back.levelPlayed, back.xpSpare], [["pest"], 5000, 2000, 42]);
});

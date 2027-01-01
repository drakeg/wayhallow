// Sprint 37: name your price.
// HW-290 the market · HW-291 your own keys · HW-292 rich seams · HW-293 telling blows · HW-294 the last eight bars
// HW-295 /spoils · HW-296 photographs · HW-297 mail all at once · HW-298 achievements · HW-299 fixes
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { World } from "../server/world.js";
import { ITEMS, NPCS, QUESTS, stats } from "../server/content.js";
import { DUNGEON_LOOT, TROPHIES } from "../server/content-world.js";
import { MARKET } from "../server/market.js";
import { MAIL } from "../server/mail.js";
import { TELL, TELL_NAMES } from "../server/tells.js";
import { respawnHerbs } from "../server/resources.js";
import { RICH } from "../public/rich.js";
import { ACTIONS, canBind, createKeys, keyName } from "../public/keys.js";
import { POUCH_LIMIT, REAGENTS } from "../public/reagents.js";
import { NAMED } from "../public/named.js";
import { ACHIEVEMENT, ACHIEVEMENTS } from "../public/achievements.js";
import { insideHouse, zoneAt } from "../public/terrain.js";
import { ZONE_CREATURES } from "../public/creatures.js";

const T0 = new Date(2027, 0, 5, 12).getTime(),
  DAY = 86400000;
function hero(w, name, level = 1, classId = "warrior", now = T0) {
  const a = w.join({ name, faction: "dawnward", classId }),
    p = w.players.get(a.id);
  Object.assign(p, { seen: now, level, restAt: now, coins: 1000 });
  p.hp = stats(p).maxHp;
  return { a, p, act: (x, t = now) => ((p.seen = t), w.act(a.token, x, t)) };
}
function world(options = {}) {
  const w = new World({}, options);
  w.weather = () => ({ id: "clear", until: T0 + DAY });
  w.isNight = () => false;
  w.wispRandom = () => 0.999;
  w.richRandom = () => 0.999;
  w.combatRandom = () => 0.5;
  return w;
}
const said = (p, re) => p.messages.some((m) => re.test(m.text));
const at = (p, o, dx = 0) => Object.assign(p, { x: o.x + dx, z: o.z });
const reload = (w) => new World(JSON.parse(JSON.stringify(w.save())));
const shop = NPCS.find((n) => n.merchant);
const give = (p, template, extra = {}) => {
  const i = { id: randomUUID(), template, ...extra };
  p.inventory.push(i);
  return i;
};
const gear = Object.keys(ITEMS).find((k) => ITEMS[k].rarity === "Rare" && ITEMS[k].slot === "weapon" && !ITEMS[k].dungeon);
function stall() {
  const w = world(),
    s = hero(w, "Seller"),
    b = hero(w, "Buyer");
  at(s.p, shop);
  at(b.p, shop, 1);
  const board = (h, more = {}, t = T0) => h.act({ type: "market", op: "browse", ...more }, t).market;
  return { w, s, b, board };
}

test("HW-290: gear goes on the board, is bought as it was, and the gold comes by mail", () => {
  const { w, s, b, board } = stall(),
    i = give(s.p, gear, { temper: 2 });
  s.act({ type: "market", op: "sell", item: i.id, price: 200 });
  assert.ok(!s.p.inventory.includes(i));
  assert.equal(board(s).listings.length, 0, "your own things aren't offered to you");
  assert.equal(board(s).mine.length, 1);
  const [l] = board(b).listings;
  assert.equal(l.seller, "Seller");
  b.act({ type: "market", op: "buy", id: l.id });
  assert.deepEqual(b.p.inventory.find((x) => x.id === i.id), i);
  assert.equal(b.p.coins, 800);
  assert.equal(s.p.mail.at(-1).coins, 190, "less one part in twenty");
  assert.equal(w.market.length, 0);
  assert.throws(() => b.act({ type: "market", op: "buy", id: l.id }), /had that already/);
  assert.ok(said(s.p, /sold on the market for 200 gold/));
});

test("HW-290: stacks and the pouch sell by number, and room is checked before any gold moves", () => {
  const { w, s, b, board } = stall();
  for (let n = 0; n < 6; n++) give(s.p, "healing-draught");
  const before = s.p.inventory.filter((i) => i.template === "healing-draught").length;
  s.act({ type: "market", op: "sell", item: s.p.inventory.find((i) => i.template === "healing-draught").id, price: 40, quantity: 5 });
  assert.equal(s.p.inventory.filter((i) => i.template === "healing-draught").length, before - 5);
  s.p.materials.copper = 30;
  s.act({ type: "market", op: "sell", item: "reagent-copper", price: 60, quantity: 30 });
  assert.equal(s.p.materials.copper, 0);
  assert.deepEqual(board(b, { shelf: "pouch" }).listings.map((l) => [l.name, l.each]), [["Copper ore ×30", 2]]);
  assert.equal(board(b, { search: "DRAUGHT" }).listings.length, 1);
  const ore = w.market.find((l) => l.kind);
  b.p.materials.copper = POUCH_LIMIT - 29;
  assert.throws(() => b.act({ type: "market", op: "buy", id: ore.id }), /pouch can’t hold/);
  assert.equal(b.p.coins, 1000);
  b.p.materials.copper = 0;
  b.act({ type: "market", op: "buy", id: ore.id });
  assert.equal(b.p.materials.copper, 30);
  b.p.coins = 39;
  assert.throws(() => b.act({ type: "market", op: "buy", id: w.market[0].id }), /costs 40 gold/);
});

test("HW-290: what can't be sold, and silly numbers, are turned away with nothing taken", () => {
  const { w, s } = stall(),
    sell = (item, more = {}) => s.act({ type: "market", op: "sell", item, price: 10, ...more }),
    i = give(s.p, gear);
  for (const price of [0, -5, 1.5, "9", NaN, MARKET.price + 1, undefined]) assert.throws(() => sell(i.id, { price }), /whole number of gold/);
  for (const quantity of [0, -1, 2, 1.5]) assert.throws(() => sell(i.id, { quantity }));
  for (const item of ["reagent-__proto__", "reagent-constructor", "reagent-copper", "nothing", undefined, 7]) assert.throws(() => sell(item));
  i.keep = true;
  assert.throws(() => sell(i.id), /marked that to keep/);
  delete i.keep;
  s.p.equipment.weapon = i.id;
  assert.throws(() => sell(i.id), /Take that off/);
  assert.throws(() => sell(give(s.p, DUNGEON_LOOT["hollow-crypt"][0]).id), /stays with whoever won it/);
  at(s.p, { x: 300, z: 300 });
  assert.throws(() => sell("reagent-starleaf"), /Find a merchant/);
  assert.equal(w.market.length, 0);
  assert.ok(s.p.inventory.includes(i));
});

test("HW-290: only so many at once, and you can change your mind but not buy your own", () => {
  const { w, s, b } = stall();
  s.p.materials.copper = 50;
  for (let n = 0; n < MARKET.most; n++) s.act({ type: "market", op: "sell", item: "reagent-copper", price: 5 });
  assert.throws(() => s.act({ type: "market", op: "sell", item: "reagent-copper", price: 5 }), /12 things/);
  const { id } = w.market[0];
  assert.throws(() => s.act({ type: "market", op: "buy", id }), /That’s yours/);
  assert.throws(() => b.act({ type: "market", op: "take", id }), /not on the board/);
  s.act({ type: "market", op: "take", id });
  assert.equal(s.p.materials.copper, 50 - MARKET.most + 1);
});

test("HW-290: the board is saved, and what doesn't sell waits for its owner", () => {
  const { w, s, b } = stall();
  s.p.materials.copper = 5;
  s.act({ type: "market", op: "sell", item: "reagent-copper", price: 9, quantity: 5 });
  const w2 = reload(w);
  assert.deepEqual(w2.market, w.market);
  const late = T0 + MARKET.time + 1;
  s.p.seen = late;
  w.finderAt = 0;
  w.tick(0.05, late);
  assert.ok(said(s.p, /didn’t sell/));
  assert.throws(() => b.act({ type: "market", op: "buy", id: w.market[0].id }, late), /had that already/);
  const { mine } = s.act({ type: "market", op: "browse" }, late).market;
  assert.equal(mine[0].over, true);
  s.act({ type: "market", op: "take", id: mine[0].id }, late);
  assert.equal(s.p.materials.copper, 5);
});

test("HW-291: a key that's taken swaps, and nothing is ever left without one", () => {
  const all = ACTIONS.flatMap(([, l]) => l.map(([c]) => c)),
    k = createKeys();
  assert.equal(new Set(all).size, all.length);
  for (const c of all) assert.ok(canBind(c) && k.resolve(c) === c, c);
  k.bind("KeyF", "KeyE");
  assert.equal(k.resolve("KeyE"), "KeyF");
  assert.equal(k.resolve("KeyF"), "KeyE");
  k.bind("KeyF", "KeyT");
  assert.equal(k.resolve("KeyT"), "KeyF");
  assert.equal(k.resolve("KeyE"), null, "the key it left does nothing");
  assert.equal(k.resolve("KeyF"), "KeyE");
  assert.equal(k.resolve("ArrowUp"), "ArrowUp");
  assert.deepEqual(createKeys(k.save()).save(), k.save());
  assert.equal(new Set(all.map(k.of)).size, all.length);
  for (const c of ["Escape", "Enter", "Tab", "ArrowUp", "F1", "ShiftLeft", "MetaLeft"]) assert.equal(k.bind("KeyF", c), false, c);
  k.reset();
  assert.equal(k.changed(), false);
  assert.deepEqual([keyName("KeyW"), keyName("Digit0"), keyName("Minus"), keyName("Numpad4")], ["W", "0", "−", "Num 4"]);
});

test("HW-291: nonsense in what was saved can't take the keyboard with it", () => {
  for (const bad of [null, 5, "x", { KeyF: "Escape" }, { Nope: "KeyT" }, { KeyF: 3 }, { KeyF: "KeyW" }, { KeyF: "KeyT", KeyW: "KeyT" }]) assert.equal(createKeys(bad).resolve("KeyF"), "KeyF");
});

test("HW-292: one in twenty-five comes back rich, gives more, and is spent when it's worked", () => {
  const w = world(),
    { p, act } = hero(w, "Digger", 10),
    r = w.resources.find((r) => r.kind === "copper");
  w.random = () => 0.9;
  Object.assign(r, { depleted: true, readyAt: 1 });
  const dice = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  respawnHerbs([r], [], dice, T0, () => RICH.chance);
  assert.ok(!r.rich && !r.depleted);
  Object.assign(r, { depleted: true, readyAt: 1 });
  respawnHerbs([r], [], dice, T0, () => 0);
  assert.equal(r.rich, true);
  assert.equal(reload(w).resources.find((x) => x.id === r.id).rich, true, "saved");
  p.professions.mining = 10;
  at(p, r);
  const bags = p.inventory.length,
    { message } = act({ type: "gather", target: r.id });
  assert.match(message, /^Rich seam! Mined Copper ore ×4/);
  assert.equal(p.materials.copper, RICH.yield);
  assert.equal(p.professions.mining, 10 + RICH.skill);
  assert.equal(p.inventory.length, bags + 1, "always a gem");
  assert.ok(!r.rich);
  assert.equal(p.tally.rich, 1);
});

function lair(level = 12) {
  const w = world(),
    h = hero(w, "Hunter", level),
    e = w.enemies.find((e) => e.named === "downs");
  w.enemies = [e];
  at(h.p, e, 2);
  h.p.hp = 5000;
  w.addThreat(e, h.p, 1, T0);
  const run = (t, still = true) => {
    h.p.seen = t;
    if (still) at(h.p, e, 2);
    w.tick(0.05, t);
  };
  run(T0);
  return { w, ...h, e, run };
}
test("HW-293: every named creature has a blow of its own, and it lands where you stood", () => {
  for (const n of NAMED) assert.ok(TELL_NAMES[n.zone], n.zone);
  const { w, p, a, e, run } = lair();
  e.lastAttack = T0 + DAY;
  run(T0 + TELL.first);
  const [t] = w.state(a.token, 0, T0 + TELL.first).telegraphs;
  assert.deepEqual([t.x, t.z, t.name, "e" in t], [p.x, p.z, "Gorse Leap", false]);
  const hp = p.hp;
  run(T0 + TELL.first + TELL.delay - 50);
  assert.ok(p.hp >= hp);
  run(T0 + TELL.first + TELL.delay);
  assert.ok(p.hp < hp - 30);
});
test("HW-293: stepping out of the ring or stunning it saves you, and doing it all fight is remembered", () => {
  const { w, p, e, run } = lair(),
    land = T0 + TELL.first + TELL.delay;
  e.lastAttack = T0 + DAY;
  run(T0 + TELL.first);
  e.stunnedUntil = land + 10;
  const hp = p.hp;
  run(land);
  assert.ok(p.hp >= hp);
  run(land + 1000);
  const second = T0 + TELL.first + TELL.every;
  run(second);
  p.x += TELL.radius + 1;
  run(second + TELL.delay, false);
  assert.ok(p.hp >= hp);
  w.damageEnemy(p, e, 1e6, second + TELL.delay + 10);
  assert.equal(p.tally.untouched, 1);
  assert.equal(w.tells.list.length + w.tells.fights.size, 0);
});
test("HW-293: a fight with no blow in it, or one that caught you, earns nothing", () => {
  const quick = lair();
  quick.w.damageEnemy(quick.p, quick.e, 1e6, T0 + 100);
  assert.ok(!quick.p.tally.untouched);
  const hit = lair();
  hit.run(T0 + TELL.first);
  hit.run(T0 + TELL.first + TELL.delay);
  hit.w.damageEnemy(hit.p, hit.e, 1e6, T0 + 9000);
  assert.ok(!hit.p.tally.untouched);
});

const TUNE = ["pegs", "bow", "book", "reeds", "scraps", "home"].map((x) => `tune-${x}`);
test("HW-294: six quests, each opening the next, given by people you can reach", () => {
  TUNE.forEach((id, i) => {
    const q = QUESTS[id],
      n = NPCS.find((n) => n.id === q.npc);
    assert.equal(q.requires, i ? TUNE[i - 1] : undefined);
    assert.ok(n.quest === id && !insideHouse(n.x, n.z), id);
    assert.ok(NPCS.every((o) => o === n || Math.hypot(o.x - n.x, o.z - n.z) >= 2), `${id} has room`);
    assert.ok(q.minLevel >= (QUESTS[TUNE[i - 1]]?.minLevel ?? 6));
    const kinds = ZONE_CREATURES[zoneAt(n.x, n.z)].map((c) => c.kind);
    for (const k of q.collect?.kinds ?? (q.kill ? [q.kill.kind] : [])) assert.ok(kinds.includes(k), k);
  });
  const w = world(),
    { p, act } = hero(w, "Fiddler", 10);
  for (const id of TUNE) {
    const q = QUESTS[id],
      n = NPCS.find((n) => n.id === q.npc),
      end = NPCS.find((n) => n.id === (q.deliver?.to ?? q.npc));
    at(p, n, 1);
    act({ type: "talk", target: n.id });
    act({ type: "quest", operation: "accept", quest: id });
    if (!q.deliver) Object.assign(p.quests[id], { progress: q.required, status: "ready" });
    at(p, end, 1);
    act({ type: "talk", target: end.id });
    act({ type: "quest", operation: "complete", quest: id });
    assert.equal(p.quests[id].status, "complete", id);
  }
  assert.equal(ACHIEVEMENT.tune.progress(p), 6);
});

test("HW-295: /spoils lists every Epic, ticks what you have, and keeps to the free edition's borders", () => {
  const w = world(),
    { p, act } = hero(w, "Collector", 20);
  give(p, DUNGEON_LOOT["hollow-crypt"][0]);
  p.vault = { items: [{ id: "v", template: TROPHIES.downs }], pouch: {} };
  const { spoils } = act({ type: "spoils" });
  assert.equal(spoils.places.find((d) => d.name === "The Hollow Crypt").items.filter((i) => i.have).length, 1);
  assert.equal(spoils.places.find((d) => d.name === "The Sundered Spire").items.length, 9);
  assert.equal(spoils.named.filter((i) => i.have).length, 1);
  assert.equal(spoils.named.length, NAMED.length);
  const free = world({ demo: true }),
    f = hero(free, "Visitor");
  const s = f.act({ type: "spoils" }).spoils;
  assert.equal(s.places.length, 2);
  assert.equal(s.named.length, 2);
});

test("HW-297: take everything takes what fits, and clearing leaves what's unread or still full", () => {
  const w = world(),
    { p, act } = hero(w, "Reader");
  at(p, shop);
  const letter = (x) => ({ id: randomUUID(), from: "x", subject: "s", body: "", coins: 0, item: null, sentAt: T0, read: false, ...x });
  p.coins = 0;
  p.mail = [letter({ coins: 5 }), letter({ coins: 7, item: { id: "a", template: gear } }), letter({ item: { id: "b", template: gear } }), letter({})];
  p.inventory = Array.from({ length: 59 }, () => ({ id: randomUUID(), template: gear }));
  assert.match(act({ type: "mail", op: "take-all" }).message, /12 gold.*1 still attached/);
  assert.equal(p.coins, 12);
  assert.equal(p.inventory.length, 60);
  assert.throws(() => act({ type: "mail", op: "take-all" }), /bag is full/);
  act({ type: "mail", op: "clear" });
  assert.deepEqual(p.mail.map((m) => !!m.item), [true, false]);
  assert.throws(() => act({ type: "mail", op: "clear" }), /nothing to clear/);
});

test("HW-298: seven achievements, four with titles of their own", () => {
  const p = { tally: { untouched: 10, rich: 25, marketBought: 1, marketSold: 20 }, quests: Object.fromEntries(TUNE.map((id) => [id, { status: "complete" }])) },
    ids = ["untouched-1", "untouched-10", "tune", "rich-1", "rich-25", "market-buy", "market-sell"];
  for (const id of ids) assert.ok(ACHIEVEMENT[id].progress(p) >= ACHIEVEMENT[id].goal, id);
  assert.equal(ids.filter((id) => ACHIEVEMENT[id].title).length, 4);
  const titles = ACHIEVEMENTS.map((a) => a.title).filter(Boolean);
  assert.equal(new Set(titles).size, titles.length);
  assert.equal(titles.length, 45);
  assert.match(readFileSync(new URL("../README.md", import.meta.url), "utf8"), new RegExp(`${ACHIEVEMENTS.length} goals`));
});

test("HW-299: /ignore covers letters, and old empty ones don't keep a new one out", () => {
  const w = world(),
    a = hero(w, "Sender"),
    b = hero(w, "Receiver");
  at(a.p, shop);
  const send = () => a.act({ type: "mail", op: "send", to: "Receiver", body: "hello" });
  b.p.mail = Array.from({ length: MAIL.maxLetters }, () => ({ id: randomUUID(), from: "x", subject: "", body: "", coins: 0, item: null, sentAt: T0 - 40 * DAY, read: true }));
  send();
  assert.equal(b.p.mail.length, 1);
  b.act({ type: "ignore", name: "Sender" });
  const { coins } = a.p;
  assert.throws(send, /isn’t accepting your letters/);
  assert.equal(a.p.coins, coins);
});

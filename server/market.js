// The market (HW-290): one board for the whole world, kept at every merchant's counter. Put up gear,
// supplies or anything from your pouch at a price of your own. The goods wait on the board, whoever buys
// them walks off with them, and the gold comes to you by mail. Nothing is lost: what hasn't sold after
// three days comes off the board and waits for you to take it back.
import { randomUUID } from "node:crypto";
import { ITEMS, describeItem, itemName } from "./content.js";
import { PRICES, slotsUsed, surplus } from "./commerce.js";
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { count as tally } from "./achievements.js";

export const MARKET = { most: 12, price: 100000, cut: 0.05, time: 3 * 86400000, shown: 60, stack: 20, from: "The market" };
const reagentOf = (item) => (typeof item === "string" && item.startsWith("reagent-") ? item.slice(8) : null);
const size = (l) => (l.kind ? l.n : l.items.length);
const nameOf = (l) => `${l.kind ? REAGENTS[l.kind].name : itemName(l.items[0])}${size(l) > 1 ? ` ×${size(l)}` : ""}`;
const shelfOf = (l) => (l.kind ? "pouch" : ITEMS[l.items[0].template].slot === "consumable" ? "supplies" : "gear");
// What a merchant would give for the lot, so nobody sells for less without knowing it.
const worth = (l) => (l.kind ? REAGENTS[l.kind].value * l.n : (PRICES[l.items[0].template]?.[1] ?? 0) * l.items.length);

function show(l, p, now) {
  const { name, ...item } = l.kind ? {} : describeItem(l.items[0]);
  return {
    id: l.id, name: nameOf(l), shelf: shelfOf(l), price: l.price, each: Math.ceil(l.price / size(l)), worth: worth(l), seller: l.seller, until: l.until,
    ...(l.kind ? { kind: l.kind } : { item }), ...(l.sellerId === p.id && { mine: true, over: l.until <= now }),
  };
}
// The board as one player asks to see it. It's only sent when asked for, never with every update.
export function browse(world, p, a, now) {
  const want = typeof a.search === "string" ? a.search.trim().toLowerCase().slice(0, 40) : "",
    on = world.market.filter((l) => l.until > now && l.sellerId !== p.id && (!a.shelf || shelfOf(l) === a.shelf) && (!want || nameOf(l).toLowerCase().includes(want)));
  on.sort((x, y) => nameOf(x).localeCompare(nameOf(y)) || x.price / size(x) - y.price / size(y));
  return { market: { total: on.length, listings: on.slice(0, MARKET.shown).map((l) => show(l, p, now)), mine: world.market.filter((l) => l.sellerId === p.id).map((l) => show(l, p, now)), most: MARKET.most, cut: MARKET.cut } };
}
// Takes goods off somebody to put up for sale, or says why not.
function goods(p, a, fail) {
  const kind = reagentOf(a.item),
    n = a.quantity ?? 1;
  fail(!Number.isInteger(n) || n < 1, "Choose how many to sell.");
  if (kind) {
    fail(!Object.hasOwn(REAGENTS, kind), "Choose something from your pouch.");
    fail(n > surplus(p, kind), `You have ${surplus(p, kind)} ${REAGENTS[kind].name} to spare.`);
    p.materials[kind] -= n;
    return { kind, n };
  }
  const item = p.inventory.find((i) => i.id === a.item),
    def = ITEMS[item?.template];
  fail(!item, "Choose an item from your bags.");
  fail(Object.values(p.equipment).includes(item.id), "Take that off before you sell it.");
  fail(item.keep, "You’ve marked that to keep. Unmark it in your bags first.");
  // The same rule as mail, trade and the guild vault.
  fail(def.dungeon, "Treasure from a dungeon, raid or world boss stays with whoever won it.");
  const alike = def.slot === "consumable" ? [item, ...p.inventory.filter((i) => i !== item && i.template === item.template)] : [item];
  fail(n > Math.min(alike.length, MARKET.stack), def.slot === "consumable" ? `Sell 1 to ${Math.min(alike.length, MARKET.stack)} of those at a time.` : "Sell gear one piece at a time.");
  const items = alike.slice(0, n);
  p.inventory = p.inventory.filter((i) => !items.includes(i));
  return { items };
}
// Hands a listing's goods over, if there's room for all of them.
function hand(l, p, fail) {
  if (l.kind) {
    fail((p.materials[l.kind] ?? 0) + l.n > POUCH_LIMIT, `Your pouch can’t hold ${l.n} more ${REAGENTS[l.kind].name}.`);
    p.materials[l.kind] = (p.materials[l.kind] ?? 0) + l.n;
    return;
  }
  fail(slotsUsed({ inventory: [...p.inventory, ...l.items] }) > 60, "Your bag is full.");
  p.inventory.push(...l.items);
}
export function marketAct(world, p, a, now, fail) {
  fail(!world.mail.nearMailbox(p), "Find a merchant: the market’s board hangs at every counter.");
  if (a.op === "browse") return browse(world, p, a, now);
  if (a.op === "sell") {
    fail(!Number.isInteger(a.price) || a.price < 1 || a.price > MARKET.price, `Ask for a whole number of gold, from 1 to ${MARKET.price.toLocaleString("en-US")}.`);
    fail(world.market.filter((l) => l.sellerId === p.id).length >= MARKET.most, `You can have ${MARKET.most} things on the board. Take something back first.`);
    const l = { id: randomUUID(), sellerId: p.id, seller: p.name, price: a.price, until: now + MARKET.time, ...goods(p, a, fail) };
    world.market.push(l);
    return { message: `${nameOf(l)} is on the board for ${l.price} gold.` };
  }
  const l = world.market.find((l) => l.id === a.id);
  if (a.op === "take") {
    fail(!l || l.sellerId !== p.id, "That’s not on the board any more. If it sold, the gold’s in your mail.");
    hand(l, p, fail);
    world.market = world.market.filter((x) => x !== l);
    return { message: `You take back ${nameOf(l)}.` };
  }
  fail(a.op !== "buy", "Choose browse, sell, buy or take.");
  fail(!l || l.until <= now, "Somebody’s had that already.");
  fail(l.sellerId === p.id, "That’s yours. Take it back if you’ve changed your mind.");
  fail(p.coins < l.price, `That costs ${l.price} gold.`);
  hand(l, p, fail);
  p.coins -= l.price;
  world.market = world.market.filter((x) => x !== l);
  tally(p, "marketBought");
  const seller = world.players.get(l.sellerId),
    cut = Math.floor(l.price * MARKET.cut);
  if (seller) {
    (seller.mail ??= []).push({ id: randomUUID(), from: MARKET.from, subject: `Sold: ${nameOf(l)}`, body: `${p.name} gave ${l.price} gold for it.${cut ? ` The market kept ${cut}.` : ""}`, coins: l.price - cut, item: null, sentAt: now, read: false });
    tally(seller, "marketSold");
    if (now - seller.seen < 15000) world.system(seller, `${nameOf(l)} sold on the market for ${l.price} gold. It’s in the mail.`, now);
  }
  return { message: `You buy ${nameOf(l)} for ${l.price} gold.` };
}
// Tells people once when something of theirs has come off the board.
export function mindMarket(world, now) {
  for (const l of world.market) {
    if (l.told || l.until > now) continue;
    const seller = world.players.get(l.sellerId);
    if (!seller || now - seller.seen >= 15000) continue;
    l.told = true;
    world.system(seller, `${nameOf(l)} didn’t sell. It’s waiting for you at any merchant’s market board.`, now);
  }
}

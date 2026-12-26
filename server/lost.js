// Lost property (HW-255): Rare and Epic things left lying until they'd vanish are sent on by mail instead.
import { randomUUID } from "node:crypto";
import { ITEMS, itemName } from "./content.js";
import { MAIL } from "./mail.js";

export const LOST = { from: "Lost Property", waiting: 20 };
export function sendOn(world, l, now) {
  const p = world.players.get(l.ownerId),
    worth = l.items.filter((i) => ["Rare", "Epic"].includes(ITEMS[i.template]?.rarity));
  if (!p || !worth.length) return;
  p.mail ??= [];
  const sent = [];
  for (const item of worth) {
    // Never so many that friends' letters can't get in.
    if (p.mail.length >= MAIL.maxLetters || p.mail.filter((m) => m.lost && m.item).length >= LOST.waiting) break;
    p.mail.push({ id: randomUUID(), from: LOST.from, lost: true, subject: itemName(item), body: "Found where you left it. We don’t ask. — Wayfarer’s Camp, Lost Property", coins: 0, item, sentAt: now, read: false });
    sent.push(itemName(item));
  }
  if (sent.length && now - p.seen < 15000) world.system(p, `You left ${sent.join(" and ")} behind. It’s waiting in your mailbox at any provisioner.`, now);
}

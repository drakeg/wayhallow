// Practice posts (HW-262). They take any blow and give nothing back: no threat, no experience, no loot.
// The fight meter reads out what you did once you stop.
import { PRACTICE } from "../public/practice.js";
import { FIGHT_GAP, showFight } from "./fight.js";
import { count as tally } from "./achievements.js";

// Inside the camp, where nothing will come and join in.
export const POSTS = [{ x: 8.3, z: 18.2 }, { x: 8.3, z: 23.9 }, { x: -8.3, z: 23.6 }];
export const createPosts = () =>
  POSTS.map(({ x, z }, i) => ({
    id: `post-${i}`, kind: PRACTICE, name: "Practice post", practice: true, zoneId: "stillwood", level: 1,
    x, z, homeX: x, homeZ: z, hp: 1000, maxHp: 1000, respawnAt: Infinity, lastAttack: 0, dots: [], stunnedUntil: 0, contributors: new Set(), threat: new Map(),
  }));
// Once a second: a few quiet seconds after the last blow, how it went.
export function settlePractice(world, p, now) {
  if (!p.practising || (p.fight && now - p.fight.last <= FIGHT_GAP)) return;
  p.practising = false;
  tally(p, "practice");
  showFight(world, p, now);
}

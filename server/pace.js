// Keeping pace (HW-300): fight at a lower-level friend's strength, so that playing together is worth it
// for both of you. What you've learned stays; what you hit for, and can take, comes down to theirs.
import { stats } from "./content.js";
import { count as tally } from "./achievements.js";

// The level you're fighting at.
export const fightLevel = (p) => p.pace?.level ?? p.level;
// Changing step keeps the same share of your health.
function step(p, pace) {
  const share = p.hp / stats(p).maxHp;
  p.pace = pace;
  p.hp = Math.min(stats(p).maxHp, p.hp > 0 ? Math.max(1, Math.round(share * stats(p).maxHp)) : 0);
}
const online = (q, now) => now - q.seen < 15000;
export function paceAct(world, p, a, now, fail) {
  const want = typeof a.name === "string" ? a.name.trim().toLowerCase() : "";
  fail((p.combatUntil ?? 0) > now, "Finish the fight you’re in first.");
  if (!want) {
    fail(!p.pace, "Say who to keep pace with: /pace name.");
    const { name } = p.pace;
    step(p, null);
    return { message: `You’re back to your own strength, and no longer keeping pace with ${name}.` };
  }
  const q = world.parties.members(p).find((q) => q !== p && q.name.toLowerCase() === want);
  fail(!q || !online(q, now), "Nobody by that name in your group is online.");
  fail(q.level >= p.level, `${q.name} isn’t a lower level than you.`);
  step(p, { with: q.id, name: q.name, level: q.level });
  world.system(q, `${p.name} is keeping pace with you, at level ${q.level}.`, now);
  return { message: `Keeping pace with ${q.name}: you fight at level ${q.level}, and earn as you would there. /pace again to stop.` };
}
// Once a second: they've levelled, or gone. Nothing changes in the middle of a fight.
export function mindPace(world, p, now) {
  if (!p.pace || p.dead || (p.combatUntil ?? 0) > now) return;
  const q = world.parties.members(p).find((q) => q.id === p.pace.with);
  if (!q || !online(q, now) || q.level >= p.level) {
    const { name } = p.pace;
    step(p, null);
    world.system(p, `You’re no longer keeping pace with ${name}.`, now);
  } else if (q.level !== p.pace.level) {
    step(p, { ...p.pace, level: q.level });
    world.system(p, `${q.name} is level ${q.level} now, and you keep pace.`, now);
  }
}
// Experience counts from the lower level only while your friend is there to earn it too.
export const pacing = (p, eligible) => !!p.pace && [...eligible].some((q) => q.id === p.pace.with);
export const notePaced = (p) => tally(p, "paced");

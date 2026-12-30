// The fight meter (HW-256): what you did in the fight you're in, or the last one. `/fight` shows it for
// your whole group. Kept in memory only.
export const FIGHT_GAP = 8000;
// A quiet spell between blows starts the count again.
function open(p, now) {
  const f = p.fight;
  if (!f || now - f.last > FIGHT_GAP) return (p.fight = { start: now, last: now, damage: 0, healing: 0, taken: 0, best: 0 });
  f.last = now;
  return f;
}
export function noteDealt(p, amount, now) {
  const f = open(p, now);
  f.damage += amount;
  f.best = Math.max(f.best, amount);
}
export const noteTaken = (p, amount, now) => (open(p, now).taken += amount);
// Healing only counts in a fight, not over lunch: yours, or that of whoever you're healing (HW-270).
export function noteHealed(p, amount, now, theirs = false) {
  if (theirs || (p.fight && now - p.fight.last <= FIGHT_GAP)) open(p, now).healing += amount;
}
const whole = (n) => Math.round(n).toLocaleString("en-US");
export function showFight(world, p, now) {
  const mine = p.fight,
    // Group members whose fight overlaps yours.
    all = world.parties.members(p).filter((q) => q.fight && mine && q.fight.start <= mine.last + FIGHT_GAP && q.fight.last >= mine.start - FIGHT_GAP).sort((a, b) => b.fight.damage - a.fight.damage);
  if (!mine) {
    world.system(p, "You haven’t been in a fight yet.", now);
    return { fight: [] };
  }
  const start = Math.min(...all.map((q) => q.fight.start)),
    last = Math.max(...all.map((q) => q.fight.last)),
    seconds = Math.max(1, (last - start) / 1000),
    total = all.reduce((n, q) => n + q.fight.damage, 0);
  world.system(p, `${now - last > FIGHT_GAP ? "Your last fight" : "This fight"}, ${Math.round(seconds)} seconds:`, now);
  const rows = all.map((q) => {
    const { damage, healing, taken, best } = q.fight;
    return { name: q.name, damage, healing, taken, best, perSecond: damage / seconds, share: total ? damage / total : 0 };
  });
  for (const r of rows)
    world.system(p, `${r.name}: ${whole(r.damage)} damage (${whole(r.perSecond)} a second${rows.length > 1 ? `, ${Math.round(r.share * 100)}%` : ""}) · hardest blow ${whole(r.best)} · healed ${whole(r.healing)} · took ${whole(r.taken)}`, now);
  return { fight: rows };
}

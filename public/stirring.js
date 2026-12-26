// The stirring lands (HW-215): each day the land stirs in two zones, one near and one far. Creatures
// out in the open there give half again as much experience and gold. The same for everyone in a world.
export const STIRRING = { bonus: 1.5 };
const NEAR = ["downs", "marsh", "frost", "crags"],
  FAR = ["ember", "gloam", "dunes", "reach", "moor", "shard"];
// Days since 1970 by the host computer's calendar, for anything that changes at its midnight.
export const dayNumber = (now) => {
  const d = new Date(now);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) || 0;
};
// `demo` keeps it to the free edition's zones. Days turn over at midnight on the host computer.
export function stirringZones(now, demo = null) {
  const day = dayNumber(now),
    pick = (list, n) => list[((n % list.length) + list.length) % list.length];
  if (demo) return [pick(demo.zones, day)];
  // The far list slips by one every twelve days, so every pairing comes round.
  return [pick(NEAR, day), pick(FAR, day + Math.floor(day / 12))];
}

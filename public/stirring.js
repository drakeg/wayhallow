// The stirring lands (HW-215): each day the land stirs in two zones, one near and one far. Creatures
// out in the open there give half again as much experience and gold. The same for everyone in a world.
export const STIRRING = { bonus: 1.5 };
const NEAR = ["downs", "marsh", "frost", "crags"],
  FAR = ["ember", "gloam", "dunes", "reach", "moor", "shard"];
// `demo` keeps it to the free edition's zones. Days turn over at midnight on the host computer.
export function stirringZones(now, demo = null) {
  const d = new Date(now),
    day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const pick = (list, n) => list[((n % list.length) + list.length) % list.length];
  if (demo) return [pick(demo.zones, day)];
  // The far list slips by one every twelve days, so every pairing comes round.
  return [pick(NEAR, day), pick(FAR, day + Math.floor(day / 12))];
}

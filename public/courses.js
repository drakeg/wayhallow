// Running courses (HW-301): a loop of flags in every zone. Shared names and rules; the server knows
// where they stand and keeps the time.
export const COURSE = { reach: 5, gates: 7, time: { gold: 1.1, silver: 1.25, bronze: 1.6 } };
export const COURSE_NAMES = {
  stillwood: "The Peddler’s Loop",
  downs: "The Harvest Mile",
  marsh: "The Dry-Foot Dash",
  frost: "The Cold Round",
  crags: "The Goat’s Errand",
  ember: "The Hot Foot",
  gloam: "The Don’t-Look-Back",
  dunes: "The Shadeless Mile",
  reach: "The Long Orbit",
  moor: "The Lantern Run",
  shard: "The Cutting Edge",
};
export const MEDALS = ["", "bronze", "silver", "gold"];
// 0 to 3, for a time against what the distance would take without a step wasted.
export const medalFor = (ms, par) => (ms <= par * COURSE.time.gold ? 3 : ms <= par * COURSE.time.silver ? 2 : ms <= par * COURSE.time.bronze ? 1 : 0);
// "1:07.4"
export const clockText = (ms) => {
  const tenths = Math.max(0, Math.floor(ms / 100));
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`;
};

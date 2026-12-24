// Wayside shrines (HW-222): one in every zone, away from the roads. Shared names and rules; the
// server knows where they stand and tells the client once you're close or have found them.
export const SHRINE_REACH = 5;
export const BLESSING = { time: 30 * 60000, bonus: 0.1 };
export const SHRINE_NAMES = {
  stillwood: "Shrine of the First Root",
  downs: "Shrine of the Full Sheaf",
  marsh: "Shrine of Still Water",
  frost: "Shrine of the Long Night",
  crags: "Shrine of the High Wind",
  ember: "Shrine of Banked Coals",
  gloam: "Shrine of the Last Lantern",
  dunes: "Shrine of the Hidden Well",
  reach: "Shrine of the Fallen Star",
  moor: "Shrine of Quiet Names",
  shard: "Shrine of the Clear Facet",
};

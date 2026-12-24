// Companions (HW-220): one small creature for each zone. They follow you about, and that's all they
// do. Shared by the server (who has which) and the client (which draws them).
// `model`, `size` and `tint` are for the client; `whistle` is the item that teaches you to call it.
const LIST = [
  ["stillwood", "piglet", "Bramble piglet", "boar", 0.42, "#c0623a"],
  ["downs", "barley-pup", "Barley pup", "q-hound", 0.6, "#d8b05e"],
  ["marsh", "reed-newt", "Reed newt", "lizard", 0.5, "#6f9a5a"],
  ["frost", "snow-cub", "Snow cub", "q-wolf", 0.6, "#f4f8fc"],
  ["crags", "crag-kitten", "Crag kitten", "q-cat", 0.62, "#8a857c"],
  ["ember", "cinder-cub", "Cinder cub", "bear", 0.38, "#a34222"],
  ["gloam", "dusk-pup", "Dusk pup", "q-wolf", 0.55, "#5a4e80"],
  ["dunes", "sand-skink", "Sand skink", "lizard", 0.55, "#e0b060"],
  ["reach", "star-kitten", "Star kitten", "q-cat", 0.6, "#d4caff"],
  ["moor", "peat-cub", "Peat cub", "bear", 0.38, "#56603e"],
  ["shard", "rose-newt", "Rose newt", "lizard", 0.55, "#f0a4b8"],
];
export const COMPANIONS = LIST.map(([zone, id, name, model, size, tint]) => ({ id, zone, name, model, size, tint, whistle: `whistle-${id}` }));
export const COMPANION = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));
export const companionOf = (zone) => COMPANIONS.find((c) => c.zone === zone);

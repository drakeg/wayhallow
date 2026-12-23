// Fishing (HW-200): which waters can be fished, what lives in them, and the skill each asks for.
// Shared by the server (which decides every catch) and the client (map labels and the F key).
// Lava pools are left out: nothing lives there.
import { LAKES } from "./terrain.js";
export const CAST_REACH = 5;
const LIFE = {
  "Stillwater Pond": ["perch", 1],
  "Miller’s Pond": ["carp", 1],
  "Blackwater Pools": ["eel", 10],
  Glassmere: ["char", 20],
  "Greyspire Tarn": ["trout", 30],
  Murkmere: ["pike", 45],
  "The Oasis of Sunmere": ["goldscale", 55],
  "Starglass Tarn": ["starfin", 65],
  "Greywater Mere": ["ghostfish", 75],
};
export const WATERS = [{ name: "Stillwater Pond", x: -16, z: -12, r: 8 }, ...LAKES]
  .filter((l) => LIFE[l.name])
  .map(({ name, x, z, r }, i) => ({ id: `water-${i}`, name, x, z, r, fish: LIFE[name][0], skill: LIFE[name][1] }));
export const FISH = [...new Set(WATERS.map((w) => w.fish))];
// The water within a cast of this spot, or null.
export const waterAt = (x, z) => WATERS.find((w) => Math.hypot(x - w.x, z - w.z) <= w.r + CAST_REACH) ?? null;

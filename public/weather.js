// Weather (HW-251): each zone has its own, changing every twelve minutes, the same for everybody. Shared
// by the server (which applies what it does) and the client (which draws it).
import { ZONES } from "./terrain.js";

export const SPELL = 12 * 60000;
// `thick` weather hides you: creatures notice you from less far off. `bite` is how long fish take.
export const WEATHER = {
  clear: { name: "Clear skies", icon: "", text: "nothing in the way of the view" },
  rain: { name: "Rain", icon: "☂", text: "fish bite a third sooner", bite: 0.67 },
  snow: { name: "Snowfall", icon: "❄", text: "creatures notice you from less far off", thick: true },
  fog: { name: "Fog", icon: "≋", text: "creatures notice you from less far off", thick: true },
  ash: { name: "Ashfall", icon: "≋", text: "creatures notice you from less far off", thick: true },
  sand: { name: "Sandstorm", icon: "≋", text: "creatures notice you from less far off", thick: true },
  stars: { name: "Falling stars", icon: "✧", text: "ore is twice as likely to hold a gem", gems: 2 },
};
export const THICK_NOTICE = 0.8;
// How often each zone has what, out of a hundred. The rest of the time it's clear.
export const CLIMATE = {
  stillwood: { rain: 22, fog: 12 },
  downs: { rain: 28 },
  marsh: { rain: 26, fog: 24 },
  frost: { snow: 45 },
  crags: { rain: 14, snow: 18, fog: 8 },
  ember: { ash: 40 },
  gloam: { rain: 18, fog: 28 },
  dunes: { sand: 30 },
  reach: { stars: 30 },
  moor: { rain: 22, fog: 30 },
  shard: { stars: 20, rain: 10 },
};
const ORDER = Object.keys(ZONES);
// Scrambles a zone and a spell number into 0–99.
function dice(a, b) {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) % 100;
}
// What a zone has now, and until when. Zones change a minute apart, not all at once.
export function weatherAt(zone, now) {
  const i = Math.max(0, ORDER.indexOf(zone)),
    shift = i * 65000,
    n = Math.floor((now + shift) / SPELL);
  let roll = dice(i, n),
    id = "clear";
  for (const [kind, chance] of Object.entries(CLIMATE[zone] ?? {})) {
    if (roll < chance) {
      id = kind;
      break;
    }
    roll -= chance;
  }
  return { id, until: (n + 1) * SPELL - shift };
}

// Map notes (HW-303): your own words on your own map. Nobody else sees them.
import { randomUUID } from "node:crypto";
import { WORLD_LIMIT } from "../public/world-config.js";

export const NOTES = { most: 30, text: 40 };
export function noteAct(p, a, fail) {
  p.notes ??= [];
  if (a.op === "remove") {
    const at = p.notes.findIndex((n) => n.id === a.id);
    fail(at < 0, "That note isn’t on your map.");
    const [gone] = p.notes.splice(at, 1);
    return { message: `Rubbed out “${gone.text}”.` };
  }
  const text = typeof a.text === "string" ? a.text.trim() : "",
    here = a.x === undefined && a.z === undefined,
    x = here ? p.x : a.x,
    z = here ? p.z : a.z;
  fail(!text || text.length > NOTES.text || /[\x00-\x1f\x7f]/.test(text), `Write a note of up to ${NOTES.text} characters.`);
  fail(here && p.instance, "There’s no marking the map from down here.");
  fail(!Number.isFinite(x) || !Number.isFinite(z) || Math.max(Math.abs(x), Math.abs(z)) > WORLD_LIMIT, "That’s off the edge of the map.");
  fail(p.notes.length >= NOTES.most, `Your map has room for ${NOTES.most} notes. Rub one out first.`);
  p.notes.push({ id: randomUUID().slice(0, 8), x: Math.round(x), z: Math.round(z), text });
  return { message: `Noted on your map: “${text}”.` };
}

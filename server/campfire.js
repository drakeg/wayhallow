// Campfires (HW-252). Anybody may sit at anybody's: out of combat you mend faster, rest builds up as it
// does in town, and a meal eaten beside one keeps you well fed for twice as long. Not saved.
import { inSanctuary } from "../public/world-config.js";
import { insideHouse, lakeAt } from "../public/terrain.js";
import { CAMPFIRE } from "../public/campfire.js";
import { count as tally } from "./achievements.js";

const near = (p, f, r) => Math.hypot(p.x - f.x, p.z - f.z) <= r;
export const byFire = (world, p, now) => !p.instance && world.fires.some((f) => f.until > now && near(p, f, CAMPFIRE.reach));
export function lightFire(world, p, now, fail) {
  fail(p.instance, "There’s no air for a fire down here.");
  fail(p.travel, "You’re riding with the caravan.");
  fail((p.combatUntil ?? 0) > now, "You can’t light a fire while in combat.");
  fail(p.casting, "Finish casting first.");
  fail(inSanctuary(p), "There are hearths enough here. Light one out in the open.");
  // A pace in front, or wherever the ground allows.
  const at = [[0, 1.6], [1.6, 0], [-1.6, 0], [0, -1.6]].map(([dx, dz]) => ({ x: p.x + dx, z: p.z + dz })).find((o) => !lakeAt(o.x, o.z, 0.5) && !insideHouse(o.x, o.z));
  fail(!at, "There’s nowhere dry to light it.");
  fail(world.fires.some((f) => f.until > now && near(at, f, CAMPFIRE.apart)), "There’s a fire here already. Sit down!");
  const wait = (p.fireAt ?? -Infinity) + CAMPFIRE.wait - now;
  fail(wait > 0, `You need more kindling (${Math.ceil(wait / 1000)} seconds).`);
  world.dismount(p);
  world.breakRecall(p, now);
  p.fireAt = now;
  // One each: lighting another puts out the last.
  world.fires = world.fires.filter((f) => f.owner !== p.id && f.until > now);
  world.fires.push({ id: `fire-${p.id}-${now}`, owner: p.id, name: p.name, ...at, until: now + CAMPFIRE.time });
  tally(p, "fires");
  return { message: `You light a campfire. Rest beside it for as long as it burns: ${CAMPFIRE.time / 60000} minutes.` };
}

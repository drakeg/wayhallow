// /bosses (HW-305): what every boss does, and what to do about it. Read straight from the fights
// themselves, so it can't fall out of step with them.
import { DUNGEON_LIST } from "../public/dungeon-layout.js";
import { ABILITIES } from "./content.js";
import { BOSSES } from "./crypt.js";

const share = (at) => (at === 0.5 ? "half health" : `${Math.round(at * 100)}% health`);
const minutes = (ms) => {
  const m = ms / 60000;
  return Number.isInteger(m) ? `${m} minutes` : `${Math.floor(m)} and a half minutes`;
};
export function bossNotes(spec, stop) {
  return [
    ...spec.mechanics.map((m) => ({
      name: m.name,
      text:
        m.type === "circles"
          ? `${m.count > 1 ? `Up to ${m.count} rings open` : "A ring opens"} under your group. Step out before ${m.count > 1 ? "they burst" : "it bursts"}.`
          : m.type === "nova"
            ? `A burst all around it. Get more than ${Math.ceil(m.radius)} paces away.`
            : `A spell that hurts you and heals it. Break it with ${stop}.`,
    })),
    { name: "Calls for help", text: `At ${share(spec.adds.at)}: ${spec.adds.name} ×${spec.adds.count}.` },
    { name: "Loses its temper", text: `After ${minutes(spec.enrage.after)}, it hits much harder.` },
  ];
}
export function bossBook(world, p) {
  const stop = ABILITIES[p.classId].find((b) => b.interrupt)?.name ?? "an ability that interrupts",
    list = DUNGEON_LIST.filter((d) => !world.demo || world.demo.dungeons.includes(d.id));
  return {
    bosses: list.map((d) => ({
      place: d.name,
      raid: !!d.raid,
      level: d.bossLevel ?? d.levels[1],
      cleared: !!p.tally?.cleared?.[d.id],
      fights: d.raid ? d.bosses.map((b, i) => ({ name: b.name, notes: bossNotes(BOSSES[`${d.id}:${i}`], stop) })) : [{ name: d.boss.name, notes: bossNotes(BOSSES[d.id], stop) }],
    })),
  };
}

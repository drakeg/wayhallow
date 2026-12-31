// /today (HW-285): everything that comes round each day or week, and how much of it you've still to do.
import { ZONES } from "../public/world-config.js";
import { DUNGEON_LIST } from "../public/dungeon-layout.js";
import { STRAYS } from "../public/strays.js";
import { WATERS } from "../public/fishing.js";
import { QUESTS, questDay, questPeriod, questWeek } from "./content.js";
import { SHRINES } from "./shrines.js";
import { STONES } from "./trials.js";
import { PARCEL } from "./parcels.js";
import { WISP } from "./wisps.js";
import { DEEP } from "./crypt.js";
import { bountiesView } from "./bounties.js";
import { ordersView } from "./orders.js";
import { weighInView } from "./weighin.js";

export function todayList(world, p, now) {
  const day = questDay(now),
    open = (list) => list.filter((o) => !world.demo || world.demo.zones.includes(o.zone)),
    // Only where you'd be welcome: country no more than a level or two above you.
    ready = (list) => open(list).filter((o) => ZONES[o.zone].levels[0] <= p.level + 1),
    on = (o, n) => (o?.day === day ? n(o) : 0),
    lines = [],
    add = (name, have, goal, note = "") => goal > 0 && lines.push({ name, have: Math.min(have, goal), goal, done: have >= goal, note }),
    quests = (kind) => {
      const list = Object.values(QUESTS).filter((q) => q[kind] && (!world.demoQuests || world.demoQuests.has(q.id)) && !world.questLock(p, q));
      return [list.filter((q) => p.quests[q.id].status === "complete" && p.quests[q.id].day === questPeriod(q, now)).length, list.length];
    },
    zonesDone = (list, record) => list.filter((s) => record?.[s.zone] === day).length,
    dungeons = DUNGEON_LIST.filter((d) => !d.raid && d.levels[0] <= p.level + 1 && (!world.demo || world.demo.dungeons.includes(d.id))),
    bounties = bountiesView(p, now),
    orders = ordersView(world, p, now),
    beds = p.garden ?? [];
  add("Daily quests", ...quests("daily"));
  add("Bounties", bounties.filter((b) => b.progress >= b.required).length, 3, bounties.length ? "" : "Orla Finch at camp");
  if (p.level >= 5) add("Parcels", on(p.parcels, (o) => o.n), PARCEL.perDay, "any caravan master");
  add("Orders", orders.filter((o) => o.done).length, orders.length, "Hanne Birk at camp");
  add("Strays walked home", on(p.strays, (o) => ready(STRAYS).filter((s) => o.zones.includes(s.zone)).length), ready(STRAYS).length);
  add("Trial stones", zonesDone(ready(STONES), p.trials), ready(STONES).length);
  add("Shrines", zonesDone(ready(SHRINES), p.shrines), ready(SHRINES).length);
  add("First descent", p.firstDescent === day ? 1 : 0, dungeons.length ? 1 : 0, "your first dungeon of the day");
  add("Strongboxes", on(p.strongboxes, (o) => dungeons.filter((d) => o.ids.includes(d.id)).length), dungeons.length);
  add("Wisps", on(p.wisps, (o) => o.n), WISP.perDay, "after dark");
  if (beds.length) add("Garden beds ready", beds.filter((b) => b.readyAt <= now).length, beds.length);
  const daily = lines.length;
  add("Weekly quests", ...quests("weekly"));
  if (p.level >= DEEP.level) add("The deep descent’s omen", p.omenWeek === questWeek(now) ? 1 : 0, 1);
  const g = world.guilds.of(p),
    w = g && world.guilds.work(g, now);
  if (w) add("The guild’s work", w.finished ? w.goal : w.done, w.goal);
  if (p.professions.fishing && WATERS.length) {
    const { mine } = weighInView(world, p, now);
    lines.push({ name: "The weigh-in", have: mine?.place ?? 0, goal: 0, done: !!mine, note: mine ? `you’re ${mine.place} of ${mine.of}` : "land any fish to enter" });
  }
  return { daily: lines.slice(0, daily), weekly: lines.slice(daily) };
}
export function listToday(world, p, now) {
  const { daily, weekly } = todayList(world, p, now),
    say = (l) => world.system(p, `${l.done ? "✓" : "–"} ${l.name}${l.goal ? `: ${l.have} / ${l.goal}` : ""}${l.note && (!l.done || !l.goal) ? ` · ${l.note}` : ""}`, now);
  world.system(p, "Today:", now);
  daily.forEach(say);
  if (weekly.length) world.system(p, "This week:", now);
  weekly.forEach(say);
  return { today: daily, week: weekly };
}

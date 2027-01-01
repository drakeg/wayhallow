import { WORLD_LIMIT, inSanctuary, subzoneAt, zoneAt, ZONES, DEMO } from "../public/world-config.js";
import { MAX_LEVEL } from "../public/terrain.js";
import { GRAVEYARDS, insideHouse, lakeAt } from "../public/terrain.js";
import { RIDING, CARAVAN_SPEED, WAYSTONE, STOPS, stopById, homePoint, route, caravanFare } from "./travel.js";
import { createMonsters, monsterDelay, monsterPosition } from "./wilderness.js";
import {
  ITEMS,
  NPCS,
  QUESTS,
  stats,
  describeItem,
  itemName,
  initAdventure,
  CLASSES,
  ABILITIES,
  abilityFor,
  addExperience,
  refreshDailies,
  questDay,
  questPeriod,
  questWeek,
  noteSet,
  wornSet,
} from "./content.js";
import { commerce, slotsUsed, PRICES, RECIPES } from "./commerce.js";
import { COOK_RECIPES, WELL_FED } from "./cooking.js";
import { cast, bite, listRecords, reelIn } from "./fishing.js";
import { createHerbs, respawnHerbs, HERB_RESPAWN } from "./resources.js";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Parties } from "./party.js";
import { Guilds } from "./guild.js";
import { Crypts, walkableAt } from "./crypt.js";
import { DEEP, setDeep } from "./crypt.js";
import { CRYPT, DUNGEON_LIST, DUNGEONS, dungeonOf } from "../public/dungeon-layout.js";
import { DUNGEON_LOOT, SMITH_RECIPES } from "./content-world.js";
import { Grid, VIEW, AWAKE_RADIUS, contentKey } from "./interest.js";
import { Finder, FINDER } from "./finder.js";
import { Mail } from "./mail.js";
import { Trades } from "./trade.js";
import { award, chooseTitle, count as tally, markCleared } from "./achievements.js";
import { TITLES } from "../public/achievements.js";
import { WorldBoss, WORLD_BOSS } from "./worldboss.js";
import { REAGENTS, POUCH_LIMIT } from "../public/reagents.js";
import { TALENTS } from "../public/talents.js";
import { createNamed, namedDelay, LAIRS, NAMED_RULES } from "./named.js";
import { NAMED, namedDefeated } from "../public/named.js";
import { TROPHIES } from "./content-world.js";
import { TREASURE, dig, readMap, treasureInfo } from "./treasure.js";
import { vaultAct, vaultView } from "./vault.js";
import { temper, temperCost } from "./tempering.js";
import { STIRRING, stirringZones } from "../public/stirring.js";
import { COMPANION } from "../public/companions.js";
import { WHISTLE, blowWhistle, callCompanion, findWhistle } from "./companions.js";
import { blessed, listShrines, shrinesFound, shrinesNear, touchShrine } from "./shrines.js";
import { inBestiary, quarryBonus, rankFor, slain } from "../public/bestiary.js";
import { salvage, salvageYield } from "./salvage.js";
import { peddle, waresView } from "./peddler.js";
import { outfitAct, outfitsView } from "./outfits.js";
import { listPages, pagesNear, takePage } from "./journal.js";
import { bountiesView, bountyOffer, listBounties, noteBounty, takeBounties } from "./bounties.js";
import { Warbands } from "./warbands.js";
import { ledgerGold, zoneDone } from "../public/ledger.js";
import { GESTURES } from "../public/gestures.js";
import { findStray, followHome, listStrays, straysNear } from "./strays.js";
import { gemFor, setGem, strikeGem } from "./gems.js";
import { NIGHT, isNight } from "../public/sky.js";
import { OMEN_PURSE, omenAt } from "../public/omens.js";
import { THICK_NOTICE, WEATHER, weatherAt } from "../public/weather.js";
import { CAMPFIRE } from "../public/campfire.js";
import { Trials } from "./trials.js";
import { byFire, lightFire } from "./campfire.js";
import { gardenAct, gardenView } from "./garden.js";
import { sendOn } from "./lost.js";
import { noteDealt, noteHealed, noteTaken, showFight } from "./fight.js";
import { placeOf, priceFor } from "../public/standing.js";
import { listStanding, pastStanding, questStanding } from "./standing.js";
import { mindParcel, parcelAct, parcelTalk, parcelView } from "./parcels.js";
import { createPosts, settlePractice } from "./practice.js";
import { openStrongbox, strongboxes } from "./strongbox.js";
import { tickWisp, wispView } from "./wisps.js";
import { mindRaise, startRaise } from "./raise.js";
import { guildVaultAct, guildVaultView } from "./guild-vault.js";
import { fillOrder, listOrders, ordersView } from "./orders.js";
import { grizzle } from "./grizzled.js";
import { GRIZZLED } from "../public/grizzled.js";
import { mindCompanion } from "./bonds.js";
import { listWeighIn, settleWeighIn, weighInView } from "./weighin.js";
import { call, unstick } from "./calling.js";
import { todayList } from "./today.js";
import { marketAct, mindMarket } from "./market.js";
import { Tells } from "./tells.js";
import { spoils } from "./spoils.js";
import { courseAct, coursesKnown, coursesNear, mindRun, runView } from "./courses.js";
import { fightLevel, mindPace, notePaced, paceAct, pacing } from "./pace.js";
import { noteAct } from "./notes.js";
import { bossBook } from "./bosses.js";
import { RICH, richName } from "../public/rich.js";
// The first dungeon you finish each day pays extra (HW-227), if it's anywhere near your level.
export const DESCENT = { gold: 5, xp: 60, within: 5 };
// Rested experience (HW-193): a full pool is a level and a half of experience. It takes 24 hours in
// a town or at camp (online or not) to fill, and four times that logged out in the wilds.
export const RESTED = { levels: 1.5, fillTime: 24 * 3600 * 1000, wild: 0.25 };
const WHO_LIMIT = 40;
const IGNORE_LIMIT = 50;
const FRIEND_LIMIT = 50;
const INSPECT_RANGE = 18;
const SHARE_RANGE = 40;
const ASSIST_RANGE = 60;
// How far round you one stoop gathers up what you've won (HW-276).
export const SWEEP = 8;
const SHARE_TIME = 60000;
// What you can still do while you lie there waiting to be helped up (HW-309). All of it is talk.
const FALLEN_MAY = new Set(["chat", "leave", "release", "who", "roll", "ignore", "away", "played", "friend", "resets", "today", "spoils", "bosses", "fight", "standing", "weighin", "records", "times", "weather", "named", "show"]);
// How far off your poisons still count as yours to fight over (HW-289).
export const DOT_REACH = 60;
const AWAY_TAG = { afk: "<Away>", dnd: "<Busy>" };
// "2 days, 3 hours, 4 minutes, 5 seconds", leaving out the leading zeros (HW-175).
export function playedText(ms) {
  let s = Math.floor((ms ?? 0) / 1000);
  const parts = [["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]].map(([unit, size]) => {
    const n = Math.floor(s / size);
    s -= n * size;
    return [n, unit];
  });
  const first = parts.findIndex(([n]) => n > 0),
    shown = first < 0 ? [[0, "second"]] : parts.slice(first);
  return shown.map(([n, unit]) => `${n} ${unit}${n === 1 ? "" : "s"}`).join(", ");
}
// "Spring water ×3, Warden's blade": each kind once.
const listItems = (items) => {
  const counts = new Map();
  for (const i of items) counts.set(itemName(i), (counts.get(itemName(i)) ?? 0) + 1);
  return [...counts].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)).join(", ");
};
const talentResetCost = (p) => 5 * (p.level ?? 1);
import {
  MELEE_RANGE,
  LEASH_RANGE,
  COMBAT_LINGER,
  CRIT_CHANCE,
  CRIT_MULTIPLIER,
  MOB_SWING,
  MOB_REACH,
  mobStats,
  applyLevel,
  aggroRadius,
  killExperience,
  autoAttackDamage,
} from "./combat.js";
export const FACTIONS = ["dawnward", "mossbound"];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hash = (token) => createHash("sha256").update(token).digest("hex");
export class GameError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const reject = (condition, message, status) => {
  if (condition) throw new GameError(message, status);
};
const publicPlayer = (p) => ({
  id: p.id,
  name: p.name,
  faction: p.faction,
  x: p.x,
  z: p.z,
  hp: p.hp,
  coins: p.coins,
  kills: p.kills,
  stats: stats(p),
  appearance: Object.fromEntries(
    ["weapon", "chest", "charm"].map((slot) => [
      slot,
      p.inventory.find((i) => i.id === p.equipment[slot])?.template ?? null,
    ]),
  ),
  classId: p.classId,
  gender: p.gender ?? "male",
  level: p.level,
  dead: !!p.dead,
  sitting: !!p.eating,
  inCombat: (p.combatUntil ?? 0) > Date.now(),
  casting: p.casting ?? null,
  instance: p.instance ?? null,
  partyId: p.partyId ?? null,
  title: TITLES[p.title] ?? null,
});
const zoneOf = (o) => o?.instance ?? null;
export class World {
  constructor(saved = {}, { random = Math.random, combatRandom = random, charterSignatures, demo = false } = {}) {
    // The free edition keeps everyone in its zones, up to its level cap.
    this.demo = demo ? DEMO : null;
    this.levelCap = demo ? DEMO.maxLevel : MAX_LEVEL;
    // In the demo, only quests whose giver stands in the Stillwood are offered.
    const giverZone = (q) => {
      const n = NPCS.find((x) => x.id === q.npc);
      return n ? zoneAt(n.x, n.z) : null;
    };
    // A quest is in the free edition when its giver, and anyone it sends you to, are in its zones.
    const inFree = (q) => DEMO.zones.includes(giverZone(q)) && (!q.deliver || DEMO.zones.includes(giverZone({ npc: q.deliver.to })));
    this.demoQuests = demo ? new Set(Object.values(QUESTS).filter(inFree).map((q) => q.id)) : null;
    this.professionCap = demo ? DEMO.professionCap : 100;
    this.random = random;
    this.combatRandom = combatRandom;
    // Wisps have dice of their own, so they never disturb the world's.
    this.wispRandom = Math.random;
    // So do grizzled creatures and companions.
    this.grizzledRandom = Math.random;
    this.petRandom = Math.random;
    this.richRandom = Math.random;
    this.players = new Map();
    this.keys = new Map();
    this.sequence = 0;
    this.chatEpoch = randomUUID();
    for (const p of saved.players ?? []) {
      this.players.set(p.id, {
        ...initAdventure(p),
        input: { x: 0, z: 0 },
        inputAt: 0,
        seen: 0,
        lastChat: -Infinity,
        lastAttack: -Infinity,
        messages: [],
      });
      this.keys.set(p.keyHash, p.id);
      pastStanding(this.players.get(p.id));
    }
    this.npcs = NPCS;
    this.loot = saved.loot ?? [];
    this.events = [];
    this.eventSequence = 0;
    this.fishRecords = saved.fishRecords ?? {};
    this.weighIn = saved.weighIn ?? null;
    this.courseRecords = saved.courseRecords ?? {};
    this.market = saved.market ?? [];
    this.resources = createHerbs(this.random, saved.resources);
    this.enemies = [...createMonsters(this.random, saved.enemies), ...createNamed(saved.enemies), ...createPosts()];
    this.enemyGrid = new Grid(100).build(this.enemies);
    this.playerGrid = new Grid(100);
    // Content that never changes is sent once per client (and again only if it changes).
    this.shop = Object.entries(PRICES).filter(([, [buy]]) => buy !== null).map(([template, [buy, sell]]) => ({ ...ITEMS[template], template, buy, sell }));
    this.contentBase = contentKey({ shop: this.shop, recipes: RECIPES, smithing: SMITH_RECIPES, cooking: COOK_RECIPES, classes: CLASSES, quests: QUESTS, npcs: NPCS, abilities: ABILITIES });
    this.parties = new Parties(this);
    this.finder = new Finder(this);
    this.mail = new Mail(this);
    this.trades = new Trades(this);
    this.crypts = new Crypts(this);
    this.worldBoss = new WorldBoss(this, saved.worldBoss);
    this.warbands = new Warbands(this);
    this.tells = new Tells(this);
    this.trials = new Trials(this);
    this.fires = [];
    this.guilds = new Guilds(this, saved.guilds, {
      signatures: charterSignatures ?? (Number(process.env.WAYHALLOW_CHARTER_SIGNATURES ?? process.env.HEARTHWILD_CHARTER_SIGNATURES) || 2),
    });
  }
  // What other players see, including the guild name under their nameplate.
  pub(p) {
    return { ...publicPlayer(p), guild: this.guilds.nameOf(p), mounted: !!(p.mounted || p.travel), companion: p.companion ?? null, leading: p.leading?.zone ?? null, lantern: !!p.lantern };
  }
  // Riding ends the moment you fight, get hurt, die or go underground.
  dismount(p) {
    p.mounted = false;
  }
  // Fighting, by an ability or a plain swing, gets you up, off your mount and away from the water. A
  // plain swing used to miss all this, so you could fight from the saddle or a caravan (HW-249).
  takeUpArms(p, now) {
    reject(p.travel, "You can’t fight from a caravan.");
    p.eating = null;
    this.dismount(p);
    this.breakRecall(p, now);
  }
  isNight(now) {
    return isNight(now);
  }
  // What the sky is doing over a zone (HW-251).
  weather(zone, now) {
    return weatherAt(zone, now);
  }
  // /weather: here, and everywhere else that isn't clear.
  listWeather(p, now) {
    const here = p.instance ? null : zoneAt(p.x, p.z),
      zones = Object.keys(ZONES).filter((z) => !this.demo || this.demo.zones.includes(z)),
      minutes = (t) => Math.max(1, Math.ceil((t - now) / 60000));
    if (here) {
      const w = this.weather(here, now),
        next = this.weather(here, w.until + 1000);
      this.system(p, `${ZONES[here].name}: ${WEATHER[w.id].name.toLowerCase()} (${WEATHER[w.id].text}). In ${minutes(w.until)} min: ${next.id === w.id ? "more of the same" : WEATHER[next.id].name.toLowerCase()}.`, now);
    }
    const others = zones.filter((z) => z !== here && this.weather(z, now).id !== "clear");
    this.system(p, others.length ? `Elsewhere: ${others.map((z) => `${WEATHER[this.weather(z, now).id].name.toLowerCase()} in ${ZONES[z].name}`).join(", ")}.` : "Elsewhere, clear skies.", now);
    return { weather: Object.fromEntries(zones.map((z) => [z, this.weather(z, now).id])) };
  }
  // Setting off, by saddle, caravan or waystone, ends whatever you were casting: it used to go off anyway
  // (HW-259).
  stopCasting(p, now) {
    if (!p.casting) return;
    p.casting = null;
    this.event("interrupt", { to: p.id, x: p.x, z: p.z, zone: zoneOf(p) }, now);
  }
  // A waystone recall is broken by moving, fighting or taking a hit.
  breakRecall(p, now, why) {
    // Whatever breaks a recall also pulls a fishing line out of the water (HW-200).
    reelIn(this, p, now, why);
    if (!p.recall) return;
    p.recall = null;
    this.system(p, `Waystone interrupted${why ? ` (${why})` : ""}.`, now);
  }
  zoneName(p) {
    return p.instance ? `${(dungeonOf(p.instance) ?? CRYPT).name}${this.crypts.instances.get(p.instance)?.deep ? " · deep" : ""}` : subzoneAt(p.x, p.z);
  }
  rideSpeed(p) {
    return p.swift ? RIDING.swift.speed : RIDING.speed;
  }
  // /wave and the rest (HW-235): everyone of your faction close by sees it, and you act it out.
  gesture(p, a, now, fail) {
    const g = Object.hasOwn(GESTURES, a.id ?? "") ? GESTURES[a.id] : null;
    fail(!g, "Choose a gesture. /help lists them.");
    fail(now - (p.lastGesture ?? -Infinity) < 1500, "One thing at a time.", 429);
    const want = typeof a.name === "string" ? a.name.trim().toLowerCase() : "",
      near = [...this.players.values()].filter((q) => q.faction === p.faction && now - q.seen < 15000 && zoneOf(q) === zoneOf(p) && distance(q, p) <= 18),
      to = want ? near.find((q) => q !== p && q.name.toLowerCase() === want) : null;
    fail(want && !to, "Nobody by that name is close enough to notice.");
    p.lastGesture = now;
    this.back(p, now);
    for (const q of near) if (q === p || !this.ignores(q, p)) this.system(q, `${p.name} ${to ? g.at.replaceAll("%", to === q ? "you" : to.name) : g.alone}`, now);
    this.event("gesture", { from: p.id, clip: g.clip, x: p.x, z: p.z, zone: zoneOf(p) }, now);
    return { gesture: a.id };
  }
  // A zone with nothing left to do in it pays once (HW-236).
  settleLedger(p, now) {
    for (const zone of Object.keys(ZONES)) {
      if (p.ledger?.[zone] || !zoneDone(p, zone)) continue;
      (p.ledger ??= {})[zone] = true;
      const gold = ledgerGold(zone);
      p.coins += gold;
      tally(p, "ledger");
      this.system(p, `You’ve done all there is to do in ${ZONES[zone].name}: ${gold} gold.`, now);
    }
  }
  // Enemies that share the player's zone: the open world, or their dungeon copy.
  enemiesFor(p) {
    if (!p?.instance) return this.enemies;
    return this.crypts.instances.get(p.instance)?.enemies ?? [];
  }
  allEnemies() {
    return [this.enemies, ...[...this.crypts.instances.values()].map((i) => i.enemies)].flat();
  }
  maxHp(p) {
    return stats(p).maxHp;
  }
  // Talents: one choice of two at levels 10, 20, 30 and 35; forgetting them all costs gold.
  talent(p, a, now = Date.now()) {
    p.talents ??= {};
    if (a.op === "reset") {
      reject(!Object.keys(p.talents).length, "You haven’t chosen any talents yet.");
      const cost = talentResetCost(p);
      reject(p.coins < cost, `Forgetting your talents costs ${cost} gold.`);
      p.coins -= cost;
      p.talents = {};
      return { message: `Your talents are forgotten (${cost} gold). Choose again in your spellbook.` };
    }
    // Two sets of talents, and a quiet place to change your mind in (HW-302).
    if (a.op === "swap") {
      reject(p.level < 10, "Your first talent opens at level 10.");
      reject((p.combatUntil ?? 0) > now || p.casting, "Finish what you’re doing first.");
      reject(p.instance || !(inSanctuary(p) || byFire(this, p, now)), "Change talents in a town, at camp or beside a campfire.");
      [p.talents, p.talentsOther] = [p.talentsOther ?? {}, p.talents];
      p.talentSet = p.talentSet ? 0 : 1;
      p.hp = Math.min(p.hp, this.maxHp(p));
      const n = Object.keys(p.talents).length;
      return { message: `Your ${p.talentSet ? "second" : "first"} set of talents${n ? "" : ": nothing chosen yet. Choose in your spellbook"}.` };
    }
    const tier = Number(a.tier),
      options = TALENTS[p.classId]?.[tier];
    reject(!options, "Choose a talent tier: 10, 20, 30 or 35.");
    reject(p.level < tier, `That talent opens at level ${tier}.`);
    reject(p.talents[tier], "You’ve already chosen a talent at this level. Forget your talents to choose again.");
    const pick = options.find((x) => x.id === a.id);
    reject(!pick, "Choose one of the two talents for that level.");
    reject(p.casting, "Finish casting first.");
    p.talents[tier] = pick.id;
    p.hp = Math.min(p.hp, this.maxHp(p));
    return { message: `Talent learned: ${pick.name}. ${pick.text}` };
  }
  // ---------- Host tools (used by the Server Manager) ----------
  online(now = Date.now()) {
    return [...this.players.values()].filter((q) => now - q.seen < 15000);
  }
  // Ends a player's session: their next request returns them to the character list with a reason.
  kick(p, reason = "The host removed you from the world. You can come back in from your characters.") {
    this.removed ??= new Map();
    if (this.removed.size > 200) this.removed.clear();
    this.removed.set(p.keyHash, reason);
    this.keys.delete(p.keyHash);
    p.accessToken = null;
    p.keyHash = hash(randomBytes(32).toString("hex"));
    this.keys.set(p.keyHash, p.id);
    p.seen = -Infinity;
    p.input = { x: 0, z: 0 };
    p.casting = null;
    p.autoAttack = null;
  }
  announce(text, now = Date.now()) {
    const message = String(text ?? "").trim().slice(0, 300);
    reject(!message, "Write an announcement first.");
    for (const p of this.online(now)) this.system(p, `[Server] ${message}`, now);
    return message;
  }
  system(p, text, now = Date.now()) {
    p.messages.push({ id: ++this.sequence, from: "", channel: "system", text, time: now });
    if (p.messages.length > 80) p.messages.shift();
  }
  // /who: the adventurers of your faction online now (HW-167).
  who(p, now) {
    const list = [...this.players.values()]
      .filter((q) => q.faction === p.faction && now - q.seen < 15000)
      .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
    const shown = list.slice(0, WHO_LIMIT);
    this.system(p, `${list.length} ${list.length === 1 ? "adventurer" : "adventurers"} of your faction online:`, now);
    for (const q of shown) this.system(p, `${q.name}${q.away ? ` ${AWAY_TAG[q.away.kind]}` : ""} · level ${q.level} ${CLASSES[q.classId]?.name ?? ""} · ${this.zoneName(q)}`, now);
    if (list.length > shown.length) this.system(p, `…and ${list.length - shown.length} more.`, now);
    return { players: shown.map((q) => ({ name: q.name, level: q.level, classId: q.classId, zone: this.zoneName(q), ...(q.away && { away: q.away.kind }) })), total: list.length };
  }
  ignores(q, p) {
    return !!q.ignored?.includes(p.name.toLowerCase());
  }
  // /roll [max]: the server rolls, and your group (or those near you, alone) sees it (HW-166).
  rollDice(p, a, now, fail) {
    const max = a.max === undefined ? 100 : a.max;
    fail(!Number.isInteger(max) || max < 2 || max > 1000000, "Roll between 2 and 1,000,000.");
    fail(now - (p.lastRoll ?? -Infinity) < 1500, "Please wait a moment before rolling again.", 429);
    p.lastRoll = now;
    const result = 1 + Math.floor(this.random() * max),
      text = `${p.name} rolls ${result} (1–${max}).`,
      recipients = this.parties.of(p)
        ? this.parties.members(p).filter((q) => now - q.seen < 15000)
        : [...this.players.values()].filter((q) => q.faction === p.faction && now - q.seen < 15000 && zoneOf(q) === zoneOf(p) && distance(q, p) <= 18);
    for (const q of new Set([p, ...recipients])) if (q === p || !this.ignores(q, p)) this.system(q, text, now);
    return { result, max };
  }
  // /ignore and /unignore: hide someone's chat, whispers and rolls (HW-172).
  ignore(p, a, now, fail) {
    p.ignored ??= [];
    if (a.name === undefined || a.name === "") {
      this.system(p, p.ignored.length ? `Ignoring: ${p.ignored.map((n) => [...this.players.values()].find((q) => q.name.toLowerCase() === n)?.name ?? n).join(", ")}.` : "You aren’t ignoring anyone.", now);
      return { ignored: [...p.ignored] };
    }
    fail(typeof a.name !== "string" || a.name.length > 40, "Name an adventurer.");
    const name = a.name.trim().toLowerCase(),
      q = [...this.players.values()].find((x) => x.name.toLowerCase() === name);
    if (a.remove) {
      fail(!p.ignored.includes(name), "You aren’t ignoring that adventurer.");
      p.ignored = p.ignored.filter((n) => n !== name);
      this.system(p, `You stop ignoring ${q?.name ?? a.name.trim()}.`, now);
    } else {
      fail(!q, "No adventurer by that name.");
      fail(q === p, "You can’t ignore yourself.");
      fail(p.ignored.includes(name), `You’re already ignoring ${q.name}.`);
      fail(p.ignored.length >= IGNORE_LIMIT, `You can ignore up to ${IGNORE_LIMIT} adventurers.`);
      p.ignored.push(name);
      this.system(p, `You are now ignoring ${q.name}.`, now);
    }
    return { ignored: [...p.ignored] };
  }
  // /afk and /dnd: mark yourself away or busy, with an optional message (HW-173).
  setAway(p, a, now, fail) {
    fail(!["afk", "dnd"].includes(a.kind), "Choose afk or dnd.");
    const message = typeof a.message === "string" ? a.message.trim() : "";
    fail(message.length > 120 || /[\x00-\x1f\x7f]/.test(message), "Keep the message under 120 characters.");
    if (p.away?.kind === a.kind && !message) {
      p.away = null;
      this.system(p, a.kind === "afk" ? "You are no longer away." : "You are no longer busy.", now);
      return { away: null };
    }
    p.away = { kind: a.kind, message: message || (a.kind === "afk" ? "Away from keyboard" : "Do not disturb") };
    this.system(p, a.kind === "afk" ? `You are now away: ${p.away.message}.` : `You are now busy: ${p.away.message}.`, now);
    return { away: { ...p.away } };
  }
  // AFK ends when you move or speak; busy stays until you turn it off.
  back(p, now) {
    if (p.away?.kind !== "afk") return;
    p.away = null;
    this.system(p, "You are no longer away.", now);
  }
  // /played: time spent in the world, in total and at this level (HW-175).
  played(p, now) {
    this.system(p, `Total time played: ${playedText(p.played)}.`, now);
    this.system(p, `Time played this level: ${playedText(p.levelPlayed)}.`, now);
    return { played: p.played ?? 0, level: p.levelPlayed ?? 0 };
  }
  // /friend, /unfriend and /friends: a list of adventurers of your faction, with who's online (HW-185).
  friend(p, a, now, fail) {
    p.friends ??= [];
    const byName = (n) => [...this.players.values()].find((q) => q.name.toLowerCase() === n);
    if (a.name === undefined || a.name === "") {
      if (!p.friends.length) this.system(p, "Your friends list is empty. Add someone with /friend name.", now);
      const list = p.friends.map((n) => {
        const q = byName(n),
          online = !!q && now - q.seen < 15000;
        return { name: q?.name ?? n, online, ...(online && { level: q.level, classId: q.classId, zone: this.zoneName(q), ...(q.away && { away: q.away.kind }) }) };
      });
      if (list.length) this.system(p, `Friends (${list.filter((f) => f.online).length} of ${list.length} online):`, now);
      for (const f of [...list].sort((x, y) => y.online - x.online || x.name.localeCompare(y.name)))
        this.system(p, f.online ? `${f.name}${f.away ? ` ${AWAY_TAG[f.away]}` : ""} · level ${f.level} ${CLASSES[f.classId]?.name ?? ""} · ${f.zone}` : `${f.name} · offline`, now);
      return { friends: list };
    }
    fail(typeof a.name !== "string" || a.name.length > 40, "Name an adventurer.");
    const name = a.name.trim().toLowerCase(),
      q = byName(name);
    if (a.remove) {
      fail(!p.friends.includes(name), "That adventurer isn’t on your friends list.");
      p.friends = p.friends.filter((n) => n !== name);
      this.system(p, `${q?.name ?? a.name.trim()} is no longer on your friends list.`, now);
    } else {
      fail(!q, "No adventurer by that name.");
      fail(q === p, "You can’t add yourself.");
      fail(q.faction !== p.faction, "You can only add adventurers of your faction.");
      fail(p.friends.includes(name), `${q.name} is already on your friends list.`);
      fail(p.friends.length >= FRIEND_LIMIT, `You can have up to ${FRIEND_LIMIT} friends.`);
      p.friends.push(name);
      this.system(p, `${q.name} is now on your friends list.`, now);
    }
    return { friends: p.friends.map((n) => byName(n)?.name ?? n) };
  }
  // Friends hear when you come online, unless your guild already told them (HW-185).
  friendsOnline(p, now) {
    const g = this.guilds.of(p),
      me = p.name.toLowerCase();
    for (const q of this.players.values())
      if (q !== p && now - q.seen < 15000 && q.friends?.includes(me) && !(g && this.guilds.of(q) === g) && !this.ignores(q, p))
        this.system(q, `Your friend ${p.name} has come online.`, now);
  }
  // /show (HW-304): hold something up for people to see. The server writes the line, so what it says is true.
  show(token, p, a, now) {
    const item = p.inventory.find((i) => i.id === a.item),
      channel = a.channel ?? "nearby";
    reject(!item, "That item is not in your bag.");
    reject(!["nearby", "faction", "party", "guild"].includes(channel), "Show things nearby, or to your group, guild or faction.");
    const d = describeItem(item),
      gear = ["weapon", "chest", "charm"].includes(d.slot),
      bonus = [["damage", "damage"], ["armor", "armor"], ["maxHp", "health"]].filter(([k]) => d[k]).map(([k, n]) => `+${d[k]} ${n}`).join(", "),
      line = [`${d.rarity ? `${d.rarity} ` : ""}${gear ? d.slot : "supplies"}`, gear && `level ${d.level}`, gear && bonus].filter(Boolean).join(" · ");
    this.act(token, { type: "chat", channel, text: `${d.name} · ${line}` }, now);
    // Everybody was handed the same message, so marking this one marks them all.
    const m = p.messages.findLast((m) => m.from === p.name && m.time === now && m.channel === channel);
    m.item = { name: d.name, rarity: d.rarity ?? null };
    tally(p, "shown");
    return { message: `You hold up ${d.name}.` };
  }
  // /assist [name]: whatever someone in your group is fighting (HW-267). Without a name, your leader's.
  assist(p, a, now, fail) {
    const party = this.parties.of(p),
      others = this.parties.members(p).filter((q) => q !== p && now - q.seen < 15000),
      want = typeof a.name === "string" ? a.name.trim().toLowerCase() : "";
    fail(!party, "You aren’t in a group.");
    const q = want ? others.find((q) => q.name.toLowerCase() === want) : (others.find((q) => q.id === party.leader) ?? (others.length === 1 ? others[0] : null));
    fail(!q, want ? "Nobody by that name in your group is online." : "Say who to assist: /assist name.");
    const e = this.enemiesFor(p).find((e) => e.hp > 0 && [q.autoAttack, q.casting?.target, q.lastTarget].includes(e.id) && (q.autoAttack === e.id || q.casting?.target === e.id || (q.combatUntil ?? 0) > now));
    fail(!e || zoneOf(q) !== zoneOf(p) || distance(p, e) > ASSIST_RANGE, `${q.name} isn’t fighting anything near you.`);
    return { target: e.id, message: `Assisting ${q.name}: ${e.name}.` };
  }
  // /reset: when daily and weekly quests are next offered again, by the host computer's clock (HW-187).
  resets(p, now) {
    const day = new Date(now);
    day.setHours(24, 0, 0, 0);
    let week = day.getTime();
    while (questWeek(week) === questWeek(now)) week += 24 * 3600 * 1000;
    week = new Date(week).setHours(0, 0, 0, 0);
    const until = (t) => playedText(Math.max(60000, t - now) - (Math.max(60000, t - now) % 60000));
    this.system(p, `Daily quests reset in ${until(day.getTime())} (at midnight, host time).`, now);
    this.system(p, `Weekly quests reset in ${until(week)} (at midnight going into Monday).`, now);
    return { daily: day.getTime(), weekly: week };
  }
  // /inspect name: a nearby adventurer's level, class, title, guild and equipped gear (HW-188).
  inspect(p, a, now, fail) {
    fail(typeof a.name !== "string" || !a.name.trim() || a.name.length > 40, "Name an adventurer to inspect.");
    const q = [...this.players.values()].find((x) => x.name.toLowerCase() === a.name.trim().toLowerCase());
    fail(!q || now - q.seen >= 15000, "No adventurer by that name is online.");
    fail(q !== p && (zoneOf(q) !== zoneOf(p) || distance(q, p) > INSPECT_RANGE), `Get within ${INSPECT_RANGE} paces to inspect ${q.name}.`);
    const title = TITLES[q.title] ?? null,
      guild = this.guilds.nameOf(q),
      gear = ["weapon", "chest", "charm"].map((slot) => {
        const worn = q.inventory.find((i) => i.id === q.equipment?.[slot]),
          def = ITEMS[worn?.template];
        return { slot, name: def ? itemName(worn) : null, rarity: def?.rarity ?? null, level: def?.level ?? null };
      });
    this.system(p, `${q.name}${title ? ` ${title}` : ""} · level ${q.level} ${CLASSES[q.classId]?.name ?? ""}${guild ? ` · <${guild}>` : ""}`, now);
    for (const g of gear)
      this.system(p, `${g.slot[0].toUpperCase()}${g.slot.slice(1)}: ${g.name ? `${g.name}${g.rarity ? ` (${g.rarity}${g.level ? `, level ${g.level}` : ""})` : ""}` : "nothing"}`, now);
    return { name: q.name, level: q.level, classId: q.classId, title: q.title ?? null, guild, gear };
  }
  // Counts the time between requests from a connected player; gaps of 15 seconds or more are time away.
  clock(p, now) {
    const gap = now - p.seen;
    this.rest(p, now, gap >= 15000);
    if (gap > 0 && gap < 15000) {
      p.played = (p.played ?? 0) + gap;
      p.levelPlayed = (p.levelPlayed ?? 0) + gap;
    }
    p.seen = now;
  }
  // Rest builds up in towns, at camp and beside a campfire (HW-252), and more slowly while logged out elsewhere (HW-193).
  rest(p, now, away) {
    const since = now - (p.restAt ?? now),
      full = p.level * 100 * RESTED.levels,
      rate = !p.instance && (inSanctuary(p) || byFire(this, p, now)) ? 1 : away ? RESTED.wild : 0;
    p.restAt = now;
    if (p.level >= this.levelCap) p.rested = 0;
    else if (since > 0 && rate) p.rested = Math.min(full, (p.rested ?? 0) + (full * rate * since) / RESTED.fillTime);
  }
  // /named: the named creatures of each zone, and which ones you've brought down (HW-190).
  namedList(p, now) {
    const list = NAMED.map((n) => ({ name: n.name, level: n.level, zone: ZONES[n.zone].name, defeated: (p.tally?.[`named:${n.id}`] ?? 0) > 0 }));
    this.system(p, `Named creatures (${list.filter((n) => n.defeated).length} of ${list.length} defeated):`, now);
    for (const n of list) this.system(p, `${n.defeated ? "✓" : "–"} ${n.name} · level ${n.level} · ${n.zone}`, now);
    return { named: list };
  }
  // /stirring: today's two zones, where creatures are worth half again as much (HW-215).
  stirring(p, now) {
    this.system(p, this.stirringText(now), now);
    return { stirring: stirringZones(now, this.demo) };
  }
  stirringText(now) {
    return `The land stirs in ${stirringZones(now, this.demo).map((z) => ZONES[z].name).join(" and ")} today: creatures there give ${Math.round((STIRRING.bonus - 1) * 100)}% more experience and gold.`;
  }
  // Damage from encounter mechanics (Ashfall, Soul Drain) rather than melee swings.
  // A damage shield soaks up hits before health does.
  absorb(p, damage, now, source) {
    if (!p.shield || p.shield.until <= now || p.shield.amount <= 0) return damage;
    const soaked = Math.min(p.shield.amount, damage);
    p.shield.amount -= soaked;
    if (p.shield.amount <= 0) p.shield = null;
    this.event("absorb", { to: p.id, from: source?.id, amount: soaked, x: p.x, z: p.z, zone: zoneOf(p) }, now);
    return damage - soaked;
  }
  hurtPlayer(p, amount, now, source, name) {
    const damage = this.absorb(p, Math.max(1, Math.round(amount - stats(p).armor * 0.5)), now, source);
    p.hp -= damage;
    noteTaken(p, damage, now);
    this.dismount(p);
    this.breakRecall(p, now, "you were hit");
    p.eating = null;
    p.combatUntil = now + COMBAT_LINGER;
    this.event("hit", { from: source?.id, to: p.id, damage, spell: name, x: p.x, z: p.z, zone: zoneOf(p) }, now);
    if (p.hp <= 0) this.killPlayer(p, now);
  }
  leavePartyInstance(p, party, now) {
    if (p.instance && this.crypts.instances.get(p.instance)?.key.endsWith(`party:${party.id}`)) {
      this.crypts.leave(p);
      this.system(p, "You left the group and were returned to the dungeon entrance.", now);
    }
  }
  join(payload) {
    reject(
      !payload || typeof payload !== "object" || Array.isArray(payload),
      "Invalid character.",
    );
    let { name, faction, classId = "warrior", gender = "male" } = payload;
    reject(!["male", "female"].includes(gender), "Choose a body type.");
    reject(
      typeof classId !== "string" || !Object.hasOwn(CLASSES, classId),
      "Choose a character class.",
    );
    reject(
      typeof name !== "string" ||
        !/^[A-Za-z][A-Za-z0-9 -]{1,17}$/.test(name.trim()),
      "Use a name of 2–18 letters, numbers, spaces or hyphens.",
    );
    name = name.trim();
    reject(!FACTIONS.includes(faction), "Choose a faction.");
    reject(
      [...this.players.values()].some(
        (p) => p.name.toLowerCase() === name.toLowerCase(),
      ),
      "That character name is already in use. Choose another name.",
      409,
    );
    reject(
      this.players.size >= 100,
      "This prototype has reached its character limit.",
      409,
    );
    const token = randomBytes(32).toString("hex"),
      id = randomUUID();
    const p = {
      id,
      classId,
      gender,
      name,
      faction,
      x: faction === "dawnward" ? -2 : 2,
      z: 10,
      hp: 100,
      coins: 0,
      kills: 0,
      keyHash: hash(token),
      input: { x: 0, z: 0 },
      inputAt: 0,
      seen: Date.now(),
      lastChat: -Infinity,
      lastAttack: -Infinity,
      messages: [],
    };
    initAdventure(p);
    this.players.set(id, p);
    this.keys.set(p.keyHash, id);
    return { id, token };
  }
  accountToken(accountId, characterId) {
    const p = this.players.get(characterId);
    reject(
      !p || p.accountId !== accountId,
      "Choose a character belonging to your account.",
      403,
    );
    if (!p.accessToken) {
      p.accessToken = randomBytes(32).toString("hex");
      this.keys.delete(p.keyHash);
      p.keyHash = hash(p.accessToken);
      this.keys.set(p.keyHash, p.id);
    }
    return p.accessToken;
  }
  claimLegacy(accountId) {
    for (const p of this.players.values())
      if (!p.accountId) {
        p.accountId = accountId;
        this.keys.delete(p.keyHash);
        p.accessToken = null;
      }
  }
  authenticate(token) {
    reject(
      typeof token !== "string" || token.length !== 64,
      "Your return key is missing or invalid.",
      401,
    );
    const p = this.players.get(this.keys.get(hash(token)));
    // A player the host removed is told why (once), then sent back to their characters.
    const removed = !p && this.removed?.get(hash(token));
    if (removed) {
      this.removed.delete(hash(token));
      reject(true, removed, 401);
    }
    reject(!p, "Your return key is missing or invalid.", 401);
    return p;
  }
  state(token, after = 0, now = Date.now(), known = null, herbs = null) {
    const p = this.authenticate(token);
    const returning = now - p.seen >= 15000;
    this.clock(p, now);
    if (returning && p.away?.kind === "afk") p.away = null;
    refreshDailies(p, now);
    if (returning) this.guilds.cameOnline(p, now);
    if (returning) this.friendsOnline(p, now);
    if (returning) this.system(p, this.stirringText(now), now);
    if (p.instance && !this.crypts.instances.has(p.instance)) {
      // The dungeon copy reset while they were away.
      this.crypts.leave(p);
      this.system(p, "The dungeon has reset. You find yourself back at its entrance.", now);
    }
    for (const k of ["partyInvite", "guildInvite", "charterRequest", "questShare", "calling"]) if (p[k] && p[k].expiresAt <= now) p[k] = null;
    if (!p.instance && !p.dead) this.explore(p, now);
    const zone = zoneOf(p),
      content = `${this.contentBase}:${p.classId}`,
      fresh = known !== content,
      near = (list, r) => list.filter((o) => distance(p, o) < r);
    return {
      chatEpoch: this.chatEpoch,
      content,
      self: {
        ...this.pub(p),
        // `sell` is what a merchant pays; the shop list only covers what merchants stock (HW-197).
        inventory: p.inventory.map((i) => ({ ...describeItem(i), sell: PRICES[i.template]?.[1] ?? null, ...(p.professions.blacksmithing && { temperCost: temperCost(i), salvage: salvageYield(i) }) })),
        companions: p.companions ?? [],
        bonds: p.bonds ?? {},
        calling: p.calling ? { from: p.calling.from, dungeon: p.calling.dungeon } : null,
        set: wornSet(p),
        outfits: outfitsView(p),
        blessing: p.blessing ?? null,
        shrines: shrinesFound(p, now),
        stones: this.trials.known(p, now),
        trial: this.trials.mine(p),
        pages: p.pages ?? [],
        times: p.times ?? {},
        ledger: Object.keys(p.ledger ?? {}),
        bounties: bountiesView(p, now),
        standing: p.standing ?? {},
        parcel: parcelView(p),
        wisp: p.instance ? null : wispView(p),
        deep: !!p.deep,
        rideSpeed: this.rideSpeed(p),
        wares: waresView(this, p, now),
        rested: Math.floor(p.rested ?? 0),
        professions: p.professions,
        buyback: p.buyback.map(describeItem),
        potionReadyAt: p.potionReadyAt,
        fishing: p.fishing ?? null,
        wellFed: p.wellFed ? { ...p.wellFed, name: ITEMS[p.wellFed.template].name, ...ITEMS[p.wellFed.template].meal } : null,
        philtre: p.philtre ? { ...p.philtre, name: ITEMS[p.philtre.template].name, bonus: ITEMS[p.philtre.template].philtre } : null,
        treasure: p.treasure ?? null,
        vault: vaultView(this, p),
        guildVault: guildVaultView(this, p),
        questShare: p.questShare ? { quest: p.questShare.quest, from: p.questShare.from, name: QUESTS[p.questShare.quest].name } : null,
        // Once you've beaten a named creature, your map remembers where it lives (HW-207).
        lairs: namedDefeated(p).map((n) => ({ name: n.name, level: n.level, zone: n.zone, ...LAIRS[n.id] })),
        equipment: p.equipment,
        quests: Object.fromEntries(Object.entries(p.quests).filter(([id]) => !this.demoQuests || this.demoQuests.has(id)).map(([id, q]) => [id, this.questLock(p, QUESTS[id]) ? { ...q, locked: true } : q])),
        materials: p.materials,
        power: p.power,
        xp: p.xp,
        xpNeeded: p.level * 100,
        cooldowns: p.cooldowns,
        globalReadyAt: p.globalReadyAt ?? 0,
        gcd: CLASSES[p.classId].gcd,
        casting: p.casting ?? null,
        autoAttack: p.autoAttack ?? null,
        swingReadyAt: p.swingReadyAt ?? 0,
        swingSpeed: CLASSES[p.classId].swing,
        combatUntil: p.combatUntil ?? 0,
        inCombat: (p.combatUntil ?? 0) > now,
        dead: !!p.dead,
        eating: p.eating ?? null,
        subzone: p.instance ? this.zoneName(p) : subzoneAt(p.x, p.z),
        zone: p.instance ? (dungeonOf(p.instance) ?? CRYPT).name : ZONES[zoneAt(p.x, p.z)].name,
        sanctuary: !p.instance && inSanctuary(p),
        instance: p.instance ?? null,
        party: this.parties.view(p, now),
        partyInvite: p.partyInvite ? { from: p.partyInvite.from } : null,
        shield: p.shield && p.shield.until > now ? { amount: p.shield.amount, until: p.shield.until } : null,
        riding: !!p.riding,
        mounted: !!p.mounted,
        home: p.home ?? "camp",
        homeName: stopById(p.home ?? "camp").name,
        finder: this.finder.view(p, now),
        talents: p.talents ?? {},
        talentSet: p.talentSet ?? 0,
        pace: p.pace ? { name: p.pace.name, level: p.pace.level } : null,
        courses: coursesKnown(p, now),
        run: runView(p),
        notes: p.notes ?? [],
        achievements: p.achievements ?? {},
        titleId: p.title ?? null,
        tally: p.tally ?? {},
        explored: p.explored ?? [],
        talentResetCost: talentResetCost(p),
        mail: this.mail.view(p),
        trade: this.trades.view(p, now),
        waystoneReadyAt: p.waystoneReadyAt ?? 0,
        recall: p.recall,
        travel: p.travel ? { to: p.travel.to, name: p.travel.name, startedAt: p.travel.startedAt, eta: p.travel.eta } : null,
        guildInfo: this.guilds.view(p, now),
        guildInvite: p.guildInvite ? { from: p.guildInvite.from, name: p.guildInvite.name } : null,
        charter: this.guilds.charterView(p),
        charterRequest: p.charterRequest ? { from: p.charterRequest.fromName, name: p.charterRequest.name } : null,
      },
      ...(fresh && { shop: this.shop, recipes: RECIPES, smithing: SMITH_RECIPES, cooking: COOK_RECIPES, classes: CLASSES, abilities: ABILITIES[p.classId], questDefinitions: QUESTS, npcs: this.npcs }),
      portals: p.instance
        ? [(({ origin, exit, id }) => ({ id: `${id}-exit`, type: "exit", name: "Exit", x: origin.x + exit.x, z: origin.z + exit.z }))(dungeonOf(p.instance) ?? CRYPT)]
        : DUNGEON_LIST.map((d) => ({ id: `${d.id}-door`, type: "enter", name: d.name, x: d.door.x, z: d.door.z })),
      demo: this.demo,
      stirring: stirringZones(now, this.demo),
      shrines: shrinesNear(this, p, VIEW.resources),
      pages: pagesNear(this, p, VIEW.resources),
      strongboxes: strongboxes(this, p, VIEW.resources, now),
      strays: straysNear(this, p, VIEW.resources, now),
      trials: this.trials.near(p, VIEW.resources),
      courses: coursesNear(this, p, VIEW.resources),
      fires: p.instance ? [] : near(this.fires, VIEW.loot).filter((f) => f.until > now).map(({ owner, ...f }) => f),
      weather: p.instance ? null : this.weather(zoneAt(p.x, p.z), now),
      night: this.isNight(now),
      omen: omenAt(now),
      warband: this.warbands.where(),
      telegraphs: p.instance ? (this.crypts.instances.get(p.instance)?.telegraphs ?? []).map(({ boss, ...t }) => t) : [...this.worldBoss.near(p), ...this.tells.near(p)],
      worldBoss: this.worldBoss.where(),
      // The herb finder: every patch ready to pick in the zone the map shows (or the whole world).
      ...(herbs && { herbMap: this.resources.filter((r) => !r.depleted && (herbs === "world" || r.zone === herbs)).map((r) => [Math.round(r.x), Math.round(r.z), r.kind]) }),
      resources: (p.instance ? [] : near(this.resources, VIEW.resources)).map((r) => ({
        ...r,
        available: !r.depleted,
      })),
      loot: this.loot
        .filter((l) => l.ownerId === p.id && l.expiresAt > now && (l.zone ?? null) === zone && distance(l, p) < VIEW.loot)
        .map(({ ownerId, ...l }) => ({
          ...l,
          items: l.items.map(describeItem),
        })),
      events: this.events.filter(
        (e) => now - e.time < 2500 && (e.zone ?? null) === zone && distance(e, p) < 60,
      ),
      players: [...this.players.values()]
        .filter((q) => now - q.seen < 15000 && zoneOf(q) === zone && distance(p, q) < VIEW.players)
        .map((q) => this.pub(q)),
      enemies: (p.instance ? near(this.enemiesFor(p), VIEW.enemies) : this.enemyGrid.near(p.x, p.z, VIEW.enemies))
        .map(({ contributors, homeX, homeZ, lastAttack, threat, dots, stunnedUntil, waypoint, stompAt, ...e }) => ({
          ...e,
          engaged: threat?.has(p.id) ?? false,
          stunned: (stunnedUntil ?? 0) > now,
          afflicted: dots?.some((d) => d.from === p.id) ?? false,
        })),
      messages: p.messages.filter((m) => m.id > after),
      serverTime: now,
    };
  }
  act(token, a, now = Date.now()) {
    const p = this.authenticate(token);
    reject(!a || typeof a !== "object" || Array.isArray(a), "Invalid action.");
    this.clock(p, now);
    refreshDailies(p, now);
    reject(
      p.dead && !FALLEN_MAY.has(a.type),
      "You are dead. Release your spirit to return to the nearest graveyard.",
      409,
    );
    if (a.type === "consume") {
      const map = p.inventory.find((i) => i.id === a.item && i.template === TREASURE.map);
      if (map) return readMap(this, p, map, reject);
      const whistle = p.inventory.find((i) => i.id === a.item && ITEMS[i.template]?.companion);
      if (whistle) return blowWhistle(p, whistle, ITEMS[whistle.template].companion, reject);
    }
    const trade = a.type === "vault" ? vaultAct(this, p, a, reject) : a.type === "guild-vault" ? guildVaultAct(this, p, a, now, reject) : a.type === "market" ? marketAct(this, p, a, now, reject) : commerce(p, a, this.npcs, now, this.professionCap);
    if (trade) {
      // Nobody eats in the saddle (HW-239).
      if (a.type === "consume" && p.eating) this.dismount(p);
      if (["active", "ready"].includes(p.quests.starleaf.status)) {
        p.quests.starleaf.progress = Math.min(4, p.materials.starleaf);
        p.quests.starleaf.status =
          p.materials.starleaf >= 4 ? "ready" : "active";
      }
      return trade;
    }
    if (a.type === "leave") {
      p.seen = -Infinity;
      p.input = { x: 0, z: 0 };
      p.casting = null;
      p.autoAttack = null;
      p.fishing = null;
      return { message: "Left the world." };
    }
    if (a.type === "party") return this.parties.act(p, a, now, reject);
    if (a.type === "finder" && this.demo && a.op === "queue")
      reject((a.dungeons ?? []).some((id) => !DEMO.dungeons.includes(id)), "The free edition includes the Hollow Crypt and the Barrow of Harrow Hill.");
    if (a.type === "finder") return this.finder.act(p, a, now, reject);
    if (a.type === "talent") return this.talent(p, a, now);
    if (a.type === "mail") return this.mail.act(p, a, now, reject);
    if (a.type === "trade") return this.trades.act(p, a, now, reject);
    if (a.type === "title") return chooseTitle(p, a, reject);
    if (a.type === "who") return this.who(p, now);
    if (a.type === "roll") return this.rollDice(p, a, now, reject);
    if (a.type === "ignore") return this.ignore(p, a, now, reject);
    if (a.type === "away") return this.setAway(p, a, now, reject);
    if (a.type === "played") return this.played(p, now);
    if (a.type === "friend") return this.friend(p, a, now, reject);
    if (a.type === "resets") return this.resets(p, now);
    if (a.type === "stirring") return this.stirring(p, now);
    if (a.type === "treasure") return treasureInfo(this, p, a, now, reject);
    if (a.type === "dig") return dig(this, p, now, reject);
    if (a.type === "temper") return temper(this, p, a, reject);
    if (a.type === "salvage") return salvage(this, p, a, reject);
    if (a.type === "companion") return callCompanion(p, a, reject);
    if (a.type === "shrine") return touchShrine(this, p, now, reject);
    if (a.type === "shrines") return listShrines(this, p, now);
    if (a.type === "peddle") return peddle(this, p, a, now, reject);
    if (a.type === "page") return takePage(this, p, now, reject);
    if (a.type === "journal") return listPages(this, p, now);
    if (a.type === "bounties") return a.op === "take" ? takeBounties(this, p, now, reject) : listBounties(this, p, now);
    if (a.type === "stray") return findStray(this, p, now, reject);
    if (a.type === "strays") return listStrays(this, p, now);
    if (a.type === "trial") return this.trials.start(p, now, reject);
    if (a.type === "trials") return this.trials.list(p, now);
    if (a.type === "standing") return listStanding(this, p, now);
    if (a.type === "parcel") return parcelAct(this, p, a, now, reject);
    if (a.type === "strongbox") return openStrongbox(this, p, now, reject);
    if (a.type === "assist") return this.assist(p, a, now, reject);
    if (a.type === "raise") return startRaise(this, p, a, now, reject);
    if (a.type === "call") return call(this, p, a, now, reject);
    if (a.type === "stuck") return unstick(this, p, now, reject);
    if (a.type === "today") return todayList(this, p, now);
    if (a.type === "spoils") return spoils(this, p);
    if (a.type === "bosses") return bossBook(this, p);
    if (a.type === "course") return courseAct(this, p, a, now, reject);
    if (a.type === "pace") return paceAct(this, p, a, now, reject);
    if (a.type === "note") return noteAct(p, a, reject);
    if (a.type === "show") return this.show(token, p, a, now);
    if (a.type === "weighin") return listWeighIn(this, p, now);
    if (a.type === "orders") return a.op === "fill" ? fillOrder(this, p, a, now, reject) : listOrders(this, p, now);
    // A lantern to see and be seen by (HW-274).
    if (a.type === "lantern") {
      p.lantern = !p.lantern;
      return { message: p.lantern ? "You light your lantern." : "You put out your lantern." };
    }
    if (a.type === "campfire") return lightFire(this, p, now, reject);
    if (a.type === "garden") return gardenAct(this, p, a, now, reject);
    if (a.type === "weather") return this.listWeather(p, now);
    if (a.type === "fight") return showFight(this, p, now);
    if (a.type === "gem") return setGem(this, p, a, reject);
    if (a.type === "records") return listRecords(this, p, now);
    if (a.type === "times") return this.listTimes(p, now);
    if (a.type === "deep") return setDeep(this, p, reject);
    if (a.type === "gesture") return this.gesture(p, a, now, reject);
    if (a.type === "outfit") return outfitAct(p, a, reject);
    if (a.type === "named") return this.namedList(p, now);
    if (a.type === "inspect") return this.inspect(p, a, now, reject);
    if (a.type === "guild") return this.guilds.act(p, a, now, reject);
    if (a.type === "release") {
      reject(!p.dead, "You are not dead.");
      const where = p.instance ? null : this.graveyardFor(p).name;
      this.revive(p, now);
      return { message: where ? `Your spirit returns to ${where}.` : "Your spirit returns to the dungeon entrance." };
    }
    reject(
      p.dead && a.type !== "chat",
      "You are dead. Release your spirit to return to the nearest graveyard.",
      409,
    );
    if (a.type === "fish") return cast(this, p, now, reject);
    if (a.type === "enter") return this.crypts.enter(p, now, reject);
    if (a.type === "exit") return this.crypts.exit(p, now, reject);
    if (a.type === "autoattack") {
      if (a.stop) {
        p.autoAttack = null;
        return;
      }
      const target = this.enemiesFor(p).find((e) => e.id === a.target);
      reject(!target || target.hp <= 0, "You have no target.");
      reject(target.evading, "Target is evading.");
      this.takeUpArms(p, now);
      this.startAutoAttack(p, target, now);
      return;
    }
    if (a.type === "input") {
      reject(
        !Number.isFinite(a.x) ||
          !Number.isFinite(a.z) ||
          Math.abs(a.x) > 1 ||
          Math.abs(a.z) > 1,
        "Invalid movement.",
      );
      const length = Math.max(1, Math.hypot(a.x, a.z));
      p.input = { x: a.x / length, z: a.z / length };
      p.inputAt = now;
      if (p.eating && Math.hypot(a.x, a.z) > 0.01) p.eating = null;
      if (Math.hypot(a.x, a.z) > 0.01) this.breakRecall(p, now, "you moved");
      if (Math.hypot(a.x, a.z) > 0.01) this.back(p, now);
      return;
    }
    if (a.type === "riding") {
      const npc = this.npcs.find((n) => n.id === p.talkedNpc && n.stable);
      reject(!npc || distance(p, npc) > 4.5, "Speak to a stablemaster to learn riding.");
      if (a.swift) {
        const { level, cost } = RIDING.swift;
        reject(!p.riding, "Learn to ride first.");
        reject(p.swift, "You already ride as fast as anyone can teach you.");
        reject(p.level < level, `Swift riding is taught from level ${level}.`);
        reject(p.coins < cost, `Swift riding lessons cost ${cost} gold.`);
        p.coins -= cost;
        p.swift = true;
        return { message: "You learned swift riding! Every mount you call is faster for it." };
      }
      reject(p.riding, "You already know how to ride.");
      reject(p.level < RIDING.level, `Riding is taught from level ${RIDING.level}.`);
      reject(p.coins < RIDING.cost, `Riding lessons cost ${RIDING.cost} gold.`);
      p.coins -= RIDING.cost;
      p.riding = true;
      return { message: "You learned to ride! Press U to call your mount." };
    }
    if (a.type === "mount") {
      if (p.mounted) {
        p.mounted = false;
        return { message: "Dismounted." };
      }
      reject(!p.riding, "You haven’t learned to ride. Visit a stablemaster at level 10.");
      reject(p.instance, "Mounts can’t follow you underground.");
      reject((p.combatUntil ?? 0) > now, "You can’t mount while in combat.");
      reject(p.travel, "You’re already riding with the caravan.");
      this.stopCasting(p, now);
      p.mounted = true;
      p.eating = null;
      p.autoAttack = null;
      this.breakRecall(p, now);
      return { message: "Mounted." };
    }
    if (a.type === "travel") {
      const npc = this.npcs.find((n) => n.id === p.talkedNpc && n.caravan);
      reject(!npc || distance(p, npc) > 4.5, "Speak to a caravan master to travel.");
      const to = stopById(a.to);
      reject(!to || to.id === npc.caravan, "Choose a destination.");
      if (this.demo) reject(!this.demo.zones.includes(zoneAt(to.x, to.z)), `Caravans beyond ${this.demo.zoneNames} are part of the full game.`);
      reject(!this.knownStop(p, to), `You haven’t found ${to?.name ?? "that place"} yet. Travel there on foot first.`);
      reject((p.combatUntil ?? 0) > now, "You can’t leave while in combat.");
      const r = route(npc.caravan, to.id);
      reject(!r, "No road leads there.");
      const fare = priceFor(caravanFare(r.length), p, npc.caravan);
      reject(p.coins < fare, `The fare is ${fare} gold.`);
      p.coins -= fare;
      this.stopCasting(p, now);
      p.eating = null;
      p.mounted = false;
      p.autoAttack = null;
      p.input = { x: 0, z: 0 };
      this.breakRecall(p, now);
      p.travel = { to: to.id, name: to.name, points: r.points, i: 0, startedAt: now, eta: now + (r.length / CARAVAN_SPEED) * 1000 };
      return { message: `The caravan sets off for ${to.name} (${fare} gold).` };
    }
    if (a.type === "home") {
      const npc = this.npcs.find((n) => n.id === p.talkedNpc && n.inn);
      reject(!npc || distance(p, npc) > 4.5, "Speak to an innkeeper or provisioner to make a town your home.");
      p.home = npc.inn;
      return { message: `${stopById(npc.inn).name} is now your home. Your waystone will return you here.` };
    }
    if (a.type === "waystone") {
      if (a.cancel) {
        this.breakRecall(p, now);
        return;
      }
      reject(p.instance, "Leave the dungeon before using your waystone.");
      reject(p.travel, "You’re riding with the caravan.");
      reject(p.recall, "You’re already using your waystone.");
      reject((p.combatUntil ?? 0) > now, "You can’t use your waystone in combat.");
      const wait = (p.waystoneReadyAt ?? 0) - now;
      reject(wait > 0, `Your waystone is recharging (${Math.ceil(wait / 60000)} min).`);
      this.stopCasting(p, now);
      p.mounted = false;
      p.input = { x: 0, z: 0 };
      reelIn(this, p, now);
      p.recall = { startedAt: now, endsAt: now + WAYSTONE.castTime };
      return { message: `Your waystone glows… returning to ${stopById(p.home ?? "camp").name}.` };
    }
    if (a.type === "talk") {
      const npc = this.npcs.find((n) => n.id === a.target);
      reject(!npc, "Choose a villager.");
      reject(distance(p, npc) > 4.5, "Move closer to talk.");
      p.talkedNpc = npc.id;
      const deliveries = Object.values(QUESTS)
        .filter((q) => q.deliver?.to === npc.id && p.quests[q.id]?.status === "ready")
        .map((q) => ({ id: q.id, name: q.name, reward: q.reward, xp: q.xp }));
      const destinations = npc.caravan
        ? STOPS.filter((s) => s.id !== npc.caravan).map((s) => {
            const r = route(npc.caravan, s.id);
            return { id: s.id, name: s.name, known: this.knownStop(p, s), fare: r ? priceFor(caravanFare(r.length), p, npc.caravan) : null, seconds: r ? Math.round(r.length / CARAVAN_SPEED) : null };
          })
        : null;
      const riding = npc.stable ? { known: !!p.riding, level: RIDING.level, cost: RIDING.cost, swift: { known: !!p.swift, level: RIDING.swift.level, cost: RIDING.swift.cost } } : null;
      const inn = npc.inn ? { home: p.home ?? "camp", here: npc.inn, name: stopById(npc.inn).name } : null;
      return { npc, quest: QUESTS[npc.quest], progress: p.quests[npc.quest], locked: this.questLock(p, QUESTS[npc.quest]), deliveries, destinations, riding, inn, ...(npc.bounties && { bounties: bountyOffer(this, p, now) }), ...(npc.caravan && { parcel: parcelTalk(this, p, npc, now) }), ...(npc.garden && { garden: gardenView(p, now) }), ...(npc.orders && { orders: ordersView(this, p, now) }), ...(npc.trainer === "angler" && { weighIn: weighInView(this, p, now) }) };
    }
    if (a.type === "quest") {
      const quest =
        typeof a.quest === "string" && Object.hasOwn(QUESTS, a.quest)
          ? QUESTS[a.quest]
          : null;
      reject(!quest, "Unknown quest.");
      reject(this.demoQuests && !this.demoQuests.has(quest.id), "That quest is part of the full game.");
      const progress = p.quests[quest.id];
      // Abandoning works from anywhere, and the quest can be taken again (HW-196).
      if (a.operation === "abandon") {
        reject(!["active", "ready"].includes(progress.status), "You don’t have that quest.");
        p.quests[quest.id] = { status: "offered", progress: 0 };
        return { message: `Abandoned “${quest.name}”. You can take it again.` };
      }
      if (["share", "share-accept", "share-decline"].includes(a.operation)) return this.shareQuest(p, quest, a.operation, now);
      // Deliveries are handed in to the person they're addressed to.
      const npc = this.npcs.find((n) => n.id === (a.operation === "complete" && quest.deliver ? quest.deliver.to : quest.npc));
      reject(distance(p, npc) > 4.5, "Move closer to the quest giver.");
      reject(p.talkedNpc !== npc.id, "Talk to the quest giver first.");
      if (a.operation === "accept") {
        this.takeQuest(p, quest);
      } else if (a.operation === "complete") {
        reject(progress.status !== "ready", "Finish the objectives first.");
        if (quest.deliver) progress.progress = 1;
        if (quest.id === "starleaf") {
          reject(p.materials.starleaf < 4, "You need four starleaf sprigs.");
          p.materials.starleaf -= 4;
        }
        progress.status = "complete";
        if (quest.daily || quest.weekly) {
          progress.day = questPeriod(quest, now);
          tally(p, quest.id === "cairn-watch" ? "cairnWatch" : quest.weekly ? "weeklies" : "dailies");
          if (quest.weekly) tally(p, `weekly:${quest.id}`);
        }
        p.coins += quest.reward;
        const spare = addExperience(p, quest.xp ?? 60, this.levelCap);
        questStanding(this, p, quest, now);
        if (spare) this.system(p, `At the level cap, your experience becomes ${spare} gold.`, now);
      } else throw new GameError("Choose accept or complete.");
      return;
    }
    if (a.type === "gather") {
      const r = this.resources.find((r) => r.id === a.target);
      reject(!r, "Choose a herb to gather.");
      reject(distance(p, r) > 3.2, "Move closer to gather.");
      reject(p.travel, "You’re riding with the caravan.");
      const kind = r.kind ?? "starleaf",
        herb = REAGENTS[kind];
      reject(r.depleted, `This plant is regrowing. Look for another ${herb.name} patch.`);
      reject(p.materials[kind] >= POUCH_LIMIT, `Your pouch can’t hold more ${herb.name}.`);
      // Ore needs a miner. Gatherers improve as they work, and a skilled one often finds extra.
      const craft = REAGENTS[kind].type === "ore" ? "mining" : "herbalism";
      reject(craft === "mining" && !p.professions.mining, "Learn Mining from Smith Bran at Wayfarer’s Camp to mine ore.");
      // Hands in the soil, not on the reins (HW-249).
      this.dismount(p);
      this.breakRecall(p, now);
      let count = 1;
      if (p.professions[craft]) {
        if (this.random() < p.professions[craft] / 250) count = 2;
        p.professions[craft] = Math.min(this.professionCap, p.professions[craft] + (r.rich ? RICH.skill : 1));
      }
      // A rich seam or a full bloom gives armfuls, and teaches more (HW-292).
      const rich = !!r.rich;
      if (rich) count += RICH.yield - 1;
      count = Math.min(count, POUCH_LIMIT - p.materials[kind]);
      r.depleted = true;
      delete r.rich;
      r.readyAt =
        now +
        HERB_RESPAWN.min +
        Math.floor(this.random() * (HERB_RESPAWN.max - HERB_RESPAWN.min + 1));
      p.materials[kind] += count;
      tally(p, "gathered");
      if (rich) tally(p, "rich");
      this.guilds.helped(p, "gathered", 1, now);
      const gem = craft === "mining" ? strikeGem(this, p, kind, rich ? Infinity : WEATHER[this.weather(zoneAt(p.x, p.z), now).id].gems) : null;
      const q = p.quests.starleaf;
      if (kind === "starleaf" && ["active", "ready"].includes(q.status)) {
        q.progress = Math.min(4, p.materials.starleaf);
        if (q.progress === 4) q.status = "ready";
      }
      // Work for the folk at camp: herbs or ore of any kind (HW-216).
      for (const [id, def] of Object.entries(QUESTS)) {
        const work = p.quests[id];
        if (def.gather !== (craft === "mining" ? "ore" : "herb") || work?.status !== "active") continue;
        work.progress = Math.min(def.required, work.progress + count);
        if (work.progress >= def.required) {
          work.status = "ready";
          this.system(p, `“${def.name}” is ready to hand in.`, now);
        }
      }
      const questNote = kind !== "starleaf" ? "" : q.status === "ready" ? " · Quest ready — return to Herbalist Mira!" : q.status === "active" ? ` · Quest ${q.progress}/4` : "";
      return {
        message: `${rich ? `${richName(herb).split(" · ")[0]}! ` : ""}${craft === "mining" ? "Mined" : "Gathered"} ${herb.name} ×${count} · ${p.materials[kind]} in your pouch${p.professions[craft] ? ` · ${craft === "mining" ? "Mining" : "Herbalism"} ${p.professions[craft]}` : ""}${gem ? ` · A ${gem.toLowerCase()} falls loose!` : ""}${questNote}`,
      };
    }
    if (a.type === "loot") {
      const l = this.loot.find(
        (l) => l.id === a.target && l.ownerId === p.id && l.expiresAt > now,
      );
      reject(!l, "This loot is not yours or has already been collected.");
      reject(distance(p, l) > 3.2, "Move closer to collect loot.");
      // One stoop gathers everything of yours that's lying close by (HW-276).
      const piles = [l, ...(a.sweep ? this.loot.filter((x) => x !== l && x.ownerId === p.id && x.expiresAt > now && (x.zone ?? null) === zoneOf(p) && distance(p, x) <= SWEEP) : [])],
        coins = piles.reduce((n, x) => n + x.coins, 0),
        taken = [],
        left = [];
      // Draughts and food stack, so count slots rather than items (HW-209).
      // With a full bag you still get the gold and whatever fits; the rest stays put (HW-229).
      for (const i of piles.flatMap((x) => x.items)) (slotsUsed({ inventory: [...p.inventory, ...taken, i] }) > 60 ? left : taken).push(i);
      reject(left.length && !taken.length && !coins, "Your bag is full.");
      p.coins += coins;
      p.inventory.push(...taken);
      for (const x of piles) Object.assign(x, { coins: 0, items: x.items.filter((i) => left.includes(i)) });
      this.loot = this.loot.filter((x) => !piles.includes(x) || x.items.length);
      return {
        message: `Looted ${coins} gold${taken.length ? ` and ${listItems(taken)}` : ""}.${left.length ? ` Your bag is full: ${listItems(left)} left behind.` : ""}${taken.some((i) => ITEMS[i.template].slot !== "consumable") ? " Open Bags to equip." : ""}`,
      };
    }
    if (a.type === "equip") {
      const item = p.inventory.find((i) => i.id === a.item),
        definition = ITEMS[item?.template];
      reject(!definition, "That item is not in your bag.");
      reject(
        !["weapon", "chest", "charm"].includes(definition.slot),
        "That item cannot be equipped.",
      );
      reject(p.level < (definition.level ?? 1), `Requires level ${definition.level}.`);
      p.equipment[definition.slot] = item.id;
      p.hp = Math.min(p.hp, stats(p).maxHp);
      noteSet(p);
      return { message: `Equipped ${itemName(item)}.` };
    }
    if (a.type === "unequip") {
      const item = p.inventory.find((i) => i.id === p.equipment[a.slot]);
      reject(!["weapon", "chest", "charm"].includes(a.slot) || !item, "You aren’t wearing anything there.");
      delete p.equipment[a.slot];
      p.hp = Math.min(p.hp, stats(p).maxHp);
      return { message: `Took off ${itemName(item)}.` };
    }
    // Marked gear can't be sold, mailed or traded until it's unmarked (HW-204).
    if (a.type === "keep") {
      const item = p.inventory.find((i) => i.id === a.item);
      reject(!item, "That item is not in your bag.");
      reject(ITEMS[item.template].slot === "consumable", "Only gear can be marked to keep.");
      if (a.keep === false) delete item.keep;
      else item.keep = true;
      return { message: item.keep ? `Keeping ${itemName(item)}: it can’t be sold, mailed or traded.` : `${itemName(item)} is no longer marked to keep.` };
    }
    if (["ability", "attack"].includes(a.type)) this.takeUpArms(p, now);
    if (a.type === "ability" || a.type === "attack") {
      const base = ABILITIES[p.classId].find(
        (b) => b.id === (a.ability ?? ABILITIES[p.classId][0].id),
      );
      reject(!base, "That ability does not belong to your class.");
      const ability = abilityFor(p, base);
      reject(p.level < ability.level, `Unlocks at level ${ability.level}.`);
      reject(p.casting, "You are already casting.");
      reject(
        now < (p.globalReadyAt ?? 0),
        "Ability is not ready yet — global cooldown.",
        429,
      );
      reject(
        now - (p.cooldowns[ability.id] ?? -Infinity) < ability.cooldown,
        "That ability is not ready.",
        429,
      );
      reject(
        p.power < ability.cost,
        `Not enough ${CLASSES[p.classId].resource}.`,
      );
      const ally = this.healTarget(p, ability, a.ally, now);
      const target = this.enemiesFor(p).find((e) => e.id === a.target);
      if (ability.multiplier || ability.dot || ability.stun) {
        reject(!target || target.hp <= 0, "You have no target.");
        reject(
          distance(p, target) > ability.range,
          "Out of range — move closer to use this ability.",
        );
        reject(target.evading, "Target is evading.");
      }
      if (ability.castTime) {
        p.casting = {
          ability: ability.id,
          target: target?.id,
          startedAt: now,
          endsAt: now + ability.castTime,
        };
        p.globalReadyAt = now + CLASSES[p.classId].gcd;
        return { message: `Casting ${ability.name}…` };
      }
      this.resolveAbility(p, ability, target, now, ally);
      return { message: ally === p ? ability.name : `${ability.name} · ${ally.name}` };
    }
    reject(a.type !== "chat", "Unknown action.");
    reject(
      !["nearby", "emote", "faction", "whisper", "party", "guild", "officer"].includes(a.channel),
      "Choose nearby, emote, faction, party, guild, officer or whisper chat.",
    );
    reject(
      typeof a.text !== "string" ||
        a.text.length > 280 ||
        !a.text.trim() ||
        /[\x00-\x1f\x7f]/.test(a.text),
      "Write 1–280 characters without control characters.",
    );
    reject(
      now - p.lastChat < 800,
      "Please slow down before speaking again.",
      429,
    );
    let recipients, whisperTo;
    // "/w name message": names can have spaces, so the longest one that fits wins (HW-239).
    if (a.channel === "whisper" && a.byLine) {
      const line = a.text.trim(),
        q = this.online(now).filter((q) => line.toLowerCase().startsWith(`${q.name.toLowerCase()} `)).sort((x, y) => y.name.length - x.name.length)[0];
      reject(!q, "Whisper to an online adventurer of the same faction.");
      a = { ...a, to: q.name, text: line.slice(q.name.length + 1) };
      reject(!a.text.trim(), "Write 1–280 characters without control characters.");
    }
    if (a.channel === "whisper") {
      // /r answers whoever whispered you last (HW-174).
      if (a.reply) reject(!p.replyTo, "No one has whispered you yet.");
      const target = a.reply ? p.replyTo : a.to,
        to =
        typeof target === "string"
          ? [...this.players.values()].find(
              (q) => q.name.toLowerCase() === target.trim().toLowerCase(),
            )
          : null;
      reject(
        !to || to.faction !== p.faction || now - to.seen >= 15000,
        "Whisper to an online adventurer of the same faction.",
      );
      reject(this.ignores(to, p), `${to.name} isn’t accepting your whispers.`);
      whisperTo = to;
      recipients = [...new Set([p, to])];
    } else if (a.channel === "guild" || a.channel === "officer") {
      const g = this.guilds.of(p);
      reject(!g, "You aren’t in a guild.");
      reject(a.channel === "officer" && this.guilds.rank(p) > 1, "Only officers can use officer chat.");
      recipients = this.guilds
        .online(g, now)
        .filter((q) => a.channel === "guild" || g.members.get(q.id).rank <= 1);
    } else if (a.channel === "party") {
      reject(!this.parties.of(p), "You aren’t in a group.");
      recipients = this.parties.members(p).filter((q) => now - q.seen < 15000);
    } else
      recipients = [...this.players.values()].filter(
        (q) =>
          q.faction === p.faction &&
          now - q.seen < 15000 &&
          // Copies of a dungeon share the same ground, so nearby also means the same copy (HW-199).
          (a.channel === "faction" || (zoneOf(q) === zoneOf(p) && distance(q, p) <= 18)),
      );
    const m = {
      id: ++this.sequence,
      from: p.name,
      faction: p.faction,
      channel: a.channel,
      text: a.text.trim(),
      to: whisperTo?.name,
      time: now,
    };
    p.lastChat = now;
    if (whisperTo !== p) this.back(p, now);
    for (const q of recipients) {
      if (q !== p && this.ignores(q, p)) continue;
      q.messages.push(m);
      if (q.messages.length > 80) q.messages.shift();
    }
    if (whisperTo && whisperTo !== p) {
      whisperTo.replyTo = p.name;
      if (whisperTo.away)
        this.system(p, whisperTo.away.kind === "afk" ? `${whisperTo.name} is away: ${whisperTo.away.message}` : `${whisperTo.name} does not wish to be disturbed: ${whisperTo.away.message}`, now);
    }
  }
  event(kind, fields, now) {
    this.events.push({ id: ++this.eventSequence, time: now, kind, ...fields });
    if (this.events.length > 160) this.events = this.events.slice(-160);
  }
  roll(chance = CRIT_CHANCE) {
    return this.combatRandom() < chance;
  }
  startAutoAttack(p, target, now) {
    if (p.autoAttack !== target.id) {
      p.autoAttack = target.id;
      // The first swing lands immediately unless a swing is already mid-cycle.
      p.swingReadyAt = Math.max(now, p.swingReadyAt ?? 0);
    }
  }
  addThreat(e, p, amount, now) {
    if (e.hp <= 0 || e.evading) return;
    if (e.practice) return void (p.combatUntil = now + COMBAT_LINGER);
    const fresh = !e.threat.has(p.id);
    e.threat.set(p.id, (e.threat.get(p.id) ?? 0) + Math.max(1, amount));
    e.combatUntil = now + COMBAT_LINGER;
    p.combatUntil = now + COMBAT_LINGER;
    // Pulling one member of a linked pack brings the whole pack.
    if (fresh && e.pack)
      for (const o of this.enemiesFor(p))
        if (o !== e && o.pack === e.pack && o.hp > 0 && !o.threat.has(p.id)) this.addThreat(o, p, 1, now);
  }
  damageEnemy(p, e, amount, now, fields = {}) {
    // Knowing your quarry (HW-225).
    amount = Math.round(amount * (1 + quarryBonus(p, e)));
    // A practice post takes whatever it's given and is none the worse (HW-262).
    noteDealt(p, e.practice ? amount : Math.min(e.hp, amount), now);
    if (e.practice) p.practising = true;
    else e.hp = Math.max(0, e.hp - amount);
    e.contributors.add(p.id);
    p.lastTarget = e.id;
    this.addThreat(e, p, amount, now);
    this.event(
      "strike",
      { from: p.id, target: e.id, damage: amount, x: e.x, z: e.z, zone: zoneOf(e), ...fields },
      now,
    );
    // Interrupting abilities stop interruptible casts and lock the caster briefly.
    const ability = fields.ability && ABILITIES[p.classId].find((a) => a.id === fields.ability);
    if (ability?.interrupt && e.casting?.interruptible && e.hp > 0) {
      this.event("interrupted", { target: e.id, by: p.name, spell: e.casting.name, x: e.x, z: e.z, zone: zoneOf(e) }, now);
      e.casting = null;
      e.castLockUntil = now + 2000;
    }
    if (e.hp === 0) this.defeat(e, now);
  }
  defeat(e, now) {
    e.respawnAt = e.instance ? Infinity : now + (e.named ? namedDelay : monsterDelay)(this.random);
    e.threat.clear();
    e.evading = false;
    e.casting = null;
    this.event("death", { target: e.id, x: e.x, z: e.z, name: e.name, zone: zoneOf(e), boss: !!e.boss }, now);
    // Contributors and their nearby group members each earn credit and personal loot once.
    const eligible = new Set();
    for (const id of e.contributors) {
      const q = this.players.get(id);
      if (q?.autoAttack === e.id) q.autoAttack = null;
      if (!q || q.dead || now - q.seen >= 15000 || zoneOf(q) !== zoneOf(e) || distance(q, e) >= 40) continue;
      eligible.add(q);
      for (const m of this.parties.nearby(q, e.x, e.z, zoneOf(e))) if (now - m.seen < 15000) eligible.add(m);
    }
    const share = Math.max(1, eligible.size),
      // Creatures of a zone where the land stirs today are worth more (HW-215).
      stirred = !e.instance && !e.worldBoss && stirringZones(now, this.demo).includes(e.zoneId) ? STIRRING.bonus : 1,
      // And so are any out in the open after dark (HW-243).
      dark = !e.instance && !e.worldBoss && this.isNight(now),
      worth = stirred * (dark ? NIGHT.bonus : 1);
    for (const q of eligible) {
      const template = this.rollLoot(e),
        // Groups split kill experience, with a bonus for grouping.
        base = Math.round((killExperience(e.level ?? 1, pacing(q, eligible) ? fightLevel(q) : q.level) * (e.boss ? 8 : e.named ? NAMED_RULES.xpScale : e.grizzled ? GRIZZLED.xp : 1) * (share > 1 ? 1.25 : 1) * worth * blessed(q, now)) / share),
        // Rested characters earn double for kills until the pool runs dry (HW-193).
        rested = q.level < this.levelCap ? Math.min(base, Math.floor(q.rested ?? 0)) : 0,
        xp = base + rested;
      if (rested) q.rested -= rested;
      if (e.named) {
        tally(q, `named:${e.named}`);
        this.system(q, `You have brought down ${e.name}!`, now);
      }
      if (e.grizzled) tally(q, "grizzled");
      if (pacing(q, eligible)) notePaced(q);
      q.kills++;
      if (dark) tally(q, "nightKills");
      if (!e.instance && WEATHER[this.weather(zoneAt(e.x, e.z), now).id].thick) tally(q, "thickKills");
      this.guilds.helped(q, "kills", 1, now);
      // The bestiary counts creatures out in the open (HW-225).
      if (!e.instance && inBestiary(e.kind)) {
        const before = rankFor(slain(q, e.kind));
        tally(q, `slain:${e.kind}`);
        const rank = rankFor(slain(q, e.kind));
        noteBounty(this, q, e, now);
        if (rank !== before) this.system(q, `Bestiary: you are now ${rank.name} with the ${e.named ? "kin of " : ""}${e.name}: +${Math.round(rank.bonus * 100)}% damage against them.`, now);
      }
      const capped = this.levelCap >= MAX_LEVEL && q.level >= this.levelCap,
        gold = addExperience(q, xp, this.levelCap);
      if (xp) this.event("xp", { to: q.id, amount: xp, name: e.name, x: e.x, z: e.z, zone: zoneOf(e), ...(rested && { rested }), ...(capped && { capped, gold }) }, now);
      const items = e.boss
        ? [{ id: randomUUID(), ...(e.deep && { temper: DEEP.temper }), template: this.bossLoot(q, DUNGEON_LOOT[e.deep ? DEEP.loot : e.spec] ?? DUNGEON_LOOT[dungeonOf(e.instance)?.id] ?? DUNGEON_LOOT["hollow-crypt"]) }]
        : e.named
          ? [{ id: randomUUID(), template: this.random() < NAMED_RULES.trophyChance ? TROPHIES[e.named] : this.zoneRare(e) }]
        : e.captain
          ? [{ id: randomUUID(), template: this.zoneRare(e) }, gemFor(this, e.level)]
        : e.grizzled
          ? [this.random() < GRIZZLED.rare ? { id: randomUUID(), template: this.zoneRare(e) } : gemFor(this, e.level)]
        : e.summoned
          ? []
          : template
            ? [{ id: randomUUID(), template }]
            : [];
      // A treasure map now and then, from anything worth fighting out in the open (HW-210).
      if (!e.instance && !e.boss && !e.summoned && base > 0 && this.random() < (e.named ? TREASURE.named : TREASURE.kill)) items.push({ id: randomUUID(), template: TREASURE.map });
      if (e.named) items.push(...findWhistle(this, e.zoneId, WHISTLE.named));
      this.loot.push({
        id: randomUUID(),
        ownerId: q.id,
        x: e.x,
        z: e.z,
        coins: e.worldBoss ? WORLD_BOSS.coins : e.boss ? (dungeonOf(e.instance)?.raid || e.deep ? 150 : 60) : Math.round(this.rollCoins(e) * (e.named ? 4 : e.grizzled ? GRIZZLED.coins : 1) * worth * blessed(q, now)),
        items,
        expiresAt: now + 300000,
        zone: zoneOf(e),
      });
      const progress = q.quests.wildgrowth;
      // Woodland creatures, as Elowen asks: not just anything, anywhere (HW-239).
      if (progress.status === "active" && !e.instance && (e.zoneId ?? "stillwood") === "stillwood") {
        progress.progress = Math.min(3, progress.progress + 1);
        if (progress.progress === 3) progress.status = "ready";
      }
      // Town quests: kill creatures of a zone or a kind, or collect drops from certain kinds.
      for (const [id, def] of Object.entries(QUESTS)) {
        const qp = q.quests[id];
        if (qp?.status !== "active") continue;
        const counts =
          (def.named && !!e.named) ||
          (def.kill && (def.kill.zone ? e.zoneId === def.kill.zone : e.kind === def.kill.kind)) ||
          (def.collect && def.collect.kinds.includes(e.kind) && this.random() < def.collect.chance);
        if (!counts) continue;
        qp.progress = Math.min(def.required, qp.progress + 1);
        if (def.collect) this.system(q, `${def.collect.item}: ${qp.progress}/${def.required}`, now);
        if (qp.progress >= def.required) {
          qp.status = "ready";
          // Gathering said so, and fighting never did (HW-309).
          this.system(q, `“${def.name}” is ready to hand in.`, now);
        }
      }
      // Dungeon quests complete when that dungeon's (final) boss falls.
      if (e.boss && this.crypts.instances.get(e.instance)?.boss === e)
        for (const [id, def] of Object.entries(QUESTS)) {
          const qp = q.quests[id];
          if (def.boss && def.boss === dungeonOf(e.instance)?.id && qp?.status === "active") {
            qp.progress = 1;
            qp.status = "ready";
            this.system(q, `“${def.name}” is ready to hand in.`, now);
          }
        }
    }
    if (e.band) this.warbands.fell(e, eligible, now);
    if (e.trial) this.trials.fell(e, eligible, now);
    if (e.named) this.tells.fell(e, eligible);
    if (e.worldBoss) {
      for (const q of eligible) tally(q, "worldBoss");
      // The Colossus Bounty is ready for everyone who earned credit for the kill (HW-183).
      for (const q of eligible)
        for (const [id, def] of Object.entries(QUESTS))
          if (def.worldBoss && q.quests[id]?.status === "active") Object.assign(q.quests[id], { progress: 1, status: "ready" });
      this.worldBoss.fallen(e, now);
    }
    if (e.boss && this.crypts.instances.get(e.instance)?.boss === e) {
      const inst = this.crypts.instances.get(e.instance);
      for (const q of eligible) markCleared(q, inst.dungeon.id);
      for (const q of eligible) if (pacing(q, eligible)) tally(q, "pacedDungeons");
      for (const q of eligible) this.guilds.helped(q, "bosses", 1, now);
      for (const q of eligible) this.noteTime(q, inst, now);
      if (inst.deep) for (const q of eligible) this.omenPurse(q, inst, now);
      for (const q of eligible) this.firstDescent(q, inst.dungeon, now, inst.deep);
      if (inst.deep) for (const q of eligible) if (!q.tally?.[`deep:${inst.dungeon.id}`]) tally(q, `deep:${inst.dungeon.id}`), tally(q, "deep");
      // A group the Dungeon Finder put together earns a satchel of coin and experience.
      const finderParty = inst && [...this.parties.byId.values()].find((g) => g.finder === inst.dungeon.id && inst.key.endsWith(`party:${g.id}`));
      if (finderParty && !inst.finderPaid) {
        inst.finderPaid = true;
        for (const id of finderParty.members) {
          const q = this.players.get(id);
          if (!q || q.instance !== inst.id) continue;
          const bonus = FINDER.bonus(inst.dungeon.bossLevel);
          q.coins = (q.coins ?? 0) + bonus.coins;
          const spare = addExperience(q, bonus.xp, this.levelCap);
          this.system(q, spare ? `Dungeon Finder satchel: ${bonus.coins} gold, and ${spare} more for experience you can't use at the cap.` : `Dungeon Finder satchel: ${bonus.coins} gold and ${bonus.xp} experience.`, now);
        }
      }
      if (inst) {
        inst.cleared = true;
        inst.telegraphs = [];
        inst.enemies = inst.enemies.filter((o) => !o.summoned || o.hp > 0);
      }
    }
  }
  // The week's first deep descent pays a purse on top, for facing its omen (HW-244).
  omenPurse(q, inst, now) {
    if (q.omenWeek === questWeek(now)) return;
    q.omenWeek = questWeek(now);
    q.coins += OMEN_PURSE;
    tally(q, "omens");
    this.system(q, `You’ve faced the ${inst.omen.name} this week: ${OMEN_PURSE} gold.`, now);
  }
  // Best times (HW-245): from the first of the group setting foot inside to the final boss falling.
  noteTime(q, inst, now) {
    const id = `${inst.deep ? "deep:" : ""}${inst.dungeon.id}`,
      time = Math.max(1000, now - inst.created),
      best = q.times?.[id];
    if (!best || time < best) (q.times ??= {})[id] = time;
    if (best && time < best) tally(q, "bestTimes");
    this.system(q, `${inst.dungeon.name} finished in ${playedText(time)}.${best ? (time < best ? ` Your best yet: it was ${playedText(best)}.` : ` Your best is ${playedText(best)}.`) : ""}`, now);
  }
  // /times: your best time in each dungeon you've finished.
  listTimes(p, now) {
    const list = DUNGEON_LIST.flatMap((d) => [d.id, `deep:${d.id}`].filter((id) => p.times?.[id]).map((id) => ({ id, name: `${d.name}${id.startsWith("deep:") ? " · deep" : ""}`, time: p.times[id] })));
    this.system(p, list.length ? "Your best dungeon times:" : "Finish a dungeon and your time will be listed here.", now);
    for (const t of list) this.system(p, `${t.name}: ${playedText(t.time)}`, now);
    return { times: list };
  }
  // The day's first descent (HW-227): a dungeon near your level, not a raid.
  firstDescent(q, dungeon, now, deep = false) {
    const level = deep ? DEEP.boss : dungeon.bossLevel ?? dungeon.levels[1];
    if (dungeon.raid || q.firstDescent === questDay(now) || level < fightLevel(q) - DESCENT.within) return;
    q.firstDescent = questDay(now);
    const gold = level * DESCENT.gold,
      xp = level * DESCENT.xp,
      capped = this.levelCap >= MAX_LEVEL && q.level >= this.levelCap;
    q.coins += gold;
    const spare = addExperience(q, xp, this.levelCap);
    this.system(q, `The day’s first descent: ${gold + spare} gold${capped ? "" : ` and ${xp} experience`}.`, now);
  }
  // A boss gives up something you haven't got, in your bags or your vault, while there's anything left
  // that you haven't (HW-286).
  bossLoot(q, list) {
    const have = new Set([...q.inventory, ...(q.vault?.items ?? [])].map((i) => i.template)),
      fresh = list.filter((t) => !have.has(t)),
      from = fresh.length ? fresh : list;
    return from[Math.floor(this.random() * from.length)];
  }
  // A named creature that keeps its trophy still gives up a Rare fit for its level.
  zoneRare(e) {
    const rares = Object.keys(ITEMS).filter((k) => ITEMS[k].rarity === "Rare" && ITEMS[k].slot !== "consumable" && !ITEMS[k].crafted && ITEMS[k].level <= e.level),
      best = Math.max(...rares.map((k) => ITEMS[k].level)),
      list = rares.filter((k) => ITEMS[k].level === best);
    return list[Math.floor(this.random() * list.length)];
  }
  // Every kill rolls its own loot: often just coin, sometimes gear or a draught.
  rollLoot(e) {
    const roll = this.random(),
      pick = (list) => list[Math.floor(this.random() * list.length)];
    // Gear matches the creature: items whose required level is within a few levels below it.
    const level = e.level ?? 1,
      gear = (rarity) => Object.keys(ITEMS).filter((k) => ITEMS[k].rarity === rarity && ITEMS[k].slot && ITEMS[k].slot !== "consumable" && !ITEMS[k].crafted), // forged gear comes from the forge (HW-219)
      of = (rarity) => {
        const near = gear(rarity).filter((k) => ITEMS[k].level <= level && ITEMS[k].level >= level - 5);
        return near.length ? near : gear(rarity).filter((k) => ITEMS[k].level <= Math.max(level, 1)).slice(-3);
      };
    const rareChance = e.instance ? 0.14 : 0.06 + Math.min(0.08, (e.level ?? 1) * 0.004);
    if (roll < rareChance) return pick(of("Rare"));
    if (roll < rareChance + 0.3) return pick(of("Uncommon"));
    if (roll < rareChance + 0.42) return pick(["healing-draught", "travelers-bread", "spring-water"]);
    return null;
  }
  rollCoins(e) {
    const level = e.level ?? 1;
    return Math.round((4 + level * 2) * (0.6 + this.random() * 0.8)) + (e.instance ? 6 : 0);
  }
  // Who a healing ability is for (HW-270): yourself, or someone in your group you've chosen.
  healTarget(p, ability, id, now) {
    if (!ability.ally || !id || id === p.id) return p;
    const q = this.parties.members(p).find((q) => q.id === id);
    reject(!q || now - q.seen >= 15000, "Choose somebody in your group.");
    reject(q.dead, `${q.name} has fallen. Help them up once the fight is over.`);
    reject(zoneOf(q) !== zoneOf(p) || distance(p, q) > ability.ally, `${q.name} is too far away.`);
    return q;
  }
  healPlayer(p, amount, now, ability, q = p) {
    const before = q.hp;
    q.hp = Math.min(stats(q).maxHp, q.hp + amount);
    noteHealed(p, q.hp - before, now, q !== p && (q.combatUntil ?? 0) > now);
    if (q !== p) tally(p, "mended", Math.round(q.hp - before));
    this.event(
      "heal",
      { from: p.id, to: q.id, amount: Math.round(q.hp - before), ability: ability?.id, x: q.x, z: q.z, zone: zoneOf(q) },
      now,
    );
    // Healing draws half its value as threat from every creature already fighting you, or whoever you heal.
    for (const e of this.enemiesFor(p))
      if (e.hp > 0 && (e.threat.has(p.id) || e.threat.has(q.id))) this.addThreat(e, p, amount * 0.5, now);
  }
  resolveAbility(p, base, target, now, ally = p) {
    const ability = abilityFor(p, base);
    const targeted = ability.multiplier || ability.dot || ability.stun;
    if (
      targeted &&
      (!target || target.hp <= 0 || target.evading || distance(p, target) > ability.range)
    )
      return;
    p.power = Math.max(
      0,
      Math.min(100, p.power - ability.cost + (ability.gain ?? 0)),
    );
    if (ability.cost && p.classId !== "warrior") p.lastSpend = now;
    p.cooldowns[ability.id] = now;
    if (!ability.castTime) p.globalReadyAt = now + CLASSES[p.classId].gcd;
    if (ability.heal) {
      const crit = this.roll();
      this.healPlayer(p, ability.heal * (crit ? 1.5 : 1), now, ability, ally);
    }
    if (ability.shield) {
      p.shield = { amount: ability.shield.base + ability.shield.perLevel * p.level, until: now + ability.shield.duration, ability: ability.id };
      this.event("shield", { to: p.id, amount: p.shield.amount, ability: ability.id, x: p.x, z: p.z, zone: zoneOf(p) }, now);
    }
    if (targeted && target && !ability.multiplier) {
      // Pure afflictions still start a fight.
      this.addThreat(target, p, 5, now);
      target.contributors.add(p.id);
    }
    if (targeted && target && target.hp > 0) {
      if (ability.dot) {
        target.dots = (target.dots ?? []).filter((d) => !(d.from === p.id && d.ability === ability.id));
        target.dots.push({
          from: p.id,
          ability: ability.id,
          amount: Math.max(1, Math.round(stats(p).damage * ability.dot.multiplier)),
          ticks: ability.dot.ticks,
          every: ability.dot.every,
          nextAt: now + ability.dot.every,
        });
      }
      if (ability.stun) {
        if (target.boss) this.event("immune", { target: target.id, x: target.x, z: target.z, zone: zoneOf(target) }, now);
        else {
          target.stunnedUntil = now + ability.stun;
          if (target.casting) target.casting = null;
          this.event("stunned", { target: target.id, by: p.name, until: target.stunnedUntil, x: target.x, z: target.z, zone: zoneOf(target) }, now);
        }
      }
    }
    const targets = ability.multiplier
      ? ability.aoe
        ? this.enemiesFor(p).filter(
            (e) => e.hp > 0 && !e.evading && distance(p, e) <= ability.range,
          )
        : [target]
      : [];
    if (ability.multiplier && ability.range <= MELEE_RANGE + 0.1 && target)
      this.startAutoAttack(p, target, now);
    for (const e of targets) {
      const crit = this.roll(),
        damage = Math.round(
          stats(p).damage * ability.multiplier * (crit ? CRIT_MULTIPLIER : 1),
        );
      this.damageEnemy(p, e, damage, now, { ability: ability.id, crit });
    }
  }
  revive(p, now) {
    p.dead = false;
    p.hp = Math.round(stats(p).maxHp * 0.5);
    p.power = p.classId === "warrior" ? 0 : 50;
    p.input = { x: 0, z: 0 };
    p.combatUntil = 0;
    if (p.instance) {
      // Spirits released inside the crypt return to its door, ready to run back in.
      this.crypts.leave(p, { door: true });
      return;
    }
    // Spirits return to the nearest graveyard: camp or a town.
    const g = this.graveyardFor(p);
    p.x = g.x + (p.faction === "dawnward" ? -2 : 2);
    p.z = g.z - 2;
    // A parcel comes with your spirit. That's hardly an easy ride (HW-279).
    if (p.parcel) Object.assign(p.parcel, { x: p.x, z: p.z });
  }
  // A meal finished beside a campfire feeds your group too, if they're sitting close and it's better than
  // what they've had (HW-264).
  passThePot(p, now) {
    const { template, until } = p.wellFed,
      def = ITEMS[template],
      fed = this.parties.nearby(p, p.x, p.z, null, CAMPFIRE.reach).filter((q) => q !== p && now - q.seen < 15000 && (q.combatUntil ?? 0) <= now && q.level >= def.level && (ITEMS[q.wellFed?.template]?.meal?.maxHp ?? 0) <= def.meal.maxHp);
    for (const q of fed) {
      q.wellFed = { template, until };
      this.system(q, `${p.name} passes the pot round. You are well fed: +${def.meal.maxHp} health and +${def.meal.damage} damage.`, now);
    }
    if (!fed.length) return;
    tally(p, "potsShared");
    this.system(p, `There’s enough for ${fed.map((q) => q.name).join(" and ")} too.`, now);
  }
  // Exploration: the first visit to a zone, town or lake is worth some experience.
  explore(p, now) {
    for (const place of [ZONES[zoneAt(p.x, p.z)].name, subzoneAt(p.x, p.z)]) {
      if (p.explored.includes(place)) continue;
      p.explored.push(place);
      if (place === "The Stillwood" || place === "Wayfarer’s Camp") continue;
      const xp = 25 + p.level * 15;
      const capped = this.levelCap >= MAX_LEVEL && p.level >= this.levelCap,
        gold = addExperience(p, xp, this.levelCap);
      this.system(p, capped ? `Discovered: ${place}${gold ? ` (+${gold} gold)` : ""}` : `Discovered: ${place} (+${xp} experience)`, now);
    }
  }
  knownStop(p, s) {
    return s.id === "camp" || (p.explored ?? []).includes(s.place);
  }
  // Why a quest can't be taken yet (an earlier quest in its chain, or level), or null.
  questLock(p, quest) {
    if (!quest || p.quests[quest.id]?.status !== "offered") return null;
    if (quest.requires && p.quests[quest.requires]?.status !== "complete") return `Complete “${QUESTS[quest.requires].name}” first.`;
    if (p.level < (quest.minLevel ?? 1)) return `Available at level ${quest.minLevel}.`;
    return null;
  }
  // Takes on a quest: from its giver, or shared by someone in your group.
  takeQuest(p, quest) {
    const progress = p.quests[quest.id];
    reject(progress.status !== "offered", "You already accepted this quest.");
    reject(quest.requires && p.quests[quest.requires]?.status !== "complete", `First complete “${QUESTS[quest.requires]?.name}”.`);
    reject(p.level < (quest.minLevel ?? 1), `Come back at level ${quest.minLevel}.`);
    progress.status = quest.deliver ? "ready" : "active";
    if (quest.deliver) progress.progress = 0;
    if (quest.id === "starleaf") progress.progress = Math.min(quest.required, p.materials.starleaf);
    if (!quest.deliver && progress.progress >= quest.required) progress.status = "ready";
  }
  // Sharing a quest (HW-205): group members close by are asked, and may take it on the spot.
  shareQuest(p, quest, op, now) {
    if (op !== "share") {
      const share = p.questShare;
      reject(!share || share.quest !== quest.id || share.expiresAt <= now, "That offer has expired.");
      p.questShare = null;
      const from = [...this.players.values()].find((q) => q.name === share.from);
      if (op === "share-decline") {
        if (from) this.system(from, `${p.name} declines “${quest.name}”.`, now);
        return { message: `Declined “${quest.name}”.` };
      }
      this.takeQuest(p, quest);
      if (from) this.system(from, `${p.name} takes on “${quest.name}”.`, now);
      return { message: `Accepted “${quest.name}”.` };
    }
    reject(!["active", "ready"].includes(p.quests[quest.id].status), "You don’t have that quest.");
    reject(!this.parties.of(p), "Join a group to share quests.");
    const near = this.parties.nearby(p, p.x, p.z, zoneOf(p), SHARE_RANGE).filter((q) => q !== p && now - q.seen < 15000);
    reject(!near.length, "Nobody in your group is close enough.");
    const asked = [],
      cannot = [];
    for (const q of near) {
      const busy = q.questShare && q.questShare.expiresAt > now;
      if (busy || this.ignores(q, p) || q.quests[quest.id]?.status !== "offered" || this.questLock(q, quest)) cannot.push(q.name);
      else {
        q.questShare = { quest: quest.id, from: p.name, expiresAt: now + SHARE_TIME };
        asked.push(q.name);
      }
    }
    return { message: [asked.length && `Offered “${quest.name}” to ${asked.join(", ")}.`, cannot.length && `Can’t take it right now: ${cannot.join(", ")}.`].filter(Boolean).join(" ") };
  }
  graveyardFor(p) {
    return GRAVEYARDS.reduce((best, g) => (distance(g, p) < distance(best, p) ? g : best), GRAVEYARDS[0]);
  }
  killPlayer(p, now) {
    p.eating = null;
    p.mounted = false;
    p.recall = null;
    p.fishing = null;
    p.shield = null;
    p.hp = 0;
    p.dead = true;
    p.casting = null;
    p.autoAttack = null;
    p.input = { x: 0, z: 0 };
    p.combatUntil = 0;
    // What you'd left burning or bleeding goes with you: it used to keep the creature after your spirit (HW-279).
    for (const e of this.allEnemies()) {
      e.threat.delete(p.id);
      if (e.dots?.length) e.dots = e.dots.filter((d) => d.from !== p.id);
    }
    this.event("player-death", { to: p.id, x: p.x, z: p.z, zone: zoneOf(p) }, now);
  }
  evade(e, now) {
    e.evading = true;
    e.threat.clear();
    e.casting = null;
    e.dots = [];
    e.stunnedUntil = 0;
    this.event("evade", { target: e.id, x: e.x, z: e.z, zone: zoneOf(e) }, now);
    for (const p of this.players.values())
      if (p.autoAttack === e.id) p.autoAttack = null;
    if (e.boss) {
      const inst = this.crypts.instances.get(e.instance);
      if (inst) this.crypts.reset(inst, e);
    }
  }
  tick(dt, now = Date.now()) {
    if (this.loot.some((l) => l.expiresAt <= now)) {
      for (const l of this.loot) if (l.expiresAt <= now) sendOn(this, l, now);
      this.loot = this.loot.filter((l) => l.expiresAt > now);
    }
    dt = Math.min(0.1, Math.max(0, dt));
    const online = [...this.players.values()].filter(
      (p) => now - p.seen < 15000,
    );
    respawnHerbs(this.resources, online, this.random, now, this.richRandom);
    for (const p of online) {
      if (p.wellFed && now >= p.wellFed.until) {
        p.wellFed = null;
        p.hp = Math.min(p.hp, stats(p).maxHp);
        this.system(p, "You are no longer well fed.", now);
      }
      if (p.philtre && now >= p.philtre.until) {
        const { name } = ITEMS[p.philtre.template];
        p.philtre = null;
        p.hp = Math.min(p.hp, stats(p).maxHp);
        this.system(p, `Your ${name} wears off.`, now);
      }
      if (p.blessing && now >= p.blessing.until) {
        p.blessing = null;
        this.system(p, "The shrine’s blessing fades.", now);
      }
      if (p.dead) continue;
      const cls = CLASSES[p.classId],
        inCombat = (p.combatUntil ?? 0) > now,
        warm = !inCombat && byFire(this, p, now);
      if (p.classId === "warrior") {
        // Rage fades once the fight is over.
        if (!inCombat) p.power = Math.max(0, p.power - 3 * dt);
      } else {
        // Mana regenerates slowly for five seconds after you spend it.
        const slowed =
          cls.resource === "Mana" && now - (p.lastSpend ?? -Infinity) < 5000;
        p.power = Math.min(100, p.power + cls.regen * (slowed ? 0.25 : 1) * dt);
      }
      if (!inCombat && !inSanctuary(p))
        p.hp = Math.min(stats(p).maxHp, p.hp + stats(p).maxHp * (warm ? CAMPFIRE.heal : 0.02) * dt);
      if (warm && p.classId !== "warrior") p.power = Math.min(100, p.power + CAMPFIRE.power * dt);
      if (p.eating) {
        if (now >= p.eating.until || inCombat) p.eating = null;
        else {
          p.hp = Math.min(stats(p).maxHp, p.hp + p.eating.hp * dt);
          p.power = Math.min(100, p.power + p.eating.power * dt);
          if (p.eating.meal && now >= p.eating.fedAt) {
            const { maxHp, damage } = ITEMS[p.eating.meal].meal,
              time = WELL_FED.duration * (warm ? CAMPFIRE.meal : 1);
            p.wellFed = { template: p.eating.meal, until: now + time };
            if (warm) tally(p, "firesideMeals");
            if (warm) this.passThePot(p, now);
            p.eating.meal = null;
            this.system(p, `You are well fed: +${maxHp} health and +${damage} damage for ${time / 60000} minutes.`, now);
          }
        }
      }
      if (p.fishing) bite(this, p, now);
      if (p.casting) {
        if (Math.hypot(p.input.x, p.input.z) > 0.01 && now - p.inputAt < 400) {
          this.event("interrupt", { to: p.id, x: p.x, z: p.z, zone: zoneOf(p) }, now);
          p.casting = null;
        } else if (p.casting.ability === "raise") mindRaise(this, p, now);
        else if (now >= p.casting.endsAt) {
          const cast = p.casting;
          p.casting = null;
          this.resolveAbility(
            p,
            ABILITIES[p.classId].find((a) => a.id === cast.ability),
            this.enemiesFor(p).find((e) => e.id === cast.target),
            now,
          );
        }
      }
      if (p.autoAttack && !p.casting) {
        const e = this.enemiesFor(p).find((e) => e.id === p.autoAttack);
        if (!e || e.hp <= 0 || e.evading) p.autoAttack = null;
        else if (now >= (p.swingReadyAt ?? 0) && distance(p, e) <= MELEE_RANGE) {
          const crit = this.roll(),
            damage = Math.round(
              autoAttackDamage(stats(p), cls.swing) * (crit ? CRIT_MULTIPLIER : 1),
            );
          p.swingReadyAt = now + cls.swing;
          if (p.classId === "warrior")
            p.power = Math.min(100, p.power + (crit ? 12 : 7));
          this.damageEnemy(p, e, damage, now, { swing: true, crit });
        }
      }
    }
    for (const p of online)
      if (inSanctuary(p) && !p.dead) p.hp = Math.min(stats(p).maxHp, p.hp + dt * 6);
    for (const p of online) {
      // The caravan rolls along the road at its own pace.
      if (p.travel) {
        let step = CARAVAN_SPEED * dt;
        const pts = p.travel.points;
        while (step > 0 && p.travel.i < pts.length - 1) {
          const next = pts[p.travel.i + 1],
            d = Math.hypot(next.x - p.x, next.z - p.z);
          if (d <= step) {
            p.x = next.x;
            p.z = next.z;
            p.travel.i++;
            step -= d;
          } else {
            p.x += ((next.x - p.x) / d) * step;
            p.z += ((next.z - p.z) / d) * step;
            step = 0;
          }
        }
        if (p.travel.i >= pts.length - 1) {
          this.system(p, `The caravan arrives at ${p.travel.name}.`, now);
          p.travel = null;
        }
      }
      if (p.recall && now >= p.recall.endsAt && !p.dead) {
        const home = homePoint(p.home ?? "camp");
        p.recall = null;
        p.waystoneReadyAt = now + WAYSTONE.cooldown;
        p.x = home.x + (this.random() - 0.5) * 2;
        p.z = home.z - 3;
        this.system(p, `Your waystone returns you to ${stopById(p.home ?? "camp").name}.`, now);
      }
    }
    for (const p of online)
      if (now - p.inputAt < 400 && !p.dead && !p.travel) {
        const speed = 5 * (p.mounted ? this.rideSpeed(p) : 1);
        if (p.instance) {
          // Inside the crypt, slide along walls instead of passing through them.
          const nx = p.x + p.input.x * 5 * dt,
            nz = p.z + p.input.z * 5 * dt;
          if (walkableAt(nx, nz)) (p.x = nx), (p.z = nz);
          else if (walkableAt(nx, p.z)) p.x = nx;
          else if (walkableAt(p.x, nz)) p.z = nz;
          continue;
        }
        // Out in the world: stay inside the mountains and walk around houses, not through them.
        let nx = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, p.x + p.input.x * speed * dt)),
          nz = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, p.z + p.input.z * speed * dt));
        if (this.demo && !this.demo.zones.includes(zoneAt(nx, nz))) {
          if (p.demoEdgeAt === undefined || now - p.demoEdgeAt > 8000) {
            p.demoEdgeAt = now;
            this.system(p, `The free edition ends here: ${this.demo.zoneNames} are yours to explore. Get the full game for all ${Object.keys(ZONES).length} zones.`, now);
          }
          (nx = p.x), (nz = p.z);
        }
        if (!insideHouse(nx, nz)) (p.x = nx), (p.z = nz);
        else if (!insideHouse(nx, p.z)) p.x = nx;
        else if (!insideHouse(p.x, nz)) p.z = nz;
      }
    for (const p of online) mindRun(this, p, now);
    // Lava burns anyone who wades into the Cinder Pools.
    for (const p of online) {
      if (p.dead || p.instance || p.travel || !lakeAt(p.x, p.z, -2)?.lava) continue;
      if (now < (p.burnAt ?? 0)) continue;
      p.burnAt = now + 1000;
      this.hurtPlayer(p, this.maxHp(p) * 0.08 + stats(p).armor * 0.5, now, null, "Lava");
    }
    this.crypts.tick(now, dt);
    if (now - (this.finderAt ?? 0) >= 1000) {
      this.finderAt = now;
      this.finder.tick(now);
      this.trades.tick(now);
      this.parties.tick(now);
      this.trials.tick(now);
      settleWeighIn(this, now);
      mindMarket(this, now);
      this.fires = this.fires.filter((f) => f.until > now);
      for (const p of online) {
        followHome(this, p, now);
        mindParcel(this, p, now);
        tickWisp(this, p, now);
        mindCompanion(this, p, now);
        mindPace(this, p, now);
        settlePractice(this, p, now);
        this.settleLedger(p, now);
        award(this, p, now);
      }
    }
    // Nightfall and daybreak (HW-243). Nothing is said when the world first wakes.
    const night = this.isNight(now);
    if (this.night !== undefined && this.night !== night)
      for (const p of online) this.system(p, night ? `Night falls. Creatures out in the open are worth ${Math.round((NIGHT.bonus - 1) * 100)}% more until dawn, and they’ll notice you from further off.` : "The sun is up.", now);
    this.night = night;
    // Fog and its like hide you a little (HW-251).
    this.hidden = new Set(Object.keys(ZONES).filter((z) => WEATHER[this.weather(z, now).id].thick));
    this.playerGrid.build(online.filter((p) => !p.instance && !p.dead));
    // The world boss roams the Outer Ring, which isn’t in the demo.
    if (!this.demo) this.worldBoss.tick(now, online.filter((p) => !p.instance), dt);
    this.warbands.tick(now, online);
    this.tells.tick(now, online);
    this.tickEnemies(this.enemies, online.filter((p) => !p.instance), dt, now, null);
    this.enemyGrid.build(this.enemies);
    for (const inst of this.crypts.instances.values())
      this.tickEnemies(inst.enemies, online.filter((p) => p.instance === inst.id), dt, now, inst);
  }
  // Damage over time ticks on its own schedule.
  tickDots(e, now) {
    if (!e.dots?.length) return;
    for (const d of e.dots) {
      if (now < d.nextAt || e.hp <= 0) continue;
      const source = this.players.get(d.from);
      // Gone underground, gone home or gone altogether: it wears off, rather than keeping you in a fight
      // you've left (HW-289).
      if (source && (zoneOf(source) !== zoneOf(e) || now - source.seen >= 15000 || distance(source, e) > DOT_REACH)) {
        d.ticks = 0;
        continue;
      }
      d.ticks--;
      d.nextAt += d.every;
      if (source) this.damageEnemy(source, e, d.amount, now, { ability: d.ability, dot: true });
    }
    e.dots = e.dots.filter((d) => d.ticks > 0);
  }
  tickEnemies(enemies, online, dt, now, inst) {
    for (const e of enemies) {
      if (e.practice) {
        this.tickDots(e, now);
        continue;
      }
      if (e.hp <= 0) {
        if (inst || e.worldBoss || e.band || e.trial) continue;
        if (now >= e.respawnAt) {
          const pos = monsterPosition(
            this.random,
            enemies.filter((o) => o !== e),
            online,
            e,
          );
          if (!pos) {
            e.respawnAt = now + 5000;
            continue;
          }
          Object.assign(e, pos, { homeX: pos.x, homeZ: pos.z, dots: [], stunnedUntil: 0 });
          applyLevel(e);
          grizzle(this, e);
          e.hp = e.maxHp;
          e.evading = false;
          e.contributors.clear();
          e.threat.clear();
        }
        continue;
      }
      // Out in the world, a creature with nobody near and nothing going on sleeps.
      if (!inst && !e.threat.size && !e.dots?.length && !e.casting && !e.evading && !this.playerGrid.any(e.x, e.z, AWAKE_RADIUS)) continue;
      const ms = mobStats(e.level ?? 1),
        home = { x: e.homeX, z: e.homeZ };
      if (e.evading) {
        // Run home, ignoring everything, then reset to full health.
        const d = distance(e, home);
        if (d > 0.5) {
          e.x += ((home.x - e.x) / d) * Math.min(d, dt * 7);
          e.z += ((home.z - e.z) / d) * Math.min(d, dt * 7);
        } else {
          e.evading = false;
          e.hp = e.maxHp;
          e.contributors.clear();
        }
        continue;
      }
      // Proximity aggro: creatures notice players inside their level-scaled radius.
      for (const p of inst ? online : this.playerGrid.near(e.x, e.z, 14))
        if (
          !p.dead &&
          !p.travel &&
          !inSanctuary(p) &&
          !e.threat.has(p.id) &&
          distance(e, p) < Math.min(14, aggroRadius(e.level ?? 1, fightLevel(p)) * (!inst && !e.worldBoss && this.night ? NIGHT.notice : 1) * (!inst && !e.worldBoss && this.hidden.has(e.zoneId) ? THICK_NOTICE : 1))
        )
          this.addThreat(e, p, 1, now);
      // Drop players who died, left, or fled into the camp's sanctuary.
      for (const id of e.threat.keys()) {
        const p = this.players.get(id);
        if (!p || p.dead || p.travel || now - p.seen >= 15000 || inSanctuary(p) || zoneOf(p) !== zoneOf(e)) e.threat.delete(id);
      }
      let target = null,
        top = -1;
      for (const [id, amount] of e.threat)
        if (amount > top) {
          top = amount;
          target = this.players.get(id);
        }
      this.tickDots(e, now);
      if (e.hp <= 0) continue;
      if (e.casting) {
        e.targetId = target?.id ?? null;
        continue;
      }
      // Stunned creatures stand dazed: no moving, no swinging.
      if ((e.stunnedUntil ?? 0) > now) continue;
      if (target && distance(e, home) > (inst ? 70 : LEASH_RANGE)) {
        this.evade(e, now);
        continue;
      }
      if (e.threat.size === 0 && e.contributors.size && e.hp < e.maxHp) {
        this.evade(e, now);
        continue;
      }
      e.targetId = target?.id ?? null;
      if (e.named) this.tells.mind(e, target, now);
      const goal = target ?? {
        x: e.homeX + Math.sin(now / 3200 + e.homeX) * 1.5,
        z: e.homeZ + Math.cos(now / 4000 + e.homeZ) * 1.5,
      };
      const d = distance(e, goal);
      if (d > (target ? (e.boss ? 2.2 : 1.6) : 0.2)) {
        const speed = target ? ms.chaseSpeed : inst ? 0 : 0.7,
          nx = e.x + ((goal.x - e.x) / d) * Math.min(d, dt * speed),
          nz = e.z + ((goal.z - e.z) / d) * Math.min(d, dt * speed);
        if (!inst || walkableAt(nx, nz)) (e.x = nx), (e.z = nz);
        else if (walkableAt(nx, e.z)) e.x = nx;
        else if (walkableAt(e.x, nz)) e.z = nz;
      }
      if (target && d < (e.boss ? 2.8 : MOB_REACH) && now - e.lastAttack > MOB_SWING) {
        const crit = this.roll(0.04),
          damage = Math.max(
            1,
            Math.round(((e.damage ?? ms.damage) * (e.damageScale ?? 1) - stats(target).armor) * (crit ? 1.5 : 1)),
          ),
          taken = this.absorb(target, damage, now, e);
        target.hp -= taken;
        noteTaken(target, taken, now);
        this.dismount(target);
        this.breakRecall(target, now, "you were hit");
        target.eating = null;
        target.combatUntil = now + COMBAT_LINGER;
        e.lastAttack = now;
        if (target.classId === "warrior")
          target.power = Math.min(100, target.power + 4);
        this.event(
          "hit",
          { from: e.id, to: target.id, damage: taken, crit, x: target.x, z: target.z, zone: zoneOf(e) },
          now,
        );
        if (target.hp <= 0) this.killPlayer(target, now);
      }
    }
  }
  save() {
    return {
      product: "hearthwild",
      version: 4,
      resources: this.resources.map((r) => ({ ...r })),
      guilds: this.guilds.save(),
      loot: this.loot,
      fishRecords: this.fishRecords,
      weighIn: this.weighIn,
      courseRecords: this.courseRecords,
      market: this.market,
      worldBoss: this.worldBoss.save(),
      enemies: this.enemies.filter((e) => !e.worldBoss && !e.band && !e.trial && !e.practice).map((e) => ({
        id: e.id,
        x: e.x,
        z: e.z,
        homeX: e.homeX,
        homeZ: e.homeZ,
        hp: e.hp,
        level: e.level,
        respawnAt: e.respawnAt,
        ...(e.grizzled && { grizzled: true }),
        ...(e.anchorX !== undefined ? { anchorX: e.anchorX, anchorZ: e.anchorZ } : {}),
      })),
      players: [...this.players.values()].map((p) => ({
        ...publicPlayer(p),
        ...(p.instance ? (({ door }) => ({ x: door.x, z: door.z - 2.5 }))(dungeonOf(p.instance) ?? CRYPT) : {}),
        instance: null,
        partyId: null,
        guild: undefined,
        charter: p.charter ?? null,
        casting: null,
        inCombat: false,
        sitting: false,
        keyHash: p.keyHash,
        accountId: p.accountId ?? null,
        professions: p.professions,
        buyback: p.buyback,
        potionReadyAt: p.potionReadyAt,
        inventory: p.inventory,
        equipment: p.equipment,
        quests: p.quests,
        explored: p.explored,
        riding: !!p.riding,
        swift: !!p.swift,
        pages: p.pages ?? [],
        bounties: p.bounties ?? null,
        ledger: p.ledger ?? {},
        strays: p.strays ?? null,
        trials: p.trials ?? {},
        garden: p.garden ?? [],
        standing: p.standing ?? {},
        parcel: p.parcel ?? null,
        parcels: p.parcels ?? null,
        strongboxes: p.strongboxes ?? null,
        wisps: p.wisps ?? null,
        orders: p.orders ?? null,
        lantern: !!p.lantern,
        fishRecords: p.fishRecords ?? {},
        times: p.times ?? {},
        omenWeek: p.omenWeek ?? null,
        courseTimes: p.courseTimes ?? {},
        courseMedals: p.courseMedals ?? {},
        coursesRun: p.coursesRun ?? null,
        notes: p.notes ?? [],
        talentsOther: p.talentsOther ?? {},
        talentSet: p.talentSet ?? 0,
        home: p.home ?? "camp",
        waystoneReadyAt: p.waystoneReadyAt ?? 0,
        talents: p.talents ?? {},
        achievements: p.achievements ?? {},
        tally: p.tally ?? {},
        title: p.title ?? null,
        mail: p.mail ?? [],
        ignored: p.ignored ?? [],
        friends: p.friends ?? [],
        played: p.played ?? 0,
        levelPlayed: p.levelPlayed ?? 0,
        xpSpare: p.xpSpare ?? 0,
        rested: p.rested ?? 0,
        wellFed: p.wellFed ?? null,
        philtre: p.philtre ?? null,
        treasure: p.treasure ?? null,
        companion: COMPANION[p.companion] ? p.companion : null,
        companions: p.companions ?? [],
        bonds: p.bonds ?? {},
        finds: p.finds ?? null,
        outfits: p.outfits ?? [],
        blessing: p.blessing ?? null,
        shrines: p.shrines ?? {},
        peddler: p.peddler ?? null,
        firstDescent: p.firstDescent ?? null,
        vault: p.vault ?? null,
        restAt: p.restAt,
        materials: p.materials,
        xp: p.xp,
        power: p.power,
        cooldowns: p.cooldowns,
      })),
    };
  }
}

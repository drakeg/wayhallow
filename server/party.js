// Groups of up to five adventurers of the same faction. Parties are live-session state
// (not saved): they dissolve on server restart, like an ad-hoc group.
import { randomUUID } from "node:crypto";
import { heading } from "./shrines.js";
import { count as tally } from "./achievements.js";
export const PARTY_SIZE = 5,
  RAID_SIZE = 10;
// How many a group can hold: five, or ten once it has become a raid.
export const sizeOf = (party) => (party?.raid ? RAID_SIZE : PARTY_SIZE);
const INVITE_TTL = 60000;
export const READY_TIME = 30000;
export const PING_TIME = 60000;
// How long a group waits for a leader who has gone before someone else takes over (HW-277).
export const LEAD_WAIT = 120000;

export class Parties {
  constructor(world) {
    this.world = world;
    this.byId = new Map();
  }
  of(p) {
    return p?.partyId ? this.byId.get(p.partyId) ?? null : null;
  }
  members(p) {
    const party = this.of(p);
    return party ? [...party.members].map((id) => this.world.players.get(id)).filter(Boolean) : [p];
  }
  // Party members in the same zone, near enough to share a kill.
  nearby(p, x, z, zone, range = 40) {
    return this.members(p).filter(
      (q) =>
        q &&
        !q.dead &&
        (q.instance ?? null) === (zone ?? null) &&
        Math.hypot(q.x - x, q.z - z) <= range,
    );
  }
  act(p, a, now, fail) {
    const online = (q) => q && now - q.seen < 15000;
    const find = (name) =>
      typeof name === "string"
        ? [...this.world.players.values()].find((q) => q.name.toLowerCase() === name.trim().toLowerCase())
        : null;
    if (a.op === "invite") {
      const q = find(a.name);
      fail(!q || !online(q), "That adventurer isn’t online.");
      fail(q === p, "You can’t invite yourself.");
      fail(q.faction !== p.faction, "You can only group with your own faction.");
      fail(q.partyId, `${q.name} is already in a group.`);
      // Someone who has you on their ignore list hears nothing from you (HW-289).
      fail(this.world.ignores(q, p), `${q.name} isn’t accepting your invitations.`);
      let party = this.of(p);
      if (party) fail(party.leader !== p.id, "Only the group leader can invite.");
      if (party) fail(party.members.size >= sizeOf(party), "Your group is full.");
      if (!party) {
        party = { id: randomUUID(), leader: p.id, members: new Set([p.id]) };
        this.byId.set(party.id, party);
        p.partyId = party.id;
      }
      q.partyInvite = { partyId: party.id, from: p.name, expiresAt: now + INVITE_TTL };
      return { message: `Invited ${q.name} to your group.` };
    }
    if (a.op === "accept") {
      const inv = p.partyInvite,
        party = inv && inv.expiresAt > now ? this.byId.get(inv.partyId) : null;
      p.partyInvite = null;
      fail(!party, "That invitation has expired.");
      fail(p.partyId, "Leave your current group first.");
      fail(party.members.size >= sizeOf(party), "That group is full.");
      party.members.add(p.id);
      p.partyId = party.id;
      this.notify(party, `${p.name} joins the group.`, now);
      return { message: "You joined the group." };
    }
    if (a.op === "decline") {
      const inv = p.partyInvite;
      p.partyInvite = null;
      const leader = inv && this.world.players.get(this.byId.get(inv.partyId)?.leader);
      if (leader) this.world.system(leader, `${p.name} declines your group invitation.`, now);
      this.prune(this.byId.get(inv?.partyId), now);
      return { message: "Invitation declined." };
    }
    if (a.op === "leave") {
      fail(!this.of(p), "You aren’t in a group.");
      this.remove(p, now, `${p.name} leaves the group.`);
      return { message: "You left the group." };
    }
    if (a.op === "kick") {
      const party = this.of(p),
        q = find(a.name);
      fail(!party, "You aren’t in a group.");
      fail(party.leader !== p.id, "Only the group leader can remove members.");
      fail(!q || !party.members.has(q.id) || q === p, "That adventurer isn’t in your group.");
      this.remove(q, now, `${q.name} was removed from the group.`);
      this.world.system(q, "You were removed from the group.", now);
      return { message: `Removed ${q.name} from the group.` };
    }
    if (a.op === "promote") {
      const party = this.of(p),
        q = find(a.name);
      fail(!party || party.leader !== p.id, "Only the group leader can promote.");
      fail(!q || !party.members.has(q.id), "That adventurer isn’t in your group.");
      party.leader = q.id;
      this.notify(party, `${q.name} is now the group leader.`, now);
      return { message: `${q.name} leads the group.` };
    }
    if (a.op === "raid") {
      const party = this.of(p);
      fail(!party || party.leader !== p.id, "Only a group leader can make the group a raid.");
      fail(party.raid, "Your group is already a raid.");
      party.raid = true;
      this.notify(party, `${p.name} has made the group a raid: up to ${RAID_SIZE} can join.`, now);
      return { message: "Your group is now a raid." };
    }
    if (a.op === "ready") return this.readyCheck(p, a, now, fail);
    if (a.op === "ping") return this.ping(p, now, fail);
    fail(true, "Choose invite, accept, decline, leave, kick, promote, raid, ready or ping.");
  }
  // /ping (HW-247): marks where you're standing on your group's maps for a minute.
  ping(p, now, fail) {
    const party = this.of(p);
    fail(!party, "You aren’t in a group.");
    fail(p.instance, "Your group’s maps only show marks out in the open.");
    fail(now - (p.ping?.at ?? -Infinity) < 3000, "Give them a moment to look.", 429);
    p.ping = { x: Math.round(p.x), z: Math.round(p.z), at: now, until: now + PING_TIME };
    for (const q of this.members(p)) {
      if (q === p || now - q.seen >= 15000) continue;
      const d = Math.round(Math.hypot(q.x - p.x, q.z - p.z));
      this.world.system(q, `${p.name} marks a spot on your map${q.instance ? "" : d < 10 ? ", right beside you" : `: ${d} paces to the ${heading(q, p)}`}.`, now);
    }
    return { message: "Marked on your group’s maps for a minute." };
  }
  // Ready check (HW-194): the leader asks, everyone answers, and the group hears the result.
  readyCheck(p, a, now, fail) {
    const party = this.of(p);
    fail(!party, "You aren’t in a group.");
    const check = party.ready;
    if (!check) {
      fail(a.answer === false, "There’s no ready check to answer.");
      fail(party.leader !== p.id, "Only the group leader can start a ready check.");
      party.ready = { until: now + READY_TIME, answers: new Map([[p.id, true]]) };
      this.notify(party, `${p.name} starts a ready check. Answer with /ready or /notready.`, now);
      this.settleReady(party, now);
      return { ready: true };
    }
    check.answers.set(p.id, a.answer !== false);
    this.settleReady(party, now);
    return { ready: a.answer !== false };
  }
  // Ends the check once everyone online has answered, or time is up.
  settleReady(party, now) {
    const check = party?.ready;
    if (!check) return;
    const members = [...party.members].map((id) => this.world.players.get(id)).filter(Boolean),
      silent = members.filter((q) => !check.answers.has(q.id));
    if (now < check.until && silent.some((q) => now - q.seen < 15000)) return;
    party.ready = null;
    const no = members.filter((q) => check.answers.get(q.id) === false),
      names = (list) => list.map((q) => q.name).join(", ");
    this.notify(
      party,
      no.length || silent.length
        ? `Ready check: ${[no.length && `not ready: ${names(no)}`, silent.length && `no answer: ${names(silent)}`].filter(Boolean).join(" · ")}.`
        : "Ready check: everyone is ready!",
      now,
    );
  }
  tick(now) {
    for (const party of this.byId.values()) {
      this.settleReady(party, now);
      this.passLead(party, now);
      // An invitation nobody took used to leave you in a group of one for good (HW-289).
      if (party.members.size < 2) this.prune(party, now);
      else for (const id of party.members) {
        const q = this.world.players.get(id);
        if (q && !q.tally?.grouped) tally(q, "grouped");
      }
    }
  }
  // A leader who's been gone two minutes hands over to whoever has been in the group longest. Without one,
  // nobody could invite, start a ready check or choose the deep descent (HW-277).
  passLead(party, now) {
    const here = (id) => {
      const q = this.world.players.get(id);
      return !!q && now - q.seen < 15000;
    };
    if (here(party.leader)) return void (party.leaderGone = null);
    party.leaderGone ??= now;
    if (now - party.leaderGone < LEAD_WAIT) return;
    const next = [...party.members].find(here);
    if (!next) return;
    party.leader = next;
    party.leaderGone = null;
    this.notify(party, `${this.world.players.get(next).name} now leads the group.`, now);
  }
  remove(p, now, message) {
    const party = this.of(p);
    if (!party) return;
    party.members.delete(p.id);
    p.partyId = null;
    this.world.leavePartyInstance?.(p, party, now);
    if (party.leader === p.id) party.leader = party.members.values().next().value;
    this.notify(party, message, now);
    this.prune(party, now);
  }
  // A group of one dissolves.
  prune(party, now) {
    if (!party || party.members.size > 1) return;
    const hasPendingInvite = [...this.world.players.values()].some((q) => q.partyInvite?.partyId === party.id && q.partyInvite.expiresAt > now);
    if (hasPendingInvite && party.members.size === 1) return;
    for (const id of party.members) {
      const q = this.world.players.get(id);
      if (q) q.partyId = null;
    }
    this.byId.delete(party.id);
  }
  notify(party, text, now) {
    for (const id of party.members) {
      const q = this.world.players.get(id);
      if (q) this.world.system(q, text, now);
    }
  }
  view(p, now) {
    const party = this.of(p);
    if (!party) return null;
    return {
      id: party.id,
      leader: party.leader,
      raid: !!party.raid,
      size: sizeOf(party),
      ready: party.ready ? { until: party.ready.until, answered: party.ready.answers.has(p.id) } : null,
      members: [...party.members]
        .map((id) => this.world.players.get(id))
        .filter(Boolean)
        .map((q) => ({
          id: q.id,
          name: q.name,
          classId: q.classId,
          level: q.level,
          hp: Math.ceil(q.hp),
          maxHp: this.world.maxHp(q),
          power: Math.floor(q.power),
          dead: !!q.dead,
          online: now - q.seen < 15000,
          leader: party.leader === q.id,
          x: q.x,
          z: q.z,
          instance: q.instance ?? null,
          ping: q.ping && q.ping.until > now ? { x: q.ping.x, z: q.ping.z } : null,
        })),
    };
  }
}

// Achievements window (Y): every achievement by category, with progress toward the ones still to
// earn, your points, and a choice of title from the ones you've unlocked.
import { BESTIARY, knownKinds, nextRank, rankFor, slain } from "./bestiary.js";
import { ZONES } from "./terrain.js";
import { PAGES } from "./journal.js";
import { ledger, ledgerGold } from "./ledger.js";
import { placeInZone, standingText } from "./standing.js";
import { ACHIEVEMENTS, CATEGORIES, TITLES, titled } from "./achievements.js";

const el = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};
const day = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function createAchievementsUi({ act, onOpen, focusWorld }) {
  const hud = document.getElementById("hud");
  const win = el("section", "guild-window achievements-window");
  win.id = "achievements-window";
  win.hidden = true;
  win.setAttribute("aria-label", "Achievements");
  hud.append(win);
  let state = null,
    fingerprint = "",
    category = CATEGORIES[0];

  function open() {
    onOpen?.();
    win.hidden = false;
    fingerprint = "";
    render();
  }
  function close() {
    win.hidden = true;
    focusWorld?.();
  }

  function render() {
    if (!state || win.hidden) return;
    const p = state.self,
      got = p.achievements ?? {},
      key = JSON.stringify([got, p.titleId, category, p.level, p.kills, p.tally, p.explored?.length, p.professions, p.coins, p.partyId, p.pages, p.ledger, p.companions, p.shrines?.length, p.standing]);
    if (key === fingerprint) return;
    fingerprint = key;
    win.replaceChildren();
    const earned = ACHIEVEMENTS.filter((a) => got[a.id]),
      points = earned.reduce((n, a) => n + a.points, 0),
      total = ACHIEVEMENTS.reduce((n, a) => n + a.points, 0);
    const header = el("header", "gw-header"),
      title = el("div");
    title.append(el("h2", "", "Achievements"), el("small", "", `${earned.length} of ${ACHIEVEMENTS.length} earned · ${points} / ${total} points`));
    const x = el("button", "gw-close", "×");
    x.type = "button";
    x.onclick = close;
    x.setAttribute("aria-label", "Close achievements");
    header.append(title, x);
    const body = el("div", "gw-body achievements-body");
    // Title choice.
    const row = el("label", "ach-title-row", "Title "),
      pick = el("select");
    pick.append(new Option("No title", ""));
    for (const [id, t] of Object.entries(TITLES)) if (got[id]) pick.append(new Option(titled(p.name, t), id));
    pick.value = p.titleId ?? "";
    pick.disabled = pick.options.length === 1;
    pick.onchange = () => act({ type: "title", id: pick.value || undefined });
    row.append(pick);
    if (pick.disabled) row.append(el("small", "", " Earn achievements marked with a title to unlock them."));
    body.append(row);
    // Category tabs.
    const tabs = el("div", "ach-tabs");
    tabs.setAttribute("role", "tablist");
    for (const c of CATEGORIES) {
      const list = ACHIEVEMENTS.filter((a) => a.category === c),
        b = el("button", `ach-tab${c === category ? " active" : ""}`, `${c} ${list.filter((a) => got[a.id]).length}/${list.length}`);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", c === category);
      b.onclick = () => {
        category = c;
        fingerprint = "";
        render();
      };
      tabs.append(b);
    }
    // The bestiary (HW-225) has a tab of its own.
    // So do the zone ledger (HW-236) and the surveyor's journal (HW-230).
    const books = { Bestiary: [`${knownKinds(p)}/${BESTIARY.length}`, bestiary], Zones: [`${p.ledger?.length ?? 0}/${Object.keys(ZONES).length}`, zones], Journal: [`${p.pages?.length ?? 0}/${PAGES.length}`, journal] };
    for (const [id, [count]] of Object.entries(books)) {
      const book = el("button", `ach-tab${category === id ? " active" : ""}`, `${id} ${count}`);
      book.type = "button";
      book.setAttribute("role", "tab");
      book.setAttribute("aria-selected", category === id);
      book.onclick = () => {
        category = id;
        fingerprint = "";
        render();
      };
      tabs.append(book);
    }
    body.append(tabs);
    if (books[category]) {
      body.append(books[category][1](p));
      win.append(header, body);
      return;
    }
    const list = el("ul", "ach-list");
    for (const a of ACHIEVEMENTS.filter((a) => a.category === category)) {
      const done = !!got[a.id],
        have = Math.min(a.goal, a.progress(p)),
        li = el("li", `ach${done ? " earned" : ""}`),
        text = el("div", "ach-text");
      text.append(el("strong", "", a.name), el("span", "", a.text));
      if (a.title) text.append(el("em", "", `Title: ${titled(p.name, a.title)}`));
      const side = el("div", "ach-side");
      side.append(el("b", "ach-points", String(a.points)));
      if (done) side.append(el("small", "", day(got[a.id])));
      else if (a.goal > 1) {
        const bar = el("div", "ach-bar"),
          fill = el("span");
        fill.style.width = `${(have / a.goal) * 100}%`;
        bar.append(fill);
        bar.title = `${have} / ${a.goal}`;
        side.append(bar, el("small", "", `${have.toLocaleString()} / ${a.goal.toLocaleString()}`));
      }
      li.append(text, side);
      list.append(li);
    }
    body.append(list);
    win.append(header, body);
  }

  // Every zone, and what's left to do in it.
  function zones(p) {
    const list = el("ul", "ach-list");
    for (const [id, z] of Object.entries(ZONES)) {
      const lines = ledger(p, id),
        paid = p.ledger?.includes(id),
        li = el("li", `ach${paid ? " earned" : ""}`),
        text = el("div", "ach-text"),
        side = el("div", "ach-side");
      text.append(el("strong", "", `${z.name} · levels ${z.levels[0]}–${z.levels[1]}`));
      for (const l of lines) text.append(el("span", "", `${l.done ? "✓" : "–"} ${l.text}${l.goal > 1 ? ` (${l.have} / ${l.goal})` : ""}`));
      const place = placeInZone(id);
      text.append(el("em", "", `${place.name}: ${standingText(p, place.id)}`));
      side.append(el("b", "ach-points", `${lines.filter((l) => l.done).length}/${lines.length}`), el("small", "", paid ? "Finished" : `${ledgerGold(id)} gold`));
      li.append(text, side);
      list.append(li);
    }
    return list;
  }
  // The pages you've found, in the order they were written.
  function journal(p) {
    const list = el("ul", "ach-list");
    for (const g of PAGES) {
      const found = p.pages?.includes(g.id),
        li = el("li", `ach${found ? " earned" : ""}`),
        text = el("div", "ach-text");
      text.append(el("strong", "", found ? g.title : "A missing page"), el("span", "", found ? g.text : "Type /journal in its zone for a hint."), el("em", "", ZONES[g.zone].name));
      li.append(text);
      list.append(li);
    }
    return list;
  }
  function bestiary(p) {
    const list = el("ul", "ach-list");
    for (const b of BESTIARY) {
      const kills = slain(p, b.kind),
        rank = rankFor(kills),
        next = nextRank(kills),
        li = el("li", `ach${rank ? " earned" : ""}`),
        text = el("div", "ach-text"),
        side = el("div", "ach-side"),
        [lo, hi] = ZONES[b.zone].levels;
      // Creatures you've never beaten keep their names to themselves.
      text.append(el("strong", "", kills ? b.name : "Not yet met"), el("span", "", `${ZONES[b.zone].name} · levels ${lo}–${hi}`));
      if (rank) text.append(el("em", "", `${rank.name}: +${Math.round(rank.bonus * 100)}% damage against them`));
      if (next) {
        const bar = el("div", "ach-bar"),
          fill = el("span");
        fill.style.width = `${(kills / next.kills) * 100}%`;
        bar.append(fill);
        side.append(bar, el("small", "", `${kills} / ${next.kills}`));
      } else side.append(el("small", "", `${kills.toLocaleString()} beaten`));
      li.append(text, side);
      list.append(li);
    }
    return list;
  }

  return {
    open,
    close,
    toggle: () => (win.hidden ? open() : close()),
    openTab(id) {
      category = id;
      open();
    },
    isOpen: () => !win.hidden,
    update(s) {
      state = s;
      render();
    },
  };
}

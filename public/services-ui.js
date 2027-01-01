import { REAGENTS, REAGENT_IDS } from "./reagents.js";
import { WATERS } from "./fishing.js";
import { placeById, placeOf, priceFor, standingText } from "./standing.js";
import { stackConsumables } from "./ui-model.js";
const $ = (id) => document.getElementById(id),
  el = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
const bonusText = (b) => [b.maxHp && `+${b.maxHp} health`, b.damage && `+${b.damage} damage`, b.armor && `+${b.armor} armor`].filter(Boolean).join(", ");
export function servicesUi({ getState, act, stop, focusWorld }) {
  let mode = "buy",
    // A letter being written survives the window redrawing.
    draft = { to: "", subject: "", body: "", coins: "", item: "" },
    vendor = null,
    // The market board (HW-290), as it was when we last asked, and what we asked for.
    board = null,
    wanted = { shelf: "", search: "" },
    asking = {},
    key = "",
    busy = false;
  const panel = el("section", undefined, "window services-window");
  panel.id = "services-window";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Merchants and professions");
  const head = el("header"),
    title = el("h2", "Trade & professions"),
    close = el("button", "×");
  close.setAttribute("aria-label", "Close trade and professions");
  head.append(title, close);
  const tabs = el("nav"),
    body = el("div", undefined, "services-body"),
    status = el("p", "", "services-status");
  status.setAttribute("role", "status");
  panel.append(head, tabs, body, status);
  $("hud").append(panel);
  const tabButtons = {};
  for (const [id, name] of [
    ["wares", "Today’s pack"],
    ["buy", "Buy"],
    ["sell", "Sell"],
    ["buyback", "Buyback"],
    ["vault", "Vault"],
    ["guild", "Guild vault"],
    ["market", "Market"],
    ["mail", "Mailbox"],
    ["professions", "Professions"],
  ]) {
    const b = el("button", name);
    b.onclick = () => {
      mode = id;
      key = "";
      update();
      if (id === "market") look();
    };
    tabs.append(b);
    tabButtons[id] = b;
  }
  function dismiss() {
    panel.hidden = true;
    focusWorld();
  }
  close.onclick = dismiss;
  async function send(a) {
    if (busy) return;
    busy = true;
    key = "";
    update();
    try {
      const r = await act(a);
      status.textContent = r.message ?? "Done.";
    } catch (e) {
      status.textContent = e.message;
    } finally {
      busy = false;
      redraw();
      if (a.type === "market") look();
    }
  }
  // Draws again even if you were typing: what you typed has been sent (HW-299).
  function redraw() {
    if (body.contains(document.activeElement)) document.activeElement.blur();
    key = "";
    update();
  }
  async function look() {
    try {
      board = (await act({ type: "market", op: "browse", shelf: wanted.shelf || undefined, search: wanted.search })).market;
    } catch (e) {
      board = null;
      status.textContent = e.message;
    }
    if (mode === "market") redraw();
  }
  function button(label, action, disabled = false) {
    const b = el("button", label);
    b.disabled = busy || disabled;
    b.onclick = () => send(action);
    return b;
  }
  // Make one, or as many as the pouch allows, up to 20 (HW-203).
  function craftButtons(verb, recipe, skilled, needs, spare) {
    const most = skilled ? Math.min(20, ...Object.entries(needs).map(([k, n]) => Math.floor(spare(k) / n))) : 0;
    return [
      button(`${verb} 1`, { type: "craft", recipe }, most < 1),
      ...(most > 1 ? [button(`${verb} ${most}`, { type: "craft", recipe, quantity: most })] : []),
    ];
  }
  function row(name, detail, buttons) {
    const r = el("article", undefined, "service-row"),
      copy = el("div");
    copy.append(el("strong", name), el("small", detail));
    r.append(copy, ...buttons);
    body.append(r);
  }
  function update() {
    if (panel.hidden) return;
    const s = getState();
    if (!s) return;
    const p = s.self,
      npc = s.npcs.find((n) => n.id === vendor),
      near = npc && Math.hypot(p.x - npc.x, p.z - npc.z) <= 4.5,
      next = JSON.stringify([
        mode,
        vendor,
        p.coins,
        p.inventory,
        p.buyback,
        p.materials,
        p.professions,
        p.mail,
        p.vault,
        p.guildVault,
        p.wares,
        mode === "market" && board,
        busy,
        near,
      ]);
    if (key === next) return;
    // Don't redraw the letter form under someone typing in it.
    if (["mail", "market"].includes(mode) && [...body.querySelectorAll("form")].some((f) => f.contains(document.activeElement)) && !busy) return;
    key = next;
    title.textContent =
      mode === "professions"
        ? "Professions"
        : `${npc?.name ?? "Merchant"} · ${p.coins} gold`;
    body.replaceChildren();
    for (const [id, b] of Object.entries(tabButtons)) {
      b.classList.toggle("active", mode === id);
      b.disabled = busy || (id !== "professions" && !vendor);
      b.hidden = (id === "wares" && !npc?.peddler) || (id === "guild" && !p.guildInfo);
    }
    if (mode !== "professions" && !near) {
      body.append(el("p", "Talk to a merchant to buy, sell or open your vault: Torren, Mira, Smith Bran or Angler Josse at camp, or any town’s provisioner."));
      return;
    }
    if (mode === "mail") {
      const m = p.mail;
      body.append(el("h3", m.letters.length ? `Your letters (${m.letters.length})` : "Your mailbox is empty."));
      const held = m.letters.filter((l) => l.coins || l.item),
        done = m.letters.filter((l) => l.read && !l.coins && !l.item);
      // Everything at once (HW-297).
      if (held.length > 1 || done.length > 1)
        row("All your letters", `${held.length} with something attached · ${done.length} read and empty`, [
          button("Take everything", { type: "mail", op: "take-all" }, !held.length),
          button("Clear the empty ones", { type: "mail", op: "clear" }, !done.length),
        ]);
      for (const letter of m.letters) {
        const attached = [letter.coins && `${letter.coins} gold`, letter.item && letter.item.name].filter(Boolean).join(" + ");
        row(
          `${letter.read ? "" : "● "}${letter.subject} — from ${letter.from}`,
          `${letter.body || "(no message)"}${attached ? ` · Attached: ${attached}` : ""} · ${new Date(letter.sentAt).toLocaleDateString()}`,
          [
            ...(attached ? [button(`Take ${attached}`, { type: "mail", op: "take", id: letter.id })] : []),
            button("Delete", { type: "mail", op: "delete", id: letter.id }, !!attached),
          ],
        );
        // Opening the mailbox marks letters as read.
        if (!letter.read) act({ type: "mail", op: "read", id: letter.id }).catch(() => {});
      }
      body.append(el("h3", "Send a letter"));
      const form = el("form", undefined, "mail-form"),
        field = (label, input) => {
          const l = el("label", label);
          l.append(input);
          form.append(l);
          return input;
        },
        input = (name, attrs = {}) => {
          const i = Object.assign(document.createElement(attrs.tag ?? "input"), attrs.props ?? {});
          i.value = draft[name];
          i.oninput = () => (draft[name] = i.value);
          return i;
        };
      field("To (character name)", input("to", { props: { maxLength: 24, required: true, autocomplete: "off" } }));
      field("Subject", input("subject", { props: { maxLength: 60 } }));
      field("Message", input("body", { tag: "textarea", props: { maxLength: 500, rows: 3 } }));
      field("Gold to send", input("coins", { props: { type: "number", min: 0, max: Math.max(0, p.coins - 1), placeholder: "0" } }));
      const pick = input("item", { tag: "select" }),
        worn = new Set(Object.values(p.equipment));
      pick.append(el("option", "No item"));
      pick.firstChild.value = "";
      // One line for each kind of supply (HW-229): a letter carries one item.
      for (const i of stackConsumables(p.inventory.filter((i) => !worn.has(i.id) && !i.keep))) {
        if (i.count && i.ids.includes(draft.item)) i.id = draft.item;
        const o = el("option", `${i.name}${i.rarity ? ` (${i.rarity})` : ""}`);
        o.value = i.id;
        pick.append(o);
      }
      pick.value = draft.item;
      field("Attach an item", pick);
      const go = el("button", "Send (1 gold postage)");
      go.type = "submit";
      go.disabled = busy;
      form.append(go);
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (busy) return;
        busy = true;
        try {
          const r = await act({ type: "mail", op: "send", to: draft.to, subject: draft.subject, body: draft.body, coins: Number(draft.coins || 0), item: draft.item || undefined });
          status.textContent = r.message ?? "Sent.";
          draft = { to: "", subject: "", body: "", coins: "", item: "" };
        } catch (err) {
          status.textContent = err.message;
        } finally {
          busy = false;
          redraw();
        }
      };
      body.append(form);
      body.append(el("p", "Treasure from dungeon and raid bosses stays with whoever won it, and can’t be mailed."));
      return;
    }
    // The market (HW-290): what others are selling, what you've put up, and what you could.
    if (mode === "market") {
      const gear = (i) => `${i.rarity} ${i.slot} · level ${i.level} · +${i.damage} damage · +${i.armor} armor · +${i.maxHp} health`,
        left = (t) => `${Math.max(1, Math.ceil((t - s.serverTime) / 3600000))} h left`,
        find = el("form", undefined, "market-find"),
        shelf = el("select"),
        search = Object.assign(el("input"), { placeholder: "Search by name", maxLength: 40, value: wanted.search, type: "search" }),
        go = el("button", "Look");
      shelf.setAttribute("aria-label", "What to look for");
      search.setAttribute("aria-label", "Search by name");
      for (const [v, t] of [["", "Everything"], ["gear", "Gear"], ["supplies", "Supplies"], ["pouch", "Herbs, ore and fish"]]) shelf.append(Object.assign(el("option", t), { value: v }));
      shelf.value = wanted.shelf;
      find.append(shelf, search, go);
      find.onsubmit = (e) => {
        e.preventDefault();
        wanted = { shelf: shelf.value, search: search.value };
        look();
      };
      shelf.onchange = () => find.requestSubmit();
      body.append(find);
      if (!board) {
        body.append(el("p", "Reading the board…"));
        return;
      }
      if (!board.listings.length) body.append(el("p", wanted.shelf || wanted.search ? "Nothing like that on the board." : "Nobody has anything up for sale just now. You could be the first."));
      for (const l of board.listings)
        row(l.name, `${l.item && l.shelf === "gear" ? `${gear(l.item)} · ` : ""}${l.each < l.price ? `${l.each}g each · ` : ""}from ${l.seller} · ${left(l.until)}`, [button(`Buy · ${l.price}g`, { type: "market", op: "buy", id: l.id }, p.coins < l.price)]);
      if (board.total > board.listings.length) body.append(el("p", `…and ${board.total - board.listings.length} more. Search to narrow it down.`));
      body.append(el("h3", `Yours on the board · ${board.mine.length} / ${board.most}`));
      for (const l of board.mine) row(l.name, l.over ? "Didn’t sell. Take it back, or it waits here." : `${l.price} gold · ${left(l.until)}`, [button("Take back", { type: "market", op: "take", id: l.id })]);
      if (!board.mine.length) body.append(el("p", "Nothing yet."));
      body.append(el("h3", "Put something up"), el("p", `Three days on the board, and the gold comes by mail, less ${Math.round(board.cut * 100)}% for the market.`));
      const worn = new Set(Object.values(p.equipment)),
        reserved = ["active", "ready"].includes(p.quests.starleaf.status) ? 4 : 0,
        offer = (id, name, have, detail) => {
          const a = (asking[id] ??= { n: 1, price: "" }),
            r = el("form", undefined, "service-row market-sell"),
            copy = el("div"),
            box = (label, props, set) => {
              const i = Object.assign(el("input"), { type: "number", min: 1, required: true, ...props });
              i.setAttribute("aria-label", label);
              i.oninput = () => set(i.value);
              return i;
            },
            sell = el("button", "Put up");
          a.n = Math.min(a.n, have);
          sell.disabled = busy || board.mine.length >= board.most;
          const note = el("small", detail);
          copy.append(el("strong", `${name}${have > 1 ? ` ×${have}` : ""}`), note);
          const price = box(`Price in gold for ${name}`, { max: 100000, placeholder: "gold", value: a.price }, (v) => (a.price = v));
          r.append(copy, ...(have > 1 ? [box(`How many ${name}`, { max: have, value: a.n }, (v) => (a.n = Number(v)))] : []), price, sell);
          r.onsubmit = (e) => {
            e.preventDefault();
            if (busy) return;
            delete asking[id];
            send({ type: "market", op: "sell", item: id, price: Number(price.value), ...(have > 1 && { quantity: a.n }) });
          };
          body.append(r);
        };
      for (const i of stackConsumables(p.inventory.filter((i) => !worn.has(i.id) && !i.keep && !i.dungeon)))
        offer(i.ids?.[0] ?? i.id, i.name, Math.min(20, i.count ?? 1), `${i.slot === "consumable" ? "" : `${gear(i)} · `}A merchant gives ${i.sell ?? 0}g${i.count > 1 ? " each" : ""}`);
      for (const id of REAGENT_IDS) {
        const have = (p.materials[id] ?? 0) - (id === "starleaf" ? reserved : 0);
        if (have > 0) offer(`reagent-${id}`, REAGENTS[id].name, have, `A merchant gives ${REAGENTS[id].value}g each`);
      }
      return;
    }
    // The vault (HW-211): what you've stored first, then what you could store.
    if (mode === "vault") {
      const v = p.vault;
      if (!v) {
        body.append(el("p", "Opening the vault…"));
        return;
      }
      const move = (op, item, label) => button(label, { type: "vault", op, item }),
        count = (n) => (n > 1 ? ` ×${n}` : ""),
        detail = (i) => (i.slot === "consumable" ? "Stored as one stack" : `${i.rarity} · level ${i.level} · +${i.damage} damage · +${i.armor} armor · +${i.maxHp} health`);
      body.append(el("h3", `In your vault · ${v.used} / ${v.slots} slots`), el("p", `The same vault opens at every merchant. Herbs, ore and fish take no slots, up to ${v.limit} of each.`));
      for (const i of v.items) row(`${i.name}${count(i.count)}`, detail(i), [move("take", i.id, "Take out")]);
      for (const id of REAGENT_IDS.filter((k) => v.pouch[k])) row(`${REAGENTS[id].name} ×${v.pouch[id]}`, `${p.materials[id]} in your pouch`, [move("take", `reagent-${id}`, "Take out")]);
      if (!v.items.length && !Object.keys(v.pouch).length) body.append(el("p", "Nothing yet."));
      body.append(el("h3", "In your bags"));
      if (REAGENT_IDS.some((k) => p.materials[k] > (k === "starleaf" && ["active", "ready"].includes(p.quests.starleaf.status) ? 4 : 0)))
        row("All herbs, ore and fish", "Empties your pouch into the vault, as far as it fits", [button("Store everything", { type: "vault", op: "store-all" })]);
      const worn = new Set(Object.values(p.equipment)),
        reserved = ["active", "ready"].includes(p.quests.starleaf.status) ? 4 : 0;
      for (const i of stackConsumables(p.inventory.filter((i) => !worn.has(i.id)))) row(`${i.name}${count(i.count)}`, detail(i), [move("store", i.ids?.[0] ?? i.id, "Store")]);
      for (const id of REAGENT_IDS.filter((k) => p.materials[k] > (k === "starleaf" ? reserved : 0))) row(`${REAGENTS[id].name} ×${p.materials[id]}`, `${v.pouch[id] ?? 0} in the vault`, [move("store", `reagent-${id}`, "Store all")]);
      return;
    }
    // The guild vault (HW-272): the purse, the shelves, what you could add, and who's been at it.
    if (mode === "guild") {
      const v = p.guildVault;
      if (!v) {
        body.append(el("p", p.guildInfo ? "Opening the guild vault…" : "You aren’t in a guild."));
        return;
      }
      const move = (op, item, label, quantity) => button(label, { type: "guild-vault", op, item, ...(quantity && { quantity }) }, op === "take" && !(item === "gold" ? v.canTakeGold : v.canTake)),
        count = (n) => (n > 1 ? ` ×${n}` : ""),
        detail = (i) => (i.slot === "consumable" ? "Moves up to twenty at a time" : `${i.rarity} · level ${i.level} · +${i.damage} damage · +${i.armor} armor · +${i.maxHp} health`),
        sums = (most) => [10, 100, 1000].filter((n) => n <= most);
      body.append(el("h3", `<${v.name}> · ${v.used} / ${v.slots} slots`), el("p", `Shared by the whole guild, at every merchant. ${v.canTake ? (v.canTakeGold ? "" : "Officers look after the gold.") : "Initiates can put things in, but not take them out."}`));
      row(`Guild purse: ${v.gold} gold`, `You have ${p.coins}`, [...sums(p.coins).map((n) => move("store", "gold", `Put in ${n}`, n)), ...(v.canTakeGold ? sums(v.gold).map((n) => move("take", "gold", `Take ${n}`, n)) : [])]);
      for (const i of v.items) row(`${i.name}${count(i.count)}`, detail(i), [move("take", i.id, "Take out")]);
      for (const id of REAGENT_IDS.filter((k) => v.pouch[k])) row(`${REAGENTS[id].name} ×${v.pouch[id]}`, `${p.materials[id]} in your pouch`, [move("take", `reagent-${id}`, "Take out")]);
      body.append(el("h3", "In your bags"));
      const worn = new Set(Object.values(p.equipment)),
        reserved = ["active", "ready"].includes(p.quests.starleaf.status) ? 4 : 0;
      for (const i of stackConsumables(p.inventory.filter((i) => !worn.has(i.id) && !i.keep && !i.dungeon))) row(`${i.name}${count(i.count)}`, detail(i), [move("store", i.ids?.[0] ?? i.id, "Put in")]);
      for (const id of REAGENT_IDS.filter((k) => p.materials[k] > (k === "starleaf" ? reserved : 0))) row(`${REAGENTS[id].name} ×${p.materials[id]}`, `${v.pouch[id] ?? 0} in the guild vault`, [move("store", `reagent-${id}`, "Put in all")]);
      if (v.log.length) body.append(el("h3", "Lately"));
      for (const l of v.log) body.append(el("p", `${l.name} ${l.storing ? "put in" : "took"} ${l.what} · ${new Date(l.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`));
      return;
    }
    // The peddler's pack (HW-224): different every day, one of each to a customer.
    if (mode === "wares") {
      body.append(el("p", "A different pack every day, and one of each to a customer."));
      for (const w of p.wares ?? [])
        row(
          w.name,
          w.companion ? "Calls a small companion to follow you" : w.map ? "Marks a buried chest on your map" : `${w.rarity} ${w.slot} · level ${w.level} · +${w.damage} damage · +${w.armor} armor · +${w.maxHp} health`,
          [button(w.sold ? "Bought today" : `Buy · ${w.price}g`, { type: "peddle", template: w.template }, w.sold || p.coins < w.price)],
        );
      return;
    }
    if (mode === "buy") {
      // A town that knows you takes something off (HW-260).
      const place = placeOf(s.npcs.find((n) => n.id === vendor));
      body.append(el("p", `${placeById(place).name}: ${standingText(p, place)}`));
      for (const item of s.shop.map((i) => ({ ...i, buy: priceFor(i.buy, p, place) })))
        row(
          item.name,
          `${item.buy} gold · ${item.slot === "consumable" ? item.heal ? `Restores ${item.heal} health` : item.food ? `Restores ${item.food} health while you sit` : `Restores ${item.drink} mana or energy while you sit` : `+${item.damage} damage · +${item.armor} armor · +${item.maxHp} health`}`,
          [
            button(
              `Buy · ${item.buy}g`,
              { type: "buy", vendor, template: item.template },
              p.coins < item.buy, // the server counts bag space, stacks and all (HW-209)
            ),
            // Supplies by the armful (HW-217).
            ...(item.slot === "consumable" ? [5, 20].map((n) => button(`×${n} · ${item.buy * n}g`, { type: "buy", vendor, template: item.template, quantity: n }, p.coins < item.buy * n)) : []),
          ],
        );
      row("Starleaf", "2 gold per sprig · herb pouch", [
        button(
          "Buy Starleaf · 2g",
          { type: "buy", vendor, template: "starleaf" },
          p.coins < 2 || p.materials.starleaf >= 99,
        ),
        ...[5, 20].map((n) => button(`×${n} · ${n * 2}g`, { type: "buy", vendor, template: "starleaf", quantity: n }, p.coins < n * 2 || p.materials.starleaf + n > 99)),
      ]);
    }
    if (mode === "sell") {
      // Herbs: four Starleaf stay reserved while the gathering quest is active.
      const reserve = ["active", "ready"].includes(p.quests.starleaf.status) ? 4 : 0;
      for (const id of REAGENT_IDS) {
        const have = p.materials[id] ?? 0;
        if (!have) continue;
        const herb = REAGENTS[id],
          spare = Math.max(0, have - (id === "starleaf" ? reserve : 0));
        row(
          `${herb.name} ×${have}`,
          `${herb.value} gold each${id === "starleaf" && reserve ? " · Four reserved for your active quest" : ""}`,
          [
            button(`Sell ×1 · ${herb.value}g`, { type: "sell", vendor, item: `reagent-${id}`, quantity: 1 }, spare < 1),
            button(`Sell ×5 · ${herb.value * 5}g`, { type: "sell", vendor, item: `reagent-${id}`, quantity: 5 }, spare < 5),
            button(`Sell all · ${herb.value * spare}g`, { type: "sell", vendor, item: `reagent-${id}`, quantity: Math.max(1, spare) }, spare < 1),
          ],
        );
      }
      const spare = p.inventory.filter((i) => i.rarity === "Uncommon" && i.slot !== "consumable" && i.sell != null && !i.keep && !i.temper && !i.jewel && !Object.values(p.equipment).includes(i.id));
      if (spare.length > 1) {
        const total = spare.reduce((n, i) => n + i.sell, 0);
        row(`Spare Uncommon gear ×${spare.length}`, "Everything Uncommon you aren’t wearing, keeping or tempering. You can buy it back.", [
          button(`Sell all · ${total}g`, { type: "sell", vendor, spare: true }),
        ]);
      }
      for (const item of stackConsumables(p.inventory)) {
        const price = item.sell,
          worn = Object.values(p.equipment).includes(item.id);
        // Supplies are listed by the stack, and can go all at once (HW-229).
        if (item.count) {
          const sell = (n, text) => button(`${text} · ${price * n}g`, { type: "sell", vendor, item: item.ids[0], quantity: n });
          row(`${item.name} ×${item.count}`, `${price} gold each`, [sell(1, "Sell ×1"), ...(item.count > 1 ? [sell(item.count, "Sell all")] : [])]);
          continue;
        }
        row(
          item.name,
          `${price} gold${worn ? " · Equipped; take it off before selling." : item.keep ? " · ★ Marked to keep" : ""}`,
          [
            button(
              `Sell ${item.name} · ${price}g`,
              { type: "sell", vendor, item: item.id },
              worn || !!item.keep,
            ),
          ],
        );
      }
      if (!p.inventory.length)
        body.append(
          el("p", "Spare gear and crafted potions can be sold here."),
        );
    }
    if (mode === "buyback") {
      if (!p.buyback.length)
        body.append(
          el(
            "p",
            "The last things you sell (ten or more) appear here for buyback at the price paid to you.",
          ),
        );
      for (const i of p.buyback)
        row(i.name, `${i.price} gold`, [
          button(
            `Buy back ${i.name} · ${i.price}g`,
            { type: "buyback", vendor, item: i.id },
            p.coins < i.price,
          ),
        ]);
    }
    if (mode === "professions") {
      body.append(
        el(
          "p",
          "Learn professions free: Herbalism and Alchemy from Mira, Mining and Blacksmithing from Smith Bran, Fishing and Cooking from Angler Josse, all at Wayfarer’s Camp. Every zone has its own herb and many have an ore; open the map (M) and turn on Herbs & ore to find them. Four Starleaf stay reserved while your gathering quest is active.",
        ),
      );
      const PROFS = [
        ["herbalism", "Herbalism", "herbalist", "Mira"],
        ["alchemy", "Alchemy", "herbalist", "Mira"],
        ["mining", "Mining", "smith", "Smith Bran"],
        ["blacksmithing", "Blacksmithing", "smith", "Smith Bran"],
        ["fishing", "Fishing", "angler", "Angler Josse"],
        ["cooking", "Cooking", "angler", "Angler Josse"],
      ];
      for (const [id, name, teacher, who] of PROFS)
        row(
          name,
          p.professions[id]
            ? `Skill ${p.professions[id]} / 100${id === "fishing" ? ` · Next: ${WATERS.filter((w) => w.skill > p.professions.fishing).sort((a, b) => a.skill - b.skill).map((w) => `${w.name} at ${w.skill}`)[0] ?? "every water is open to you"}` : ""}`
            : `Not learned · Speak to ${who} at camp.`,
          [
            button(
              p.professions[id] ? "Learned" : "Learn free",
              { type: "learn", vendor: teacher, profession: id },
              !!p.professions[id] || vendor !== teacher || !near,
            ),
          ],
        );
      const reserve = ["active", "ready"].includes(p.quests.starleaf.status) ? 4 : 0,
        spare = (id) => (p.materials[id] ?? 0) - (id === "starleaf" ? reserve : 0);
      for (const [id, r] of Object.entries(s.recipes))
        row(
          r.name,
          `${Object.entries(r.herbs).map(([h, n]) => `${n} ${REAGENTS[h].name} (${p.materials[h] ?? 0})`).join(" + ")} → ${r.philtre ? `${bonusText(r.philtre)} for 30 minutes · level ${r.level}` : `restores ${r.heal} health`} · Requires Alchemy ${r.skill}`,
          craftButtons("Craft", id, p.professions.alchemy >= r.skill, r.herbs, spare),
        );
      if (s.smithing) {
        body.append(el("h3", "Blacksmithing"));
        // Break spare gear down for ore (HW-223).
        const scrap = p.inventory.filter((i) => i.rarity === "Uncommon" && i.salvage && !i.keep && !i.temper && !i.jewel && !Object.values(p.equipment).includes(i.id));
        if (scrap.length) {
          const ore = {};
          for (const { salvage: y } of scrap) ore[y.ore] = (ore[y.ore] ?? 0) + y.count;
          row(`Salvage spare Uncommon gear ×${scrap.length}`, `For ${Object.entries(ore).map(([o, n]) => `${n} ${REAGENTS[o].name}`).join(", ")}. Can’t be undone. Salvage single pieces from your bags.`, [button("Salvage all", { type: "salvage", spare: true })]);
        }
        for (const [id, r] of Object.entries(s.smithing))
          row(
            r.name,
            `${Object.entries(r.ores).map(([o, n]) => `${n} ${REAGENTS[o].name} (${p.materials[o] ?? 0})`).join(" + ")} → Rare ${r.slot}, level ${r.level} · Requires Blacksmithing ${r.skill}`,
            craftButtons("Forge", id, p.professions.blacksmithing >= r.skill, r.ores, spare),
          );
      }
      if (s.cooking) {
        body.append(el("h3", "Cooking"));
        for (const [id, r] of Object.entries(s.cooking))
          row(
            r.name,
            `${Object.entries(r.fish).map(([f, n]) => `${n} ${REAGENTS[f].name} (${p.materials[f] ?? 0})`).join(" + ")} → well fed: +${r.meal.maxHp} health, +${r.meal.damage} damage for 30 minutes · level ${r.level} · Requires Cooking ${r.skill}`,
            craftButtons("Cook", id, p.professions.cooking >= r.skill, r.fish, spare),
          );
      }
      body.append(
        el(
          "p",
          "Craft anywhere with K. Use healing draughts from Bags; potions share a 20-second cooldown. Philtres last half an hour, one at a time, alongside a meal. Blacksmiths can temper gear from their bags (B).",
        ),
      );
    }
  }
  return {
    open(next = "buy", npc = null) {
      stop();
      vendor = npc;
      mode = next;
      panel.hidden = false;
      key = "";
      status.textContent = "";
      board = null;
      update();
      close.focus();
    },
    close: dismiss,
    isOpen: () => !panel.hidden,
    update,
  };
}

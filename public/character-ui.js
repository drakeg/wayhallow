import { iconStyle } from "./hud.js";
import { COMPANION } from "./companions.js";
import { bondText } from "./bonds.js";
const $ = (id) => document.getElementById(id),
  el = (tag, text) => {
    const e = document.createElement(tag);
    e.textContent = text;
    return e;
  };
export function characterUi({
  getState,
  closeOthers,
  clearMovement,
  focusWorld,
  act,
}) {
  let fingerprint = "",
    outfitName = "";
  function update() {
    const s = getState();
    if (!s || $("character-sheet").hidden) return;
    const p = s.self,
      key = JSON.stringify([
        p.level,
        p.xp,
        p.stats,
        p.pace,
        p.hp,
        p.power,
        p.equipment,
        p.inventory,
        p.professions,
        p.wellFed && Math.ceil((p.wellFed.until - s.serverTime) / 60000),
        p.philtre && Math.ceil((p.philtre.until - s.serverTime) / 60000),
        p.quests,
        p.companions,
        p.companion,
        p.bonds,
        p.outfits,
        p.set,
        p.shrines?.length,
        p.blessing && Math.ceil((p.blessing.until - s.serverTime) / 60000),
      ]);
    // Don't redraw under someone naming an outfit.
    if (key === fingerprint || document.activeElement?.id === "outfit-name") return;
    fingerprint = key;
    $("sheet-name").textContent = p.name + " · Character";
    $("character-info").replaceChildren();
    const baseDamage = 20 + (p.level - 1) * 2,
      baseHealth = 100 + (p.level - 1) * 10;
    const rows = [
      ["Class", `Level ${p.level} ${s.classes[p.classId].name}`],
      ["Allegiance", p.faction === "dawnward" ? "Dawnward" : "Mossbound"],
      ["Experience", `${p.xp} / ${p.xpNeeded} to next level`],
      ["Health", `${Math.ceil(p.hp)} / ${p.stats.maxHp}`],
      [s.classes[p.classId].resource, `${Math.floor(p.power)} / 100`],
      [
        "Weapon damage",
        p.pace ? String(p.stats.damage) : `${p.stats.damage} (${baseDamage} base + ${p.stats.damage - baseDamage} gear and bonuses)`,
      ],
      ["Armor", `${p.stats.armor} · reduces each creature hit`],
      // Held down to a friend's level, there's no telling your gear from the rest (HW-300).
      p.pace ? ["Keeping pace", `with ${p.pace.name}, at level ${p.pace.level}`] : ["Bonus health", `+${p.stats.maxHp - baseHealth} from gear and bonuses`],
      ["Creatures defeated", String(p.kills)],
      [
        "Completed quests",
        String(
          Object.values(p.quests).filter((q) => q.status === "complete").length,
        ),
      ],
      ["Herbalism", `${p.professions.herbalism}/100`],
      ["Alchemy", `${p.professions.alchemy}/100`],
      ["Mining", `${p.professions.mining ?? 0}/100`],
      ["Blacksmithing", `${p.professions.blacksmithing ?? 0}/100`],
      ["Fishing", `${p.professions.fishing ?? 0}/100`],
      ["Cooking", `${p.professions.cooking ?? 0}/100`],
      ...(p.wellFed ? [["Well fed", `${p.wellFed.name}: +${p.wellFed.maxHp} health, +${p.wellFed.damage} damage · ${Math.max(1, Math.ceil((p.wellFed.until - s.serverTime) / 60000))} min left`]] : []),
      ...(p.philtre ? [["Philtre", `${p.philtre.name} · ${Math.max(1, Math.ceil((p.philtre.until - s.serverTime) / 60000))} min left`]] : []),
      ...(p.blessing ? [["Blessing", `${p.blessing.from}: +10% experience and gold · ${Math.max(1, Math.ceil((p.blessing.until - s.serverTime) / 60000))} min left`]] : []),
      ...(p.set?.id ? [["Matched set", `${p.set.name} ${p.set.pieces}/3: +4% health${p.set.pieces > 2 ? ", +4% damage" : " (all three: +4% damage too)"}`]] : []),
      ["Gold", String(p.coins)],
    ];
    const dl = el("dl", "");
    for (const [name, value] of rows)
      dl.append(el("dt", name), el("dd", value));
    $("character-info").append(dl);
    const button = (text, action, on) => {
      const b = el("button", text);
      if (on !== undefined) b.setAttribute("aria-pressed", on);
      b.onclick = () => act(action);
      return b;
    };
    // Outfits (HW-226).
    const outfits = el("section", "");
    outfits.className = "sheet-extras";
    outfits.append(el("h3", "Outfits"));
    for (const o of p.outfits ?? []) {
      const row = el("div", "");
      row.append(button(`${o.worn ? "✓ " : ""}${o.name}`, { type: "outfit", op: "wear", name: o.name }, o.worn), button("Forget", { type: "outfit", op: "forget", name: o.name }));
      row.title = `${o.pieces.join(", ")}${o.missing ? ` · ${o.missing} not in your bags` : ""}`;
      outfits.append(row);
    }
    const form = el("form", ""),
      input = el("input", ""),
      save = el("button", "Save what I’m wearing");
    Object.assign(input, { id: "outfit-name", maxLength: 20, required: true, placeholder: "Outfit name", value: outfitName, autocomplete: "off" });
    input.setAttribute("aria-label", "Outfit name");
    input.oninput = () => (outfitName = input.value);
    save.type = "submit";
    form.append(input, save);
    form.onsubmit = (e) => {
      e.preventDefault();
      act({ type: "outfit", op: "save", name: outfitName });
      outfitName = input.value = "";
      input.blur();
    };
    outfits.append(form);
    // Companions (HW-220).
    const pets = el("section", "");
    pets.className = "sheet-extras";
    pets.append(el("h3", `Companions · ${p.companions?.length ?? 0} of ${Object.keys(COMPANION).length}`));
    const row = el("div", "");
    for (const id of p.companions ?? []) row.append(button(COMPANION[id].name, { type: "companion", id: p.companion === id ? null : id }, p.companion === id));
    pets.append(p.companions?.length ? row : el("p", "None yet. Their whistles turn up in buried chests, on named creatures and in the peddler’s pack."));
    if (p.companion) pets.append(el("p", `${COMPANION[p.companion].name}: ${bondText(p, p.companion)}`));
    $("character-info").append(outfits, pets);
    $("worn-items").replaceChildren();
    for (const slot of ["weapon", "chest", "charm"]) {
      const item = p.inventory.find((i) => i.id === p.equipment[slot]),
        b = el("button", "");
      const icon = el("span", "");
      icon.className = "gear-icon";
      if (item)
        Object.assign(
          icon.style,
          iconStyle(slot === "weapon" ? 0 : slot === "chest" ? 2 : 11),
        );
      const text = el(
        "span",
        `${slot.toUpperCase()}\n${item ? item.name : "Empty slot"}`,
      );
      b.append(icon, text);
      b.title = item
        ? `${item.rarity}: +${item.damage} damage, +${item.armor} armor, +${item.maxHp} health`
        : "Equip an item from Bags";
      b.onclick = () => {
        $("character-help").textContent = item
          ? `${item.name}: +${item.damage} damage · +${item.armor} armor · +${item.maxHp} maximum health`
          : "Find loot and equip it from your backpack.";
      };
      $("worn-items").append(b);
    }
  }
  function toggle() {
    const open = $("character-sheet").hidden;
    closeOthers();
    clearMovement();
    $("bag").hidden = true;
    $("character-sheet").hidden = !open;
    fingerprint = "";
    if (open) {
      update();
      $("character-close").focus();
    } else focusWorld();
  }
  $("character-close").onclick = () => {
    $("character-sheet").hidden = true;
    focusWorld();
  };
  return { toggle, update };
}

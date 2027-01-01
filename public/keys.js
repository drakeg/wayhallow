// Your own keys (HW-291). The game goes on listening for the keys it always did; this turns the key you
// pressed into the one that used to do that job. Choosing a key that's taken swaps the two, so nothing
// ever ends up without a key, or two things on one.
const STORE = "wayhallow-keys";
export const ACTIONS = [
  ["Moving", [["KeyW", "Forward"], ["KeyS", "Back"], ["KeyA", "Turn left"], ["KeyD", "Turn right"], ["KeyQ", "Step left"], ["KeyE", "Step right"], ["Space", "Jump"], ["KeyR", "Autorun"], ["KeyU", "Mount"], ["KeyH", "Waystone"]]],
  ["Action bar", [["Digit1", "Slot 1"], ["Digit2", "Slot 2"], ["Digit3", "Slot 3"], ["Digit4", "Slot 4"], ["Digit5", "Attack"], ["Digit6", "Slot 6"], ["Digit7", "Slot 7"], ["Digit8", "Slot 8"], ["Digit9", "Slot 9"], ["Digit0", "Slot 10"], ["Minus", "Slot 11"], ["Equal", "Slot 12"], ["KeyG", "Slot 13"]]],
  ["Doing and looking", [["KeyF", "Interact"], ["KeyN", "Lantern"], ["KeyV", "Camera view"], ["KeyB", "Bags"], ["KeyC", "Character"], ["KeyP", "Spells"], ["KeyK", "Professions"], ["KeyM", "Map"], ["KeyL", "Quests"], ["KeyJ", "Guild"], ["KeyO", "Dungeon Finder"], ["KeyY", "Achievements"]]],
];
const DEFAULTS = ACTIONS.flatMap(([, list]) => list.map(([code]) => code));
const SHOWN = { Minus: "−", Equal: "=", BracketLeft: "[", BracketRight: "]", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", Backslash: "\\", Backquote: "`", IntlBackslash: "§", CapsLock: "Caps" };
// Letters, digits, punctuation, the number pad and Space. Everything else has a job that can't move.
export const canBind = (code) => /^(Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal)|Space)$/.test(code) || (Object.hasOwn(SHOWN, code) && code !== "CapsLock");
export const keyName = (code) => SHOWN[code] ?? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Num ");

export function createKeys(saved = {}) {
  // What was asked for, by the key that used to do it: only the ones that have moved.
  const moved = new Map();
  const of = (action) => moved.get(action) ?? action,
    holder = (code) => DEFAULTS.find((a) => of(a) === code) ?? null;
  const set = (action, code) => (action === code ? moved.delete(action) : moved.set(action, code));
  function bind(action, code) {
    if (!DEFAULTS.includes(action) || !canBind(code)) return false;
    const other = holder(code),
      old = of(action);
    set(action, code);
    if (other && other !== action) set(other, old);
    return true;
  }
  // Anything odd in what was saved is left out, rather than taking the keyboard with it.
  const good = Object.entries(saved && typeof saved === "object" ? saved : {}).filter(([a, c]) => DEFAULTS.includes(a) && typeof c === "string" && canBind(c));
  for (const [a, c] of good) set(a, c);
  if (new Set(DEFAULTS.map(of)).size < DEFAULTS.length) moved.clear();
  return {
    of,
    bind,
    reset: () => moved.clear(),
    changed: () => moved.size > 0,
    save: () => Object.fromEntries(moved),
    // The key you pressed → the key the game listens for, or null for one that's been moved away from.
    resolve: (code) => holder(code) ?? (DEFAULTS.includes(code) ? null : code),
  };
}
export function loadKeys() {
  try {
    return createKeys(JSON.parse(localStorage.getItem(STORE) ?? "{}"));
  } catch {
    return createKeys();
  }
}
export function storeKeys(keys) {
  try {
    localStorage.setItem(STORE, JSON.stringify(keys.save()));
  } catch {}
}

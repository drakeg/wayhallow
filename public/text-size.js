// Text size (HW-306): bigger words in the chat, your quests and every window. Kept in this browser.
const STORE = "wayhallow-text";
export const TEXT_SIZES = [
  ["normal", "Normal"],
  ["large", "Large"],
  ["larger", "Larger"],
];
export function loadTextSize(store = globalThis.localStorage) {
  try {
    const size = store.getItem(STORE);
    return TEXT_SIZES.some(([id]) => id === size) ? size : "normal";
  } catch {
    return "normal";
  }
}
export function setTextSize(size) {
  document.body.dataset.text = size;
  try {
    localStorage.setItem(STORE, size);
  } catch {}
}

import { TEXT_SIZES } from "./text-size.js";
const el = (tag, text) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  return e;
};
export function gameMenu({
  stop,
  resume,
  characters,
  logout,
  quit,
  camera,
  getCamera,
  graphics,
  sound,
  keys,
  photo,
  text,
}) {
  const d = el("dialog");
  d.id = "game-menu";
  d.setAttribute("aria-label", "Game menu");
  const h = el("h2", "Wayhallow"),
    note = el("p", "The online world continues while this menu is open.");
  d.append(h, note);
  const button = (text, fn) => {
    const b = el("button", text);
    b.onclick = async () => {
      try {
        await fn();
      } catch (e) {
        status.textContent = e.message;
      }
    };
    d.append(b);
    return b;
  };
  button("Resume", () => close());
  button("Character selection", () => {
    close();
    characters();
  });
  button("Log out", async () => {
    close();
    await logout();
  });
  if (photo)
    button("Take a photograph", () => {
      close();
      photo();
    });
  const label = el("label", "Camera view"),
    select = el("select");
  select.id = "camera-view";
  label.htmlFor = select.id;
  for (const [value, text] of [
    ["orbit", "Orbit · independent camera"],
    ["follow", "Follow behind character"],
    ["first", "First person"],
  ]) {
    const o = el("option", text);
    o.value = value;
    select.append(o);
  }
  select.onchange = () => camera({ mode: select.value });
  d.append(label, select);
  const sensitivityLabel = el("label", "Mouse sensitivity"),
    range = el("input");
  range.type = "range";
  range.min = "0.002";
  range.max = "0.012";
  range.step = "0.001";
  range.id = "mouse-sensitivity";
  sensitivityLabel.htmlFor = range.id;
  range.oninput = () => camera({ sensitivity: Number(range.value) });
  d.append(
    sensitivityLabel,
    range,
    el(
      "p",
      "Arrow keys, or the keys below: move relative to your view. Drag left or right mouse: orbit and tilt. Right-drag: turn character with camera. Wheel: zoom.",
    ),
  );
  if (graphics) {
    const gl = el("label", "Graphics quality"),
      gs = el("select");
    gs.id = "graphics-quality";
    gl.htmlFor = gs.id;
    for (const [value, text] of [
      ["high", "High · shadows, dense foliage"],
      ["low", "Low · faster on older computers"],
    ]) {
      const o = el("option", text);
      o.value = value;
      gs.append(o);
    }
    gs.value = graphics.current;
    gs.onchange = () => {
      graphics.set(gs.value);
      status.textContent = "Graphics setting saved. It applies the next time the world loads.";
    };
    d.append(gl, gs);
  }
  // Text size (HW-306).
  if (text) {
    const tl = el("label", "Text size"),
      ts = el("select");
    ts.id = "text-size";
    tl.htmlFor = ts.id;
    for (const [value, name] of TEXT_SIZES) {
      const o = el("option", name);
      o.value = value;
      ts.append(o);
    }
    ts.value = text.current;
    ts.onchange = () => text.set(ts.value);
    d.append(tl, ts);
  }
  // Sound (HW-148): one slider per part of the mix, saved in this browser.
  if (sound) {
    for (const [key, text] of [
      ["master", "Volume"],
      ["music", "Music"],
      ["ambience", "Ambient sound"],
      ["effects", "Sound effects"],
    ]) {
      const l = el("label", text),
        r = el("input");
      Object.assign(r, { type: "range", min: "0", max: "1", step: "0.05", id: `volume-${key}` });
      l.htmlFor = r.id;
      r.value = String(sound.get()[key]);
      r.oninput = () => sound.set(key, Number(r.value));
      d.append(l, r);
    }
  }
  // Your own keys (HW-291): press a button, then the key you want for it.
  let waiting = null;
  function stopWaiting() {
    if (waiting) waiting.b.textContent = keys.name(waiting.action);
    waiting?.b.classList.remove("waiting");
    waiting = null;
  }
  if (keys) {
    const box = el("details"),
      said = el("p", "Press one, then the key you want for it. If that key’s taken, the two swap."),
      all = [],
      refresh = () => {
        for (const { b, action, text } of all) {
          b.textContent = keys.name(action);
          b.setAttribute("aria-label", `${text}: ${keys.name(action)}. Press to change`);
        }
        usual.disabled = !keys.changed();
      },
      usual = el("button", "Back to the usual keys");
    box.id = "key-bindings";
    said.setAttribute("role", "status");
    box.append(el("summary", "Keys"), said);
    for (const [group, list] of keys.groups) {
      const grid = el("div");
      box.append(el("h3", group), grid);
      for (const [action, text] of list) {
        const row = el("div"),
          b = el("button");
        b.type = "button";
        b.dataset.action = action;
        b.onclick = () => {
          stopWaiting();
          waiting = { b, action };
          b.textContent = "…";
          b.classList.add("waiting");
          said.textContent = `Press a key for “${text}”, or Esc to leave it.`;
        };
        b.onblur = () => waiting?.b === b && stopWaiting();
        row.append(el("span", text), b);
        grid.append(row);
        all.push({ b, action, text });
      }
    }
    usual.type = "button";
    usual.onclick = () => {
      keys.reset();
      refresh();
      said.textContent = "The usual keys are back.";
    };
    box.append(usual);
    refresh();
    d.append(box);
    // Ahead of everything else, so the key you're choosing doesn't also do its old job.
    addEventListener(
      "keydown",
      (e) => {
        if (!waiting || !d.open) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
        if (e.key === "Escape") {
          said.textContent = "Left as it was.";
          return stopWaiting();
        }
        if (!keys.can(e.code)) return void (said.textContent = "That key has a job of its own. Try a letter, a number or a symbol.");
        const { action } = waiting;
        stopWaiting();
        keys.bind(action, e.code);
        refresh();
        said.textContent = `Done: ${all.find((x) => x.action === action).text} is ${keys.name(action)}.`;
      },
      true,
    );
  }
  const q = button("Quit game", () => quit());
  q.title = "Quit the desktop app; in a browser this returns to sign-in.";
  const status = el("p");
  status.setAttribute("role", "status");
  d.append(status);
  document.getElementById("hud").append(d);
  function close() {
    stopWaiting();
    d.close();
    resume();
  }
  function open() {
    stop();
    const c = getCamera();
    select.value = c.mode;
    range.value = c.sensitivity;
    status.textContent = "";
    d.showModal();
    d.querySelector("button").focus();
  }
  d.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  return {
    open,
    close,
    toggle() {
      d.open ? close() : open();
    },
    isOpen: () => d.open,
  };
}

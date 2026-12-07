// Original creature models, built from simple shapes in code (HW-110): wolves, boars, bears,
// big cats and lizards. No outside art. Each returns the same rig interface as the character
// models (root, update, attack, die, revive...), faces +z, and stands about `size` × its base
// height. Legs swing in a trot, the body bobs, the tail sways; attacks lunge, deaths roll over.
import * as THREE from "./vendor/three.module.js";

const mats = new Map();
function material(color) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true }));
  return mats.get(color);
}
const shade = (hex, k) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
const lift = (hex, k) => "#" + new THREE.Color(hex).lerp(new THREE.Color("#f4ead8"), k).getHexString();

function part(parent, geometry, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cone = (r, h, s = 5) => new THREE.ConeGeometry(r, h, s);
const ball = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);

// A leg with a hip pivot and a knee: swings forward and back from the hip, bends at the knee.
function leg(parent, x, y, z, upper, lower, thick, color, paw) {
  const hip = new THREE.Group();
  hip.position.set(x, y, z);
  parent.add(hip);
  part(hip, box(thick, upper, thick), color, 0, -upper / 2, 0);
  const knee = new THREE.Group();
  knee.position.y = -upper;
  hip.add(knee);
  part(knee, box(thick * 0.8, lower, thick * 0.8), color, 0, -lower / 2, 0);
  part(knee, box(thick * 1.1, thick * 0.5, thick * 1.5), paw, 0, -lower, thick * 0.25);
  return { hip, knee };
}

// Body plans: proportions and extras for each kind of beast.
const PLANS = {
  wolf: { len: 0.95, girth: 0.34, height: 0.62, legs: [0.3, 0.28], thick: 0.09, neck: 0.22, head: 0.24, snout: 0.22, ears: "point", tail: { len: 0.5, thick: 0.08, droop: -0.55 }, gait: 9 },
  boar: { len: 0.95, girth: 0.5, height: 0.5, legs: [0.18, 0.18], thick: 0.11, neck: 0.08, head: 0.32, snout: 0.2, ears: "flap", tusks: true, ridge: true, tail: { len: 0.18, thick: 0.04, droop: -1.1 }, gait: 11 },
  bear: { len: 1.15, girth: 0.62, height: 0.78, legs: [0.3, 0.28], thick: 0.17, neck: 0.16, head: 0.34, snout: 0.16, ears: "round", hump: true, tail: { len: 0.1, thick: 0.08, droop: -0.9 }, gait: 6.5 },
  cat: { len: 1.0, girth: 0.3, height: 0.58, legs: [0.29, 0.27], thick: 0.08, neck: 0.16, head: 0.24, snout: 0.1, ears: "tuft", tail: { len: 0.75, thick: 0.06, droop: -0.25 }, gait: 8.5 },
  lizard: { len: 1.2, girth: 0.3, height: 0.3, legs: [0.14, 0.14], thick: 0.08, neck: 0.12, head: 0.24, snout: 0.22, ears: null, spines: true, sprawl: true, tail: { len: 1.0, thick: 0.13, droop: -0.12 }, gait: 10 },
};
export const BEAST_KINDS = Object.keys(PLANS);

export function buildBeast(kind, { tint = "#8a6a4a", size = 1 } = {}) {
  const plan = PLANS[kind];
  if (!plan) return null;
  const root = new THREE.Group(),
    body = new THREE.Group(),
    dark = shade(tint, 0.62),
    pale = lift(tint, 0.35),
    horn = "#e9dfc6",
    eye = "#1b140e";
  root.add(body);
  body.scale.setScalar(size);
  // Sprawling legs splay out to the side, so they stand lower than their length.
  const legLen = (plan.legs[0] + plan.legs[1]) * (plan.sprawl ? Math.cos(0.9) : 1),
    torsoY = legLen + plan.girth * 0.35,
    half = plan.len / 2;
  // Torso: a chest, a belly and haunches, so the outline isn't a single box.
  const torso = new THREE.Group();
  torso.position.y = torsoY;
  body.add(torso);
  part(torso, box(plan.girth, plan.girth * 0.95, plan.len * 0.55), tint, 0, 0.02, half * 0.35);
  part(torso, box(plan.girth * 0.92, plan.girth * 0.85, plan.len * 0.5), tint, 0, 0, -half * 0.35);
  part(torso, box(plan.girth * 0.7, plan.girth * 0.25, plan.len * 0.8), pale, 0, -plan.girth * 0.42, 0);
  if (plan.hump) part(torso, ball(plan.girth * 0.42), tint, 0, plan.girth * 0.42, half * 0.45).scale.set(1.2, 0.8, 1.3);
  if (plan.ridge)
    for (let i = 0; i < 6; i++) part(torso, cone(0.05, 0.16, 4), dark, 0, plan.girth * 0.55, half * 0.6 - i * plan.len * 0.15);
  if (plan.spines)
    for (let i = 0; i < 7; i++) part(torso, cone(0.04, 0.12, 4), dark, 0, plan.girth * 0.5, half * 0.7 - i * plan.len * 0.17);
  // Head on a neck that can bob and dip.
  const neck = new THREE.Group();
  neck.position.set(0, plan.girth * 0.25, half * 0.9);
  torso.add(neck);
  part(neck, box(plan.girth * 0.5, plan.girth * 0.55, plan.neck + 0.05), tint, 0, 0.05, plan.neck / 2);
  const head = new THREE.Group();
  head.position.set(0, 0.1, plan.neck + plan.head * 0.35);
  neck.add(head);
  part(head, box(plan.head, plan.head * 0.85, plan.head * 0.9), tint, 0, 0, 0);
  const snout = part(head, box(plan.head * 0.55, plan.head * 0.45, plan.snout), kind === "boar" ? pale : tint, 0, -plan.head * 0.15, plan.head * 0.45 + plan.snout / 2);
  part(head, box(plan.head * 0.2, plan.head * 0.18, 0.04), eye, 0, -plan.head * 0.08, plan.head * 0.45 + plan.snout);
  for (const s of [-1, 1]) {
    part(head, box(0.04, 0.04, 0.02), eye, s * plan.head * 0.3, plan.head * 0.12, plan.head * 0.45);
    if (plan.ears === "point") part(head, cone(0.06, 0.16, 4), dark, s * plan.head * 0.3, plan.head * 0.5, -0.02);
    if (plan.ears === "tuft") {
      part(head, cone(0.05, 0.13, 4), tint, s * plan.head * 0.3, plan.head * 0.48, -0.02);
      part(head, cone(0.015, 0.08, 3), eye, s * plan.head * 0.3, plan.head * 0.62, -0.02);
    }
    if (plan.ears === "round") part(head, ball(0.07, 6, 4), dark, s * plan.head * 0.38, plan.head * 0.45, -0.04);
    if (plan.ears === "flap") part(head, box(0.12, 0.04, 0.1), dark, s * plan.head * 0.55, plan.head * 0.3, -0.05).rotation.z = s * 0.5;
    if (plan.tusks) part(head, cone(0.03, 0.14, 4), horn, s * plan.head * 0.22, -plan.head * 0.1, plan.head * 0.45 + plan.snout * 0.8).rotation.x = -0.6;
  }
  // Tail: a chain of segments that sways.
  const tail = new THREE.Group();
  tail.position.set(0, plan.girth * 0.2, -half * 0.9);
  tail.rotation.x = plan.tail.droop;
  torso.add(tail);
  const segs = [];
  let link = tail;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group();
    seg.position.z = i ? -plan.tail.len / 3 : 0;
    link.add(seg);
    const t = plan.tail.thick * (1 - i * 0.25);
    part(seg, box(t, t, plan.tail.len / 3), i === 2 && kind === "cat" ? dark : tint, 0, 0, -plan.tail.len / 6);
    segs.push(seg);
    link = seg;
  }
  // Legs: front pair under the chest, back pair under the haunches.
  const spread = plan.girth * (plan.sprawl ? 0.45 : 0.36),
    legs = [];
  for (const [front, side] of [[1, -1], [1, 1], [-1, -1], [-1, 1]]) {
    const l = leg(body, side * spread, legLen, front * half * 0.62, plan.legs[0], plan.legs[1], plan.thick, front > 0 ? tint : dark, dark);
    if (plan.sprawl) l.hip.rotation.z = side * 0.9;
    l.phase = front * side > 0 ? 0 : Math.PI; // diagonal pairs move together: a trot
    legs.push(l);
  }
  // Animation state.
  let t = 0,
    stride = 0,
    lunge = 0,
    dead = false,
    fall = 0;
  return {
    root,
    beast: true,
    setGear() {},
    play(name) {
      if (name.startsWith("attack") || name === "lunge") lunge = 0.4;
    },
    attack() {
      lunge = 0.4;
    },
    hit() {},
    die() {
      dead = true;
    },
    revive() {
      dead = false;
      fall = 0;
      body.rotation.z = 0;
      body.position.y = 0;
    },
    update(dt, motion = {}) {
      t += dt;
      if (dead) {
        fall = Math.min(1, fall + dt * 2.5);
        body.rotation.z = (Math.PI / 2) * fall * fall;
        body.position.y = plan.girth * 0.35 * size * fall;
        for (const l of legs) l.hip.rotation.x *= 0.9;
        return;
      }
      const moving = !!motion.moving,
        target = moving ? 1 : 0;
      stride += (target - stride) * Math.min(1, dt * 8);
      const cycle = t * plan.gait * (motion.combat ? 1.15 : 1);
      for (const l of legs) {
        const s = Math.sin(cycle + l.phase) * 0.6 * stride;
        l.hip.rotation.x = s;
        l.knee.rotation.x = Math.max(0, -Math.cos(cycle + l.phase)) * 0.7 * stride;
      }
      const breathe = Math.sin(t * 2.2) * 0.012;
      torso.position.y = torsoY + Math.abs(Math.sin(cycle)) * 0.04 * stride + breathe;
      torso.rotation.x = Math.sin(cycle * 2) * 0.03 * stride;
      neck.rotation.x = Math.sin(cycle) * 0.08 * stride + (1 - stride) * Math.sin(t * 0.7) * 0.06;
      head.rotation.y = (1 - stride) * Math.sin(t * 0.45) * 0.35;
      snout.scale.y = 1;
      segs.forEach((s, i) => (s.rotation.y = Math.sin(t * (moving ? 6 : 1.8) - i * 0.7) * (moving ? 0.25 : 0.15)));
      if (lunge > 0) {
        lunge = Math.max(0, lunge - dt);
        const k = Math.sin((1 - lunge / 0.4) * Math.PI);
        body.position.z = k * 0.4;
        neck.rotation.x = k * 0.45;
      } else body.position.z = 0;
    },
  };
}

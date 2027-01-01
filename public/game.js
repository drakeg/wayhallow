import { gameMenu } from "./game-menu.js";
import { servicesUi } from "./services-ui.js";
import { WORLD_HALF, WORLD_SIZE, WORLD_LIMIT } from "./world-config.js";
import { ZONES, zoneWeights, zoneAt, insideHouse } from "./terrain.js";
import { createAudio, loadVolumes } from "./audio.js";
import { trackedQuests, ranked, RANK_NAMES } from "./ui-model.js";
import { REAGENTS, REAGENT_IDS, isFish, isOre } from "./reagents.js";
import { WATERS, waterAt } from "./fishing.js";
import { canDig } from "./treasure.js";
import { COMPANION } from "./companions.js";
import { SHRINE_REACH } from "./shrines.js";
import { PAGE_REACH } from "./journal.js";
import { GESTURES } from "./gestures.js";
import { STRAY_REACH, strayOf } from "./strays.js";
import { GEMS } from "./gems.js";
import { TRIAL_REACH } from "./trials.js";
import { PRACTICE } from "./practice.js";
import { STRONGBOX_REACH } from "./strongbox.js";
import { GARDEN } from "./garden.js";
import { RAISE } from "./raise.js";
import { GRIZZLED } from "./grizzled.js";
import { RICH, richName } from "./rich.js";
import { COURSE, clockText } from "./courses.js";
import { loadTextSize, setTextSize } from "./text-size.js";
import { ACTIONS, canBind, keyName, loadKeys, storeKeys } from "./keys.js";
import { WEATHER } from "./weather.js";
import { createWeather } from "./weather-fx.js";
import { withTalents } from "./talents.js";
import { characterUi } from "./character-ui.js";
import { accountUi } from "./accounts-ui.js";
import { BAR_KEYS, bagCells, bagItems, questMarker, stackConsumables, itemIconStyle, questPoint } from "./ui-model.js";
import { createHud, iconStyle, abilityIcon } from "./hud.js";
import { createCombatUi } from "./combat-ui.js";
import { createGuildUi } from "./guild-ui.js";
import { createFinderUi } from "./finder-ui.js";
import { createTradeUi } from "./trade-ui.js";
import { createAchievementsUi } from "./achievements-ui.js";
import { titled } from "./achievements.js";
import {
  preloadCharacters,
  createRig,
  heroLook,
  NPC_MODEL,
  CREATURES,
} from "./characters.js";
const charactersReady = preloadCharacters();
import * as THREE from "./vendor/three.module.js";
import { createDungeon } from "./dungeon-scene.js";
import { CRYPT, dungeonOf, dungeonAt, walkableIn } from "./dungeon-layout.js";
import {
  GRAPHICS,
  setGraphicsQuality,
  setIndoors,
  height,
  createScenery,
  createBody,
  createCreature,
  applyEquipment,
} from "./scenery.js";
import {
  combatIntent,
  approach,
  pointerIsClick,
  pickWorldTarget,
  movementVector,
  facingAngle,
} from "./controls.js";
import { createPredictor } from "./prediction.js";
import { dayPhase, skyAt, createSkyDome } from "./sky.js";
const $ = (id) => document.getElementById(id),
  canvas = $("world");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#a9c8de");
scene.fog = new THREE.FogExp2("#c3d6dc", 0.0065);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = GRAPHICS.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
const camera = new THREE.PerspectiveCamera(
  50,
  innerWidth / innerHeight,
  0.1,
  360,
);
camera.position.set(28, 21, 35);
const hemi = new THREE.HemisphereLight("#cfe4ff", "#4b4126", 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#ffe2a8", 3.4);
sun.position.set(-30, 22, -18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -40,
  right: 40,
  top: 40,
  bottom: -40,
  far: 100,
});
sun.shadow.bias = -0.0008;
scene.add(sun);
scene.add(sun.target);
// The sky dome and the day's light outdoors (HW-152); updated with each zone's air.
const skyDome = createSkyDome(THREE);
scene.add(skyDome);
const weatherFx = createWeather(THREE, scene);
let lightDir = [-0.6, 0.7, -0.36];
const hemiDay = new THREE.Color("#cfe4ff"),
  hemiTint = new THREE.Color(),
  zenithC = new THREE.Color();
const materials = new Map();
function mat(color) {
  if (!materials.has(color))
    materials.set(
      color,
      new THREE.MeshStandardMaterial({ color, roughness: 0.95 }),
    );
  return materials.get(color);
}
function mesh(geometry, color, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
// The open world lives in its own group so it can be hidden while inside a dungeon.
const worldRoot = new THREE.Group();
scene.add(worldRoot);
const scenery = createScenery(worldRoot);
// Dungeons are built the first time you enter them, then kept for quick returns.
const dungeons = new Map();
let dungeon = null;
function dungeonFor(instance) {
  const d = dungeonOf(instance) ?? CRYPT;
  if (!dungeons.has(d.id)) dungeons.set(d.id, createDungeon(scene, d));
  return dungeons.get(d.id);
}
let currentZone = null;
const OUTDOOR = { bg: "#a9c8de", fog: "#c3d6dc", density: 0.0065, hemi: ["#cfe4ff", "#4b4126", 1.6], sun: ["#ffe2a8", 3.4] },
  INDOOR = { bg: "#07060a", fog: "#0b0910", density: 0.04, hemi: ["#8f98c4", "#2a1d10", 1.05], sun: ["#b4c0ff", 0.7] };
let frame = 0;
// Each Outer Ring zone tints the open-air light: ash haze, forest gloom, desert glare, starlight, moor mist, rose dust.
const AIR = {
  ember: { bg: "#8c7468", fog: "#8a6e62", density: 0.009, sun: "#ffb48a" },
  gloam: { bg: "#5c7268", fog: "#4a5e52", density: 0.011, sun: "#b8c8a0" },
  dunes: { bg: "#d8c8a4", fog: "#e2d2ae", density: 0.0055, sun: "#fff0c8" },
  reach: { bg: "#a49ed2", fog: "#b4aedc", density: 0.006, sun: "#e8e0ff" },
  moor: { bg: "#8e9a96", fog: "#9aa6a2", density: 0.012, sun: "#d8e4dc" },
  shard: { bg: "#d6a9ae", fog: "#dcb4b4", density: 0.008, sun: "#ffe2d6" },
};
const airA = new THREE.Color(),
  airB = new THREE.Color();
function outdoorAir(x, z) {
  const w = zoneWeights(x, z);
  const blend = (base, key) => {
    airA.set(base);
    let total = 0;
    for (const [id, a] of Object.entries(AIR)) if (w[id] > 0) total += w[id];
    if (!total) return airA;
    airB.setRGB(0, 0, 0);
    for (const [id, a] of Object.entries(AIR)) if (w[id] > 0) airB.add(new THREE.Color(a[key]).multiplyScalar(w[id] / total));
    return airA.lerp(airB, total);
  };
  // Time of day, from the server's clock so everyone shares it.
  const sky = skyAt(dayPhase(window.__skyTime ?? combatUi.serverNow())),
    tint = new THREE.Color().setRGB(...sky.tint);
  zenithC.copy(blend(OUTDOOR.bg, "bg")).multiply(tint).multiplyScalar(0.8).lerp(new THREE.Color().setRGB(...sky.zenith), 0.65);
  scene.fog.color.copy(blend(OUTDOOR.fog, "fog")).multiply(tint);
  scene.background.copy(scene.fog.color);
  sun.color.copy(blend(OUTDOOR.sun[0], "sun")).multiply(new THREE.Color().setRGB(...sky.sun));
  sun.intensity = sky.sunIntensity;
  hemiTint.setRGB(...sky.tint.map((v) => 0.45 + 0.55 * v));
  hemi.color.copy(hemiDay).multiply(hemiTint);
  hemi.intensity = sky.hemiIntensity;
  lightDir = sky.light;
  const u = skyDome.userData.uniforms;
  u.horizon.value.copy(scene.fog.color);
  u.zenith.value.copy(zenithC);
  u.lightDir.value.set(...sky.light);
  u.lightColor.value.copy(sun.color);
  u.isDay.value = sky.day ? 1 : 0;
  u.stars.value = sky.stars;
  let density = OUTDOOR.density;
  for (const [id, a] of Object.entries(AIR)) density += (a.density - OUTDOOR.density) * w[id];
  scene.fog.density = density;
  // Rain, fog and the rest close in the view and take the edge off the sun (HW-251).
  weatherFx.shade(scene, sun, u);
}
function switchZone(instance) {
  if (instance === currentZone) return;
  currentZone = instance;
  const inside = !!instance;
  dungeon?.setActive(false);
  dungeon = inside ? dungeonFor(instance) : null;
  const look = inside ? (dungeon.theme.indoor ?? INDOOR) : OUTDOOR;
  worldRoot.visible = !inside;
  skyDome.visible = !inside;
  weatherFx.reset();
  dungeon?.setActive(true);
  setIndoors(inside);
  scene.background.set(look.bg);
  scene.fog.color.set(look.fog);
  scene.fog.density = look.density;
  hemi.color.set(look.hemi[0]);
  hemi.groundColor.set(look.hemi[1]);
  hemi.intensity = look.hemi[2];
  sun.color.set(look.sun[0]);
  sun.intensity = look.sun[1];
  zoom = Math.min(zoom, inside ? 9 : 30);
  // Models from the other zone are stale: drop and rebuild them.
  for (const models of [playerModels, enemyModels, lootModels, portalModels, digModels, shrineModels, pageModels, strayModels, stoneModels, fireModels, bannerModels, petModels, boxModels, wispModels])
    for (const [id, g] of models) {
      scene.remove(g);
      models.delete(id);
    }
}
// The keys as this player has them (HW-291).
const myKeys = loadKeys();
function label(text, color) {
  text = text.replace(/· F$/, () => `· ${keyName(myKeys.of("KeyF"))}`);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 80;
  const ctx = c.getContext("2d");
  ctx.font = "500 30px system-ui";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#10271d";
  ctx.strokeText(text, 256, 48);
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 48);
  const texture = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, depthTest: false }),
  );
  sprite.scale.set(4.6, 0.72, 1);
  sprite.position.y = 2.7;
  return sprite;
}
function questGlyph(symbol, color) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  ctx.font = "900 112px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#2a1a00";
  ctx.strokeText(symbol, 64, 68);
  ctx.fillStyle = color;
  ctx.fillText(symbol, 64, 68);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }),
  );
  sprite.scale.set(1.25, 1.25, 1);
  return sprite;
}
const portalModels = new Map(),
  telegraphModels = new Map(),
  playerModels = new Map(),
  enemyModels = new Map(),
  npcModels = new Map(),
  resourceModels = new Map(),
  lootModels = new Map(),
  digModels = new Map(),
  shrineModels = new Map(),
  pageModels = new Map(),
  strayModels = new Map(),
  stoneModels = new Map(),
  postModels = new Map(),
  flagModels = new Map(),
  fireModels = new Map(),
  bannerModels = new Map(),
  boxModels = new Map(),
  wispModels = new Map(),
  petModels = new Map();
function avatar(p, modelKey = heroLook(p.classId, p.gender)) {
  const rig = createRig(modelKey);
  let g;
  if (rig) {
    g = new THREE.Group();
    g.add(rig.root);
    g.userData.rig = rig;
  } else
    g = createBody(p.faction === "dawnward" ? "#a88c55" : "#598b7e", p.classId);
  const tag = label(p.name, p.faction === "dawnward" ? "#ffdc96" : "#b8ead6");
  if (rig) tag.position.y = 2.25;
  g.add(tag);
  g.userData.nameTag = tag;
  scene.add(g);
  return g;
}
// Lanterns (HW-274). Everyone carrying one shows a small bright lamp. Real light is dear, so there are only
// ever two of them, which go to you and whoever is nearest; adding and removing lights would stutter.
const lanternLights = [0, 1].map(() => {
  const l = new THREE.PointLight("#ffc987", 0, 20, 1.4);
  scene.add(l);
  return l;
});
function lanternModel() {
  const g = new THREE.Group(),
    iron = new THREE.MeshStandardMaterial({ color: "#4b4038", roughness: 0.6, metalness: 0.5 }),
    glass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.17, 8), new THREE.MeshBasicMaterial({ color: "#ffdf9a" }));
  for (const y of [-0.1, 0.1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 8), iron);
    cap.position.y = y;
    g.add(cap);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), iron);
  ring.position.y = 0.17;
  g.add(glass, ring);
  g.scale.setScalar(0.75);
  g.position.set(0.42, 0.95, 0.28);
  return g;
}
function setLantern(g, on) {
  if (on === !!g.userData.lantern) return;
  if (on) g.add((g.userData.lantern = lanternModel()));
  else {
    g.remove(g.userData.lantern);
    g.userData.lantern = null;
  }
}
function animateLanterns(t) {
  const own = playerModels.get(state?.self.id),
    from = own?.position ?? camera.position,
    lit = !!state && (state.night || !!state.self.instance),
    bearers = lit ? [...playerModels.values()].filter((g) => g.userData.lantern && !g.userData.dead).sort((a, b) => from.distanceTo(a.position) - from.distanceTo(b.position)) : [];
  lanternLights.forEach((l, i) => {
    const g = bearers[i];
    l.intensity = g ? 7 + Math.sin(t * 6 + i * 2) * 0.4 : 0;
    if (g) l.position.set(g.position.x, g.position.y + 2.1, g.position.z);
  });
}
// A practice post (HW-262): a straw figure on a timber cross.
function postModel(e) {
  const g = new THREE.Group(),
    wood = new THREE.MeshStandardMaterial({ color: "#6b4a2b", roughness: 1 }),
    straw = new THREE.MeshStandardMaterial({ color: "#c9a75a", roughness: 1 }),
    cloth = new THREE.MeshStandardMaterial({ color: "#8c3a2c", roughness: 1 }),
    add = (geometry, material, y, turn = 0) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.y = y;
      m.rotation.z = turn;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
  add(new THREE.CylinderGeometry(0.09, 0.11, 2, 7), wood, 1);
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), wood, 1.35, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.34, 0.27, 0.95, 10), straw, 1.15);
  add(new THREE.TorusGeometry(0.31, 0.045, 6, 14).rotateX(Math.PI / 2), cloth, 1.1);
  add(new THREE.CylinderGeometry(0.13, 0.16, 0.95, 8), straw, 1.36, Math.PI / 2);
  add(new THREE.SphereGeometry(0.24, 10, 8), straw, 1.86);
  g.rotation.y = -Math.PI / 2;
  g.userData.enemy = e.id;
  g.userData.kind = e.kind;
  g.userData.plateY = 2.3;
  scene.add(g);
  return g;
}
// A strongbox (HW-263): banded iron, and a lock that's seen better days.
function boxModel() {
  const g = new THREE.Group(),
    wood = new THREE.MeshStandardMaterial({ color: "#5a3c22", roughness: 0.9 }),
    iron = new THREE.MeshStandardMaterial({ color: "#8f959c", roughness: 0.5, metalness: 0.6 }),
    lock = new THREE.MeshStandardMaterial({ color: "#e2b64c", roughness: 0.4, metalness: 0.5, emissive: "#8a5a10", emissiveIntensity: 0.8 }),
    put = (geometry, material, x, y, z) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    },
    tag = label("Strongbox · F", "#ffe2a0");
  put(new THREE.BoxGeometry(1.2, 0.6, 0.75), wood, 0, 0.32, 0);
  put(new THREE.CylinderGeometry(0.375, 0.375, 1.2, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), wood, 0, 0.62, 0);
  for (const x of [-0.45, 0, 0.45]) put(new THREE.BoxGeometry(0.1, 0.64, 0.79), iron, x, 0.33, 0);
  put(new THREE.BoxGeometry(0.2, 0.24, 0.08), lock, 0, 0.55, 0.41);
  tag.position.y = 1.7;
  tag.scale.set(2.6, 0.45, 1);
  g.add(tag);
  scene.add(g);
  return g;
}
// A wisp (HW-265): a small bright heart in a soft halo.
function wispModel() {
  const g = new THREE.Group(),
    c = document.createElement("canvas"),
    x = c.getContext("2d");
  c.width = c.height = 128;
  const fade = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  fade.addColorStop(0, "#ffffff");
  fade.addColorStop(0.15, "#c9fff0");
  fade.addColorStop(0.45, "#2f8f86");
  fade.addColorStop(1, "#000000");
  x.fillStyle = fade;
  x.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.position.y = 1.5;
  g.add(halo);
  g.userData.halo = halo;
  scene.add(g);
  return g;
}
const nearbyWisp = () => (state.self.wisp && !state.self.instance ? [{ id: "wisp", ...state.self.wisp }] : []);
function animateWisps(t, dt) {
  for (const g of wispModels.values()) {
    const to = g.userData.target;
    if (to) {
      g.position.x += (to.x - g.position.x) * Math.min(1, dt * 1.6);
      g.position.z += (to.z - g.position.z) * Math.min(1, dt * 1.6);
    }
    g.position.y = height(g.position.x, g.position.z);
    const { halo } = g.userData;
    halo.position.set(Math.sin(t * 1.3) * 0.3, 1.5 + Math.sin(t * 2.1) * 0.3, Math.cos(t * 1.1) * 0.3);
    halo.scale.setScalar(2.3 + Math.sin(t * 5) * 0.2);
  }
}
function enemy(e) {
  if (e.kind === PRACTICE) return postModel(e);
  const type = CREATURES[e.kind] ?? CREATURES.brambleling,
    // Named creatures stand a third taller than their kin.
    grown = e.named ? 1.35 : 1,
    rig = createRig(type.model, { tint: type.tint, size: (type.size ?? 1) * grown });
  let g;
  if (rig) {
    g = new THREE.Group();
    g.add(rig.root);
    g.userData.rig = rig;
  } else g = createCreature();
  g.userData.enemy = e.id;
  g.userData.kind = e.kind;
  g.userData.plateY = (type.plate ?? (e.boss ? 2.9 : type.model === "fox" ? 1.4 * (type.size ?? 1) : 1.95)) * grown;
  scene.add(g);
  return g;
}
// Friendly NPCs show a green name with their <title> beneath, MMO style.
// Player name with their guild in angle brackets beneath it.
function playerTag(p) {
  const color = p.faction === "dawnward" ? "#ffdc96" : "#b8ead6",
    name = titled(p.name, p.title);
  if (!p.guild) return label(name, color);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.font = "500 30px system-ui";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#10271d";
  ctx.strokeText(name, 256, 48);
  ctx.fillStyle = color;
  ctx.fillText(name, 256, 48);
  ctx.font = "500 24px system-ui";
  ctx.strokeText(`<${p.guild}>`, 256, 88);
  ctx.fillStyle = "#e9e2c8";
  ctx.fillText(`<${p.guild}>`, 256, 88);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sprite.scale.set(4.6, 1.15, 1);
  sprite.userData.twoLine = true;
  return sprite;
}
function npcLabel(name, title) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.font = "700 40px system-ui";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#000";
  ctx.strokeText(name, 256, 52);
  ctx.fillStyle = "#68e86b";
  ctx.fillText(name, 256, 52);
  ctx.font = "500 28px system-ui";
  ctx.lineWidth = 6;
  ctx.strokeText(`<${title}>`, 256, 98);
  ctx.fillStyle = "#c8f5c2";
  ctx.fillText(`<${title}>`, 256, 98);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }),
  );
  sprite.scale.set(3.4, 0.85, 1);
  sprite.position.y = 2.45;
  return sprite;
}
const ring = mesh(new THREE.RingGeometry(0.8, 1.0, 48), "#ff2a1a");
ring.rotation.x = -Math.PI / 2;
ring.visible = false;
ring.castShadow = false;
ring.material = new THREE.MeshBasicMaterial({
  color: "#ff2a1a",
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
});
let token = sessionStorage.getItem("hearthwild-character"),
  state = null,
  after = 0,
  chatEpoch = null,
  selected = null,
  yaw = 0.3,
  zoom = 12,
  playing = false,
  noticeTimer,
  pollTimer,
  inputTimer,
  inputBusy = false,
  lastInput = "";
let cameraMode = "orbit",
  cameraPitch = 0.48,
  mouseSensitivity = 0.006,
  cameraHoldUntil = 0,
  lookTurning = false;
try {
  const p = JSON.parse(localStorage.getItem("hearthwild-camera") ?? "{}");
  if (["orbit", "follow", "first"].includes(p.mode)) cameraMode = p.mode;
  if (Number.isFinite(p.sensitivity))
    mouseSensitivity = Math.max(0.002, Math.min(0.012, p.sensitivity));
} catch {}
function setCamera({ mode = cameraMode, sensitivity = mouseSensitivity }) {
  cameraMode = mode;
  mouseSensitivity = sensitivity;
  cameraPitch = mode === "first" ? 0.08 : 0.48;
  try {
    localStorage.setItem(
      "hearthwild-camera",
      JSON.stringify({ mode, sensitivity }),
    );
  } catch {}
  notice(
    `View: ${mode === "first" ? "First person" : mode === "follow" ? "Follow behind" : "Orbit"} · ${keyName(myKeys.of("KeyV"))} switches view`,
  );
}
let queuedAbility = null,
  queuedAttack = null,
  autorun = false,
  following = null,
  ally = null, // whoever in your group your healing goes to; nobody means you
  heading = 0.2,
  jumpStart = -Infinity,
  mouseButtons = 0,
  interaction = null,
  actionBusy = false,
  lastActionAt = 0,
  dialogueNpc = null,
  questFingerprint = "",
  bagFingerprint = "",
  abilityClass = "",
  playEpoch = 0;
const seenEvents = new Set(),
  effects = [],
  corpses = [];
function animateCorpses(t) {
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i],
      age = t - c.started;
    const rig = c.g.userData.rig;
    if (!rig || rig.beast) c.g.rotation.z = Math.min(Math.PI / 2, age * 5);
    rig?.update(1 / 60);
    if (age > 5) c.g.position.y -= 0.01;
    if (age > 7) {
      scene.remove(c.g);
      c.g.traverse((o) => {
        if (o.material?.map) o.material.map.dispose();
        o.geometry?.dispose();
      });
      corpses.splice(i, 1);
    }
  }
}
const keys = new Set();
// Content that never changes (shop, quests, classes, people) arrives once and is kept here;
// later updates carry only what is happening near the player.
let content = null;
// Your own movement is predicted on this screen (HW-151); pollRtt estimates how far behind the
// server's view of you is.
const predictor = createPredictor();
let pollRtt = 150,
  autoInput = { x: 0, z: 0, at: 0 };
async function fetchState(after = 0) {
  const sentAt = performance.now();
  const known = content && content.token === token ? `&content=${content.key}` : "",
    herbs = typeof hud !== "undefined" && hud.herbScope?.() ? `&herbs=${hud.herbScope()}` : "";
  const incoming = await api(`/api/state?after=${after}${known}${herbs}`);
  pollRtt = pollRtt * 0.8 + (performance.now() - sentAt) * 0.2;
  if (incoming.shop) content = { token, key: incoming.content, shop: incoming.shop, recipes: incoming.recipes, smithing: incoming.smithing, cooking: incoming.cooking, classes: incoming.classes, abilities: incoming.abilities, questDefinitions: incoming.questDefinitions, npcs: incoming.npcs };
  const { token: _, key, ...rest } = content;
  // Abilities as this character uses them, with the ranks they have reached.
  return { ...rest, ...incoming, abilities: rest.abilities.map((a) => withTalents(ranked(a, incoming.self.level), incoming.self.classId, incoming.self.talents)), npcs: incoming.self.instance ? [] : rest.npcs };
}
async function api(path, data) {
  const response = await fetch(path, {
    method: data ? "POST" : "GET",
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...(token ? { "X-Character-ID": token } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(
      result.error?.message ?? "Could not reach the world.",
    );
    error.status = response.status;
    throw error;
  }
  return result;
}
function notice(text) {
  $("notice").textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 3500);
}
// Failed actions appear as red text near the top of the screen.
const uiError = (text) => combatUi.error(text);
const localSystem = (text) => combatUi.systemChat(text, "system");
function npcModel(n) {
  const g = avatar(
    { ...n, faction: n.id === "warden" ? "dawnward" : "mossbound" },
    n.look ?? NPC_MODEL[n.id] ?? "npc-merchant",
  );
  if (g.userData.rig) {
    g.remove(g.userData.nameTag);
    const tag = npcLabel(n.name, n.role.split(" · ")[0]);
    g.add(tag);
    g.userData.nameTag = tag;
  }
  g.userData.interaction = { type: "talk", target: n.id };
  return g;
}
// Each herb is the same little plant in its own colours, with a glowing bud.
// Ore is a squat rock with veins of its metal glinting through.
function oreModel(ore, title) {
  const g = new THREE.Group();
  const rock = mesh(new THREE.DodecahedronGeometry(0.55, 0), ore.leaf, 0, 0.32, 0, g);
  rock.scale.set(1.25, 0.75, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const vein = mesh(new THREE.OctahedronGeometry(0.14, 0), ore.bud, Math.cos(a) * 0.42, 0.38 + (i % 2) * 0.14, Math.sin(a) * 0.32, g);
    vein.material = new THREE.MeshStandardMaterial({ color: ore.bud, emissive: ore.glow, emissiveIntensity: 0.6 });
  }
  const tag = label(`${title} · F`, ore.bud);
  tag.position.y = 1.2;
  tag.scale.set(2.7, 0.45, 1);
  g.add(tag);
  return g;
}
function resourceModel(r) {
  const herb = REAGENTS[r.kind ?? "starleaf"],
    title = r.rich ? richName(herb) : herb.name,
    g = herb.type === "ore" ? oreModel(herb, title) : new THREE.Group();
  if (herb.type !== "ore") {
  mesh(
    new THREE.CylinderGeometry(0.045, 0.07, 0.65, 8),
    herb.leaf,
    0,
    0.3,
    0,
    g,
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = mesh(
      new THREE.SphereGeometry(0.16, 10, 6),
      herb.leaf,
      Math.cos(a) * 0.2,
      0.45,
      Math.sin(a) * 0.2,
      g,
    );
    leaf.scale.set(1.8, 0.35, 1);
  }
  const bud = mesh(
    new THREE.SphereGeometry(0.13, 12, 8),
    herb.bud,
    0,
    0.7,
    0,
    g,
  );
  bud.material = new THREE.MeshStandardMaterial({
    color: herb.bud,
    emissive: herb.glow,
    emissiveIntensity: 0.7,
  });
  const tag = label(`${title} · F`, herb.bud);
  tag.position.y = 1.2;
  tag.scale.set(2.7, 0.45, 1);
  g.add(tag);
  }
  // A generous pick volume makes the small plant easy to click without changing gather reach.
  const pick = mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 1.25, 10),
    "#ffffff",
    0,
    0.55,
    0,
    g,
  );
  pick.material = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  pick.castShadow = false;
  pick.receiveShadow = false;
  // A rich one is bigger, and shines enough to see across a field (HW-292).
  if (r.rich) {
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.75, 4.5, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: herb.bud, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    );
    glow.position.y = 2.2;
    g.add(glow);
    g.scale.setScalar(RICH.size);
  }
  g.userData.interaction = { type: "gather", target: r.id };
  scene.add(g);
  return g;
}
function lootModel(l) {
  const g = new THREE.Group();
  mesh(new THREE.BoxGeometry(0.65, 0.38, 0.45), "#9d7845", 0, 0.25, 0, g);
  mesh(new THREE.BoxGeometry(0.7, 0.08, 0.5), "#dfbb66", 0, 0.48, 0, g);
  const marker = label("Loot · F", "#ffe7a3");
  marker.position.y = 1.1;
  marker.scale.set(2, 0.45, 1);
  g.add(marker);
  g.userData.interaction = { type: "loot", target: l.id };
  scene.add(g);
  return g;
}
// The spot a treasure map leads to (HW-210): a mound of loose earth with a red ✕ over it.
function digModel() {
  const g = new THREE.Group(),
    earth = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 8), new THREE.MeshStandardMaterial({ color: "#6b4a2c", roughness: 1 })),
    red = new THREE.MeshStandardMaterial({ color: "#c8372a", roughness: 0.8 }),
    tag = label("Dig here · F", "#ffd2c8");
  earth.scale.y = 0.22;
  earth.receiveShadow = true;
  g.add(earth);
  for (const turn of [-1, 1]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.26), red);
    plank.position.y = 0.3;
    plank.rotation.y = (turn * Math.PI) / 4;
    g.add(plank);
  }
  tag.position.y = 1.9;
  tag.scale.set(2.6, 0.5, 1);
  g.add(tag);
  scene.add(g);
  return g;
}
// A wayside shrine (HW-222): a stone step, a pillar and a bowl of pale flame.
function shrineModel(s) {
  const g = new THREE.Group(),
    stone = new THREE.MeshStandardMaterial({ color: "#a39d90", roughness: 0.95 }),
    solid = (geometry, y) => {
      const m = new THREE.Mesh(geometry, stone);
      m.position.y = y;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    },
    flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.8, 8), new THREE.MeshBasicMaterial({ color: "#a8ecff", transparent: true, opacity: 0.85 })),
    tag = label(`${s.name} · F`, "#d6f5ff");
  solid(new THREE.CylinderGeometry(1.3, 1.5, 0.3, 8), 0.1);
  solid(new THREE.CylinderGeometry(0.32, 0.45, 1.5, 6), 1);
  solid(new THREE.CylinderGeometry(0.6, 0.3, 0.32, 8), 1.85);
  flame.position.y = 2.35;
  g.add(flame);
  g.userData.flame = flame;
  tag.position.y = 3.3;
  tag.scale.set(4.2, 0.65, 1);
  g.add(tag);
  scene.add(g);
  return g;
}
// A loose page of the surveyor's journal (HW-230), pinned under a stone.
function pageModel() {
  const g = new THREE.Group(),
    paper = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.75), new THREE.MeshStandardMaterial({ color: "#f3e6bf", roughness: 0.9, emissive: "#6a5a2a", emissiveIntensity: 0.5 })),
    stone = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: "#8d877b", roughness: 1 })),
    tag = label("Loose page · F", "#f7ebc4");
  paper.position.y = 0.16;
  paper.rotation.set(0.12, 0.5, 0.05);
  stone.position.set(0.1, 0.24, -0.12);
  stone.scale.y = 0.7;
  tag.position.y = 1.3;
  tag.scale.set(2.6, 0.5, 1);
  g.add(paper, stone, tag);
  scene.add(g);
  return g;
}
// Somebody lost (HW-240), waiting to be found.
function strayModel(s) {
  const g = npcModel({ ...s, role: "Lost" }),
    tag = label("Walk them home · F", "#ffd6e6");
  g.userData.interaction = null;
  tag.position.y = 3;
  tag.scale.set(3, 0.5, 1);
  g.add(tag);
  return g;
}
// A trial stone (HW-250): one tall stone in a ring of small ones, its carving lit when it will answer you.
function stoneModel(s) {
  const g = new THREE.Group(),
    rock = new THREE.MeshStandardMaterial({ color: "#77736c", roughness: 1 }),
    glow = new THREE.MeshBasicMaterial({ color: "#ffb84d" }),
    tall = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.75, 3.4, 5), rock),
    tag = label(`${s.name} · F`, "#ffdca8");
  tall.position.y = 1.6;
  tall.rotation.set(0.05, 0.6, -0.06);
  tall.castShadow = tall.receiveShadow = true;
  g.add(tall);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2,
      small = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + (i % 3) * 0.08), rock);
    small.position.set(Math.cos(a) * 3, 0.12, Math.sin(a) * 3);
    small.castShadow = true;
    g.add(small);
  }
  for (const [y, w] of [[1.3, 1.28], [1.75, 1.18], [2.2, 1.06]]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(w / 2, 0.035, 5, 5), glow);
    band.position.set((y - 1.6) * 0.06, y, (y - 1.6) * 0.05);
    band.rotation.x = Math.PI / 2;
    g.add(band);
  }
  g.userData.glow = glow;
  g.userData.zone = s.zone;
  tag.position.y = 4.1;
  tag.scale.set(4.2, 0.65, 1);
  g.add(tag);
  scene.add(g);
  return g;
}
// The starting post of a running course (HW-301): a striped pole with a pennant.
function coursePennant(color, tall) {
  const g = new THREE.Group(),
    pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, tall, 6), new THREE.MeshStandardMaterial({ color: "#e9dfc6", roughness: 0.9 })),
    cloth = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 3), new THREE.MeshStandardMaterial({ color, roughness: 0.8, emissive: color, emissiveIntensity: 0.25 }));
  pole.position.y = tall / 2;
  cloth.rotation.z = -Math.PI / 2;
  cloth.scale.z = 0.12;
  cloth.position.set(0.68, tall - 0.5, 0);
  for (const m of [pole, cloth]) (m.castShadow = true), g.add(m);
  return g;
}
function coursePostModel(c) {
  const g = coursePennant("#d2452f", 3.4),
    tag = label(`${c.name} · F`, "#ffd9c4");
  for (const y of [0.7, 1.5, 2.3]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.35, 8), new THREE.MeshStandardMaterial({ color: "#d2452f", roughness: 0.9 }));
    band.position.y = y;
    g.add(band);
  }
  tag.position.y = 4;
  tag.scale.set(4.2, 0.65, 1);
  g.add(tag);
  scene.add(g);
  return g;
}
// The flag you're running for, in a shaft of light, and the one after it, without.
function flagModel(f) {
  const g = coursePennant(f.now ? "#ff9a3c" : "#8fa0a8", 2.6);
  if (f.now) {
    const light = new THREE.Mesh(
      new THREE.CylinderGeometry(COURSE.reach * 0.5, COURSE.reach * 0.5, 14, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: "#ffb45a", transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
    );
    light.position.y = 6.5;
    g.add(light);
  }
  scene.add(g);
  return g;
}
const courseFlags = () => {
  const r = state.self.run;
  return r ? [{ ...r.next, now: true }, ...(r.then ? [r.then] : [])].map((f) => ({ ...f, id: `flag-${f.x}-${f.z}-${!!f.now}` })) : [];
};
// How the run is going, at the top of the screen.
const runClock = element("div");
runClock.id = "run-clock";
runClock.hidden = true;
$("hud").append(runClock);
function updateRun() {
  const r = state?.self.run;
  runClock.hidden = !r;
  if (!r) return;
  const far = Math.round(Math.hypot(r.next.x - state.self.x, r.next.z - state.self.z));
  runClock.replaceChildren(element("strong", clockText(state.serverTime - r.startedAt)), element("span", `${r.then ? `Flag ${r.passed + 1} of ${r.of - 1}` : "Back to the post"} · ${far} paces`));
}
// A soft round glow on the ground.
function emberGlow() {
  const c = document.createElement("canvas"),
    x = c.getContext("2d");
  c.width = c.height = 128;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "#ff9a3c");
  g.addColorStop(0.45, "#7a3a10");
  g.addColorStop(1, "#000000");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
// A campfire (HW-252): a ring of stones, crossed logs and a flame. No lamp of its own: adding one to the
// scene would make every material recompile.
function fireModel(f) {
  const g = new THREE.Group(),
    rock = new THREE.MeshStandardMaterial({ color: "#6d675f", roughness: 1 }),
    wood = new THREE.MeshStandardMaterial({ color: "#4a3220", roughness: 1, emissive: "#ff5a14", emissiveIntensity: 0.35 }),
    flame = new THREE.Group(),
    warmth = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: emberGlow(), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })),
    tag = label(`${f.name}’s fire`, "#ffd9a0");
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17), rock);
    stone.position.set(Math.cos(a) * 0.68, 0.08, Math.sin(a) * 0.68);
    g.add(stone);
  }
  for (const turn of [0, 1, 2]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 6), wood);
    log.position.y = 0.16;
    log.rotation.set(Math.PI / 2 - 0.25, 0, (turn * Math.PI) / 3);
    g.add(log);
  }
  for (const [r, h, color, opacity] of [[0.34, 1.05, "#ff7a1e", 0.75], [0.22, 0.8, "#ffc04a", 0.85], [0.11, 0.5, "#fff3c0", 0.95]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    cone.position.y = h / 2;
    flame.add(cone);
  }
  flame.position.y = 0.18;
  warmth.rotation.x = -Math.PI / 2;
  warmth.position.y = 0.09;
  tag.position.y = 1.9;
  tag.scale.set(2.8, 0.45, 1);
  g.add(flame, warmth, tag);
  g.userData.flame = flame;
  g.userData.warmth = warmth;
  scene.add(g);
  return g;
}
function animateStonesAndFires(t) {
  for (const g of fireModels.values()) {
    const k = t * 9 + g.position.x;
    g.userData.flame.scale.set(1 + Math.sin(k) * 0.08, 1 + Math.sin(k * 1.7) * 0.16, 1 + Math.cos(k * 1.3) * 0.08);
    g.userData.warmth.material.opacity = 0.42 + Math.sin(k * 0.8) * 0.07;
  }
  for (const g of stoneModels.values()) {
    const s = state?.trials?.find((x) => x.zone === g.userData.zone),
      done = state?.self.stones?.some((x) => x.name === s?.name && !x.ready),
      k = s?.awake ? 0.75 + Math.sin(t * 7) * 0.25 : done ? 0.12 : 0.55 + Math.sin(t * 1.6) * 0.15;
    g.userData.glow.color.set(s?.awake ? "#ff5a3c" : "#ffb84d").multiplyScalar(k);
  }
}
// The banner of an Ashen war band (HW-234).
function bannerModel() {
  const g = new THREE.Group(),
    pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 6), new THREE.MeshStandardMaterial({ color: "#4a3a2a", roughness: 0.9 })),
    cloth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2, 0.05), new THREE.MeshStandardMaterial({ color: "#8c2f22", roughness: 0.9 })),
    mark = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: "#d9d2c4", roughness: 0.9 }));
  pole.position.y = 2.3;
  cloth.position.set(0.72, 3.4, 0);
  mark.position.set(0.72, 3.5, 0);
  mark.rotation.z = Math.PI / 4;
  for (const m of [pole, cloth, mark]) (m.castShadow = true), g.add(m);
  scene.add(g);
  return g;
}
const nearbyBanner = () => {
  const b = state.warband,
    { x, z, instance } = state.self;
  // Two paces off its captain, who stands at the middle.
  return b && !instance && Math.hypot(b.x - x, b.z - z) < 110 ? [{ id: `banner-${b.x}-${b.z}`, x: b.x + 2, z: b.z - 1 }] : [];
};
// A companion (HW-220) trotting after its adventurer. Purely for show: the server only knows whose it is.
function petModel(q) {
  const c = COMPANION[q.companion],
    g = new THREE.Group(),
    // Or a stray being walked home (HW-240).
    rig = q.stray ? createRig(strayOf(q.stray).look) : createRig(c.model, { tint: c.tint, size: c.size });
  if (rig) g.add(rig.root);
  g.userData.rig = rig;
  g.userData.owner = q.owner;
  scene.add(g);
  return g;
}
const petsNearby = () => {
  const out = state.players.filter((q) => !q.mounted && !q.dead);
  return [
    ...out.filter((q) => COMPANION[q.companion]).map((q) => ({ id: `${q.id}:${q.companion}`, owner: q.id, companion: q.companion, x: q.x - 1.2, z: q.z + 1 })),
    ...out.filter((q) => strayOf(q.leading)).map((q) => ({ id: `${q.id}:stray:${q.leading}`, owner: q.id, stray: q.leading, x: q.x + 1.6, z: q.z + 1.6 })),
  ];
};
function animatePets(dt) {
  for (const g of petModels.values()) {
    const owner = playerModels.get(g.userData.owner);
    if (!owner) continue;
    const dx = owner.position.x - g.position.x,
      dz = owner.position.z - g.position.z,
      d = Math.hypot(dx, dz),
      moving = d > (g.userData.moving ? 1.5 : 2.4);
    g.userData.moving = moving;
    // Left far behind (a waystone, a caravan), it's simply there again.
    if (d > 25) g.position.set(owner.position.x - 1.2, 0, owner.position.z + 1);
    else if (moving) {
      const step = Math.min(d, dt * Math.max(3, d * 2.2));
      g.position.x += (dx / d) * step;
      g.position.z += (dz / d) * step;
      const turn = Math.atan2(dx, dz) - g.rotation.y;
      g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
    }
    g.position.y = height(g.position.x, g.position.z);
    g.userData.rig?.update(dt, { moving });
  }
}
function portalModel(pt) {
  const g = new THREE.Group();
  if (pt.type === "enter") {
    // A sunken stone doorway at the foot of the ruins.
    const stone = new THREE.MeshStandardMaterial({ color: "#8d877b", roughness: 0.95 });
    for (const x of [-1.6, 1.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.4, 0.8), stone);
      post.position.set(x, 1.7, 0);
      post.castShadow = true;
      g.add(post);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 1), stone);
    lintel.position.y = 3.6;
    lintel.castShadow = true;
    g.add(lintel);
    const dark = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 3.3),
      new THREE.MeshBasicMaterial({ color: "#120b18", side: THREE.DoubleSide }),
    );
    dark.position.set(0, 1.65, -0.1);
    g.add(dark);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 3.3),
      new THREE.MeshBasicMaterial({ color: "#7b4fd6", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
    );
    glow.position.set(0, 1.65, 0);
    g.add(glow);
    g.userData.glow = glow;
  }
  const tag = label(`${pt.type === "enter" ? pt.name : "Leave the crypt"} · F`, "#d9c2ff");
  tag.position.y = pt.type === "enter" ? 4.6 : 3.1;
  tag.scale.set(4.2, 0.65, 1);
  g.add(tag);
  const pick = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 3.4, 12),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  pick.position.y = 1.7;
  g.add(pick);
  g.userData.interaction = { type: pt.type, target: pt.id };
  scene.add(g);
  return g;
}
function telegraphModel(t) {
  const g = new THREE.Group(),
    fill = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 48, 6),
      new THREE.MeshBasicMaterial({ color: "#ff3a1a", transparent: true, opacity: 0.32, depthWrite: false }),
    ),
    rim = new THREE.Mesh(
      new THREE.RingGeometry(0.93, 1, 64),
      new THREE.MeshBasicMaterial({ color: "#ff8a3a", transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }),
    );
  // Out of doors the ground isn't flat: lay the ring over it, or a hillside hides half of it (HW-299).
  for (const { geometry } of [fill, rim]) {
    const at = geometry.attributes.position,
      base = height(t.x, t.z);
    for (let i = 0; i < at.count; i++) at.setZ(i, (height(t.x + at.getX(i) * t.radius, t.z - at.getY(i) * t.radius) - base + 0.12) / t.radius);
  }
  fill.rotation.x = rim.rotation.x = -Math.PI / 2;
  g.add(fill, rim);
  g.scale.setScalar(t.radius);
  g.position.set(t.x, 0.06, t.z);
  g.userData.fill = fill;
  g.userData.explodeAt = t.explodeAt;
  scene.add(g);
  return g;
}
function element(tag, text, className) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (className) e.className = className;
  return e;
}
// What the quest log's button offers for a quest in progress (HW-189).
function questHint(id, def) {
  if (id === "wildgrowth") return { label: "Find a brambleling", target: true };
  if (def.deliver) return { label: "Where do I take it?", text: def.objective };
  if (def.boss) return { label: "Where is it?", text: `${def.objective}. ${def.area}.` };
  if (def.fish) return { label: "Where can I fish?", text: "Stand beside a pond, lake or mere and press F. Stillwater Pond is just north-west of camp. Angler Josse teaches Fishing." };
  if (def.gather) return { label: def.gather === "ore" ? "Where is there ore?" : "Where are there herbs?", text: `${def.area}.` };
  if (def.named) return { label: "Where are they?", text: "One in every zone. Type /named for the list; lairs you’ve cleared before are marked on your map." };
  if (def.worldBoss) return { label: "Where is it?", text: `${def.objective}. ${def.area}.` };
  return { label: "Find the nearest target", target: true };
}
function updateQuests() {
  const shown = trackedQuests(state.self.quests, state.questDefinitions, state.npcs, state.self),
    { trial, parcel } = state.self,
    fingerprint = JSON.stringify([state.self.quests, state.self.bounties, trial, parcel, shown]);
  if (fingerprint === questFingerprint) return;
  questFingerprint = fingerprint;
  $("quest-list").replaceChildren();
  // The trial you're standing (HW-250).
  if (trial) {
    const row = element("div", undefined, "quest-row");
    row.append(element("h3", `Trial: ${trial.name}`), element("p", trial.wave ? `Wave ${trial.wave} of ${trial.of}: ${trial.left ? `${trial.left} left` : "beaten. Catch your breath"}` : "Stand ready…"));
    $("quest-list").append(row);
  }
  // A parcel on its way (HW-261).
  if (parcel) {
    const row = element("div", undefined, "quest-row");
    row.append(element("h3", `Parcel for ${parcel.name}`), element("p", `Hand it to the caravan master there.${parcel.eased ? " It’s had an easy ride: half pay." : ""}`));
    $("quest-list").append(row);
  }
  // Today's unpaid bounties come first (HW-231).
  for (const b of (state.self.bounties ?? []).filter((b) => b.progress < b.required)) {
    const row = element("div", undefined, "quest-row");
    row.append(element("h3", `Bounty: ${b.name}`), element("p", `Defeat them: ${b.progress} / ${b.required}`), element("small", ZONES[b.zone].name));
    $("quest-list").append(row);
  }
  // Every quest keeps a row, for the quest log's buttons; only those worth following are seen.
  for (const id of [...shown, ...Object.keys(state.self.quests).filter((id) => !shown.includes(id))]) {
    const q = state.self.quests[id],
      def = state.questDefinitions[id],
      // A delivery is handed to whoever it's addressed to, not back to its giver (HW-209).
      npc = state.npcs.find((n) => n.id === (def.deliver && q.status === "ready" ? def.deliver.to : def.npc)),
      row = element("div", undefined, "quest-row");
    row.dataset.quest = id;
    row.hidden = !shown.includes(id);
    row.append(
      element("h3", def.name),
      element(
        "p",
        q.status === "offered"
          ? `Speak to ${npc?.name ?? "the quest giver"}.`
          : `${def.objective}: ${q.progress} / ${def.required}`,
      ),
      element("small", def.area),
    );
    const button = element(
      "button",
      q.status === "offered"
        ? `Talk to ${npc?.name ?? "the quest giver"}`
        : q.status === "ready"
          ? `${def.deliver ? "Go" : "Return"} to ${npc?.name ?? "the quest giver"}`
          : q.status === "complete"
            ? "Quest complete"
            : id === "starleaf"
              ? "Find nearby starleaf"
              : id === "crypt"
                ? state.self.instance
                  ? "Find Vorlath in the Sanctum"
                  : "Go to the Hollow Crypt"
                : questHint(id, def).label,
    );
    button.disabled = q.status === "complete";
    button.onclick = () => {
      keys.clear();
      queuedAbility = null;
      if ((q.status === "offered" || q.status === "ready") && npc)
        queueInteraction({ type: "talk", target: npc.id });
      else if (id === "crypt") {
        if (state.self.instance) notice("Vorlath waits in the Warden’s Sanctum at the far end of the crypt.");
        else queueInteraction({ type: "enter", target: "hollow-crypt-door" });
      } else if (id === "starleaf") {
        const r = [...state.resources]
          .filter((r) => r.available && (r.kind ?? "starleaf") === "starleaf")
          .sort(
            (a, b) =>
              Math.hypot(a.x - state.self.x, a.z - state.self.z) -
              Math.hypot(b.x - state.self.x, b.z - state.self.z),
          )[0];
        if (r) queueInteraction({ type: "gather", target: r.id });
        else notice("Starleaf is regrowing. Try again shortly.");
      } else if (questHint(id, def).target) {
        const found = questPoint(state, def, q);
        if (found) selected = found.id;
        notice(found ? `Target found: ${found.name}. Use abilities 1–4.` : `Nothing for this quest nearby. Look in: ${def.area}.`);
      } else notice(questHint(id, def).text);
      canvas.focus();
    };
    row.append(button);
    $("quest-list").append(row);
  }
}
const slotKey = (slot) => keyName(myKeys.of(["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal", "KeyG"][slot]));
// Every button that names its key says the one you've chosen.
function showKeys() {
  for (const k of document.querySelectorAll("#hud button kbd")) {
    if (k.closest("#hotbar, #game-menu")) continue;
    k.dataset.key ??= /^[A-Z]$/.test(k.textContent) ? `Key${k.textContent}` : "";
    if (k.dataset.key) k.textContent = keyName(myKeys.of(k.dataset.key === "KeyI" ? "KeyB" : k.dataset.key));
  }
  abilityClass = null;
  if (state && playing) updateHotbar();
}
function updateHotbar() {
  if (abilityClass !== state.self.classId) {
    abilityClass = state.self.classId;
    $("hotbar").replaceChildren();
    for (let slot = 0; slot < BAR_KEYS.length; slot++) {
      const a = state.abilities.find((a) => a.key === slot + 1),
        b = element("button");
      b.dataset.slot = String(slot);
      b.append(element("kbd", slotKey(slot)));
      if (a) {
        b.dataset.ability = a.id;
        b.title = `${a.name}${a.rank ? ` (Rank ${RANK_NAMES[a.rank]})` : ""} · ${a.description}${a.ally ? " Works on a group member you’ve chosen, too." : ""} · ${a.cost} ${state.classes[state.self.classId].resource} · ${a.cooldown / 1000}s cooldown · Level ${a.level}`;
        b.setAttribute("aria-label", `${a.key}: ${a.name}`);
        const art = element("span", undefined, "ability-art");
        Object.assign(
          art.style,
          abilityIcon(state.self.classId, a.key),
        );
        b.append(
          art,
          element("span", undefined, "cooldown-sweep"),
          element("small"),
          element("strong", a.name),
        );
        b.onclick = () => useAbility(a.key);
      } else if (QUICK_SLOTS[slot]) {
        const q = QUICK_SLOTS[slot],
          art = element("span", undefined, "ability-art");
        Object.assign(art.style, itemIconStyle(q.icon));
        b.dataset.quick = q.kind;
        b.title = q.title;
        b.setAttribute("aria-label", `${slotKey(slot)}: ${q.title}`);
        b.append(art, element("span", undefined, "cooldown-sweep"), element("small"));
        b.onclick = () => useConsumable(q.kind);
      } else if (slot === 4) {
        b.className = "auto-attack";
        b.dataset.autoattack = "1";
        b.title = "Attack · Start or stop automatic weapon swings on your target (click here or right-click an enemy)";
        b.setAttribute("aria-label", `${slotKey(4)}: Attack`);
        b.append("⚔");
        b.onclick = toggleAutoAttack;
      } else {
        b.className = "empty-slot";
        b.disabled = true;
        b.setAttribute("aria-label", `Empty action slot ${slotKey(slot)}`);
        b.title = "Empty action slot";
      }
      $("hotbar").append(b);
    }
  }
  const now = combatUi.serverNow(),
    gcdLeft = Math.max(0, (state.self.globalReadyAt ?? 0) - now),
    target = state.enemies.find((e) => e.id === selected && e.hp > 0);
  for (const a of state.abilities) {
    const b = $("hotbar").querySelector(`[data-ability="${a.id}"]`),
      own = Math.max(0, (state.self.cooldowns[a.id] ?? 0) + a.cooldown - now),
      useGcd = gcdLeft > own,
      remaining = Math.max(own, gcdLeft),
      total = useGcd ? state.self.gcd ?? 1500 : a.cooldown,
      locked = state.self.level < a.level;
    b.disabled = locked;
    b.classList.toggle("cooling", remaining > 0);
    b.classList.toggle("gcd", useGcd && remaining > 0);
    b.classList.toggle("locked", locked);
    b.classList.toggle("queued", queuedAbility?.id === a.id);
    b.classList.toggle(
      "out-of-range",
      !!(a.multiplier && target && Math.hypot(target.x - state.self.x, target.z - state.self.z) > a.range),
    );
    b.classList.toggle("no-power", state.self.power < a.cost);
    b.querySelector("small").textContent = locked
      ? `L${a.level}`
      : own > 1500
        ? own >= 10000
          ? `${Math.ceil(own / 1000)}`
          : (own / 1000).toFixed(1)
        : "";
    b.querySelector(".cooldown-sweep").style.background =
      remaining > 0
        ? `conic-gradient(#000b ${(remaining / total) * 360}deg,transparent 0deg)`
        : "transparent";
  }
  $("hotbar")
    .querySelector("[data-autoattack]")
    ?.classList.toggle("active", !!state.self.autoAttack);
  const stacks = stackConsumables(state.self.inventory);
  for (const b of $("hotbar").querySelectorAll("[data-quick]")) {
    const kind = b.dataset.quick,
      count = stacks.filter((i) => (kind === "potion" ? i.heal : i[kind] && !i.meal)).reduce((n, i) => n + i.count, 0),
      wait = kind === "potion" ? Math.max(0, state.self.potionReadyAt - now) : 0;
    b.querySelector("small").textContent = wait > 0 ? `${Math.ceil(wait / 1000)}` : String(count);
    b.classList.toggle("empty", count === 0);
    b.querySelector(".cooldown-sweep").style.background =
      wait > 0 ? `conic-gradient(#000b ${(wait / 20000) * 360}deg,transparent 0deg)` : "transparent";
  }
}
function toggleBag() {
  services.close();
  queuedAbility = null;
  interaction = null;
  keys.clear();
  hud.close();
  $("character-sheet").hidden = true;
  $("bag").hidden = !$("bag").hidden;
  bagFingerprint = "";
  updateBag();
}
let selectedItem = null;
function updateBag() {
  if ($("bag").hidden) return;
  const p = state.self,
    fingerprint = JSON.stringify([
      p.inventory,
      p.equipment,
      p.stats,
      p.materials,
      p.treasure,
      p.professions.blacksmithing,
      Math.ceil(p.hp),
      p.potionReadyAt,
      Math.floor(state.serverTime / 1000),
      p.quests.starleaf,
      $("bag-search").value,
    ]);
  if (fingerprint === bagFingerprint) return;
  bagFingerprint = fingerprint;
  $("stats").textContent =
    `Damage ${p.stats.damage} · Armor ${p.stats.armor} · Health ${p.stats.maxHp}`;
  const pouch = REAGENT_IDS.filter((id) => p.materials[id] > 0);
  $("herbs").textContent = pouch.length ? `Pouch · ${pouch.map((id) => `${p.materials[id]} ${REAGENTS[id].name}`).join(" · ")}` : "Pouch · empty";
  $("bag-capacity").textContent =
    `${stackConsumables(p.inventory).length} / 60 bag slots · Pouch holds 99 of each · ${p.coins} gold`;
  $("equipment-slots").replaceChildren();
  for (const slot of ["weapon", "chest", "charm"]) {
    const item = p.inventory.find((i) => i.id === p.equipment[slot]),
      b = element("button", `${slot}: ${item ? item.name : "Empty"}`);
    b.onclick = () => {
      if (item) showItem(item);
    };
    $("equipment-slots").append(b);
  }
  $("inventory").replaceChildren();
  for (const item of bagCells(
    bagItems(stackConsumables(p.inventory), p.materials),
    $("bag-search").value,
    60,
  )) {
    const b = element("button");
    b.className = "bag-slot";
    if (item) {
      b.classList.add(item.rarity === "Epic" ? "epic" : item.rarity === "Rare" ? "rare" : "uncommon");
      b.setAttribute(
        "aria-label",
        item.slot === "reagent" ? `${item.name} ×${item.count}` : item.name,
      );
      b.title =
        item.slot === "reagent"
          ? `${item.name} ×${item.count} · ${reagentType(item.kind)}`
          : `${item.name} · ${item.slot} · +${item.damage} damage / +${item.armor} armor / +${item.maxHp} health`;
      Object.assign(
        b.style,
        itemIconStyle(item.template ?? item.kind) ??
          iconStyle(
            item.slot === "reagent"
              ? 8
              : item.slot === "weapon"
                ? 0
                : item.slot === "chest"
                  ? 2
                  : 11,
          ),
      );
      if (item.slot === "consumable") {
        b.title = `${item.name} ×${item.count} · Right-click to use`;
        // Right-click uses a consumable, as in most MMOs.
        b.oncontextmenu = (e) => {
          e.preventDefault();
          useItem(item);
        };
      }
      if (item.count)
        b.append(element("span", String(item.count), "stack-count"));
      if (p.equipment[item.slot] === item.id)
        b.append(element("span", "✓", "equipped-mark"));
      else if (item.keep) b.append(element("span", "★", "equipped-mark"));
      b.onclick = () => showItem(item);
      b.onfocus = () => showItem(item);
    } else {
      b.classList.add("vacant");
      b.disabled = true;
      b.setAttribute("aria-label", "Empty bag slot");
    }
    $("inventory").append(b);
  }
  const item = bagItems(stackConsumables(p.inventory), p.materials).find(
    (i) => i.id === selectedItem || i.template === selectedItem,
  );
  if (item) showItem(item);
  else {
    $("item-detail").textContent = bagItems(p.inventory, p.materials).length
      ? "Select an item to compare or equip."
      : "Your bags are empty. Collect an enemy’s loot chest.";
  }
}
async function useItem(item) {
  try {
    const r = await api("/api/actions", { type: "consume", item: item.ids?.[0] ?? item.id });
    combatUi.info(r.message);
    keys.clear();
  } catch (e) {
    uiError(e.message);
  }
}
// Quick-use from the action bar: best healing draught, then food and drink.
function useConsumable(kind) {
  if (!state) return;
  const stacks = stackConsumables(state.self.inventory),
    pick =
      kind === "potion"
        ? stacks.filter((i) => i.heal).sort((a, b) => b.heal - a.heal)[0]
        : stacks.find((i) => i[kind] && !i.meal); // Meals are saved for when you choose them.
  if (!pick) {
    uiError(kind === "potion" ? "You have no healing draughts. Craft them with Alchemy or buy them." : `You have no ${kind === "food" ? "food" : "drink"}. Torren the Provisioner sells some.`);
    return;
  }
  useItem(pick);
}
// What a pouch item is, and what it's for (HW-209: every herb used to be described as Starleaf).
const reagentType = (kind) => (isFish(kind) ? "Fish" : isOre(kind) ? "Ore" : "Herb");
function reagentText(kind) {
  const quest = kind === "starleaf" ? state.self.quests.starleaf.status : null,
    r = REAGENTS[kind];
  if (quest === "ready") return "Four sprigs collected. Return to Herbalist Mira — look for the gold ? marker.";
  if (quest === "active") return "Gather four sprigs for A remedy for the grove. They’re used up when you turn in the quest.";
  const [use, where] = isFish(kind)
    ? ["Cook it into a meal", `Lives in ${WATERS.find((w) => w.fish === kind)?.name}.`]
    : isOre(kind)
      ? ["Forge it into gear with Blacksmithing", ""]
      : ["Brew it into draughts with Alchemy", ""];
  return `${use} (K), or sell it for ${r.value} gold. ${where}`.trim();
}
let salvageSure = null;
function showItem(item) {
  if (salvageSure !== item.id) salvageSure = null;
  selectedItem = item.id;
  if (item.slot === "reagent") {
    $("item-detail").replaceChildren(element("strong", `${item.name} ×${item.count}`), element("small", `${reagentType(item.kind)} · kept in your pouch`), element("p", reagentText(item.kind)));
    return;
  }
  // A gem isn't used: it's set from the gear it goes in (HW-241).
  if (item.gem) {
    selectedItem = item.template;
    const g = GEMS[item.gem];
    $("item-detail").replaceChildren(
      element("strong", `${item.name} ×${item.count ?? 1}`),
      element("p", `${g.text} when set in a piece of gear of level ${g.level} or higher. Setting it costs ${g.cost} gold.`),
      element("small", "Select a weapon, chest piece or charm in your bags to set it."),
    );
    return;
  }
  if (item.slot === "consumable") {
    selectedItem = item.template;
    const p = state.self,
      potion = !!item.heal,
      wait = potion ? Math.max(0, Math.ceil((p.potionReadyAt - state.serverTime) / 1000)) : 0;
    const use = element(
      "button",
      wait ? `Potion ready in ${wait}s` : item.food ? "Eat" : item.drink || item.philtre ? "Drink" : item.map ? "Read the map" : item.companion ? "Blow the whistle" : "Use draught",
    );
    use.disabled = wait > 0 || (potion && p.hp >= p.stats.maxHp) || (!!(item.meal || item.philtre) && p.level < item.level) || (item.map && !!p.treasure) || (item.companion && p.companions.includes(item.companion));
    use.onclick = () => useItem(item);
    $("item-detail").replaceChildren(
      element("strong", `${item.name} ×${item.count ?? 1}`),
      element(
        "p",
        item.food
          ? `Restores ${item.food} health over 18 seconds while sitting. Moving, attacking or being hit stops eating. Not usable in combat.${item.meal ? ` Sit for 8 seconds to be well fed: +${item.meal.maxHp} health and +${item.meal.damage} damage for 30 minutes. Requires level ${item.level}.` : ""}`
          : item.drink
            ? `Restores ${item.drink} mana or energy over 18 seconds while sitting. Moving, attacking or being hit stops drinking. Not usable in combat.`
            : item.philtre
            ? `${[["maxHp", "health"], ["damage", "damage"], ["armor", "armor"]].filter(([k]) => item.philtre[k]).map(([k, n]) => `+${item.philtre[k]} ${n}`).join(", ")} for 30 minutes. One philtre at a time, alongside a meal. Not usable in combat. Requires level ${item.level}.`
            : item.map
            ? p.treasure ? "You’re already following a map. Dig that one up first." : "Marks a buried chest on your map, in a zone that suits your level. Go there and press F to dig."
            : item.companion
            ? p.companions.includes(item.companion) ? "This one already follows you. Give the whistle away, or sell it." : "Calls a small companion that follows you about, for good. It doesn’t fight."
            : `Restores ${item.heal} health instantly. 20-second shared potion cooldown.`,
      ),
      element("small", "Tip: right-click it in your bags to use it."),
      use,
    );
    return;
  }
  const p = state.self,
    old = p.inventory.find((i) => i.id === p.equipment[item.slot]),
    equipped = old?.id === item.id;
  $("item-detail").replaceChildren();
  $("item-detail").append(
    element("strong", item.name, item.rarity === "Epic" ? "epic" : item.rarity === "Rare" ? "rare" : "uncommon"),
    element("small", `${item.rarity} · ${item.slot}`),
    element(
      "p",
      `+${item.damage} damage · +${item.armor} armor · +${item.maxHp} health`,
    ),
  );
  if (item.set)
    $("item-detail").append(element("small", `${item.setName} · ${p.set?.id === item.set ? p.set.pieces : equipped ? 1 : 0}/3 worn · two pieces: +4% health · three: +4% damage too`));
  if (!equipped)
    $("item-detail").append(
      element(
        "small",
        `Compared with equipped: ${item.damage - (old?.damage ?? 0) >= 0 ? "+" : ""}${item.damage - (old?.damage ?? 0)} damage, ${item.armor - (old?.armor ?? 0) >= 0 ? "+" : ""}${item.armor - (old?.armor ?? 0)} armor, ${item.maxHp - (old?.maxHp ?? 0) >= 0 ? "+" : ""}${item.maxHp - (old?.maxHp ?? 0)} health`,
      ),
    );
  const send = (text, action) => {
    const b = element("button", text);
    b.onclick = async () => {
      try {
        const r = await api("/api/actions", action);
        notice(r.message);
      } catch (e) {
        uiError(e.message);
      }
    };
    $("item-detail").append(b);
  };
  if (equipped) send("Take off", { type: "unequip", slot: item.slot });
  else send("Equip", { type: "equip", item: item.id });
  // The gem it holds, and any in your bags that would fit (HW-241).
  if (item.jewel) $("item-detail").append(element("small", `◆ ${GEMS[item.jewel].name}: ${GEMS[item.jewel].text}`));
  for (const s of stackConsumables(p.inventory.filter((i) => i.gem))) {
    const g = GEMS[s.gem];
    if (item.jewel !== g.id && item.level >= g.level)
      send(`${item.jewel ? "Replace its gem (lost for good) with a" : "Set a"} ${g.name.toLowerCase()} · ${g.text} · ${g.cost} gold`, { type: "gem", item: item.id, gem: s.ids[0] });
  }
  // Blacksmiths can work gear up to +3 (HW-212).
  const t = item.temperCost;
  if (t)
    send(
      `Temper to +${t.step} · ${t.count} ${REAGENTS[t.ore].name} (${p.materials[t.ore]}) + ${t.gold} gold${p.professions.blacksmithing < t.skill ? ` · needs Blacksmithing ${t.skill}` : ""}`,
      { type: "temper", item: item.id },
    );
  // Or break it down for ore (HW-223), asking once more first.
  if (item.salvage && !equipped && !item.keep) {
    const b = element("button", `Salvage for ${item.salvage.count} ${REAGENTS[item.salvage.ore].name}`);
    b.onclick = () => {
      if (salvageSure !== item.id) {
        salvageSure = item.id;
        b.textContent = "Really salvage? It’s gone for good";
        return;
      }
      salvageSure = null;
      travelAction({ type: "salvage", item: item.id });
    };
    if (salvageSure === item.id) b.textContent = "Really salvage? It’s gone for good";
    $("item-detail").append(b);
  }
  // Hold it up for your group, or whoever's near (HW-304).
  send(state.self.party ? "Show your group" : "Show those nearby", { type: "show", item: item.id, channel: state.self.party ? "party" : "nearby" });
  send(item.keep ? "★ Stop keeping" : "☆ Keep (can’t be sold)", { type: "keep", item: item.id, keep: !item.keep });
}
$("bag-search").oninput = () => {
  bagFingerprint = "";
  updateBag();
};
function showConversation(data) {
  dialogueNpc = data.npc;
  $("npc-role").textContent = data.npc.role;
  $("npc-name").textContent = data.npc.name;
  $("npc-text").textContent = data.npc.text;
  $("npc-trade").hidden = !data.npc.merchant;
  $("npc-trade").onclick = () => {
    $("dialogue").close();
    services.open(data.npc.peddler ? "wares" : "buy", data.npc.id);
  };
  $("quest-action").hidden = !data.quest && !data.npc.registrar;
  $("npc-quest").textContent = "";
  dialogueExtras(data);
  if (data.npc.registrar) {
    const c = state.self.charter;
    $("quest-action").textContent = state.self.guildInfo
      ? "View your guild"
      : c
        ? c.signatures.length >= c.needed
          ? "Found your guild"
          : `Charter · ${c.signatures.length}/${c.needed} signatures`
        : "Buy a guild charter";
    $("quest-action").disabled = false;
  }
  if (data.quest) {
    $("npc-quest").textContent =
      `${data.quest.name} · ${data.progress.progress} / ${data.quest.required} · Reward ${data.quest.reward} gold + ${data.quest.xp ?? 60} XP`;
    $("quest-action").textContent =
      data.progress.status === "offered"
        ? "Accept quest"
        : data.progress.status === "ready"
          ? "Complete quest"
          : data.progress.status === "complete"
            ? data.quest.daily
              ? "Done for today · back tomorrow"
              : data.quest.weekly
                ? "Done this week · back on Monday"
                : "Already completed"
            : "Quest in progress";
    $("quest-action").disabled = !["offered", "ready"].includes(
      data.progress.status,
    );
    if (data.locked) {
      $("quest-action").textContent = data.locked;
      $("quest-action").disabled = true;
    }
    if (data.quest.deliver && data.progress.status === "ready")
      $("quest-action").textContent = "Delivery in progress";
    if (data.quest.deliver && data.progress.status === "ready") $("quest-action").disabled = true;
  }
  if (!$("dialogue").open) $("dialogue").showModal();
}
// /today (HW-285): what's left of everything that comes round, in the same window people talk in.
async function showToday() {
  if (!state || !playing) return;
  try {
    const { today, week } = await api("/api/actions", { type: "today" }),
      box = $("npc-extra"),
      list = (title, lines) => {
        if (lines.length) box.append(element("h3", title));
        for (const l of lines) {
          const row = element("div", undefined, `today-row${l.done ? " done" : ""}`);
          row.append(element("span", `${l.done ? "✓ " : ""}${l.name}`), element("small", [l.goal && `${l.have} / ${l.goal}`, !(l.done && l.goal) && l.note].filter(Boolean).join(" · ")));
          box.append(row);
        }
      };
    dialogueNpc = null;
    $("npc-role").textContent = "What’s left to do";
    $("npc-name").textContent = "Today";
    $("npc-text").textContent = "Everything that comes round again, as far as you’re ready for it.";
    $("npc-quest").textContent = "";
    $("npc-trade").hidden = $("quest-action").hidden = true;
    box.replaceChildren();
    list("Until midnight", today);
    list("Until Monday", week);
    box.hidden = false;
    // Closing it gives the keys back to the game, not to the chat box.
    canvas.focus();
    if (!$("dialogue").open) $("dialogue").showModal();
  } catch (e) {
    uiError(e.message);
  }
}
// /spoils (HW-295): what every boss and named creature could give you, and what you have already.
async function showSpoils() {
  if (!state || !playing) return;
  try {
    const { spoils } = await api("/api/actions", { type: "spoils" }),
      box = $("npc-extra"),
      line = (i, note) => {
        const row = element("div", undefined, `today-row${i.have ? " done" : ""}`);
        row.append(element("span", `${i.have ? "✓ " : ""}${i.name}`), element("small", note));
        box.append(row);
      };
    dialogueNpc = null;
    $("npc-role").textContent = "What’s out there to win";
    $("npc-name").textContent = "Spoils";
    $("npc-text").textContent = "Every Epic that a boss or a named creature can give you. ✓ marks what’s in your bags or your vault.";
    $("npc-quest").textContent = "";
    $("npc-trade").hidden = $("quest-action").hidden = true;
    box.replaceChildren();
    for (const d of spoils.places) {
      box.append(element("h3", `${d.name} · ${d.raid ? "raid" : `level ${d.level}`} · ${d.items.filter((i) => i.have).length} / ${d.items.length}`));
      for (const i of d.items) line(i, `${i.slot} · level ${i.level}`);
    }
    box.append(element("h3", `Named creatures · ${spoils.named.filter((i) => i.have).length} / ${spoils.named.length}`));
    for (const i of spoils.named) line(i, `${i.from} · ${i.zone} · level ${i.level}`);
    box.hidden = false;
    canvas.focus();
    if (!$("dialogue").open) $("dialogue").showModal();
  } catch (e) {
    uiError(e.message);
  }
}
// /bosses (HW-305): what every boss does, and what to do about it.
async function showBosses() {
  if (!state || !playing) return;
  try {
    const { bosses } = await api("/api/actions", { type: "bosses" }),
      box = $("npc-extra");
    dialogueNpc = null;
    $("npc-role").textContent = "What you’re walking into";
    $("npc-name").textContent = "The book of bosses";
    $("npc-text").textContent = "What every boss does, and what to do about it. ✓ marks the dungeons you’ve finished.";
    $("npc-quest").textContent = "";
    $("npc-trade").hidden = $("quest-action").hidden = true;
    box.replaceChildren();
    // Open at the one nearest your level, or the one you're standing in.
    const inside = dungeonOf(state.self.instance)?.name,
      best = bosses.find((b) => b.place === inside) ?? bosses.filter((b) => !b.raid).reduce((a, b) => (Math.abs(b.level - state.self.level) < Math.abs(a.level - state.self.level) ? b : a));
    for (const b of bosses) {
      const d = element("details", undefined, "boss-notes");
      d.open = b === best;
      d.append(element("summary", `${b.cleared ? "✓ " : ""}${b.place} · ${b.raid ? "raid" : `level ${b.level}`}`));
      for (const f of b.fights) {
        d.append(element("h3", f.name));
        for (const n of f.notes) {
          const p = element("p");
          p.append(element("strong", `${n.name}. `), document.createTextNode(n.text));
          d.append(p);
        }
      }
      box.append(d);
    }
    box.hidden = false;
    canvas.focus();
    if (!$("dialogue").open) $("dialogue").showModal();
    box.querySelector("[open]")?.scrollIntoView({ block: "nearest" });
  } catch (e) {
    uiError(e.message);
  }
}
// Photographs (HW-296): everything but the world steps out of the way. Enter keeps the picture.
let photo = false,
  photoTaken = false;
function setPhoto(on) {
  photo = on;
  photoTaken = false;
  document.body.classList.toggle("photo", on);
  const old = $("photo-hint");
  old?.remove();
  if (!on) return;
  hud.close();
  closePanels();
  const hint = element("p", "Enter keeps the picture · Esc comes back");
  hint.id = "photo-hint";
  hint.setAttribute("role", "status");
  document.body.append(hint);
  setTimeout(() => hint.classList.add("gone"), 4000);
  canvas.focus();
}
// Walking about and turning the camera still work; anything that opens a window waits.
function photoKey(e) {
  if (e.key === "Escape") setPhoto(false);
  else if (e.key === "Enter") photoTaken ||= !e.repeat;
  else if (/^Arrow/.test(e.code) || ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "Space", "KeyV", "KeyN", "KeyU", "KeyR"].includes(myKeys.resolve(e.code))) return false;
  e.preventDefault();
  return true;
}
// Names and signs are sprites: out of the picture, then straight back.
function renderPhoto() {
  const signs = [];
  scene.traverse((o) => o.isSprite && o.visible && signs.push(o));
  for (const o of signs) o.visible = false;
  renderer.render(scene, camera);
  for (const o of signs) o.visible = true;
  if (!photoTaken) return;
  photoTaken = false;
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = element("a"),
      d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = `wayhallow-${new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace(/[T:]/g, "-")}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    const hint = $("photo-hint");
    if (!hint) return;
    hint.textContent = "Picture saved · Esc comes back";
    hint.classList.remove("gone");
    setTimeout(() => hint.classList.add("gone"), 2000);
  }, "image/png");
}
// Extra conversation options: deliveries addressed to this person, caravan routes,
// riding lessons and choosing a waystone home.
function dialogueExtras(data) {
  const box = $("npc-extra");
  box.replaceChildren();
  const option = (text, detail, run, disabled = false) => {
    const b = element("button", undefined, "npc-option");
    b.append(element("span", text));
    if (detail) b.append(element("small", detail));
    b.disabled = disabled;
    b.onclick = async () => {
      try {
        const r = await run();
        if (r?.message) notice(r.message);
        $("dialogue").close();
      } catch (e) {
        uiError(e.message);
      }
    };
    box.append(b);
  };
  for (const d of data.deliveries ?? [])
    option(`Deliver: ${d.name}`, `Reward ${d.reward} gold + ${d.xp} XP`, () =>
      api("/api/actions", { type: "quest", quest: d.id, operation: "complete" }),
    );
  if (data.riding)
    option(
      data.riding.known ? "You already know how to ride" : `Learn to ride · ${data.riding.cost} gold`,
      data.riding.known ? "Press U to call your mount" : `Requires level ${data.riding.level}`,
      () => api("/api/actions", { type: "riding" }),
      data.riding.known || state.self.level < data.riding.level,
    );
  // The second lesson, once you've had the first (HW-232).
  if (data.riding?.known)
    option(
      data.riding.swift.known ? "You already know swift riding" : `Learn swift riding · ${data.riding.swift.cost} gold`,
      data.riding.swift.known ? "Your mounts run at twice your walking pace" : `Requires level ${data.riding.swift.level} · mounts run at twice your walking pace`,
      () => api("/api/actions", { type: "riding", swift: true }),
      data.riding.swift.known || state.self.level < data.riding.swift.level,
    );
  // The bounty board (HW-231).
  if (data.bounties) {
    for (const b of data.bounties.list)
      box.append(element("p", `${b.progress >= b.required ? "✓ " : ""}${b.name}: ${data.bounties.taken ? `${b.progress} / ${b.required}` : `defeat ${b.required}`} · ${ZONES[b.zone].name} · ${b.gold} gold + ${b.xp} XP`));
    option(data.bounties.taken ? "Today’s notices are yours" : "Take today’s three notices", data.bounties.taken ? "Three more tomorrow" : "Paid wherever you stand when each is done", () => api("/api/actions", { type: "bounties", op: "take" }), data.bounties.taken);
  }
  // Parcels (HW-261).
  if (data.parcel) {
    const { carrying, here, offer, left } = data.parcel;
    if (here) option(`Hand over the parcel for ${carrying.name}`, carrying.eased ? "It’s had an easy ride: half pay" : "Carried all the way: full pay", () => api("/api/actions", { type: "parcel", op: "deliver" }));
    else if (carrying) box.append(element("p", `You’re carrying a parcel for ${carrying.name}.`));
    else if (offer) option(`Carry a parcel to ${offer.name}`, `${offer.gold} gold + ${offer.xp} XP · half by caravan or waystone · ${left} left today`, () => api("/api/actions", { type: "parcel", op: "take" }));
    else box.append(element("p", left ? "No parcels for anywhere you’re ready to go. Come back at level 5." : "No more parcels today."));
  }
  // The order book (HW-273).
  if (data.orders) {
    if (!data.orders.length) box.append(element("p", "Learn Alchemy from Mira, Blacksmithing from Bran or Cooking from Josse, and there’ll be an order here for you every day."));
    for (const o of data.orders)
      option(
        `${o.done ? "✓ " : ""}${o.n > 1 ? `${o.n} × ` : ""}${o.name}`,
        o.done ? `${o.craftName} · filled, another tomorrow` : `${o.craftName} · you have ${o.have} of ${o.n} to spare · ${o.gold} gold + ${o.xp} XP`,
        () => api("/api/actions", { type: "orders", op: "fill", craft: o.craft }).then((r) => notice(r.message)),
        o.done || o.have < o.n,
      );
  }
  // The week's weigh-in (HW-283).
  if (data.weighIn) {
    const { top, mine } = data.weighIn;
    box.append(element("p", top.length ? "This week’s weigh-in, by how big each is for its kind:" : "Nobody’s landed anything for this week’s weigh-in. Any fish will do."));
    for (const t of top) box.append(element("p", t));
    if (mine?.place > 3) box.append(element("p", `You’re ${mine.place} of ${mine.of}: ${mine.text}`));
  }
  // The camp garden (HW-253).
  if (data.garden) {
    const { known, beds, size, gives, herbs } = data.garden,
      left = (at) => {
        const m = Math.max(1, Math.ceil((at - combatUi.serverNow()) / 60000));
        return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
      };
    if (!known) box.append(element("p", "Learn Herbalism from Herbalist Mira first, and four of these beds are yours."));
    else {
      for (const b of beds) box.append(element("p", `${b.ready ? "✓" : "◌"} ${REAGENTS[b.kind].name} · ${b.ready ? "ready to pick" : `ready in ${left(b.readyAt)}`}`));
      if (beds.length < size) box.append(element("p", `${size - beds.length} empty bed${size - beds.length === 1 ? "" : "s"}. One herb in, ${gives} out, after ${GARDEN.time / 3600000} hours.`));
      if (beds.some((b) => b.ready)) option("Pick what’s ready", "Goes into your pouch", () => api("/api/actions", { type: "garden", op: "pick" }));
      if (beds.length < size) for (const h of herbs) option(`Plant ${REAGENTS[h.kind].name}`, `${h.have} to spare in your pouch`, () => api("/api/actions", { type: "garden", op: "plant", kind: h.kind }));
      if (beds.length < size && !herbs.length) box.append(element("p", "You’ve no herbs to plant."));
    }
  }
  if (data.inn)
    option(
      data.inn.home === data.inn.here ? `${data.inn.name} is your home` : `Make ${data.inn.name} your home`,
      "Your waystone (H) returns you here",
      () => api("/api/actions", { type: "home" }),
      data.inn.home === data.inn.here,
    );
  for (const d of data.destinations ?? [])
    option(
      d.known ? `Travel to ${d.name}` : `${d.name} · not yet discovered`,
      d.known ? `${d.fare} gold · about ${d.seconds} seconds` : "Find it on foot first",
      () => api("/api/actions", { type: "travel", to: d.id }),
      !d.known,
    );
  box.hidden = !box.children.length;
}
async function travelAction(a) {
  if (!state || !playing) return;
  try {
    const r = await api("/api/actions", a);
    if (r?.message) notice(r.message);
  } catch (e) {
    uiError(e.message);
  }
}
function useWaystone() {
  if (!state || !playing) return;
  travelAction(state.self.recall ? { type: "waystone", cancel: true } : { type: "waystone" });
}
$("quest-action").onclick = async () => {
  if (!dialogueNpc) return;
  if (dialogueNpc.registrar) {
    $("dialogue").close();
    guildUi.open(true);
    return;
  }
  try {
    const q = state.self.quests[dialogueNpc.quest];
    await api("/api/actions", {
      type: "quest",
      quest: dialogueNpc.quest,
      operation: q.status === "offered" ? "accept" : "complete",
    });
    $("dialogue").close();
    notice(
      q.status === "offered"
        ? `Quest accepted. ${state.questDefinitions[dialogueNpc.quest].objective}.`
        : "Quest complete. Gold and experience received.",
    );
  } catch (e) {
    uiError(e.message);
  }
};
$("dialogue-close").onclick = () => $("dialogue").close();
$("dialogue").addEventListener("close", () => {
  keys.clear();
  canvas.focus();
});
$("bag-toggle").onclick = toggleBag;
$("bag-close").onclick = toggleBag;
function queueInteraction(command) {
  following = null;
  services.close();
  hud.close();
  $("bag").hidden = true;
  $("character-sheet").hidden = true;
  interaction = { ...command };
  queuedAbility = null;
  keys.clear();
  canvas.focus();
  if (command.type === "gather")
    notice(`${REAGENTS[state?.resources.find((r) => r.id === command.target)?.kind ?? "starleaf"].name} selected · moving within gathering reach…`);
}
function interactNearest() {
  if (!state) return;
  queuedAbility = null;
  keys.clear();
  const options = [
    ...state.npcs.map((n) => ({ ...n, type: "talk" })),
    ...state.resources
      .filter((r) => r.available)
      .map((r) => ({ ...r, type: "gather" })),
    ...state.loot.map((l) => ({ ...l, type: "loot" })),
    ...(state.portals ?? []).map((pt) => ({ ...pt, type: pt.type })),
  ].sort(
    (a, b) =>
      Math.hypot(a.x - state.self.x, a.z - state.self.z) -
      Math.hypot(b.x - state.self.x, b.z - state.self.z),
  );
  // Beside water with nobody and nothing in reach, F casts a line (HW-200).
  const { x, z, professions, instance } = state.self,
    close = options[0] && Math.hypot(options[0].x - x, options[0].z - z) <= 5;
  // Beside somebody who has fallen, once the fight's over (HW-271).
  const fallen = !state.self.inCombat && fallenNear();
  if (fallen) return travelAction({ type: "raise", target: fallen.id });
  // Standing on the ✕, F digs (HW-210).
  if (canDig(state.self) && !(options[0]?.type === "loot" && close)) return travelAction({ type: "dig" });
  // Over a loose page (HW-230).
  if ((state.pages ?? []).some((s) => Math.hypot(s.x - x, s.z - z) <= PAGE_REACH) && !(options[0]?.type === "loot" && close)) return travelAction({ type: "page" });
  // At a strongbox (HW-263).
  if ((state.strongboxes ?? []).some((s) => Math.hypot(s.x - x, s.z - z) <= STRONGBOX_REACH) && !(options[0]?.type === "loot" && close)) return travelAction({ type: "strongbox" });
  // Beside somebody lost (HW-240).
  if (!state.self.leading && (state.strays ?? []).some((s) => Math.hypot(s.x - x, s.z - z) <= STRAY_REACH) && !(options[0]?.type === "loot" && close)) return travelAction({ type: "stray" });
  // At a trial stone that will answer (HW-250).
  const stone = (state.trials ?? []).find((s) => Math.hypot(s.x - x, s.z - z) <= TRIAL_REACH);
  if (stone && !stone.awake && !state.self.stones.some((s) => s.name === stone.name && !s.ready) && !(options[0] && close)) return travelAction({ type: "trial" });
  // At the starting post of a running course (HW-301).
  if (!state.self.run && (state.courses ?? []).some((s) => Math.hypot(s.x - x, s.z - z) <= COURSE.reach) && !(options[0] && close)) return travelAction({ type: "course", op: "start" });
  // At a wayside shrine (HW-222).
  const shrine = (state.shrines ?? []).find((s) => Math.hypot(s.x - x, s.z - z) <= SHRINE_REACH),
    answered = shrine && state.self.shrines.some((s) => s.name === shrine.name && !s.ready);
  if (shrine && !(options[0]?.type === "loot" && close) && (!answered || !close)) return travelAction({ type: "shrine" });
  if (!close && !instance && professions.fishing && waterAt(x, z)) return travelAction({ type: "fish" });
  if (options[0])
    queueInteraction({ type: options[0].type, target: options[0].id });
}
$("interact").onclick = interactNearest;
async function automaticIntent() {
  const zero = { x: 0, z: 0 };
  if (actionBusy || !state) return zero;
  if (state.self.casting || state.self.dead) return zero;
  if (queuedAttack && !queuedAbility) {
    const e = state.enemies.find((e) => e.id === queuedAttack && e.hp > 0);
    if (!e) {
      queuedAttack = null;
      return zero;
    }
    const intent = approach(state.self, e, 2.6);
    if (!intent.ready) return intent;
    queuedAttack = null;
    actionBusy = true;
    try {
      await api("/api/actions", { type: "input", x: 0, z: 0 });
      lastInput = "0,0";
      await api("/api/actions", { type: "autoattack", target: e.id });
    } catch (e) {
      uiError(e.message);
    } finally {
      actionBusy = false;
    }
    return zero;
  }
  if (queuedAbility) {
    const a = queuedAbility,
      e = state.enemies.find((e) => e.id === selected && e.hp > 0);
    if (a.multiplier && !e) {
      queuedAbility = null;
      return zero;
    }
    if (state.self.power < a.cost) {
      uiError(`Not enough ${state.classes[state.self.classId].resource.toLowerCase()}.`);
      queuedAbility = null;
      return zero;
    }
    const intent = a.multiplier
      ? approach(state.self, e, Math.max(0.5, a.range - 0.6))
      : { ...zero, ready: true };
    if (!intent.ready) return intent;
    if (state.serverTime < (state.self.globalReadyAt ?? 0)) return zero;
    if (
      state.serverTime - (state.self.cooldowns[a.id] ?? -Infinity) <
      a.cooldown
    )
      return zero;
    queuedAbility = null;
    actionBusy = true;
    try {
      await api("/api/actions", { type: "input", x: 0, z: 0 });
      lastInput = "0,0";
      await api("/api/actions", {
        type: "ability",
        ability: a.id,
        target: e?.id,
        ...(a.ally && ally && { ally }),
      });
    } catch (e) {
      uiError(e.message);
    } finally {
      actionBusy = false;
    }
    return zero;
  }
  if (interaction) {
    const command = interaction,
      target = (
        command.type === "talk"
          ? state.npcs
          : command.type === "gather"
            ? state.resources
            : command.type === "enter" || command.type === "exit"
              ? state.portals ?? []
              : state.loot
      ).find((x) => x.id === command.target);
    if (!target || (command.type === "gather" && !target.available)) {
      if (command.type === "gather")
        notice("That patch was gathered. Look for another one nearby.");
      interaction = null;
      return zero;
    }
    const intent = approach(state.self, target, 2.7);
    if (!intent.ready) return intent;
    interaction = null;
    actionBusy = true;
    try {
      const r = await api("/api/actions", command.type === "loot" ? { ...command, sweep: true } : command);
      if (command.type === "talk") showConversation(r);
      else notice(r.message);
    } catch (e) {
      uiError(e.message);
    } finally {
      actionBusy = false;
    }
    return zero;
  }
  // Keeping up with somebody (HW-267).
  if (following) {
    // Sitting down to eat, fishing or using your waystone means staying put.
    if (state.self.eating || state.self.fishing || state.self.recall) return stopFollowing(), zero;
    const q = state.players.find((q) => q.id === following.id);
    if (!q || q.dead) {
      stopFollowing(q ? `${q.name} has fallen.` : `You’ve lost sight of ${following.name}.`);
      return zero;
    }
    return approach(state.self, q, 3);
  }
  return zero;
}
// /follow name (HW-267): walk after somebody close by, until you move or do something else.
function follow(name) {
  const want = name.trim().toLowerCase(),
    q = state?.players.find((q) => q.id !== state.self.id && q.faction === state.self.faction && q.name.toLowerCase() === want);
  if (!want) return following ? stopFollowing() : uiError("Say who to follow: /follow name.");
  if (!q) return uiError("Nobody by that name is close enough to follow.");
  keys.clear();
  autorun = false;
  interaction = queuedAbility = queuedAttack = null;
  following = { id: q.id, name: q.name };
  notice(`Following ${q.name}. Move to stop.`);
  canvas.focus();
}
function stopFollowing(why) {
  if (!following) return;
  const { name } = following;
  following = null;
  notice(why ?? `You stop following ${name}.`);
}
// Whoever a druid's healing goes to: click them in the group, or F2 to F5. F1 is yourself (HW-270).
const healsOthers = () => !!state?.abilities.some((a) => a.ally);
const groupMates = () => (state?.self.party?.members ?? []).filter((m) => m.id !== state.self.id);
function chooseAlly(id) {
  const m = groupMates().find((m) => m.id === id);
  ally = m && ally !== id ? id : null;
  combatUi.setAlly(ally);
  notice(ally ? `Your healing goes to ${m.name}. F1 for yourself.` : "Your healing goes to yourself.");
  canvas.focus();
}
const fallenNear = () =>
  state.self.dead ? null : state.players.find((q) => q.dead && q.id !== state.self.id && q.faction === state.self.faction && Math.hypot(q.x - state.self.x, q.z - state.self.z) <= RAISE.reach);
// /assist [name]: take on whatever they're fighting.
async function assist(name = "") {
  try {
    const r = await api("/api/actions", { type: "assist", name });
    selected = r.target;
    notice(r.message);
  } catch (e) {
    uiError(e.message);
  }
}
function showEvents() {
  for (const event of state.events ?? []) {
    const key = `${state.chatEpoch}:${event.id}`;
    if (seenEvents.has(key)) continue;
    seenEvents.add(key);
    if (seenEvents.size > 200)
      seenEvents.delete(seenEvents.values().next().value);
    if (event.kind === "gesture") {
      playerModels.get(event.from)?.userData.rig?.play(event.clip);
      continue;
    }
    if (event.kind === "hit") {
      // A creature strikes a player: creature attack animation, player flinch.
      const mob = enemyModels.get(event.from),
        victim = playerModels.get(event.to);
      if (mob) {
        mob.userData.rig?.attack();
        if (victim) mob.userData.attackTarget = { x: victim.position.x, z: victim.position.z };
        mob.userData.attackUntil = clock.elapsedTime + 0.5;
      }
      victim?.userData.rig?.hit();
      continue;
    }
    // A druid's healing, crossing to somebody else (HW-270).
    if (event.kind === "heal" && event.from !== event.to) {
      const healer = playerModels.get(event.from);
      healer?.userData.rig?.play("castInstant");
      if (!healer) continue;
      const orb = mesh(new THREE.SphereGeometry(0.18, 10, 8), "#9dffb0");
      orb.material = new THREE.MeshBasicMaterial({ color: "#9dffb0" });
      orb.position.copy(healer.position).add(new THREE.Vector3(0, 1.5, 0));
      effects.push({ object: orb, started: clock.elapsedTime, kind: "bolt", from: orb.position.clone(), to: new THREE.Vector3(event.x, height(event.x, event.z) + 1.2, event.z) });
      continue;
    }
    const from = event.kind === "strike" ? playerModels.get(event.from) : null;
    if (from) {
      from.userData.attackUntil = clock.elapsedTime + (event.swing ? 0.5 : 0.7);
      from.userData.attackTarget = { x: event.x, z: event.z };
      const rig = from.userData.rig,
        ability = state.abilities.find((a) => a.id === event.ability);
      if (rig) {
        if (event.swing) rig.attack();
        else if (ability?.castTime) rig.play("castRelease");
        else if (ability && ability.range > 4) rig.play("castInstant");
        else rig.attack();
      }
    }
    if (event.kind !== "strike") continue;
    const struck = enemyModels.get(event.target);
    if (struck) {
      struck.userData.hitAt = clock.elapsedTime;
      struck.userData.rig?.hit();
    }
    if (
      from &&
      !event.swing &&
      Math.hypot(from.position.x - event.x, from.position.z - event.z) > 4
    ) {
      const orb = mesh(new THREE.SphereGeometry(0.16, 10, 8), "#ddb184");
      orb.material = new THREE.MeshBasicMaterial({
        color:
          state.classes[state.players.find((q) => q.id === event.from)?.classId]
            ?.color ?? "#ddb184",
      });
      orb.position.copy(from.position).add(new THREE.Vector3(0, 1.5, 0));
      effects.push({
        object: orb,
        started: clock.elapsedTime,
        kind: "bolt",
        from: orb.position.clone(),
        to: new THREE.Vector3(event.x, height(event.x, event.z) + 0.8, event.z),
      });
    }
  }
}
function animateEffects(t, dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i],
      age = t - e.started;
    if (age > 1) {
      scene.remove(e.object);
      e.object.material?.map?.dispose();
      e.object.material?.dispose();
      e.object.geometry?.dispose();
      effects.splice(i, 1);
      continue;
    }
    if (e.kind === "damage") {
      e.object.position.y += dt * 0.7;
      e.object.material.opacity = 1 - age;
    } else e.object.position.lerpVectors(e.from, e.to, Math.min(1, age * 3));
  }
}

const nearbyDig = () => {
  const { treasure: t, instance, x, z } = state.self;
  return t && !instance && Math.hypot(t.x - x, t.z - z) < 90 ? [{ id: `dig-${t.x}-${t.z}`, x: t.x, z: t.z }] : [];
};
function updateModels() {
  switchZone(state.self.instance ?? null);
  for (const [models, items, create] of [
    [playerModels, state.players, avatar],
    [enemyModels, state.enemies.filter((e) => e.hp > 0), enemy],
    [npcModels, state.npcs, npcModel],
    [resourceModels, state.resources.filter((r) => r.available), resourceModel],
    [lootModels, state.loot, lootModel],
    [portalModels, state.portals ?? [], portalModel],
    [digModels, nearbyDig(), digModel],
    [shrineModels, state.shrines ?? [], shrineModel],
    [pageModels, state.pages ?? [], pageModel],
    [strayModels, state.strays ?? [], strayModel],
    [stoneModels, state.trials ?? [], stoneModel],
    [postModels, state.courses ?? [], coursePostModel],
    [flagModels, courseFlags(), flagModel],
    [fireModels, state.fires ?? [], fireModel],
    [bannerModels, nearbyBanner(), bannerModel],
    [petModels, petsNearby(), petModel],
    [boxModels, state.strongboxes ?? [], boxModel],
    [wispModels, nearbyWisp(), wispModel],
    [telegraphModels, state.telegraphs ?? [], telegraphModel],
  ]) {
    const ids = new Set(items.map((e) => e.id));
    for (const [id, g] of models)
      if (!ids.has(id) && models === enemyModels && state.enemies.some((e) => e.id === id && e.hp <= 0)) {
        g.userData.rig?.die();
        corpses.push({ g, started: clock.elapsedTime });
        models.delete(id);
        if (selected === id) selected = null;
      } else if (!ids.has(id)) {
        scene.remove(g);
        g.traverse((o) => {
          if (o.material?.map) {
            o.material.map.dispose();
            o.material.dispose();
          }
          o.geometry?.dispose();
        });
        models.delete(id);
      }
    for (const item of items) {
      let g = models.get(item.id);
      if (!g) {
        g = create(item);
        g.position.set(item.x, height(item.x, item.z), item.z);
        if (models === playerModels && item.id !== state.self.id)
          g.userData.interaction = { type: "player", target: item.id, name: item.name };
        models.set(item.id, g);
      }
      g.userData.target = { x: item.x, z: item.z };
      if (models === playerModels && item.id === state.self.id) {
        // The server's view of you reflects input sent a round trip, an input interval and a tick ago.
        predictor.server(item.x, item.z, performance.now(), pollRtt + 100);
        if (predictor.pos) g.userData.target = { ...predictor.pos };
      }
      // Riders sit on a great amber fox; caravan passengers ride one too.
      if (models === playerModels && g.userData.rig && !!item.mounted !== !!g.userData.mount) {
        if (item.mounted) {
          const steed = createRig("fox", { tint: "#9a6b3c", size: 2.4 });
          if (steed) {
            g.add(steed.root);
            g.userData.mount = steed;
            g.userData.rig.root.position.y = 1.05;
          }
        } else {
          g.remove(g.userData.mount.root);
          g.userData.mount = null;
          g.userData.rig.root.position.y = 0;
        }
      }
      if (models === playerModels && g.userData.guildName !== `${item.guild ?? ""}|${item.title ?? ""}`) {
        g.userData.guildName = `${item.guild ?? ""}|${item.title ?? ""}`;
        const old = g.userData.nameTag,
          tag = playerTag(item);
        tag.position.y = (old?.position.y ?? 2.25) + (item.guild ? 0.1 : 0) - (old?.userData.twoLine ? 0.1 : 0);
        if (old) {
          g.remove(old);
          old.material.map?.dispose();
          old.material.dispose();
        }
        tag.visible = item.id !== state.self.id;
        g.add(tag);
        g.userData.nameTag = tag;
      }
      if (item.appearance) {
        if (g.userData.rig) {
          const key = JSON.stringify(item.appearance);
          if (g.userData.gearKey !== key) {
            g.userData.gearKey = key;
            g.userData.rig.setGear(item.appearance);
          }
        } else applyEquipment(g, item.appearance);
      }
      g.userData.casting = !!item.casting;
      g.userData.sitting = !!item.sitting;
      g.userData.dead = !!item.dead;
      if (models === playerModels) setLantern(g, !!item.lantern);
      // It may have come back wiser and bigger, or not (HW-281).
      if (models === enemyModels) g.scale.setScalar(item.grizzled ? GRIZZLED.size : 1);
    }
  }
  for (const n of state.npcs) {
    const g = npcModels.get(n.id),
      status = state.self.quests[n.quest]?.locked ? "locked" : (state.self.quests[n.quest]?.status ?? (n.quest ? "merchant" : n.caravan || n.stable ? "service" : "merchant"));
    if (g.userData.questStatus === status) continue;
    const old = g.userData.questMarker;
    if (old) {
      g.remove(old);
      old.material.map.dispose();
      old.material.dispose();
    }
    const info =
      status === "merchant"
        ? { symbol: "¤", label: "Merchant", color: "#e4c473" }
        : status === "service"
          ? { symbol: "", label: "", color: "#e4c473" }
          : questMarker(status);
    g.userData.questStatus = status;
    g.userData.questMarker = null;
    if (info.symbol && status !== "merchant") {
      // A large floating ! or ? above quest givers.
      const m = questGlyph(info.symbol, info.color);
      m.position.y = 3.15;
      g.add(m);
      g.userData.questMarker = m;
    }
  }
  services.update();
  const p = state.self;
  $("player-name").textContent = p.name;
  $("player-faction").textContent =
    p.faction === "dawnward"
      ? "Dawnward · Ember tongue"
      : "Mossbound · Grove tongue";
  $("chat-language").textContent =
    p.faction === "dawnward" ? "Ember tongue" : "Grove tongue";
  $("health-bar").style.width = `${(p.hp / p.stats.maxHp) * 100}%`;
  $("health-text").textContent = `${Math.ceil(p.hp)} / ${p.stats.maxHp}`;
  $("coins").textContent = `${p.coins} gold`;
  $("class-stats").textContent =
    `Level ${p.level} ${state.classes[p.classId].name} · ${p.stats.damage} damage · ${p.stats.armor} armor${p.pace ? ` · keeping pace with ${p.pace.name} at ${p.pace.level}` : ""}`;
  $("power-bar").style.width = `${p.power}%`;
  $("power-text").textContent =
    `${Math.floor(p.power)} / 100 ${state.classes[p.classId].resource}`;
  $("xp-bar").style.width = `${(p.xp / p.xpNeeded) * 100}%`;
  $("xp-text").textContent = `${p.xp} / ${p.xpNeeded} XP`;
  if (ally && !groupMates().some((m) => m.id === ally)) combatUi.setAlly((ally = null));
  combatUi.update(state);
  guildUi.update(state);
  finderUi.update(state);
  tradeUi.update(state);
  if (sound && state.self) sound.update(state, { zone: zoneAt(state.self.x, state.self.z), instance: state.self.instance, raid: !!dungeonOf(state.self.instance)?.raid });
  achievementsUi.update(state);
  showDemoBanner(state.demo);
  // Unread mail waits at any provisioner's mailbox.
  const unread = state.self.mail?.unread ?? 0,
    note = $("mail-notice") ?? Object.assign(document.createElement("div"), { id: "mail-notice", className: "mail-notice" });
  if (!note.isConnected) $("hud").append(note);
  note.hidden = !unread || !!state.self.instance;
  note.textContent = `✉ ${unread} unread letter${unread === 1 ? "" : "s"} · visit a mailbox`;
  if (state.self.dead) {
    queuedAbility = queuedAttack = interaction = following = null;
    autorun = false;
  }
  const own = playerModels.get(state.self.id)?.userData.nameTag;
  if (own) own.visible = false;
  updateQuests();
  updateBag();
  character.update();
  updateHotbar();
  updateRun();
  hud.update();
  showEvents();
  if (state.messages.length) {
    $("messages").querySelector(".chat-hint")?.remove();
    for (const m of state.messages) {
      after = Math.max(after, m.id);
      const line = document.createElement("p");
      line.className = m.channel;
      const author = document.createElement("span");
      author.className = "message-author";
      author.textContent =
        m.channel === "system" || m.channel === "emote"
          ? ""
          : `[${{ nearby: "Say", party: "Party", faction: "Faction", guild: "Guild", officer: "Officer" }[m.channel] ?? "Whisper"}${m.to ? ` → ${m.to}` : ""}] ${m.from}: `;
      line.append(author);
      // Something held up to be seen (HW-304): its name in its own colour.
      if (m.item) line.append(element("strong", m.item.name, `shown ${(m.item.rarity ?? "common").toLowerCase()}`), document.createTextNode(m.text.slice(m.item.name.length)));
      else line.append(document.createTextNode(m.channel === "emote" ? `${m.from} ${m.text}` : m.text));
      $("messages").append(line);
    }
    while ($("messages").children.length > 80)
      $("messages").firstChild.remove();
    $("messages").scrollTop = $("messages").scrollHeight;
  }
}
async function poll() {
  if (!playing) return;
  const epoch = playEpoch;
  try {
    const incoming = await fetchState(after);
    if (epoch !== playEpoch || !playing) return;
    state = incoming;
    if (chatEpoch && chatEpoch !== state.chatEpoch) after = 0;
    chatEpoch = state.chatEpoch;
    updateModels();
    $("connection").textContent =
      `${state.players.length} adventurer${state.players.length === 1 ? "" : "s"} in the clearing · Connected`;
    if ($("chat-status").textContent.startsWith("Connection"))
      $("chat-status").textContent = "Connection restored.";
  } catch (e) {
    if (e.status === 401) {
      accounts.roster(e.message);
      return;
    }
    keys.clear();
    $("connection").textContent = "Connection lost · Reconnecting…";
    $("chat-status").textContent =
      "Connection lost. Messages cannot be sent yet.";
  }
  if (playing) pollTimer = setTimeout(poll, 140);
}
async function begin(key) {
  token = key;
  const epoch = ++playEpoch;
  clearTimeout(pollTimer);
  clearInterval(inputTimer);
  try {
    const incoming = await fetchState();
    await charactersReady;
    if (epoch !== playEpoch) return;
    state = incoming;
    sessionStorage.setItem("hearthwild-character", token);
    playing = true;
    after = 0;
    chatEpoch = state.chatEpoch;
    $("entry").hidden = true;
    document.body.classList.add("in-world");
    $("hud").hidden = false;
    updateModels();
    yaw = 0.2;
    heading = yaw;
    poll();
    inputTimer = setInterval(sendInput, 100);
    canvas.focus();
  } catch (e) {
    $("roster-error").textContent = e.message;
  }
}
function leaveWorld() {
  hud.close();
  services.close();
  if (menu.isOpen()) menu.close();
  $("bag").hidden = true;
  $("character-sheet").hidden = true;
  $("dialogue").close();
  document.body.classList.remove("chat-open", "objectives-open");
  selected = null;
  lastInput = "";
  // The next character up hasn't heard any of this, and hasn't marked your map (HW-309).
  $("messages").replaceChildren(element("p", "No voices yet. Say hello to someone on your side.", "chat-hint"));
  hud.forget();
  bagFingerprint = "";
  questFingerprint = "";
  playEpoch++;
  playing = false;
  clearTimeout(pollTimer);
  clearInterval(inputTimer);
  keys.clear();
  queuedAbility = null;
  queuedAttack = null;
  autorun = false;
  following = null;
  interaction = null;
  ally = null;
  combatUi.reset();
  if (state) api("/api/actions", { type: "leave" }).catch(() => {});
  $("hud").hidden = true;
  document.body.classList.remove("in-world");
  $("entry").hidden = false;
  state = null;
}
$("leave").onclick = leaveWorld;
$("channel").onchange = () => {
  $("whisper-to").hidden = $("channel").value !== "whisper";
  $("chat-status").textContent =
    $("channel").value === "whisper"
      ? "Private · An online adventurer of your faction only"
      : "Same faction only · Nearby reaches 18 paces";
};
// Slash commands (HW-179 lists them all in /help).
const SLASH_HELP = [
  "/s message · say to those nearby   /f message · your faction",
  "/w name message · whisper   /r message · reply to the last whisper",
  "/p, /g, /o message · group, guild and officer chat",
  "/invite name, /kick name, /promote name, /leave, /raid, /ready, /notready · your group",
  "/ginvite, /gkick, /gpromote, /gdemote, /gleader, /gquit, /gmotd, /groster · your guild",
  "/trade name · trade   /who · who’s online   /roll [max] · roll dice",
  "/ignore [name], /unignore name · hide someone’s chat   /afk, /dnd [message] · away or busy",
  "/dig · dig at your map’s ✕   /treasure [drop] · where your map leads   /stirring · today’s richer zones",
  "/pet [name] · call or dismiss a companion   /shrines · wayside shrines   /bestiary · creatures you know",
  "/outfit name, /outfit save name, /outfit forget name · change clothes in one go",
  "/journal · the surveyor’s lost pages   /zones · what’s left to do in each zone   /bounties · today’s notices",
  "/strays · who’s lost today   /records · the heaviest fish   /times · your best dungeon times",
  "/trials · trial stones   /weather · the sky here and elsewhere   /campfire · light a fire to rest by   /fight · your last fight in numbers",
  "/standing · how each town sees you   /parcel [drop] · where your parcel’s going   /assist [name] · target what they’re fighting   /follow name · walk after someone",
  "/orders · what the order book wants made today   /lantern · light or put out your lantern (N)   /raise · help up whoever has fallen beside you",
  "/today · what’s left to do today and this week   /weighin · the week’s fishing contest",
  "/spoils · what bosses and named creatures could give you   /photo · hide everything but the world, and keep a picture",
  "/call name · from a dungeon’s door, call someone in your group to it   /stuck · get free if you can’t move",
  "/pace [name] · fight at a lower-level friend’s strength   /courses [stop] · running courses   /note text · write on your map where you stand",
  "/bosses · what every boss does   /show item · hold something up for your group, or those nearby   /talents · change to your other set",
  "/deep · the deep descent: dungeons raised to level 35   /ping · mark where you stand on your group’s maps",
  `/${Object.keys(GESTURES).join(", /")} [name] · gestures`,
  "/fish · cast a line beside water   /share quest name · offer a quest to your group",
  "/friend [name], /unfriend name · your friends list   /friends · who’s on it",
  "/me action · an emote for those nearby   /inspect name · someone’s level and gear",
  "/played · time played   /reset · when dailies and weeklies reset   /named · named creatures   /help · this list",
];
async function slashCommand(text) {
  const [cmd, ...rest] = text.slice(1).trim().split(/\s+/),
    arg = rest.join(" "),
    c = cmd.toLowerCase();
  if (["invite", "inv"].includes(c)) return partyAction({ op: "invite", name: arg });
  if (["leave", "leaveparty", "leavegroup"].includes(c)) return partyAction({ op: "leave" });
  if (["kick", "uninvite"].includes(c)) return partyAction({ op: "kick", name: arg });
  if (["raid", "convertraid", "makeraid"].includes(c)) return partyAction({ op: "raid" });
  if (["ready", "readycheck", "rc"].includes(c)) return partyAction({ op: "ready" });
  if (["notready", "nr"].includes(c)) return partyAction({ op: "ready", answer: false });
  if (c === "fish") return travelAction({ type: "fish" });
  if (c === "dig") return travelAction({ type: "dig" });
  if (["treasure", "map"].includes(c)) return travelAction({ type: "treasure", drop: arg.toLowerCase() === "drop" });
  if (["stirring", "stir"].includes(c)) return travelAction({ type: "stirring" });
  if (["pet", "companion"].includes(c)) return travelAction({ type: "companion", id: arg || null });
  if (["shrines", "shrine"].includes(c)) return travelAction({ type: "shrines" });
  if (["bestiary", "beasts"].includes(c)) return achievementsUi.openTab("Bestiary");
  if (["zones", "ledger"].includes(c)) return achievementsUi.openTab("Zones");
  if (["journal", "pages"].includes(c)) return travelAction({ type: "journal" });
  if (["bounties", "bounty"].includes(c)) return travelAction({ type: "bounties" });
  if (["strays", "stray", "lost"].includes(c)) return travelAction({ type: "strays" });
  if (["records", "record"].includes(c)) return travelAction({ type: "records" });
  if (["times", "time"].includes(c)) return travelAction({ type: "times" });
  if (["ping", "mark"].includes(c)) return partyAction({ op: "ping" });
  if (["trials", "trial"].includes(c)) return travelAction({ type: "trials" });
  if (["weather", "sky"].includes(c)) return travelAction({ type: "weather" });
  if (["campfire", "fire", "camp"].includes(c)) return travelAction({ type: "campfire" });
  if (["standing", "standings", "reputation", "rep"].includes(c)) return travelAction({ type: "standing" });
  if (["parcel", "parcels"].includes(c)) return travelAction({ type: "parcel", op: arg.toLowerCase() === "drop" ? "drop" : "show" });
  if (["assist", "as"].includes(c)) return assist(arg);
  if (["orders", "order"].includes(c)) return travelAction({ type: "orders" });
  if (["lantern", "light"].includes(c)) return travelAction({ type: "lantern" });
  if (["today", "todo"].includes(c)) return showToday();
  if (["spoils", "loot", "drops"].includes(c)) return showSpoils();
  if (["photo", "picture", "screenshot"].includes(c)) return setPhoto(true);
  if (["weighin", "weigh-in", "contest"].includes(c)) return travelAction({ type: "weighin" });
  if (["call", "summon"].includes(c)) return travelAction({ type: "call", name: arg });
  if (["stuck", "unstuck"].includes(c)) return travelAction({ type: "stuck" });
  if (["raise", "helpup"].includes(c)) return travelAction({ type: "raise", target: fallenNear()?.id });
  if (["follow", "fol"].includes(c)) return follow(arg);
  if (["fight", "meter", "damage"].includes(c)) return travelAction({ type: "fight" });
  if (["pace", "mentor"].includes(c)) return travelAction({ type: "pace", name: arg });
  if (["courses", "course", "run"].includes(c)) return travelAction({ type: "course", op: arg.toLowerCase() === "stop" ? "stop" : "list" });
  if (["note", "notes"].includes(c)) return arg ? travelAction({ type: "note", text: arg }) : hud.openNotes();
  if (["bosses", "boss"].includes(c)) return showBosses();
  if (["talents", "respec"].includes(c)) return travelAction({ type: "talent", op: "swap" });
  if (c === "show") {
    const plain = (s) => s.toLowerCase().replace(/’/g, "'"),
      i = arg && state.self.inventory.find((i) => plain(i.name).includes(plain(arg)));
    return i ? travelAction({ type: "show", item: i.id, channel: state.self.party ? "party" : "nearby" }) : uiError("Name something in your bags, such as /show blade.");
  }
  if (c === "deep") return travelAction({ type: "deep" });
  if (Object.hasOwn(GESTURES, c)) return travelAction({ type: "gesture", id: c, name: arg });
  if (["outfit", "wear"].includes(c)) {
    const [, op, name] = arg.match(/^(?:(save|forget)\s+)?(.*)$/i);
    return travelAction({ type: "outfit", op: op?.toLowerCase() ?? "wear", name });
  }
  if (c === "share") {
    const want = arg.toLowerCase().replace(/’/g, "'"),
      q = want && Object.values(state.questDefinitions).find((d) => ["active", "ready"].includes(state.self.quests[d.id]?.status) && d.name.toLowerCase().replace(/’/g, "'").includes(want));
    return q ? travelAction({ type: "quest", quest: q.id, operation: "share" }) : uiError("Name a quest you’re on, such as /share seed.");
  }
  if (c === "named") return api("/api/actions", { type: "named" }).catch((e) => uiError(e.message));
  if (c === "trade") return tradeUi.request(arg);
  if (c === "who") return api("/api/actions", { type: "who" }).catch((e) => uiError(e.message));
  if (["roll", "random", "rnd"].includes(c)) {
    const max = arg ? Number(arg) : undefined;
    return api("/api/actions", { type: "roll", ...(max !== undefined && { max }) }).catch((e) => uiError(e.message));
  }
  if (["promote", "pl"].includes(c)) return partyAction({ op: "promote", name: arg });
  const act = (a) => api("/api/actions", a).catch((e) => uiError(e.message));
  if (c === "ignore") return act({ type: "ignore", name: arg });
  if (["unignore", "delignore"].includes(c)) return act({ type: "ignore", name: arg, remove: true });
  if (["afk", "away"].includes(c)) return act({ type: "away", kind: "afk", message: arg });
  if (["dnd", "busy"].includes(c)) return act({ type: "away", kind: "dnd", message: arg });
  if (c === "played") return act({ type: "played" });
  if (["friend", "addfriend"].includes(c)) return act({ type: "friend", name: arg });
  if (c === "friends") return act({ type: "friend", name: "" });
  if (["unfriend", "removefriend", "delfriend"].includes(c)) return act({ type: "friend", name: arg, remove: true });
  if (["reset", "resets"].includes(c)) return act({ type: "resets" });
  if (["inspect", "ins"].includes(c)) return act({ type: "inspect", name: arg });
  if (["help", "?", "commands"].includes(c)) return SLASH_HELP.forEach((line) => localSystem(line));
  const send = (channel, body, to) =>
    api("/api/actions", { type: "chat", channel, text: body, to }).catch((e) => uiError(e.message));
  if (["p", "party"].includes(c)) return send("party", arg);
  if (["g", "guild"].includes(c)) return send("guild", arg);
  if (["o", "officer"].includes(c)) return send("officer", arg);
  const guildOps = { ginvite: "invite", gkick: "kick", gremove: "kick", gpromote: "promote", gdemote: "demote", gleader: "leader" };
  if (guildOps[c]) return guildAction({ op: guildOps[c], name: arg });
  if (["gquit", "gleave"].includes(c)) return guildAction({ op: "leave" });
  if (c === "gmotd") return guildAction({ op: "motd", text: arg });
  if (["groster", "guildroster"].includes(c)) return guildUi.open();
  if (["s", "say"].includes(c)) return send("nearby", arg);
  if (["me", "e", "emote"].includes(c)) return send("emote", arg);
  if (["f", "faction"].includes(c)) return send("faction", arg);
  if (["w", "whisper", "tell", "t"].includes(c)) return act({ type: "chat", channel: "whisper", text: arg, byLine: true });
  if (["r", "reply"].includes(c))
    return api("/api/actions", { type: "chat", channel: "whisper", text: arg, reply: true }).catch((e) => uiError(e.message));
  uiError(`Unknown command /${cmd}. Type /help for the list.`);
}
$("chat-form").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("chat-text").value;
  if (!text.trim()) return;
  if (text.trim().startsWith("/")) {
    $("chat-text").value = "";
    await slashCommand(text.trim());
    return;
  }
  try {
    await api("/api/actions", {
      type: "chat",
      channel: $("channel").value,
      text,
      to: $("whisper-to").value,
    });
    $("chat-text").value = "";
    $("chat-status").textContent = "Message sent.";
  } catch (e) {
    $("chat-status").textContent = e.message;
  }
};
function nearest() {
  return state?.enemies
    .filter((e) => e.hp > 0)
    .sort(
      (a, b) =>
        Math.hypot(a.x - state.self.x, a.z - state.self.z) -
        Math.hypot(b.x - state.self.x, b.z - state.self.z),
    )[0];
}
function targetNext() {
  if (!state) return;
  // Tab cycles nearby enemies, preferring those in front of the camera.
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    score = (e) => {
      const dx = e.x - state.self.x,
        dz = e.z - state.self.z,
        d = Math.hypot(dx, dz),
        ahead = (dx * fx + dz * fz) / Math.max(d, 0.001);
      return d + (ahead < 0.2 ? 40 : 0);
    };
  const alive = state.enemies
    .filter((e) => e.hp > 0 && Math.hypot(e.x - state.self.x, e.z - state.self.z) < 40)
    .sort((a, b) => score(a) - score(b));
  selected =
    alive[(alive.findIndex((e) => e.id === selected) + 1) % alive.length]?.id;
}
const QUICK_SLOTS = {
  5: { kind: "potion", icon: "healing-draught", title: "Healing draught · drink your best draught (6)" },
  6: { kind: "food", icon: "travelers-bread", title: "Eat · sit and restore health out of combat (7)" },
  7: { kind: "drink", icon: "spring-water", title: "Drink · sit and restore mana out of combat (8)" },
};
function flashSlot(slot) {
  const b = $("hotbar").children[slot];
  if (!b) return;
  b.classList.add("pressed");
  setTimeout(() => b.classList.remove("pressed"), 140);
}
function toggleAutoAttack() {
  if (!state || !playing) return;
  flashSlot(4);
  if (state.self.autoAttack) {
    queuedAttack = null;
    api("/api/actions", { type: "autoattack", stop: true }).catch((e) => uiError(e.message));
    return;
  }
  if (!state.enemies.some((e) => e.id === selected && e.hp > 0)) selected = nearest()?.id;
  if (!selected) {
    uiError("You have no target.");
    return;
  }
  startAttack(selected);
}
function startAttack(id) {
  following = null;
  selected = id;
  interaction = null;
  queuedAbility = null;
  queuedAttack = id;
  keys.clear();
  canvas.focus();
}
// A small context menu for other adventurers: invite or whisper.
const playerMenu = document.createElement("div");
playerMenu.className = "cui-menu";
playerMenu.hidden = true;
document.body.append(playerMenu);
addEventListener("pointerdown", (e) => {
  if (!playerMenu.contains(e.target)) playerMenu.hidden = true;
});
function showPlayerMenu(who, x, y) {
  playerMenu.replaceChildren();
  const title = document.createElement("strong");
  title.textContent = who.name;
  const item = (text, fn) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => {
      playerMenu.hidden = true;
      fn();
    };
    playerMenu.append(b);
  };
  playerMenu.append(title);
  if (fallenNear()?.id === who.target) item("Help up", () => travelAction({ type: "raise", target: who.target }));
  if (groupMates().some((m) => m.id === who.target) && (state.portals ?? []).some((d) => d.type === "enter" && Math.hypot(d.x - state.self.x, d.z - state.self.z) <= 8)) item("Call to this door", () => travelAction({ type: "call", name: who.name }));
  item("Invite to group", () => partyAction({ op: "invite", name: who.name }));
  if ((state?.self.guildInfo?.rank ?? 9) <= 1)
    item("Invite to guild", () => guildAction({ op: "invite", name: who.name }));
  if (state?.self.charter && !state.self.guildInfo)
    item("Ask to sign charter", () => guildAction({ op: "request-signature", name: who.name }));
  item("Follow", () => follow(who.name));
  if (state?.self.party?.members?.some((m) => m.id === who.target)) item("Assist", () => assist(who.name));
  // Fight at their strength for a while (HW-300).
  const mate = groupMates().find((m) => m.id === who.target);
  if (state?.self.pace?.name === who.name) item("Stop keeping pace", () => travelAction({ type: "pace" }));
  else if (mate && mate.level < state.self.level) item("Keep pace", () => travelAction({ type: "pace", name: who.name }));
  item("Trade", () => tradeUi.request(who.name));
  item("Whisper", () => {
    $("channel").value = "whisper";
    $("channel").onchange();
    $("whisper-to").value = who.name;
    $("chat-text").focus();
  });
  Object.assign(playerMenu.style, { left: `${x}px`, top: `${y}px` });
  playerMenu.hidden = false;
}
async function guildAction(a) {
  try {
    const r = await api("/api/actions", { type: "guild", ...a });
    if (r?.message) combatUi.info(r.message);
  } catch (e) {
    uiError(e.message);
  }
}
async function partyAction(a) {
  try {
    const r = await api("/api/actions", { type: "party", ...a });
    if (r.message) combatUi.info(r.message);
  } catch (e) {
    uiError(e.message);
  }
}
function closePanels({ escape = false } = {}) {
  let closed = false;
  if (!$("bag").hidden) ($("bag").hidden = true), (closed = true);
  if (!$("character-sheet").hidden) ($("character-sheet").hidden = true), (closed = true);
  if (hud.isOpen()) hud.close(), (closed = true);
  if (services.isOpen()) services.close(), (closed = true);
  if ($("dialogue").open) $("dialogue").close(), (closed = true);
  if (typeof guildUi !== "undefined" && guildUi.isOpen()) guildUi.close(), (closed = true);
  if (typeof finderUi !== "undefined" && finderUi.isOpen()) finderUi.close(), (closed = true);
  // Only Escape cancels a trade; opening another window shouldn’t.
  if (escape && typeof tradeUi !== "undefined" && tradeUi.isOpen()) tradeUi.close(), (closed = true);
  if (typeof achievementsUi !== "undefined" && achievementsUi.isOpen()) achievementsUi.close(), (closed = true);
  return closed;
}
function useAbility(key) {
  if (!state || !playing) return;
  const ability = state.abilities.find((a) => a.key === key);
  if (!ability) return;
  flashSlot(key - 1);
  if (state.self.dead) {
    uiError("You are dead.");
    return;
  }
  if (state.self.level < ability.level) {
    uiError(`Requires level ${ability.level}.`);
    return;
  }
  if (ability.multiplier) {
    const living = state.enemies.find((e) => e.id === selected && e.hp > 0);
    if (!living) selected = nearest()?.id;
    if (!selected) {
      uiError("You have no target.");
      return;
    }
  }
  $("bag").hidden = true;
  $("character-sheet").hidden = true;
  services.close();
  hud.close();
  interaction = null;
  queuedAbility = ability;
  keys.clear();
  canvas.focus();
}
const typing = () =>
  ["INPUT", "SELECT", "TEXTAREA", "SUMMARY"].includes(
    document.activeElement?.tagName,
  );
addEventListener("keydown", (e) => {
  if (!playing) return;
  // Keys held with ⌘ or Ctrl belong to the browser or the system: ⌘C opened your character, and ⌘ with a
  // direction left you walking, because a Mac never says when that key comes up (HW-299).
  if (e.metaKey || e.ctrlKey) return void keys.clear();
  if (photo && photoKey(e)) return;
  // The key that used to do this job, whichever one you've given it to (HW-291).
  const code = myKeys.resolve(e.code);
  if (e.key === "Escape") {
    e.preventDefault();
    if (menu.isOpen()) menu.toggle();
    else if (typing()) document.activeElement.blur();
    else if (closePanels({ escape: true })) canvas.focus();
    else if (queuedAbility || queuedAttack || interaction) {
      queuedAbility = queuedAttack = interaction = null;
    } else if (following) stopFollowing();
    else if (selected) selected = null;
    else menu.toggle();
    return;
  }
  if (menu.isOpen()) return;
  if ($("dialogue").open) return;
  // While trading, the trade window has your attention: other windows wait (chat still works).
  if (tradeUi.isOpen() && e.key !== "Enter") return;
  if (services.isOpen() && code !== "KeyK") return;
  if (typing() || !code) return;
  if (
    hud.isOpen() &&
    !["KeyM", "KeyL", "KeyP", "KeyB", "KeyC", "KeyI"].includes(code)
  )
    return;
  if (e.key === "Enter") {
    e.preventDefault();
    keys.clear();
    // In a small window the chat is folded away, and what you typed went to the game instead (HW-299).
    if (!$("chat-text").offsetParent) $("chat-toggle").click();
    $("chat-text").focus();
    return;
  }
  if (e.key === "Tab") {
    e.preventDefault();
    targetNext();
    return;
  }
  if (/^Digit[1-4]$/.test(code) && !e.repeat)
    useAbility(Number(code.slice(-1)));
  const lateKey = { Digit9: 9, Digit0: 10, Minus: 11, Equal: 12, KeyG: 13 }[code];
  if (lateKey && !e.repeat) useAbility(lateKey);
  if (code === "KeyU" && !e.repeat) travelAction({ type: "mount" });
  if (code === "KeyN" && !e.repeat) travelAction({ type: "lantern" });
  if (/^F[1-5]$/.test(code) && healsOthers() && groupMates().length) {
    e.preventDefault();
    const m = groupMates()[Number(code[1]) - 2];
    if (code === "F1") ally && chooseAlly(ally);
    else if (m && m.id !== ally) chooseAlly(m.id);
  }
  if (code === "KeyH" && !e.repeat) useWaystone();
  if (code === "Digit5" && !e.repeat) toggleAutoAttack();
  if (/^Digit[678]$/.test(code) && !e.repeat) {
    const slot = Number(code.slice(-1)) - 1;
    flashSlot(slot);
    useConsumable(QUICK_SLOTS[slot].kind);
  }
  if (code === "Space" && !e.repeat) {
    e.preventDefault();
    if (clock.elapsedTime - jumpStart > 0.75) {
      jumpStart = clock.elapsedTime;
      playerModels.get(state?.self.id)?.userData.rig?.play("jump", { speed: 1.4 });
    }
  }
  if ((code === "NumLock" || code === "KeyR") && !e.repeat) {
    e.preventDefault();
    autorun = !autorun;
    following = null;
    queuedAbility = queuedAttack = interaction = null;
  }
  if (code === "KeyK" && !e.repeat) {
    e.preventDefault();
    if (services.isOpen()) services.close();
    else services.open("professions");
    return;
  }
  if (code === "KeyV" && !e.repeat) {
    e.preventDefault();
    setCamera({
      mode:
        cameraMode === "orbit"
          ? "follow"
          : cameraMode === "follow"
            ? "first"
            : "orbit",
    });
    return;
  }
  if (code === "KeyF" && !e.repeat) interactNearest();
  if (["KeyI", "KeyB"].includes(code) && !e.repeat) {
    e.preventDefault();
    toggleBag();
  }
  if (code === "KeyY" && !e.repeat) {
    e.preventDefault();
    achievementsUi.toggle();
  }
  if (code === "KeyO" && !e.repeat) {
    e.preventDefault();
    finderUi.toggle();
  }
  if (code === "KeyJ" && !e.repeat) {
    e.preventDefault();
    guildUi.toggle();
  }
  if (code === "KeyC" && !e.repeat) {
    e.preventDefault();
    character.toggle();
  }
  if (code === "KeyM" && !e.repeat) {
    e.preventDefault();
    if (!$("atlas").hidden && !$("atlas").classList.contains("journal-mode"))
      hud.close();
    else hud.openMap();
  }
  if (code === "KeyL" && !e.repeat) {
    e.preventDefault();
    if (!$("atlas").hidden && $("atlas").classList.contains("journal-mode"))
      hud.close();
    else hud.openMap("journal");
  }
  if (code === "KeyP" && !e.repeat) {
    e.preventDefault();
    hud.spells();
  }
  if (
    [
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "KeyQ",
      "KeyE",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
    ].includes(code)
  ) {
    e.preventDefault();
    keys.add(code);
    stopFollowing();
    queuedAbility = null;
    queuedAttack = null;
    interaction = null;
    if (["KeyW", "KeyS", "ArrowUp", "ArrowDown"].includes(code)) autorun = false;
  }
});
addEventListener("keyup", (e) => {
  if (e.key === "Meta" || e.key === "Control") keys.clear();
  keys.delete(myKeys.resolve(e.code));
});
addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) keys.clear();
});
document.addEventListener("focusin", () => {
  if (typing()) keys.clear();
});
// Classic MMO keys: W/S move along your facing, A/D and arrows turn, Q/E strafe.
// Holding the right mouse button makes A/D strafe and turns you to face the camera.
const steering = () => (mouseButtons & 2) !== 0;
function moveKeys() {
  const steer = steering();
  return {
    forward: keys.has("KeyW") || keys.has("ArrowUp") || autorun || (mouseButtons & 3) === 3,
    back: keys.has("KeyS") || keys.has("ArrowDown"),
    strafeLeft: keys.has("KeyQ") || (steer && keys.has("KeyA")),
    strafeRight: keys.has("KeyE") || (steer && keys.has("KeyD")),
    turnLeft: keys.has("ArrowLeft") || (!steer && keys.has("KeyA")),
    turnRight: keys.has("ArrowRight") || (!steer && keys.has("KeyD")),
  };
}
// Moves your own character by the same input the server is being sent, at the server's speed.
function predictOwnMovement(dt) {
  const own = state && playerModels.get(state.self.id);
  if (!playing || !own || !predictor.pos) return;
  const self = state.self,
    now = performance.now();
  let input = { x: 0, z: 0 };
  if (!self.dead && !self.travel && !menu.isOpen() && !services.isOpen() && !$("dialogue").open) {
    const m = moveKeys(),
      dx = Number(m.strafeRight) - Number(m.strafeLeft),
      dz = Number(m.back) - Number(m.forward);
    if (dx || dz) input = movementVector(dx, dz, heading);
    else if (now - autoInput.at < 400) input = autoInput;
  }
  // The same walls the server uses: dungeon rooms inside, the mountains and houses outside.
  const canStand = self.instance
      ? (x, z) => {
          const d = dungeonAt(x, z);
          return !!d && walkableIn(d, x - d.origin.x, z - d.origin.z);
        }
      : (x, z) => Math.abs(x) <= WORLD_LIMIT && Math.abs(z) <= WORLD_LIMIT && !insideHouse(x, z),
    speed = self.instance ? 5 : 5 * (self.mounted ? (self.rideSpeed ?? 1.6) : 1),
    pos = predictor.step(now, dt, input, speed, canStand);
  own.userData.target = { x: pos.x, z: pos.z };
}
async function sendInput() {
  if (!playing || inputBusy) return;
  const m = moveKeys(),
    dx = Number(m.strafeRight) - Number(m.strafeLeft),
    dz = Number(m.back) - Number(m.forward);
  let { x, z } = movementVector(dx, dz, heading),
    fingerprint = `${x},${z}`;
  if (menu.isOpen() || services.isOpen() || $("dialogue").open || state?.self.dead) {
    x = z = 0;
    fingerprint = "0,0";
  }
  if (
    !dx &&
    !dz &&
    !typing() &&
    !$("dialogue").open &&
    !hud.isOpen() &&
    !menu.isOpen() &&
    !services.isOpen() &&
    $("character-sheet").hidden &&
    $("bag").hidden
  ) {
    const intent = await automaticIntent();
    x = intent.x;
    z = intent.z;
    autoInput = { x, z, at: performance.now() };
    fingerprint = `${x},${z}`;
  }
  if (!x && !z && lastInput === fingerprint) return;
  inputBusy = true;
  try {
    await api("/api/actions", {
      type: "input",
      x: Math.max(-1, Math.min(1, x)),
      z: Math.max(-1, Math.min(1, z)),
    });
    lastInput = fingerprint;
  } catch {
  } finally {
    inputBusy = false;
  }
}
let dragging = false,
  moved = false,
  lastX = 0,
  lastY = 0,
  dragButton = 0,
  pointerStart = null;
function pick(clientX, clientY) {
  const point = new THREE.Vector2(
      (clientX / innerWidth) * 2 - 1,
      (-clientY / innerHeight) * 2 + 1,
    ),
    ray = new THREE.Raycaster();
  ray.setFromCamera(point, camera);
  return pickWorldTarget(
    ray.intersectObjects(
      [
        ...enemyModels.values(),
        ...npcModels.values(),
        ...resourceModels.values(),
        ...lootModels.values(),
        ...portalModels.values(),
        ...[...playerModels.entries()].filter(([id]) => id !== state?.self.id).map(([, g]) => g),
      ],
      true,
    ),
  );
}
let hoverAt = 0;
canvas.addEventListener("pointermove", (e) => {
  mouseButtons = e.buttons;
  if (dragging || !playing || performance.now() - hoverAt < 80) return;
  hoverAt = performance.now();
  const g = pick(e.clientX, e.clientY);
  const kind = g?.userData.interaction?.type;
  canvas.className = g?.userData.enemy
    ? "cursor-attack"
    : kind === "player" || kind === "enter" || kind === "exit"
      ? "cursor-talk"
      : kind
        ? `cursor-${kind}`
        : "";
});
canvas.addEventListener("pointerdown", (e) => {
  mouseButtons = e.buttons;
  if (dragging) return;
  dragging = true;
  moved = false;
  lastX = e.clientX;
  lastY = e.clientY;
  dragButton = e.button;
  pointerStart = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
  document.activeElement.blur();
});
canvas.addEventListener("pointermove", (e) => {
  if (dragging) {
    const delta = e.clientX - lastX;
    if (!pointerIsClick(pointerStart, { x: e.clientX, y: e.clientY }))
      moved = true;
    if (moved) {
      yaw -= delta * mouseSensitivity;
      cameraPitch = Math.max(
        cameraMode === "first" ? -1.1 : 0.12,
        Math.min(1.25, cameraPitch + (e.clientY - lastY) * mouseSensitivity),
      );
      cameraHoldUntil = clock.elapsedTime + 2;
      lookTurning = dragButton === 2;
    }
    lastY = e.clientY;
    lastX = e.clientX;
  }
});
canvas.addEventListener("pointerup", (e) => {
  const wasChord = (mouseButtons & 3) === 3;
  mouseButtons = e.buttons;
  if (e.buttons) return;
  dragging = false;
  lookTurning = false;
  if (
    !wasChord &&
    [0, 2].includes(e.button) &&
    !moved &&
    pointerIsClick(pointerStart, { x: e.clientX, y: e.clientY }) &&
    playing &&
    !state?.self.dead
  ) {
    const g = pick(e.clientX, e.clientY);
    if (g?.userData.enemy) {
      selected = g.userData.enemy;
      // Right-click attacks: approach to melee range and start auto-attack.
      if (e.button === 2) startAttack(selected);
    } else if (g?.userData.interaction?.type === "player")
      showPlayerMenu(g.userData.interaction, e.clientX, e.clientY);
    else if (g?.userData.interaction)
      queueInteraction(g.userData.interaction);
    else if (e.button === 0) selected = null;
  }
});
canvas.addEventListener("pointercancel", () => {
  dragging = false;
  lookTurning = false;
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener(
  "wheel",
  (e) => {
    if (cameraMode === "first") {
      camera.fov = Math.max(50, Math.min(85, camera.fov + e.deltaY * 0.02));
      camera.updateProjectionMatrix();
    } else zoom = Math.max(3, Math.min(currentZone ? 9 : 30, zoom + e.deltaY * 0.015));
  },
  { passive: true },
);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
const cameraRay = new THREE.Raycaster(),
  cameraAim = new THREE.Vector3(),
  cameraDelta = new THREE.Vector3();
let cameraCollision = Infinity,
  lastCollisionAt = -1;
const clock = new THREE.Clock(),
  look = new THREE.Vector3(0, 1, 0);
function render() {
  requestAnimationFrame(render);
  const dt = Math.min(clock.getDelta(), 0.1),
    t = clock.elapsedTime;
  scenery.update(t, state && !state.self.instance ? state.self : null, camera);
  if (state && !state.self.instance && (frame++ & 15) === 0) outdoorAir(state.self.x, state.self.z);
  // Names of adventurers right beside the camera would fill the screen; let them fade out.
  for (const [id, g] of playerModels) {
    const tag = g.userData.nameTag;
    if (!tag || id === state?.self.id) continue;
    const d = camera.position.distanceTo(g.position);
    tag.material.opacity = Math.max(0, Math.min(1, (d - 2.5) / 2.5));
    tag.visible = tag.material.opacity > 0.02;
  }
  dungeon?.update(t, playing && state ? playerModels.get(state.self.id)?.position : null);
  const serverNowMs = combatUi.serverNow();
  for (const g of telegraphModels.values()) {
    const left = Math.max(0, g.userData.explodeAt - serverNowMs),
      k = 1 - left / 2600;
    g.userData.fill.scale.setScalar(Math.max(0.05, k));
    g.userData.fill.material.opacity = 0.22 + k * 0.3 + Math.sin(t * 18) * 0.05;
  }
  for (const g of portalModels.values())
    if (g.userData.glow) g.userData.glow.material.opacity = 0.28 + Math.sin(t * 2.2) * 0.1;
  animateEffects(t, dt);
  animateCorpses(t);
  animateStonesAndFires(t);
  animateWisps(t, dt);
  animateLanterns(t);
  weatherFx.update(dt, state && !state.self.instance ? WEATHER[state.weather?.id] && state.weather.id : null, camera);
  for (const g of shrineModels.values()) g.userData.flame.scale.set(1, 1 + Math.sin(t * 5 + g.position.x) * 0.15, 1);
  for (const models of [npcModels, strayModels]) for (const g of models.values()) g.userData.rig?.update(dt, {});
  predictOwnMovement(dt);
  for (const models of [playerModels, enemyModels])
    for (const g of models.values()) {
      const p = g.userData.target;
      if (!p) continue;
      const dx = p.x - g.position.x,
        dz = p.z - g.position.z;
      g.position.x += dx * Math.min(1, dt * 14);
      g.position.z += dz * Math.min(1, dt * 14);
      const rig = g.userData.rig,
        moving = Math.hypot(dx, dz) > 0.02,
        own = g === playerModels.get(state?.self.id);
      g.position.y =
        height(g.position.x, g.position.z) +
        (moving && !rig ? Math.sin(t * 12) * 0.05 : 0);
      if (g.userData.cape)
        g.userData.cape.rotation.x =
          0.08 + Math.sin(t * 3 + g.position.x) * 0.05 + (moving ? 0.2 : 0);
      // Your own character faces the camera while you steer with the keys, so
      // S backpedals and A/D strafe; everyone else turns toward where they're heading.
      let dir = "forward",
        facing = null;
      const mk = own ? moveKeys() : null;
      if (own && rig && mk && Object.values(mk).some(Boolean)) {
        facing = heading + Math.PI;
        dir = mk.forward ? "forward" : mk.back ? "back" : mk.strafeLeft ? "left" : mk.strafeRight ? "right" : "forward";
      } else if (moving) facing = Math.atan2(dx, dz);
      if (t < (g.userData.attackUntil ?? 0) && g.userData.attackTarget)
        facing = facingAngle(g.position, g.userData.attackTarget);
      if (facing !== null) {
        if (rig) {
          const delta = Math.atan2(Math.sin(facing - g.rotation.y), Math.cos(facing - g.rotation.y));
          g.rotation.y += delta * Math.min(1, dt * 12);
        } else g.rotation.y = facing;
      }
      if (rig) {
        if (g.userData.dead) rig.die();
        else if (g.userData.wasDead) rig.revive();
        g.userData.wasDead = g.userData.dead;
        const e = models === enemyModels ? state?.enemies.find((x) => x.id === g.userData.enemy) : null;
        g.userData.mount?.update(dt, { moving, dir: "forward" });
        rig.update(dt, {
          moving: moving && !g.userData.mount,
          dir,
          casting: own ? !!state.self.casting || !!state.self.recall : g.userData.casting,
          sitting: g.userData.mount ? true : own ? !!state.self.eating : g.userData.sitting,
          combat: own ? !!state.self.inCombat || !!state.self.autoAttack : !!e?.engaged,
        });
      }
      const hitAge = t - (g.userData.hitAt ?? -9);
      if (hitAge < 0.25) g.scale.setScalar(1 + Math.sin(hitAge * 25) * 0.06);
      else if (g.scale.x !== 1) g.scale.setScalar(1);
      if (g === playerModels.get(state?.self.id)) {
        const jt = t - jumpStart;
        if (jt < 0.7) g.position.y += Math.sin((jt / 0.7) * Math.PI) * 1.1;
        const target = state.enemies.find(
          (e) => e.id === (state.self.casting?.target ?? selected) && e.hp > 0,
        );
        if (target && (queuedAbility?.multiplier || state.self.casting))
          g.rotation.y = facingAngle(g.position, target);
        else if (lookTurning) g.rotation.y = yaw + Math.PI;
        g.visible = cameraMode !== "first";
      } else g.visible = true;
      g.userData.legs?.forEach(
        (leg, i) =>
          (leg.rotation.x = moving ? Math.sin(t * 10 + i * Math.PI) * 0.45 : 0),
      );
      g.userData.arms?.forEach(
        (arm, i) =>
          (arm.rotation.x =
            t < (g.userData.attackUntil ?? 0)
              ? -1.5 + Math.sin(t * 25) * 0.5
              : moving
                ? -Math.sin(t * 10 + i * Math.PI) * 0.25
                : 0),
      );
    }
  animatePets(dt);
  if (playing && state && !typing() && !menu.isOpen() && !state.self.dead) {
    const mk = moveKeys(),
      turn = Number(mk.turnRight) - Number(mk.turnLeft);
    if (turn) {
      heading -= turn * 2.6 * dt;
      yaw -= turn * 2.6 * dt;
    }
    if (steering() && dragging) heading = yaw;
  }
  if (playing && state) {
    const p = playerModels.get(state.self.id),
      center = p
        ? p.position
        : new THREE.Vector3(state.self.x, 0, state.self.z);
    if (state.self.instance) sun.position.set(center.x - 30, center.y + 35, center.z - 18);
    else sun.position.set(center.x + lightDir[0] * 50, center.y + lightDir[1] * 50, center.z + lightDir[2] * 50);
    sun.target.position.copy(center);
    if (
      cameraMode === "follow" &&
      p &&
      !dragging &&
      t > cameraHoldUntil
    ) {
      const desired = p.rotation.y + Math.PI;
      const delta = Math.atan2(
        Math.sin(desired - yaw),
        Math.cos(desired - yaw),
      );
      yaw += delta * Math.min(1, dt * 4);
    }
    if (cameraMode === "first" && p && !dragging && !menu.isOpen()) {
      const focus =
        queuedAbility?.multiplier || state.self.casting
          ? state.enemies.find(
              (e) =>
                e.id === (state.self.casting?.target ?? selected) && e.hp > 0,
            )
          : t < (p.userData.attackUntil ?? 0)
            ? p.userData.attackTarget
            : null;
      if (focus) {
        const desired = facingAngle(center, focus) + Math.PI;
        const delta = Math.atan2(
          Math.sin(desired - yaw),
          Math.cos(desired - yaw),
        );
        yaw += delta * Math.min(1, dt * 12);
        const distance = Math.hypot(focus.x - center.x, focus.z - center.z);
        cameraPitch = Math.max(
          -1.1,
          Math.min(
            1.1,
            Math.atan2(
              center.y + 1.78 - height(focus.x, focus.z) - 1,
              Math.max(1, distance),
            ),
          ),
        );
      }
    }
    if (cameraMode === "first") {
      camera.position.set(center.x, center.y + 1.78, center.z);
      look.set(
        center.x - Math.sin(yaw) * Math.cos(cameraPitch) * 10,
        center.y + 1.78 - Math.sin(cameraPitch) * 10,
        center.z - Math.cos(yaw) * Math.cos(cameraPitch) * 10,
      );
    } else {
      look.set(center.x, center.y + 1.35, center.z);
      cameraAim.set(
        center.x + Math.sin(yaw) * zoom * Math.cos(cameraPitch),
        center.y + 1.35 + Math.sin(cameraPitch) * zoom,
        center.z + Math.cos(yaw) * zoom * Math.cos(cameraPitch),
      );
      cameraDelta.copy(cameraAim).sub(look);
      cameraRay.set(look, cameraDelta.clone().normalize());
      cameraRay.far = cameraDelta.length();
      if (t - lastCollisionAt > 0.12) {
        const blockers = cameraRay.intersectObjects(currentZone && dungeon ? dungeon.occluders : scenery.occluders, false);
        cameraCollision = blockers[0]?.distance ?? Infinity;
        lastCollisionAt = t;
      }
      if (cameraCollision < cameraDelta.length())
        cameraAim
          .copy(look)
          .addScaledVector(
            cameraDelta.normalize(),
            Math.max(2, cameraCollision - 0.7),
          );
      cameraAim.y = Math.max(
        cameraAim.y,
        height(cameraAim.x, cameraAim.z) + 0.8,
      );
      camera.position.lerp(cameraAim, Math.min(1, dt * 10));
    }
    camera.lookAt(look);
    const e = state.enemies.find((e) => e.id === selected && e.hp > 0);
    ring.visible = !!e;
    $("target-frame").hidden = !e;
    if (e) {
      $("target-name").textContent = e.name;
      $("target-health").style.width = `${(e.hp / 60) * 100}%`;
      $("target-distance").textContent =
        `${e.hp} / 60 · ${Math.hypot(e.x - state.self.x, e.z - state.self.z).toFixed(1)} paces`;
    }

    if (e) {
      ring.position.set(e.x, height(e.x, e.z) + 0.06, e.z);
      $("target").textContent =
        `${e.name} · ${e.hp} / 60 · ${Math.hypot(e.x - state.self.x, e.z - state.self.z).toFixed(1)} paces`;
    } else {
      $("target").textContent = "Click an enemy · abilities 1–4 · F interacts";
      selected = null;
    }
  } else {
    camera.position.set(18 + Math.sin(t * 0.035) * 2, 12, 20);
    camera.lookAt(0, 1, -3);
    ring.visible = false;
  }
  if (playing && state) {
    combatUi.setSelected(selected);
    combatUi.frame(enemyModels);
  }
  if (playing && state)
    $("combat-status").textContent = state.self.casting
      ? state.self.casting.name ? `${state.self.casting.name}… (move to stop)` : `Casting ${state.abilities.find((a) => a.id === state.self.casting.ability)?.name ?? "ability"}…`
      : state.self.fishing
        ? "Fishing… (move to reel in)"
      : state.self.eating
        ? state.self.eating.kind === "food" ? "Eating… (move to stop)" : "Drinking… (move to stop)"
        : queuedAttack
        ? "Moving to attack…"
        : autorun
          ? "Autorun"
          : queuedAbility
        ? `Preparing ${queuedAbility.name} · approaching target`
        : interaction
          ? interaction.type === "gather"
            ? "Approaching · gathering on arrival…"
            : "Approaching to interact…"
          : "";
  skyDome.position.copy(camera.position);
  // A fight, or worse, needs the rest of the screen back.
  if (photo && (!playing || !state || state.self.dead || state.self.inCombat)) setPhoto(false);
  if (photo) renderPhoto();
  else renderer.render(scene, camera);
}
const combatUi = createCombatUi({
  camera,
  height,
  onMember: (m, x, y) => (healsOthers() && x === undefined ? chooseAlly(m.id) : showPlayerMenu({ name: m.name, target: m.id }, x ?? 200, y ?? 120)),
  act: (a) =>
    api("/api/actions", a)
      .then((r) => r.message && combatUi.info(r.message))
      .catch((e) => uiError(e.message)),
  onRelease: () =>
    api("/api/actions", { type: "release" })
      .then((r) => combatUi.info(r.message))
      .catch((e) => uiError(e.message)),
});
const guildUi = createGuildUi({
  getState: () => state,
  act: (a) =>
    api("/api/actions", a)
      .then((r) => {
        if (r?.message) combatUi.info(r.message);
        return true;
      })
      .catch((e) => {
        uiError(e.message);
        return false;
      }),
  onOpen: () => closePanels(),
  focusWorld: () => {
    keys.clear();
    canvas.focus();
  },
});
$("guild-menu").onclick = () => guildUi.toggle();
const finderUi = createFinderUi({
  getState: () => state,
  serverNow: () => combatUi.serverNow(),
  act: (a) =>
    api("/api/actions", a)
      .then((r) => r?.message && combatUi.info(r.message))
      .catch((e) => uiError(e.message)),
  onOpen: () => closePanels(),
  focusWorld: () => {
    keys.clear();
    canvas.focus();
  },
});
$("finder-menu").onclick = () => finderUi.toggle();
// In the free demo, a small banner says what's included and links to the full game.
let demoBanner = null;
function showDemoBanner(demo) {
  if (!demo || demoBanner) return;
  demoBanner = document.createElement("a");
  demoBanner.className = "demo-banner";
  demoBanner.href = demo.fullGameUrl;
  demoBanner.target = "_blank";
  demoBanner.rel = "noopener";
  demoBanner.textContent = `Free edition · ${demo.zoneNames}, up to level ${demo.maxLevel} · Get the full game →`;
  document.getElementById("hud").append(demoBanner);
}
const achievementsUi = createAchievementsUi({
  act: (a) =>
    api("/api/actions", a)
      .then((r) => r?.message && combatUi.info(r.message))
      .catch((e) => uiError(e.message)),
  onOpen: () => closePanels(),
  focusWorld: () => {
    keys.clear();
    canvas.focus();
  },
});
$("achievements-menu").onclick = () => achievementsUi.toggle();
const tradeUi = createTradeUi({
  getState: () => state,
  act: (a) =>
    api("/api/actions", a)
      .then((r) => r?.message && combatUi.info(r.message))
      .catch((e) => uiError(e.message)),
  onOpen: () => closePanels(),
  focusWorld: () => {
    keys.clear();
    canvas.focus();
  },
});
$("mount-menu").onclick = () => travelAction({ type: "mount" });
$("waystone-menu").onclick = () => useWaystone();
const hud = createHud({
  getState: () => state,
  act: (a) =>
    api("/api/actions", a)
      .then((r) => r?.message && combatUi.info(r.message))
      .catch((e) => uiError(e.message)),
  toggleBag,
  useAbility,
  clearMovement: () => {
    keys.clear();
    queuedAbility = null;
    interaction = null;
  },
  focusWorld: () => canvas.focus(),
  guide: (id) => {
    if (id === "merchant") {
      queueInteraction({ type: "talk", target: "merchant" });
      return;
    }
    // By name, not by place in the list: bounties sit above the quests, which used to send you after the
    // wrong one (HW-259).
    $("quest-list").querySelector(`[data-quest="${CSS.escape(id)}"] button`)?.click();
  },
});
const services = servicesUi({
  getState: () => state,
  act: async (a) => {
    const epoch = playEpoch,
      r = await api("/api/actions", a);
    if (epoch === playEpoch) {
      state = await fetchState();
      updateModels();
    }
    return r;
  },
  stop: () => {
    keys.clear();
    queuedAbility = null;
    interaction = null;
    hud.close();
    $("bag").hidden = true;
    $("character-sheet").hidden = true;
  },
  focusWorld: () => canvas.focus(),
});
$("profession-menu").onclick = () => services.open("professions");
const character = characterUi({
  getState: () => state,
  closeOthers: () => {
    hud.close();
    services.close();
  },
  clearMovement: () => {
    keys.clear();
    queuedAbility = null;
    interaction = null;
  },
  focusWorld: () => canvas.focus(),
  act: travelAction,
});
// Sound starts with the first click or key press (browsers block it until then).
let sound = null;
function startSound() {
  try {
    sound ??= createAudio();
    sound?.unlock();
  } catch (e) {
    console.warn("Sound is unavailable:", e);
  }
}
addEventListener("pointerdown", startSound);
addEventListener("keydown", startSound);
const menu = gameMenu({
  stop: () => {
    keys.clear();
    queuedAbility = null;
    interaction = null;
    hud.close();
    services.close();
    $("bag").hidden = true;
    $("character-sheet").hidden = true;
    $("dialogue").close();
    api("/api/actions", { type: "input", x: 0, z: 0 }).catch(() => {});
  },
  resume: () => canvas.focus(),
  characters: () => accounts.roster(),
  logout: async () => {
    leaveWorld();
    await accounts.logout();
  },
  quit: async () => {
    if (state) await api("/api/actions", { type: "leave" });
    leaveWorld();
    if (window.hearthwildDesktop) await window.hearthwildDesktop.quit();
    else {
      await accounts.logout();
      $("account-error").textContent =
        "Logged out. You can close this browser tab.";
    }
  },
  camera: setCamera,
  getCamera: () => ({ mode: cameraMode, sensitivity: mouseSensitivity }),
  graphics: { current: GRAPHICS.quality, set: setGraphicsQuality },
  photo: () => setPhoto(true),
  text: { current: loadTextSize(), set: setTextSize },
  keys: {
    groups: ACTIONS,
    name: (action) => keyName(myKeys.of(action)),
    changed: () => myKeys.changed(),
    can: canBind,
    bind: (action, code) => {
      const ok = myKeys.bind(action, code);
      storeKeys(myKeys);
      showKeys();
      return ok;
    },
    reset: () => {
      myKeys.reset();
      storeKeys(myKeys);
      showKeys();
    },
  },
  sound: {
    get: () => sound?.volumes() ?? loadVolumes(),
    set: (key, value) => {
      startSound();
      sound?.setVolume(key, value);
    },
  },
});
showKeys();
setTextSize(loadTextSize());
$("game-menu-button").onclick = () => menu.toggle();
document.addEventListener("hearthwild-character", () => character.toggle());
for (const [button, cls] of [
  ["chat-toggle", "chat-open"],
  ["objectives-toggle", "objectives-open"],
])
  $(button).onclick = () => {
    const open = document.body.classList.toggle(cls);
    if (open)
      for (const other of ["chat-open", "objectives-open"])
        if (other !== cls) document.body.classList.remove(other);
    $(button).setAttribute("aria-expanded", String(open));
  };
render();
const accounts = accountUi({ api, onEnter: begin, onLeave: leaveWorld });
accounts.start();

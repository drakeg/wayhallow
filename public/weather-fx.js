// Draws the weather (HW-251): one cloud of points that travels with the camera and wraps around the view, so
// it costs the same wherever you are. Each kind fades out before the next fades in.
const LOOKS = {
  // fall and drift in paces a second; `streak` draws thin lines rather than flakes; `fog` thickens the
  // air; `dim` takes light off the sun; `tint` is what the air is mixed toward.
  rain: { count: 3000, size: 58, fall: 26, drift: 2, streak: 1, color: "#d5e4f2", alpha: 0.75, fog: 0.006, dim: 0.45, tint: "#8d98a3", mix: 0.5 },
  snow: { count: 3000, size: 9, fall: 2.6, drift: 1.4, streak: 0, color: "#ffffff", alpha: 0.9, fog: 0.007, dim: 0.25, tint: "#dfe8ef", mix: 0.45 },
  ash: { count: 2200, size: 8, fall: 1.3, drift: 1.8, streak: 0, color: "#5a4d47", alpha: 0.9, fog: 0.007, dim: 0.4, tint: "#7a5a4c", mix: 0.5 },
  sand: { count: 2600, size: 60, fall: 0.8, drift: 19, streak: 2, color: "#e8cf98", alpha: 0.55, fog: 0.014, dim: 0.35, tint: "#d3b47c", mix: 0.7 },
  fog: { count: 0, size: 1, fall: 0, drift: 0, streak: 0, color: "#ffffff", alpha: 0, fog: 0.02, dim: 0.5, tint: "#c2c9cb", mix: 0.45 },
  stars: { count: 260, size: 95, fall: 17, drift: 13, streak: 3, color: "#e6dcff", alpha: 0.95, fog: 0, dim: 0, tint: "#ffffff", mix: 0 },
};
const MOST = 3000,
  BOX = [36, 24, 36];

export function createWeather(THREE, scene) {
  const geometry = new THREE.BufferGeometry(),
    seeds = new Float32Array(MOST * 3),
    uniforms = {
      middle: { value: new THREE.Vector3() },
      offset: { value: new THREE.Vector3() },
      box: { value: new THREE.Vector3(...BOX) },
      size: { value: 1 },
      height: { value: 900 },
      streak: { value: 0 },
      color: { value: new THREE.Color() },
      alpha: { value: 0 },
    };
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  geometry.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `uniform vec3 middle, offset, box; uniform float size, height; varying float vFade;
        void main() {
          vec3 p = mod(position * box + offset - middle, box) - box * 0.5;
          float d = length(p);
          vec4 mv = viewMatrix * vec4(middle + p, 1.0);
          vFade = smoothstep(1.0, 4.0, -mv.z) * (1.0 - smoothstep(box.x * 0.36, box.x * 0.5, d));
          gl_PointSize = min(120.0, size * height / 900.0 * 14.0 / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 color; uniform float alpha, streak; varying float vFade;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float a;
          if (streak < 0.5) a = 1.0 - smoothstep(0.25, 0.5, length(p));
          else if (streak < 1.5) a = (1.0 - smoothstep(0.012, 0.035, abs(p.x))) * (0.5 - abs(p.y)) * 1.6;
          else if (streak < 2.5) a = (1.0 - smoothstep(0.02, 0.06, abs(p.y + p.x * 0.12))) * (0.5 - abs(p.x)) * 1.6;
          else { float across = abs(p.x + p.y) * 0.7071, along = (p.x - p.y) * 0.7071 + 0.5; a = (1.0 - smoothstep(0.0, 0.05 * (1.0 - along) + 0.01, across)) * clamp(1.0 - along, 0.0, 1.0) * step(0.0, along); }
          gl_FragColor = vec4(color, a * alpha * vFade);
          if (gl_FragColor.a < 0.01) discard;
        }`,
    }),
  );
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 5;
  scene.add(points);
  let kind = null,
    k = 0;
  const tint = new THREE.Color(),
    ahead = new THREE.Vector3();
  return {
    // `want` is a kind from weather.js, or null underground.
    update(dt, want, camera) {
      const next = LOOKS[want] ? want : null;
      if (kind !== next) {
        k = Math.max(0, k - dt / 3);
        if (!k) kind = next;
      } else if (kind) k = Math.min(1, k + dt / 4);
      const look = LOOKS[kind];
      points.visible = !!look?.count && k > 0;
      if (!points.visible) return;
      geometry.setDrawRange(0, look.count);
      // Centred a little way ahead, on what you’re looking at.
      camera.getWorldDirection(ahead);
      uniforms.middle.value.copy(camera.position).addScaledVector(ahead, 12);
      uniforms.height.value = globalThis.innerHeight ?? 900;
      uniforms.size.value = look.size;
      uniforms.streak.value = look.streak;
      uniforms.color.value.set(look.color);
      uniforms.alpha.value = look.alpha * k;
      const o = uniforms.offset.value;
      o.x = (o.x + look.drift * dt) % BOX[0];
      o.y = (o.y - look.fall * dt) % BOX[1];
    },
    // Called after the zone's own air is set, outdoors only.
    shade(scene, sun, sky) {
      const look = LOOKS[kind];
      if (!look || !k) return;
      const c = scene.fog.color,
        light = Math.max(c.r, c.g, c.b);
      // As bright as the hour allows: fog at midnight isn't white.
      tint.set(look.tint).multiplyScalar(light);
      c.lerp(tint, look.mix * k);
      scene.background.copy(c);
      scene.fog.density += look.fog * k;
      sun.intensity *= 1 - look.dim * k;
      sky.horizon.value.copy(c);
      sky.zenith.value.lerp(tint, look.mix * k);
      if (look.dim) sky.stars.value *= 1 - k;
    },
    reset() {
      kind = null;
      k = 0;
      points.visible = false;
    },
    state: () => ({ kind, k }),
  };
}

import test from "node:test";
import assert from "node:assert/strict";

test("every beast kind builds, stands on the ground, walks, attacks and falls (HW-110)", async () => {
  const { buildBeast, BEAST_KINDS } = await import("../public/beasts.js");
  const THREE = await import("../public/vendor/three.module.js");
  for (const kind of BEAST_KINDS) {
    const b = buildBeast(kind, { tint: "#806040", size: 1.5 });
    b.update(0.016, {});
    b.root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(b.root);
    assert.ok(Math.abs(bounds.min.y) < 0.25, `${kind} stands on the ground (lowest point ${bounds.min.y.toFixed(2)})`);
    assert.ok(bounds.max.z > Math.abs(bounds.min.z) * 0.5, `${kind} faces +z`);
    for (let i = 0; i < 30; i++) b.update(0.033, { moving: true });
    b.attack();
    b.update(0.1, {});
    b.die();
    for (let i = 0; i < 30; i++) b.update(0.033, {});
    b.revive();
    b.update(0.016, {});
  }
  assert.equal(buildBeast("dragon"), null);
});

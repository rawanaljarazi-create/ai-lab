import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { MANIFEST } from "../src/manifest.js";
import { CAMP, LAKE, SPAWN, WATER, heightAt, passable, surfaceAt } from "../src/terrain.js";
import { PRESETS, lightingAt } from "../src/time.js";

const assets = join(dirname(fileURLToPath(import.meta.url)), "../public/assets");

test("the lake is water and the camp is dry ground", () => {
  assert.ok(heightAt(LAKE.x, LAKE.z) < WATER);
  assert.ok(surfaceAt(CAMP.x, CAMP.z) > WATER + 1);
  assert.ok(Math.abs(heightAt(CAMP.x, CAMP.z) - heightAt(CAMP.x + 6, CAMP.z - 4)) < 0.2);
  assert.ok(surfaceAt(SPAWN.x, SPAWN.z) > WATER + 2);
  assert.equal(passable(SPAWN.x, SPAWN.z, []), true);
  assert.equal(passable(LAKE.x, LAKE.z, []), false);
});

test("golden hour sits low and midnight does not", () => {
  const golden = lightingAt(PRESETS.golden.hour);
  const noon = lightingAt(PRESETS.noon.hour);
  const night = lightingAt(PRESETS.midnight.hour);
  assert.ok(golden.elevation > 6 && golden.elevation < 20);
  assert.ok(golden.sun.y > 0);
  assert.ok(noon.elevation > 50);
  assert.ok(night.elevation < 0);
  assert.equal(lightingAt(12, "overcast").weather, "overcast");
  assert.equal(Object.keys(PRESETS).length, 5);
  for (const preset of Object.values(PRESETS)) assert.ok(preset.label);
});

test("every receipt file is CC0 and on disk", () => {
  assert.ok(MANIFEST.length >= 16);
  for (const item of MANIFEST) {
    assert.equal(item.license, "CC0");
    assert.ok(item.creator);
    assert.ok(item.url.startsWith("https://polyhaven.com/a/"));
    for (const file of item.files) {
      assert.ok(existsSync(join(assets, file)), file);
    }
  }
});

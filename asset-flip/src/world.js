import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { Water } from "three/examples/jsm/objects/Water.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { MANIFEST } from "./manifest.js";
import { CAMP, HALF, LAKE, WATER, heightAt, inCamp, slopeAt } from "./terrain.js";

const FIT = {
  pine: { height: 7.6 },
  stone: { height: 1.7 },
  fern: { height: 0.55 },
  grass: { height: 0.42 },
  shrub: { height: 1.15 },
  fort: { footprint: 42 },
  crate: { height: 0.72 },
  barrel: { height: 0.95 },
  firepit: { height: 0.48 },
  lantern: { height: 0.46 },
  car: { height: 1.65 },
  table: { height: 0.76 },
  bucket: { height: 0.34 },
  spade: { height: 1.05 },
};

const RICH = { pine: 42, stone: 16, grass: 70, fern: 24, shrub: 14 };
const LEAN = { pine: 22, stone: 8, grass: 24, fern: 8, shrub: 6 };

export async function createWorld(scene, renderer) {
  const base = import.meta.env.BASE_URL;
  const states = {};
  const solids = [];

  scene.fog = new THREE.FogExp2(0xc9845a, 0.0064);
  const hemi = new THREE.HemisphereLight(0xffc9a0, 0x3a3228, 0.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb06a, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.04;
  fitShadow(sun, 34);
  scene.add(sun, sun.target);

  const sky = new Sky();
  sky.scale.setScalar(4000);
  sky.material.depthWrite = false;
  sky.renderOrder = -2;
  scene.add(sky);
  const probeSky = new Sky();
  probeSky.material.dispose();
  probeSky.material = sky.material;
  probeSky.scale.copy(sky.scale);
  const probeScene = new THREE.Scene();
  probeScene.add(probeSky);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let hdri = null;
  let skyTarget = null;

  const stars = makeStars();
  scene.add(stars);

  const dust = makeDust();
  scene.add(dust);

  const textures = await loadTextures(base, states);
  scene.add(makeTerrain(textures.ground));

  const waterNormals = textures.sand;
  waterNormals.wrapS = waterNormals.wrapT = THREE.RepeatWrapping;
  const water = new Water(new THREE.PlaneGeometry(LAKE.rx * 2.15, LAKE.rz * 2.15), {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals,
    sunDirection: new THREE.Vector3(0.4, 0.2, 0.8),
    sunColor: 0xffb06a,
    waterColor: 0x0d3a3a,
    distortionScale: 2.4,
    fog: true,
    alpha: 1,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(LAKE.x, WATER + 0.02, LAKE.z);
  water.material.uniforms.size.value = 5.5;
  scene.add(water);

  const models = await loadModels(base, states);
  const batches = [];
  const rand = mulberry32(0xa55e7);
  const pines = [
    ...grove(rand, 48, 112, 32, 16, treeOk),
    ...grove(rand, -16, 12, 14, 9, treeOk),
    ...grove(rand, 102, 90, 18, 11, treeOk),
    ...grove(rand, -108, 22, 24, 10, treeOk),
    ...fill(rand, 16, treeOk, 7, []),
  ];
  remember(solids, pines, 0.5);
  addBatch(scene, batches, "pine", models.pine, pines, true);

  const stones = fill(rand, RICH.stone, rockOk, 4, pines);
  remember(solids, stones, 0.85);
  addBatch(scene, batches, "stone", models.stone, stones, true);

  addBatch(scene, batches, "grass", models.grass, fill(rand, RICH.grass, (x, z) => flatOk(x, z) && !inCamp(x, z, 0.4), 1.4, []), false);
  addBatch(scene, batches, "fern", models.fern, fill(rand, RICH.fern, (x, z) => flatOk(x, z) && heightAt(x, z) < WATER + 5, 2.2, pines), false);
  addBatch(scene, batches, "shrub", models.shrub, fill(rand, RICH.shrub, treeOk, 3.2, pines), true);

  placeProps(scene, models, solids);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.5, 7),
    new THREE.MeshBasicMaterial({ color: 0xff6a2c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  flame.position.set(CAMP.x + 3.2, heightAt(CAMP.x + 3.2, CAMP.z - 11) + 0.55, CAMP.z - 11);
  scene.add(flame);
  const fireLight = new THREE.PointLight(0xff6a2c, 6, 10, 2);
  fireLight.position.copy(flame.position);
  scene.add(fireLight);
  const lanternA = new THREE.PointLight(0xffc48a, 2, 8, 2);
  lanternA.position.set(CAMP.x + 7, heightAt(CAMP.x + 7, CAMP.z - 13.5) + 0.7, CAMP.z - 13.5);
  const lanternB = lanternA.clone();
  lanternB.position.set(CAMP.x - 7, heightAt(CAMP.x - 7, CAMP.z - 7) + 0.8, CAMP.z - 7);
  scene.add(lanternA, lanternB);

  const sunDir = new THREE.Vector3(0.45, 0.25, 0.85);
  const moonDir = new THREE.Vector3();
  const lampDir = new THREE.Vector3(0.45, 0.25, 0.85);
  const moonTint = new THREE.Color(0.66, 0.75, 1);
  let lighting = null;

  function refreshEnvironment(useHdri) {
    if (useHdri && hdri) {
      scene.environment = hdri;
      return;
    }
    skyTarget?.dispose();
    skyTarget = pmrem.fromScene(probeScene, 0.04);
    scene.environment = skyTarget.texture;
  }

  function applyLighting(next, { refresh = false, useHdri = false } = {}) {
    lighting = next;
    const uniforms = sky.material.uniforms;
    uniforms.turbidity.value = next.turbidity;
    uniforms.rayleigh.value = next.rayleigh;
    uniforms.mieCoefficient.value = next.mie;
    uniforms.mieDirectionalG.value = next.mieG;
    sunDir.set(next.sun.x, next.sun.y, next.sun.z);
    uniforms.sunPosition.value.copy(sunDir).multiplyScalar(400000);
    scene.fog.color.setRGB(next.fogColor[0], next.fogColor[1], next.fogColor[2]);
    scene.fog.density = next.fogDensity;
    hemi.color.setRGB(next.hemiSky[0], next.hemiSky[1], next.hemiSky[2]);
    hemi.groundColor.setRGB(next.hemiGround[0], next.hemiGround[1], next.hemiGround[2]);
    hemi.intensity = next.hemiIntensity;
    scene.environmentIntensity = next.envIntensity;
    stars.material.opacity = next.stars;
    stars.visible = next.stars > 0.05;
    water.material.uniforms.sunColor.value.setRGB(next.sunColor[0], next.sunColor[1], next.sunColor[2]);
    if (refresh) refreshEnvironment(useHdri);
  }

  function update(dt, camera) {
    water.material.uniforms.time.value += dt;
    water.material.uniforms.eye.value.copy(camera.position);
    const night = lighting && lighting.elevation < 0 ? Math.min(1, -lighting.elevation / 12) : 0;
    if (lighting) {
      moonDir.set(lighting.moon.x, lighting.moon.y, lighting.moon.z);
      lampDir.copy(sunDir).lerp(moonDir, night);
      sun.color.setRGB(lighting.sunColor[0], lighting.sunColor[1], lighting.sunColor[2]).lerp(moonTint, night);
      sun.intensity = THREE.MathUtils.lerp(lighting.sunIntensity, 0.42, night);
      sun.shadow.intensity = lighting.shadow;
      water.material.uniforms.sunDirection.value.copy(lampDir);
    }
    sun.position.copy(camera.position).addScaledVector(lampDir, 50);
    sun.target.position.copy(camera.position);
    sun.target.updateMatrixWorld();
    dust.position.copy(camera.position);
    const pos = dust.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      pos.setY(i, pos.getY(i) + dt * 0.15);
      if (pos.getY(i) > 8) pos.setY(i, -2);
    }
    pos.needsUpdate = true;
    const flicker = 0.85 + Math.sin(water.material.uniforms.time.value * 9) * 0.15;
    flame.scale.y = flicker;
    fireLight.intensity = (2.2 + night * 8) * flicker;
    lanternA.intensity = 0.6 + night * 5;
    lanternB.intensity = lanternA.intensity;
  }

  function setDetail(rich, phone) {
    const counts = rich && !phone ? RICH : LEAN;
    for (const batch of batches) {
      const n = counts[batch.name];
      if (n == null) continue;
      batch.mesh.count = Math.min(n, batch.max);
    }
    const size = rich && !phone ? 2048 : 1024;
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
    fitShadow(sun, rich && !phone ? 34 : 22);
    dust.visible = Boolean(rich && !phone);
  }

  try {
    const hdr = await new RGBELoader().loadAsync(`${base}assets/qwantani_late_afternoon.hdr`);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const target = pmrem.fromEquirectangular(hdr);
    hdri = target.texture;
    hdr.dispose();
    states.hdri = { ok: true };
  } catch {
    states.hdri = { ok: false };
  }

  return { applyLighting, update, setDetail, solids, states, sky };
}

function fitShadow(light, extent) {
  const camera = light.shadow.camera;
  camera.left = -extent;
  camera.right = extent;
  camera.top = extent;
  camera.bottom = -extent;
  camera.updateProjectionMatrix();
}

function makeTerrain(maps) {
  const geometry = new THREE.PlaneGeometry(HALF * 2, HALF * 2, 180, 180);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = heightAt(x, z);
    position.setY(i, y);
  }
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const y = position.getY(i);
    const slope = 1 - normal.getY(i);
    if (y < WATER) color.set(0.35, 0.4, 0.36);
    else if (y < WATER + 1.6 && slope < 0.4) color.set(0.92, 0.84, 0.66);
    else if (slope > 0.34) color.set(0.78, 0.76, 0.72);
    else color.set(0.75, 0.86, 0.62);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 42, uv.getY(i) * 42);
  geometry.setAttribute("uv2", uv);
  const material = new THREE.MeshStandardMaterial({
    map: maps.diff,
    normalMap: maps.nor,
    roughnessMap: maps.arm,
    aoMap: maps.arm,
    aoMapIntensity: 0.8,
    vertexColors: true,
    roughness: 1,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.name = "terrain";
  return mesh;
}

function makeStars() {
  const count = 280;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const radius = 700 + Math.random() * 200;
    const theta = Math.random() * Math.PI * 2;
    const lift = 0.15 + Math.random() * 0.8;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = lift * radius;
    positions[i * 3 + 2] = Math.sin(theta) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xd5def5, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
  const points = new THREE.Points(geometry, material);
  points.renderOrder = -1;
  points.visible = false;
  return points;
}

function makeDust() {
  const count = 56;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 16;
    positions[i * 3 + 1] = Math.random() * 8 - 1;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 16;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xffe2b8,
    size: 0.07,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    sizeAttenuation: true,
  }));
}

async function loadTextures(base, states) {
  const loader = new THREE.TextureLoader();
  async function one(file, color) {
    const texture = await loader.loadAsync(`${base}assets/${file}`);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
  try {
    const [diff, nor, arm] = await Promise.all([
      one("ground_diff.jpg", true),
      one("ground_nor.jpg", false),
      one("ground_arm.jpg", false),
    ]);
    states.ground = { ok: true };
    var ground = { diff, nor, arm };
  } catch {
    states.ground = { ok: false };
    ground = {
      diff: flat(0x6d7a52, true),
      nor: flat(0x8080ff, false),
      arm: flat(0x80a0a0, false),
    };
  }
  let sand;
  try {
    sand = await one("sand_nor.jpg", false);
    states.sand = { ok: true };
  } catch {
    states.sand = { ok: false };
    sand = flat(0x8080ff, false);
  }
  return { ground, sand };
}

function flat(hex, color) {
  const value = new THREE.Color(hex);
  const data = new Uint8Array([value.r * 255, value.g * 255, value.b * 255]);
  const texture = new THREE.DataTexture(data, 1, 1);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.needsUpdate = true;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

async function loadModels(base, states) {
  const loader = new GLTFLoader();
  const models = {};
  await Promise.all(MANIFEST.filter((item) => item.kind === "model").map(async (item) => {
    try {
      const gltf = await loader.loadAsync(`${base}assets/${item.files[0]}`);
      models[item.key] = gltf.scene;
      states[item.key] = { ok: true };
    } catch {
      models[item.key] = standIn(item.key);
      states[item.key] = { ok: false };
    }
    fit(models[item.key], FIT[item.key]);
    prep(models[item.key], item.key !== "grass" && item.key !== "fern");
  }));
  return models;
}

function standIn(key) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: key === "pine" || key === "shrub" ? 0x355c3a : 0x8d8478, roughness: 0.85 });
  const mesh = new THREE.Mesh(
    key === "pine" ? new THREE.ConeGeometry(1, 4, 6) : new THREE.BoxGeometry(1, 1, 1),
    material
  );
  mesh.position.y = 0.5;
  group.add(mesh);
  return group;
}

function fit(root, spec) {
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const scale = spec.footprint
    ? spec.footprint / Math.max(size.x, size.z, 0.001)
    : spec.height / Math.max(size.y, 0.001);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  root.position.set(-center.x, -fitted.min.y, -center.z);
  root.updateMatrixWorld(true);
}

function prep(root, cast) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = cast;
    child.receiveShadow = true;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      if (!material) continue;
      if (material.transparent || material.alphaTest > 0) {
        material.alphaTest = Math.max(material.alphaTest || 0, 0.45);
        material.transparent = false;
        material.depthWrite = true;
        material.side = THREE.DoubleSide;
      }
    }
  });
}

function addBatch(scene, batches, name, template, spots, cast) {
  if (!spots.length) return;
  template.updateMatrixWorld(true);
  const dummy = new THREE.Object3D();
  const meshes = [];
  template.traverse((child) => {
    if (!child.isMesh) return;
    const geometry = child.geometry.clone();
    geometry.applyMatrix4(child.matrixWorld);
    const mesh = new THREE.InstancedMesh(geometry, child.material, spots.length);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    spots.forEach((spot, index) => {
      dummy.position.set(spot.x, heightAt(spot.x, spot.z), spot.z);
      dummy.rotation.set(0, spot.yaw, 0);
      dummy.scale.setScalar(spot.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    scene.add(mesh);
    meshes.push(mesh);
  });
  for (const mesh of meshes) batches.push({ name, mesh, max: spots.length });
}

function placeProps(scene, models, solids) {
  const x = CAMP.x;
  const z = CAMP.z;
  const props = [
    ["fort", x, z, 0.85, 1, 0],
    ["car", x + 12, z - 18, 0.35, 1, 1.8],
    ["table", x - 2, z - 16, 0.15, 1, 1.3],
    ["firepit", x + 3.2, z - 11, 0.4, 1, 0.7],
    ["crate", x + 16, z - 9, 0.4, 1, 0.55],
    ["crate", x + 17.3, z - 7.4, 1.4, 0.82, 0.5],
    ["crate", x - 14, z - 13, 2.2, 1.05, 0.55],
    ["barrel", x - 11, z - 10, 0.6, 1, 0.45],
    ["barrel", x - 9.4, z - 9.1, 1.8, 1, 0.45],
    ["lantern", x + 7, z - 13.5, 0.2, 1, 0.25],
    ["lantern", x - 7, z - 7, 1.1, 1.15, 0.25],
    ["bucket", x + 9, z - 15, 0.7, 1, 0],
    ["spade", x + 5.4, z - 15.5, 2.3, 1, 0],
  ];
  for (const [key, px, pz, yaw, scale, radius] of props) {
    const holder = new THREE.Group();
    holder.add(models[key].clone(true));
    holder.position.set(px, heightAt(px, pz), pz);
    holder.rotation.y = yaw;
    holder.scale.setScalar(scale);
    scene.add(holder);
    if (radius > 0) solids.push({ x: px, z: pz, r: radius * scale });
  }
  for (let i = 0; i < 16; i += 1) {
    if (i >= 10 && i <= 12) continue;
    const angle = (i / 16) * Math.PI * 2;
    solids.push({ x: x + Math.cos(angle) * 18, z: z + Math.sin(angle) * 18, r: 1.8 });
  }
}

function treeOk(x, z) {
  return Math.abs(x) < 150 && Math.abs(z) < 150 && heightAt(x, z) > WATER + 1.15 && slopeAt(x, z) < 0.3 && !inCamp(x, z, 0.78);
}

function flatOk(x, z) {
  return Math.abs(x) < 150 && Math.abs(z) < 150 && heightAt(x, z) > WATER + 0.9 && slopeAt(x, z) < 0.36;
}

function rockOk(x, z) {
  if (!flatOk(x, z) || inCamp(x, z, 0.7)) return false;
  return slopeAt(x, z) > 0.22 || heightAt(x, z) < WATER + 2.1;
}

function remember(solids, spots, radius) {
  for (const spot of spots) solids.push({ x: spot.x, z: spot.z, r: radius * spot.scale });
}

function grove(rand, cx, cz, radius, count, accept) {
  const placed = [];
  let guard = 0;
  while (placed.length < count && guard < count * 25) {
    guard += 1;
    const angle = rand() * Math.PI * 2;
    const distance = radius * Math.sqrt(rand());
    const x = cx + Math.cos(angle) * distance;
    const z = cz + Math.sin(angle) * distance;
    if (!accept(x, z) || tooClose(x, z, placed, 6)) continue;
    placed.push(stamp(rand, x, z));
  }
  return placed;
}

function fill(rand, count, accept, spacing, avoid) {
  const placed = [];
  let guard = 0;
  while (placed.length < count && guard < count * 40) {
    guard += 1;
    const x = (rand() * 2 - 1) * 150;
    const z = (rand() * 2 - 1) * 150;
    if (!accept(x, z) || tooClose(x, z, placed, spacing) || tooClose(x, z, avoid, spacing)) continue;
    placed.push(stamp(rand, x, z));
  }
  return placed;
}

function tooClose(x, z, items, spacing) {
  const reach = spacing * spacing;
  for (const item of items) {
    const dx = item.x - x;
    const dz = item.z - z;
    if (dx * dx + dz * dz < reach) return true;
  }
  return false;
}

function stamp(rand, x, z) {
  return { x, z, yaw: rand() * Math.PI * 2, scale: 0.82 + rand() * 0.4 };
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

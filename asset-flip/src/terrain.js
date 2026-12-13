export const HALF = 180;
export const LIMIT = 164;
export const WATER = 0.62;
export const LAKE = { x: 40, z: 50, rx: 64, rz: 42 };
export const CAMP = { x: -62, z: -6, r: 38 };
export const SPAWN = { x: -80, z: -40 };
export const LOOK = { x: 24, z: 42 };

function hash(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, value) {
  const span = edge1 - edge0;
  const t = span === 0 ? 0 : Math.min(1, Math.max(0, (value - edge0) / span));
  return t * t * (3 - 2 * t);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fz = fade(z - iz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fz);
}

function fbm(x, z) {
  let height = 0;
  let amplitude = 0.55;
  let frequency = 1;
  let total = 0;
  for (let octave = 0; octave < 5; octave += 1) {
    height += amplitude * valueNoise(x * frequency, z * frequency);
    total += amplitude;
    amplitude *= 0.5;
    frequency *= 2.03;
  }
  return height / total;
}

export function lakeMask(x, z) {
  const ex = (x - LAKE.x) / LAKE.rx;
  const ez = (z - LAKE.z) / LAKE.rz;
  return ex * ex + ez * ez;
}

export function heightAt(x, z) {
  let height = fbm(x * 0.011, z * 0.011) * 15 + fbm(x * 0.0035 + 18, z * 0.0035 - 4) * 5.5;
  height -= 4.2;

  const cliff = Math.exp(-((x - 96) ** 2) / 5200 - ((z - 132) ** 2) / 3600);
  height += cliff * 16;

  const farWood = Math.exp(-((x - 36) ** 2) / 8000 - ((z - 118) ** 2) / 4200);
  height += farWood * 5.5;

  const e2 = lakeMask(x, z);
  const mask = smoothstep(1.18, 0.78, e2);
  const bowl = Math.max(0, 1 - e2);
  const bed = -1.35 - bowl * bowl * 3.1;
  height = lerp(height, bed, mask);

  const cx = (x - CAMP.x) / CAMP.r;
  const cz = (z - CAMP.z) / CAMP.r;
  const camp = smoothstep(1.08, 0.42, cx * cx + cz * cz);
  height = lerp(height, 3.15, camp);

  const edge = Math.max(Math.abs(x), Math.abs(z)) / HALF;
  if (edge > 0.88) height += smoothstep(0.88, 1, edge) * 9;
  return height;
}

export function slopeAt(x, z) {
  const step = 0.9;
  const dx = (heightAt(x + step, z) - heightAt(x - step, z)) / (2 * step);
  const dz = (heightAt(x, z + step) - heightAt(x, z - step)) / (2 * step);
  return 1 - 1 / Math.sqrt(dx * dx + dz * dz + 1);
}

function ellipseToward(targetX, targetZ) {
  const ex = (targetX - LAKE.x) / LAKE.rx;
  const ez = (targetZ - LAKE.z) / LAKE.rz;
  const length = Math.hypot(ex, ez) || 1;
  return {
    x: LAKE.x + (ex / length) * LAKE.rx,
    z: LAKE.z + (ez / length) * LAKE.rz,
  };
}

export function pierPlan() {
  const shore = ellipseToward(CAMP.x, CAMP.z);
  const toCenterX = LAKE.x - shore.x;
  const toCenterZ = LAKE.z - shore.z;
  const length = Math.hypot(toCenterX, toCenterZ) || 1;
  const dirX = toCenterX / length;
  const dirZ = toCenterZ / length;
  const deck = 16;
  return {
    x: shore.x + dirX * (deck * 0.12),
    z: shore.z + dirZ * (deck * 0.12),
    dirX,
    dirZ,
    length: deck,
    width: 3.6,
    y: WATER + 0.46,
  };
}

export const PIER = pierPlan();

export function onPier(x, z, pier = PIER) {
  const dx = x - pier.x;
  const dz = z - pier.z;
  const along = dx * pier.dirX + dz * pier.dirZ;
  const side = dx * -pier.dirZ + dz * pier.dirX;
  return Math.abs(along) <= pier.length * 0.5 && Math.abs(side) <= pier.width * 0.5;
}

export function surfaceAt(x, z) {
  const ground = heightAt(x, z);
  if (onPier(x, z)) return Math.max(ground, PIER.y);
  return ground;
}

export function inWater(x, z) {
  if (onPier(x, z)) return false;
  return heightAt(x, z) < WATER + 0.16;
}

export function passable(x, z, colliders = []) {
  if (Math.abs(x) > LIMIT || Math.abs(z) > LIMIT) return false;
  if (inWater(x, z)) return false;
  for (const solid of colliders) {
    const dx = x - solid.x;
    const dz = z - solid.z;
    const reach = solid.r;
    if (dx * dx + dz * dz < reach * reach) return false;
  }
  return true;
}

export function inCamp(x, z, padding = 0.72) {
  const dx = x - CAMP.x;
  const dz = z - CAMP.z;
  return dx * dx + dz * dz < (CAMP.r * padding) ** 2;
}

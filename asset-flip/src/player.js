import * as THREE from "three";
import { PointerLockControls } from "three/examples/jsm/controls/PointerLockControls.js";
import { LAKE, SPAWN, WATER, passable, surfaceAt } from "./terrain.js";

const EYE = 1.68;
const WALK = 5.5;
const SPRINT = 11;
const GRAVITY = 22;
const JUMP = 7.1;

export function createPlayer(camera, canvas, solids, { phone, input }) {
  const controls = phone ? null : new PointerLockControls(camera, canvas);
  if (controls) canvas.ownerDocument.removeEventListener("pointerlockerror", controls._onPointerlockError);
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  let vy = 0;
  let grounded = true;
  let pitch = -0.14;
  let yaw = Math.atan2(LAKE.x - SPAWN.x, -(LAKE.z - SPAWN.z));

  camera.rotation.order = "YXZ";
  camera.position.set(SPAWN.x, surfaceAt(SPAWN.x, SPAWN.z) + EYE, SPAWN.z);
  camera.lookAt(LAKE.x, WATER, LAKE.z);
  yaw = camera.rotation.y;
  pitch = camera.rotation.x;
  if (!phone) canvas.addEventListener("click", () => controls.lock());

  function update(dt, sample) {
    if (phone) {
      yaw += sample.yaw;
      pitch = Math.max(-1.15, Math.min(1.15, pitch + sample.pitch));
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;
    }
    if (sample.jump && grounded) {
      vy = JUMP;
      grounded = false;
    }

    const speed = sample.sprint ? SPRINT : WALK;
    direction.set(sample.moveX, 0, sample.moveZ);
    if (direction.lengthSq() > 1) direction.normalize();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0) forward.normalize();
    right.crossVectors(forward, camera.up).normalize();

    const pos = camera.position;
    const dx = (forward.x * direction.z + right.x * direction.x) * speed * dt;
    const dz = (forward.z * direction.z + right.z * direction.x) * speed * dt;
    if (passable(pos.x + dx, pos.z, solids)) pos.x += dx;
    if (passable(pos.x, pos.z + dz, solids)) pos.z += dz;

    const ground = surfaceAt(pos.x, pos.z);
    if (!grounded) {
      vy -= GRAVITY * dt;
      pos.y += vy * dt;
      if (pos.y - EYE <= ground) {
        pos.y = ground + EYE;
        vy = 0;
        grounded = true;
      }
    } else if (ground < pos.y - EYE - 0.9) {
      grounded = false;
      vy = 0;
    } else {
      pos.y = ground + EYE;
      vy = 0;
    }
  }

  return { controls, update };
}

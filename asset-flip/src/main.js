import "./style.css";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { VignetteShader } from "three/examples/jsm/shaders/VignetteShader.js";
import { detectClient } from "./device.js";
import { createDesktopInput, createPhoneInput } from "./input.js";
import { MANIFEST, PROCEDURAL } from "./manifest.js";
import { createPlayer } from "./player.js";
import { PRESETS, formatClock, lightingAt, nearestPreset } from "./time.js";
import { createWorld } from "./world.js";

const canvas = document.querySelector("#view");
const clockEl = document.querySelector("#clock");
const hourEl = document.querySelector("#hour");
const exposureEl = document.querySelector("#exposure");
const qualityEl = document.querySelector("#quality");
const fpsEl = document.querySelector("#fps");
const fpsReadout = document.querySelector("#fps-readout");
const receipt = document.querySelector("#receipt");
const presetsEl = document.querySelector("#presets");

boot();

async function boot() {
const client = await detectClient();
document.body.dataset.client = client.phone ? "phone" : "desktop";
const input = client.phone ? createPhoneInput(document.body) : createDesktopInput();

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.2, 9000);

const world = await createWorld(scene, renderer);
const player = createPlayer(camera, canvas, world.solids, { phone: client.phone, input });

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.12, 0.35, 0.97);
composer.addPass(bloom);
const vignette = new ShaderPass(VignetteShader);
vignette.uniforms.offset.value = 0.4;
vignette.uniforms.darkness.value = 0.55;
composer.addPass(vignette);
composer.addPass(new OutputPass());

let hour = PRESETS.golden.hour;
let weather = "clear";
let exposureScale = 1;
let mode = client.phone ? "lean" : "ultra";
let showFps = false;
let frames = 0;
let fpsStamp = performance.now();

function useHdri() {
  return weather === "clear" && Math.abs(hour - PRESETS.golden.hour) < 0.55;
}

function apply(refresh) {
  const lighting = lightingAt(hour, weather);
  renderer.toneMappingExposure = lighting.exposure * exposureScale;
  world.applyLighting(lighting, { refresh, useHdri: useHdri() });
  const rich = mode === "ultra";
  bloom.enabled = rich && !client.phone && lighting.godray > 0.05;
  bloom.strength = lighting.godray * 0.28;
  const preset = nearestPreset(hour, weather);
  clockEl.textContent = `${formatClock(hour)} · ${preset ? preset.label : "Custom"}`;
  document.body.dataset.preset = preset ? preset.id : "custom";
  document.body.dataset.quality = mode;
  qualityEl.textContent = mode === "ultra" ? "Ultra" : "Lean";
  for (const button of presetsEl.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.preset === (preset && preset.id)));
  }
}

function applyQuality() {
  const rich = mode === "ultra" && !client.phone;
  renderer.setPixelRatio(rich ? Math.min(window.devicePixelRatio || 1, 1.5) : 1);
  composer.setPixelRatio(renderer.getPixelRatio());
  world.setDetail(mode === "ultra", client.phone);
  resize();
  apply(false);
}

function resize() {
  const width = window.innerWidth;
  const height = window.visualViewport?.height || window.innerHeight;
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
}

hourEl.value = String(hour);
applyQuality();
apply(true);
fillReceipt(world.states);
document.body.dataset.ready = "1";
if (new URLSearchParams(location.search).has("shot")) document.body.classList.add("shot");

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt, input.read());
  world.update(dt, camera);
  composer.render();
  frames += 1;
  const now = performance.now();
  if (now - fpsStamp > 500) {
    const fps = Math.round((frames * 1000) / (now - fpsStamp));
    fpsReadout.dataset.fps = String(fps);
    if (showFps) fpsReadout.textContent = `${fps} fps`;
    frames = 0;
    fpsStamp = now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener("resize", resize);
window.visualViewport?.addEventListener("resize", resize);

hourEl.addEventListener("input", () => {
  hour = Number(hourEl.value);
  weather = "clear";
  apply(false);
});
hourEl.addEventListener("change", () => apply(true));
exposureEl.addEventListener("input", () => {
  exposureScale = Number(exposureEl.value);
  apply(false);
});
qualityEl.addEventListener("click", () => {
  mode = mode === "ultra" ? "lean" : "ultra";
  applyQuality();
});
fpsEl.addEventListener("click", () => {
  showFps = !showFps;
  fpsEl.setAttribute("aria-pressed", String(showFps));
  fpsReadout.hidden = !showFps;
});
for (const button of presetsEl.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    const preset = PRESETS[button.dataset.preset];
    hour = preset.hour;
    weather = preset.weather;
    hourEl.value = String(hour);
    apply(true);
  });
}
}

function fillReceipt(states) {
  const list = document.createElement("ul");
  for (const item of MANIFEST) {
    const row = document.createElement("li");
    const state = states[item.key];
    row.dataset.state = state?.ok === false ? "stand-in" : "loaded";
    const title = document.createElement("p");
    title.className = "asset-name";
    title.textContent = item.name;
    const meta = document.createElement("p");
    meta.className = "asset-meta";
    meta.textContent = `${item.creator} · ${item.source} · ${item.license}`;
    const note = document.createElement("p");
    note.className = "asset-note";
    note.textContent = state?.ok === false ? `${item.note} Stand-in is showing because the file did not load.` : item.note;
    const link = document.createElement("a");
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = item.url.replace("https://", "");
    row.append(title, meta, note, link);
    list.append(row);
  }
  const made = document.createElement("p");
  made.className = "asset-note";
  made.textContent = `Drawn here, not downloaded: ${PROCEDURAL.join(". ")}.`;
  receipt.append(list, made);
}

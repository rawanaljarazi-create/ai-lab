export const PRESETS = {
  golden: { id: "golden", hour: 17.45, weather: "clear", label: "Golden Hour" },
  noon: { id: "noon", hour: 12.3, weather: "clear", label: "High Noon" },
  overcast: { id: "overcast", hour: 12.3, weather: "overcast", label: "Overcast" },
  blue: { id: "blue", hour: 19.55, weather: "clear", label: "Blue Hour" },
  midnight: { id: "midnight", hour: 23.3, weather: "clear", label: "Midnight" },
};

const KEYFRAMES = [
  frame(0, -48, 188, [0.62, 0.72, 1], 0.16, [0.1, 0.13, 0.22], [0.05, 0.05, 0.07], 0.22, [0.08, 0.1, 0.16], 0.02, 0.62, 1.1, 0.35, 0.0012, 0.72, 0.16, 0.85, 0.55),
  frame(5.4, -3.5, 108, [1, 0.62, 0.48], 0.42, [0.35, 0.42, 0.62], [0.12, 0.1, 0.1], 0.38, [0.32, 0.36, 0.52], 0.011, 0.78, 2.2, 1.5, 0.004, 0.8, 0.35, 0.7, 0.85),
  frame(8.2, 28, 48, [1, 0.9, 0.74], 2.6, [0.62, 0.74, 0.95], [0.28, 0.32, 0.22], 0.32, [0.72, 0.8, 0.9], 0.0055, 0.84, 2.4, 0.9, 0.0035, 0.76, 0.12, 0.95, 1),
  frame(12.3, 64, 18, [1, 0.97, 0.9], 4.1, [0.75, 0.84, 1], [0.32, 0.36, 0.24], 0.34, [0.78, 0.86, 0.95], 0.0042, 0.76, 2.1, 0.72, 0.0028, 0.74, 0.08, 1, 1),
  frame(17.45, 12, 62, [1, 0.62, 0.34], 3.1, [1, 0.72, 0.48], [0.22, 0.2, 0.12], 0.28, [0.86, 0.55, 0.34], 0.0026, 0.78, 4.2, 2.4, 0.008, 0.86, 0.28, 1.05, 1),
  frame(19.55, -4, 92, [1, 0.48, 0.36], 0.28, [0.18, 0.26, 0.48], [0.06, 0.06, 0.08], 0.42, [0.16, 0.2, 0.36], 0.012, 0.7, 2.6, 1.7, 0.0045, 0.8, 0.22, 0.75, 0.7),
  frame(23.3, -42, 200, [0.66, 0.76, 1], 0.18, [0.08, 0.1, 0.2], [0.04, 0.04, 0.06], 0.2, [0.05, 0.07, 0.12], 0.02, 0.58, 1.15, 0.4, 0.001, 0.7, 0.12, 0.8, 0.45),
  frame(24, -48, 188, [0.62, 0.72, 1], 0.16, [0.1, 0.13, 0.22], [0.05, 0.05, 0.07], 0.22, [0.08, 0.1, 0.16], 0.02, 0.62, 1.1, 0.35, 0.0012, 0.72, 0.16, 0.85, 0.55),
];

function frame(hour, elevation, azimuth, sunColor, sunIntensity, hemiSky, hemiGround, hemiIntensity, fogColor, fogDensity, exposure, turbidity, rayleigh, mie, mieG, godray, envIntensity, shadow) {
  return {
    hour,
    elevation,
    azimuth,
    sunColor,
    sunIntensity,
    hemiSky,
    hemiGround,
    hemiIntensity,
    fogColor,
    fogDensity,
    exposure,
    turbidity,
    rayleigh,
    mie,
    mieG,
    godray,
    envIntensity,
    shadow,
    stars: elevation < 0 ? Math.min(1, -elevation / 18) : 0,
  };
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(a, b, t) {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

function lerpFrame(a, b, t) {
  return {
    hour: mix(a.hour, b.hour, t),
    elevation: mix(a.elevation, b.elevation, t),
    azimuth: mix(a.azimuth, b.azimuth, t),
    sunColor: mixColor(a.sunColor, b.sunColor, t),
    sunIntensity: mix(a.sunIntensity, b.sunIntensity, t),
    hemiSky: mixColor(a.hemiSky, b.hemiSky, t),
    hemiGround: mixColor(a.hemiGround, b.hemiGround, t),
    hemiIntensity: mix(a.hemiIntensity, b.hemiIntensity, t),
    fogColor: mixColor(a.fogColor, b.fogColor, t),
    fogDensity: mix(a.fogDensity, b.fogDensity, t),
    exposure: mix(a.exposure, b.exposure, t),
    turbidity: mix(a.turbidity, b.turbidity, t),
    rayleigh: mix(a.rayleigh, b.rayleigh, t),
    mie: mix(a.mie, b.mie, t),
    mieG: mix(a.mieG, b.mieG, t),
    godray: mix(a.godray, b.godray, t),
    envIntensity: mix(a.envIntensity, b.envIntensity, t),
    shadow: mix(a.shadow, b.shadow, t),
    stars: mix(a.stars, b.stars, t),
  };
}

export function sunVector(elevationDeg, azimuthDeg) {
  const elevation = (elevationDeg * Math.PI) / 180;
  const azimuth = (azimuthDeg * Math.PI) / 180;
  return {
    x: Math.cos(elevation) * Math.sin(azimuth),
    y: Math.sin(elevation),
    z: Math.cos(elevation) * Math.cos(azimuth),
  };
}

export function lightingAt(hour, weather = "clear") {
  const wrapped = ((hour % 24) + 24) % 24;
  let index = 0;
  while (index < KEYFRAMES.length - 1 && KEYFRAMES[index + 1].hour < wrapped) index += 1;
  const start = KEYFRAMES[index];
  const end = KEYFRAMES[Math.min(index + 1, KEYFRAMES.length - 1)];
  const span = end.hour - start.hour;
  const t = span === 0 ? 0 : (wrapped - start.hour) / span;
  const clear = lerpFrame(start, end, t);
  clear.sun = sunVector(clear.elevation, clear.azimuth);
  clear.moon = sunVector(34, clear.azimuth + 150);
  clear.weather = weather;
  if (weather !== "overcast") return clear;
  return {
    ...clear,
    weather: "overcast",
    sunColor: [0.78, 0.82, 0.86],
    sunIntensity: clear.sunIntensity * 0.22,
    hemiSky: [0.62, 0.66, 0.7],
    hemiGround: [0.28, 0.3, 0.28],
    hemiIntensity: 0.55,
    fogColor: [0.62, 0.66, 0.7],
    fogDensity: Math.max(clear.fogDensity, 0.016),
    exposure: 0.94,
    turbidity: 11,
    rayleigh: 0.55,
    mie: 0.018,
    mieG: 0.68,
    godray: 0,
    envIntensity: 0.55,
    shadow: 0.28,
    stars: 0,
  };
}

export function formatClock(hour) {
  const wrapped = ((hour % 24) + 24) % 24;
  const whole = Math.floor(wrapped);
  const minutes = Math.min(59, Math.floor((wrapped - whole) * 60));
  return `${String(whole).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function nearestPreset(hour, weather) {
  if (weather === "overcast") return PRESETS.overcast;
  let best = PRESETS.golden;
  let bestGap = Infinity;
  for (const preset of Object.values(PRESETS)) {
    if (preset.weather !== "clear") continue;
    const gap = Math.abs(preset.hour - hour);
    if (gap < bestGap) {
      best = preset;
      bestGap = gap;
    }
  }
  return bestGap < 0.35 ? best : null;
}

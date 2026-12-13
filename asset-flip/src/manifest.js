export const MANIFEST = [
  { key: "pine", kind: "model", name: "Pine Sapling Small", creator: "Rob Tuytel (photography), Rico Cilliers (modeling)", source: "Poly Haven", url: "https://polyhaven.com/a/pine_sapling_small", license: "CC0", files: ["pine.glb"], note: "Forest trees. PBR textures are inside the glTF. Instanced." },
  { key: "stone", kind: "model", name: "Stone 01", creator: "Dario Barresi (photography), Rico Cilliers (photography, processing)", source: "Poly Haven", url: "https://polyhaven.com/a/stone_01", license: "CC0", files: ["stone.glb"], note: "Shore and slope rocks. PBR textures are inside the glTF. Instanced." },
  { key: "fern", kind: "model", name: "Fern 02", creator: "Rob Tuytel (scanning), Rico Cilliers (modeling)", source: "Poly Haven", url: "https://polyhaven.com/a/fern_02", license: "CC0", files: ["fern.glb"], note: "Undergrowth. PBR textures are inside the glTF. Instanced." },
  { key: "grass", kind: "model", name: "Grass Medium 02", creator: "Rico Cilliers", source: "Poly Haven", url: "https://polyhaven.com/a/grass_medium_02", license: "CC0", files: ["grass.glb"], note: "Ground cover. PBR textures are inside the glTF. Instanced." },
  { key: "shrub", kind: "model", name: "Shrub 03", creator: "Rico Cilliers", source: "Poly Haven", url: "https://polyhaven.com/a/shrub_03", license: "CC0", files: ["shrub.glb"], note: "Bushes. PBR textures are inside the glTF. Instanced." },
  { key: "fort", kind: "model", name: "Modular Fort 01", creator: "Rico Cilliers", source: "Poly Haven", url: "https://polyhaven.com/a/modular_fort_01", license: "CC0", files: ["fort.glb"], note: "The lakeside outpost. PBR textures are inside the glTF." },
  { key: "crate", kind: "model", name: "Wooden Crate 01", creator: "James Ray Cock", source: "Poly Haven", url: "https://polyhaven.com/a/wooden_crate_01", license: "CC0", files: ["crate.glb"], note: "Outpost cargo. PBR textures are inside the glTF." },
  { key: "barrel", kind: "model", name: "Barrel 03", creator: "Serhii Khromov", source: "Poly Haven", url: "https://polyhaven.com/a/barrel_03", license: "CC0", files: ["barrel.glb"], note: "Outpost cargo. PBR textures are inside the glTF." },
  { key: "firepit", kind: "model", name: "Stone Fire Pit", creator: "Sebastian Platen", source: "Poly Haven", url: "https://polyhaven.com/a/stone_fire_pit", license: "CC0", files: ["firepit.glb"], note: "Camp hearth. PBR textures are inside the glTF." },
  { key: "lantern", kind: "model", name: "Wooden Lantern 01", creator: "James Ray Cock", source: "Poly Haven", url: "https://polyhaven.com/a/wooden_lantern_01", license: "CC0", files: ["lantern.glb"], note: "Camp lights. PBR textures are inside the glTF." },
  { key: "car", kind: "model", name: "Covered Car", creator: "MP", source: "Poly Haven", url: "https://polyhaven.com/a/covered_car", license: "CC0", files: ["car.glb"], note: "Parked vehicle. PBR textures are inside the glTF." },
  { key: "table", kind: "model", name: "Wooden Picnic Table", creator: "Ulan Cabanilla", source: "Poly Haven", url: "https://polyhaven.com/a/wooden_picnic_table", license: "CC0", files: ["table.glb"], note: "Camp table. PBR textures are inside the glTF." },
  { key: "bucket", kind: "model", name: "Wooden Bucket 01", creator: "James Ray Cock", source: "Poly Haven", url: "https://polyhaven.com/a/wooden_bucket_01", license: "CC0", files: ["bucket.glb"], note: "Camp prop. PBR textures are inside the glTF." },
  { key: "spade", kind: "model", name: "Rusted Spade 01", creator: "Blemonade", source: "Poly Haven", url: "https://polyhaven.com/a/rusted_spade_01", license: "CC0", files: ["spade.glb"], note: "Camp prop. PBR textures are inside the glTF." },
  { key: "ground", kind: "texture", name: "Forest Ground 04", creator: "Rob Tuytel (photography, processing), Rico Cilliers (minor adjustment)", source: "Poly Haven", url: "https://polyhaven.com/a/forest_ground_04", license: "CC0", files: ["ground_diff.jpg", "ground_nor.jpg", "ground_arm.jpg"], note: "Terrain base color, normal, and packed AO / roughness / metal." },
  { key: "sand", kind: "texture", name: "Coast Sand 01", creator: "Rob Tuytel", source: "Poly Haven", url: "https://polyhaven.com/a/coast_sand_01", license: "CC0", files: ["sand_nor.jpg"], note: "Normal map on the lake. Three.js Water scrolls it." },
  { key: "hdri", kind: "hdri", name: "Qwantani Late Afternoon (Pure Sky)", creator: "Greg Zaal (photography), Jarod Guest (processing)", source: "Poly Haven", url: "https://polyhaven.com/a/qwantani_late_afternoon_puresky", license: "CC0", files: ["qwantani_late_afternoon.hdr"], note: "Golden Hour reflections. Other hours use a PMREM of the sky." },
];

export const PROCEDURAL = [
  "Terrain height field",
  "Three.js Sky (Preetham, Rayleigh and Mie)",
  "Three.js Water (Fresnel mirror and sun specular)",
  "Campfire flame, dust, and stars",
];

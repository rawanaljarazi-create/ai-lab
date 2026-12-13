# ai-lab

A folder per experiment. The Vercel site is a dashboard: [Aetherwell](https://ai-lab-zeta-lyart.vercel.app/aetherwell/) is the mesa that was already live, and [Squishy](https://ai-lab-zeta-lyart.vercel.app/squishy/), [Flappy](https://ai-lab-zeta-lyart.vercel.app/flappy/), [Beats](https://ai-lab-zeta-lyart.vercel.app/beats/), [Pixel](https://ai-lab-zeta-lyart.vercel.app/pixel/), [Physics](https://ai-lab-zeta-lyart.vercel.app/physics/), [Typing](https://ai-lab-zeta-lyart.vercel.app/typing/), [Procursus](https://ai-lab-zeta-lyart.vercel.app/procursus/), and [Asset Flip](https://ai-lab-zeta-lyart.vercel.app/asset-flip/) ship on that same site. [VesperOS](https://ai-lab-zeta-lyart.vercel.app/vesper/) is an ai-lab project, an Alpine Linux desktop, and its pages live at `/vesper/`.

```bash
npm install
```

| Folder | What it is | Run |
| --- | --- | --- |
| [`aetherwell/`](aetherwell) | First-person Three.js twilight mesa. Jump the terraces, gather five wellshards, return to the well, press E, and wake it. | `npm run dev:aetherwell` |
| [`squishy/`](squishy) | Browser dough you can knead, with a live squelch. | `npm run dev:squishy` |
| [`flappy/`](flappy) | A 3D meadow bird. One flap, then the pipes. | `npm run dev:flappy` |
| [`beats/`](beats) | A sixteen-step drum machine. Tap squares, press play, and share the link. | `npm run dev:beats` |
| [`pixel/`](pixel) | A 16 by 16 drawing toy. Pen, fill, mirror, undo, and a picture you can share as a link. | `npm run dev:pixel` |
| [`asset-flip/`](asset-flip) | A realistic open world built from CC0 models, textures, and an HDRI. Walk the lake at golden hour. | `npm run dev:asset-flip` |
| [`physics/`](physics) | A 2D felt table. Drop circles, boxes, and polygons, then throw them. | `npm run dev:physics` |
| [`typing/`](typing) | Timed typing desk. Live WPM and accuracy, 15/30/60 second runs, a local best. | `npm run dev:typing` |
| [`procursus/`](procursus) | Rootless shell using the real Procursus suite 3000 archive. Sileo downloads those packages through apt. | `npm run dev:procursus` |
| [`shellbox/`](shellbox) | Bridge that draws a Fireworks Mania show inside Garry's Mod. Windows + those two Steam games. | See [`shellbox/README.md`](shellbox/README.md) |
| [`ios16/`](ios16) | iOS 16.5 in QEMU. The touch window is one Python app for Windows, Linux, and macOS. `Run.bat` does not start it. After boot: `bash ios16/touch/touch.sh` or `ios16\touch\touch.bat`. | See [`ios16/README.md`](ios16/README.md) |
| [`site/`](site) | Dashboard that Vercel serves at `/`, including the VesperOS pages at `/vesper/`. | `npm run build:site` then `npm run preview:site` |

`npm run dev` still starts Aetherwell locally.

```bash
npm test
npm run build:site
```

`npm test` runs the Node tests, then `python3 ios16/test/test_touch.py`. That test uses the Python standard library. No npm package was added; the only devDependency is still `vite`.

`build:site` writes `dist/` with the dashboard plus `/aetherwell/`, `/squishy/`, `/flappy/`, `/beats/`, `/pixel/`, `/physics/`, `/typing/`, `/procursus/`, `/asset-flip/`, and `/vesper/`. That is what Vercel publishes. The VesperOS download page records the latest stable GitHub release during that build, and falls back to 4.0.9 if GitHub cannot be reached.

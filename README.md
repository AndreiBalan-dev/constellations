# Constellations

A galaxy that builds itself from one star, a flight past a ringed planet, and two constellations hidden out in the dark: Alexandra and Anisa. Fly until their stars line up and their portraits draw themselves in the sky.

**Open it:** https://andreibalan-dev.github.io/constellations/

- Just Alexandra: https://andreibalan-dev.github.io/constellations/?for=alexandra
- Just Anisa: https://andreibalan-dev.github.io/constellations/?for=anisa

Best with sound on.

## Flying

| | Desktop | Phone |
|---|---|---|
| Fly | W A S D or the arrow keys, E and Q for up and down | Left thumb, anywhere on the left side |
| Look around | Drag | Right thumb |
| Go faster | Shift, or the scroll wheel | Hold the stick at full tilt |
| Fly somewhere | Click it | Tap it |

There are secrets. A counter appears once you find the first one.

## How it's made

- Plain WebGL with [three.js](https://threejs.org), bundled and tree-shaken with esbuild into one file (`app.js`, about 150 KB gzipped).
- The galaxy, nebulae, sky and sounds are all generated in the browser, so there are no audio files and the sky is baked once on the GPU at load.
- Each constellation is a line drawing sampled into a few thousand stars and scattered in depth. From exactly one point in space they line up, the way real constellations only do from Earth.
- The page paints before anything heavy loads. The portraits and planet maps (about 520 KB, WebP) load behind the first tap, and the resolution adapts if a phone struggles.

## Building

```bash
npm install
npm run build
```

Then serve the folder with any static server. Add `?dev` to the URL for a few test hooks (`?dev&jump=free` skips to free flight).

Made by Andrei Balan.

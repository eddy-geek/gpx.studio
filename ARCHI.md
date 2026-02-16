---
description: Project architecture and test infrastructure
---

# Architecture overview

This repository is split into two parts:

- `gpx/`: a TypeScript library for parsing/manipulating GPX data.
- `website/`: a SvelteKit application (Vite) that consumes `gpx` via a local `file:../gpx` dependency.

## Build order

Because `website` depends on the built output of `gpx`, build in this order:

1. `gpx/`
2. `website/`

Commands:

```bash
# 1) gpx
cd gpx
npm install
npm run build

# 2) website
cd website
npm install
PUBLIC_MAPTILER_KEY=... npm run build
```

## website: high-level structure

Key folders:

- `website/src/lib/assets/`
  - Static registries and configuration.
  - `layers.ts` is the authoritative registry of basemaps/overlays/terrain sources and their default trees.
- `website/src/lib/logic/`
  - Application state and business logic.
  - `settings.ts` defines persistent settings (Dexie/IndexedDB-backed) for basemap/overlays/custom layers and map preferences.
- `website/src/lib/components/map/`
  - MapLibre GL integration.
  - `map.ts` owns the MapLibre map instance lifecycle.
  - `style.ts` (`StyleManager`) builds and updates the MapLibre style from settings + layer registries.
  - `protocols.ts` installs MapLibre URL protocols (PMTiles + maplibre-contour) once.
- `website/src/lib/components/map/layer-control/`
  - UI + logic for basemap/overlay selection.
  - `CustomLayers.svelte` manages user-defined layers stored in `settings.customLayers`.

## Map layer system

### Layer registries (`layers.ts`)

- `basemaps` and `overlays` are dictionaries keyed by layer id.
- A layer definition (`LayerStyleInfo`) can be:
  - `string`: a remote style URL (fetched at runtime).
  - `StyleSpecification`: an inline style object.
  - `() => StyleSpecification | Promise<StyleSpecification>`: a dynamic style factory (used for contours).

### StyleManager (`style.ts`)

`StyleManager` is responsible for:

- Building the base style from the selected basemap.
- Merging overlays into the current style.
- Applying overlay opacities.
- Managing terrain source + exaggeration.

Important behavior:

- `get(styleInfo)` resolves a `LayerStyleInfo` into a `StyleSpecification`.
  - It executes style factories (sync or async).
  - It fetches remote JSON styles when given a URL string.

## PMTiles integration

- PMTiles is enabled via MapLibre protocol installation in `website/src/lib/components/map/protocols.ts`.
- Raster PMTiles basemaps are declared in `layers.ts` using `type: 'raster'` and `url: 'pmtiles://https://.../file.pmtiles'`.

## Contours integration (maplibre-contour + tiles.mapterhorn.com)

- `protocols.ts` creates a shared `DemSource` pointing to `https://tiles.mapterhorn.com/{z}/{x}/{y}.webp` (Terrarium encoding).
- The contours overlay in `layers.ts` is an async style factory that:
  - ensures contour protocols are installed,
  - obtains the `DemSource`,
  - creates a vector source via `demSource.contourProtocolUrl(...)`,
  - returns a style spec containing a vector source + a line layer.

## Custom layers

Custom layers are stored in `settings.customLayers` as objects containing:

- `tileUrls`: user-entered URLs
- `resourceType`: `raster | vector | pmtiles`
- `value`: either a style URL (vector) or an inline `StyleSpecification`

PMTiles custom layer support is implemented as a pure helper module:

- `website/src/lib/components/map/layer-control/custom-layer-style.ts`

This allows unit tests to validate URL detection and style generation.

# Test infrastructure (Vitest)

## Why Vitest

Map rendering is heavily DOM/WebGL dependent. For CI-friendly testing we focus on:

- Pure functions (e.g., PMTiles URL detection/style building)
- Registry correctness (layer ids and expected URL patterns)
- Style factory output shape (contours) using mocks

## Commands

From `website/`:

```bash
npm test
npm run test:watch
```

## Configuration

- `website/vitest.config.ts`
  - Reuses the same Vite/SvelteKit plugin chain as the app.
  - Runs tests in `node` environment.

## Test locations

- `website/src/**/*.test.ts`

Current suites:

- `src/lib/assets/layers.test.ts`
  - Asserts PMTiles basemaps exist and contain `pmtiles://` source URLs.
  - Asserts contours overlay is a factory.
- `src/lib/assets/overlays-contours.test.ts`
  - Mocks `$lib/components/map/protocols`.
  - Executes the contours factory and validates returned style structure.
- `src/lib/components/map/layer-control/custom-layer-style.test.ts`
  - Tests PMTiles detection + protocol normalization + style building.

## What isn’t covered (yet)

- End-to-end rendering in MapLibre (WebGL). For that we would add Playwright-based tests, but the current suite is designed to be fast and deterministic.

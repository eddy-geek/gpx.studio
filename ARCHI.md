# gpx.studio — Architecture & Test Infrastructure

## Repository Layout

```
gpxstudio/
├── gpx/                    # GPX parsing/manipulation library (pure TypeScript)
│   ├── src/
│   │   ├── index.ts        # Public API re-exports
│   │   ├── gpx.ts          # Core GPX data model (GPXFile, Track, Segment, …)
│   │   ├── io.ts           # parseGPX / buildGPX (XML ↔ object)
│   │   ├── statistics.ts   # Distance, elevation, speed computations
│   │   ├── simplify.ts     # Track simplification algorithms
│   │   └── types.ts        # Shared types (Coordinates, LineStyleExtension, …)
│   ├── tsconfig.json       # Compiles to dist/ (ES2020 modules, declarations)
│   └── package.json        # "build": "tsc", "postinstall": "npm run build"
│
├── website/                # SvelteKit web application
│   ├── src/
│   │   ├── lib/
│   │   │   ├── assets/
│   │   │   │   ├── layers.ts           # Map layer definitions (basemaps, overlays, trees)
│   │   │   │   └── custom/             # Static JSON styles (IGN, bikerouter, …)
│   │   │   ├── components/
│   │   │   │   └── map/
│   │   │   │       ├── map.ts          # MapLibreGLMap class + protocol registration
│   │   │   │       ├── style.ts        # StyleManager (basemap/overlay/terrain lifecycle)
│   │   │   │       ├── Map.svelte      # Map UI component
│   │   │   │       └── layer-control/
│   │   │   │           ├── utils.ts            # Pure tree helpers (getLayers, toggle, …)
│   │   │   │           ├── CustomLayers.svelte  # Custom layer CRUD UI
│   │   │   │           ├── LayerControl.svelte  # Hover layer picker
│   │   │   │           └── LayerControlSettings.svelte  # Full settings sheet
│   │   │   ├── logic/
│   │   │   │   └── settings.ts         # Persistent settings (Dexie/IndexedDB + Svelte stores)
│   │   │   └── …
│   │   ├── locales/                    # i18n JSON files (en, fr, de, …)
│   │   ├── test-setup.ts              # Vitest global setup (Worker stub, etc.)
│   │   └── …
│   ├── vitest.config.ts               # Vitest configuration
│   ├── vite.config.ts                 # Vite + SvelteKit + TailwindCSS
│   └── package.json
│
└── ARCHI.md                # ← this file
```

## Build Order

The `gpx` package is a **local dependency** of `website` (`"gpx": "file:../gpx"` in package.json).
It must be built **before** the website:

```bash
# 1. Build the GPX library
cd gpx && npm install   # postinstall runs "tsc" automatically

# 2. Install website deps (links to built gpx/) and build
cd ../website && npm install && npx svelte-kit sync

# 3. Type-check
npm run check

# 4. Run tests
npm test
```

## Key Architectural Patterns

### Layer System

All map layers are defined in `website/src/lib/assets/layers.ts`:

| Concept           | Description                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **`basemaps`**    | `Record<string, string \| StyleSpecification>` — string = style URL or `pmtiles://` URL; object = inline MapLibre style |
| **`overlays`**    | Same shape as basemaps, rendered on top of the active basemap                                                           |
| **`*Tree`**       | `LayerTreeType` — nested `{ group: { layer: boolean } }` trees controlling visibility in the UI                         |
| **`default*`**    | Default selections for first-time users                                                                                 |
| **`CustomLayer`** | User-created layers stored in IndexedDB via `settings.customLayers`                                                     |

### Protocol Registration (`map.ts`)

Three custom protocols are registered inside `registerProtocols()`, called from `init()` (browser-only, before the MapLibre map is created).
Both `pmtiles` and `maplibre-contour` are **dynamically imported** to avoid SSR crashes (Node has no `Worker`).

1. **`pmtiles://`** — `pmtiles` package `Protocol.tile` handler. Enables loading PMTiles archives as tile sources.
2. **`demtile://`** (shared DEM cache) — registered by `contourDemSource.setupMaplibre()`. Caches DEM tiles for reuse between hillshade and contour layers.
3. **`contour://`** — also from `maplibre-contour`. Generates vector contour lines on-the-fly from cached DEM tiles.

### StyleManager (`style.ts`)

Manages the full lifecycle of map styles:

- **`get(styleInfo)`** — Resolves a layer definition to a `StyleSpecification`:
    - `pmtiles://` URLs → `getPmtilesStyle()` (reads PMTiles header to auto-detect vector vs raster)
    - URLs with `MAPTILER_KEY` → key substitution + fetch
    - Plain URLs → fetch as JSON
    - Objects → returned as-is
- **`getPmtilesStyle(url)`** — Dynamically imports `pmtiles`, reads metadata, generates vector (MVT) or raster fallback style
- **`merge(style, other)`** — Merges sources, layers, sprite, glyphs from one style into another
- **`buildStyle()`** — Assembles the full basemap style + terrain + anchor layers
- **`updateOverlays()`** — Adds/removes overlay sources and layers on the live map, with opacity support for raster and hillshade types

### Contour Lines & Hillshade

Both use a **shared `DemSource`** instance:

- **Created in `map.ts`** at init time (browser-only) via dynamic `import('maplibre-contour')`
- **Injected into `layers.ts`** via `setContourDemSource()` — this avoids importing `maplibre-contour` at module top-level in `layers.ts`, which would crash during SSR (Node has no `Worker`)
- **Hillshade overlay** (`overlays.mapterhornHillshade`) is a getter that calls `getContourDemSource().sharedDemProtocolUrl` lazily
- **Contour overlay** (`overlays.mapterhornContours`) is a getter that calls `getContourDemSource().contourProtocolUrl({...})` lazily
- Protocol registered in `map.ts` via `contourDemSource.setupMaplibre(maplibregl)`

This ensures DEM tiles are fetched once and shared between both layers.

> **SSR safety**: `maplibre-contour` has non-standard `exports` (no `"import"` condition) and its `DemSource` constructor uses `Worker`. Both `pmtiles` and `maplibre-contour` are dynamically imported in `map.ts` → `registerProtocols()`, which only runs in the browser via `init()` (called from `onMount` in `Map.svelte`). The overlay definitions in `layers.ts` use ES property getters to defer `DemSource` access until the map is actually rendering.

### Custom Layers (PMTiles support)

Users can add custom layers via `CustomLayers.svelte`:

- **Resource type auto-detection** from URL:
    - `.pmtiles` → `'pmtiles'` type → generates `pmtiles://` protocol URL as value
    - `.json` → `'vector'` type → uses URL directly as MapLibre style JSON
    - Otherwise → `'raster'` type → builds inline raster `StyleSpecification`
- Custom layers are stored in IndexedDB and survive page reloads
- They appear in the layer control under a "Custom" group

## Test Infrastructure

### Framework

- **Vitest** — configured in `website/vitest.config.ts`
- Reuses the SvelteKit Vite plugin for `$lib` alias resolution
- Runs in **Node environment** (no browser needed)

### Setup (`src/test-setup.ts`)

Stubs browser-only globals required by dependencies:

- **`Worker`** — needed by `maplibre-contour`'s `DemSource` constructor

### Resolve Workarounds (`vitest.config.ts`)

- **`maplibre-contour`** — has non-standard `exports` field (no `"import"` condition), so an explicit alias points to `dist/index.mjs`

### Test Files

| File                                                 | What it tests                                                                                                                                                       | Tests |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `src/lib/assets/layers.test.ts`                      | Layer data integrity: PMTiles basemaps, contour/hillshade overlays, tree consistency (every leaf in tree exists in source map), terrain sources, `contourDemSource` | 19    |
| `src/lib/components/map/layer-control/utils.test.ts` | Pure tree utility functions: `getLayers`, `isSelected`, `toggle`, `remove`, `removeAll`, `anySelectedLayer`                                                         | 13    |
| `src/lib/components/map/style.test.ts`               | `StyleManager`: `get()` routing (pmtiles/maptiler/plain/object), `getPmtilesStyle()` vector & raster paths, `merge()` (sources, layers, sprite, glyphs)             | 11    |

### Running Tests

```bash
cd website

# Single run
npm test

# Watch mode
npm run test:watch
```

### Mocking Strategy

- **`style.test.ts`** mocks Svelte stores (`$lib/logic/settings`), i18n (`$lib/i18n.svelte`), layer data (`$lib/assets/layers`), and `pmtiles` (dynamic import) via `vi.mock()`
- **`layers.test.ts`** imports the real module — only needs the `Worker` stub from setup
- **`utils.test.ts`** tests pure functions with no mocks needed

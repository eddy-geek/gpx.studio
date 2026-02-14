# Project Guidelines

## Code Style

- Formatting: Prettier with 4-space indent, single quotes, 100 char width; Svelte files use `prettier-plugin-svelte`. See [.prettierrc](../.prettierrc).
- ESLint uses `@typescript-eslint` and `plugin:svelte/recommended` with Svelte parser override. See [website/.eslintrc.cjs](../website/.eslintrc.cjs).
- TypeScript config differs by package: library emits declarations in [gpx/tsconfig.json](../gpx/tsconfig.json); SvelteKit uses strict + `moduleResolution: bundler` in [website/tsconfig.json](../website/tsconfig.json).

## Architecture

- Monorepo with two parts: `gpx/` is a TS GPX parsing/manipulation library; `website/` is a SvelteKit app. Overview in [README.md](../README.md).
- `website` depends on `gpx` via `file:../gpx` and Vite `ssr.noExternal` for SSR. See [website/package.json](../website/package.json) and [website/vite.config.ts](../website/vite.config.ts).
- Core GPX model and IO: exports from [gpx/src/index.ts](../gpx/src/index.ts), parsing/building in [gpx/src/io.ts](../gpx/src/io.ts), hierarchy in [gpx/src/gpx.ts](../gpx/src/gpx.ts).
- Docs use MDsveX `.mdx` and dynamic imports in server load. See [website/src/routes/+layout.server.ts](../website/src/routes/+layout.server.ts).

## Build and Test

- `gpx`: `npm install` then `npm run build` (tsc). Lint/format via `npm run lint|format`. See [gpx/package.json](../gpx/package.json).
- `website`: `npm install` then `npm run dev|build|preview`. Type check: `npm run check`. Lint/format via `npm run lint|format`. See [website/package.json](../website/package.json).
- Local dev requires `PUBLIC_MAPTILER_KEY` in `website/.env` to load maps. See [README.md](../README.md).

## Project Conventions

- GPX parsing/building normalizes namespaces, numeric parsing, and sets default GPX metadata/attributes. See [gpx/src/io.ts](../gpx/src/io.ts) and [gpx/src/gpx.ts](../gpx/src/gpx.ts).
- Locale routing is driven by `[[language]]` param and a fixed language map. See [website/src/routes/+layout.svelte](../website/src/routes/+layout.svelte) and [website/src/lib/languages.ts](../website/src/lib/languages.ts).
- i18n uses dynamic import of `locales/*.json` and a `Locale` helper with `$state/$derived`. See [website/src/lib/i18n.svelte.ts](../website/src/lib/i18n.svelte.ts).

## Integration Points

- Map tiles/elevation data fetched from MapTiler with `PUBLIC_MAPTILER_KEY`. See [website/src/lib/utils.ts](../website/src/lib/utils.ts).
- IndexedDB storage via Dexie for files/patches/Overpass cache. See [website/src/lib/db.ts](../website/src/lib/db.ts).

## Security

- `PUBLIC_MAPTILER_KEY` is client-exposed; treat as public and avoid relying on it for auth. See [README.md](../README.md) and [website/src/lib/utils.ts](../website/src/lib/utils.ts).
- `hooks.server.js` interpolates localized strings into `<head>`; keep translation content trusted. See [website/src/hooks.server.js](../website/src/hooks.server.js).
  gs

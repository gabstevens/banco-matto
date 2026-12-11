# AGENTS.md

Instructions and repository conventions for AI coding agents working in **Banco Matto**.

## Project Overview

Banco Matto is an Italian vocabulary learning Progressive Web App (PWA) built with React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4, Zustand, Dexie (IndexedDB), Motion, Lucide React, and `vite-plugin-pwa`.

Pushes to `main` automatically run tests, build the app, and deploy `dist/` to GitHub Pages via `.github/workflows/deploy.yml`.

## Package Manager & Commands

Use **Bun** (`bun.lock` is the canonical lockfile; CI uses `bun install --frozen-lockfile`):

- `bun run dev` — Start the Vite dev server (`0.0.0.0:5173`).
- `bun run typecheck` — Run `tsc --noEmit` (note: `tsconfig.json` includes `src` and excludes `src/**/__tests__/**`).
- `bun test` — Run the unit test suite (`src/engine/__tests__/`).
- `bun run build` — Run `tsc --noEmit && vite build` (outputs to `dist/`).
- `bun run preview` — Preview the production build (`0.0.0.0:4173`).
- `bun run release:patch` | `release:minor` | `release:major` — Bump `package.json` version (via `scripts/release.mjs`), optionally set `releaseNotes` (`--notes "..."`), and run `bun run build`.
- Asset/TTS pipeline scripts live in `scripts/` (see `assets:*` scripts in `package.json`; TTS scripts use `.venv/bin/python`).

## Repository Structure

- `src/engine/` — Core game loop, matching, shift/review scheduler, Italian language helpers, audio/TTS playback (`audio.ts`), local telemetry (`telemetry.ts`), and version helpers (`version.ts`).
- `src/store/` — Zustand state stores (`useGameStore.ts`, `useAppUpdateStore.ts`).
- `src/db/database.ts` — Local-first Dexie IndexedDB schema and persistence.
- `src/data/` — Campaign chapters/shifts, cast, comics, piazzas, upgrades, economy config, and vocabulary data (`catalog.json`, `wordDetails.json`).
- `src/components/` — UI components grouped by domain (`common/`, `customer/`, `nav/`, `overlays/`, `register/`, `sketch/`, `stall/`, `views/`).
- `src/hooks/` — Custom hooks (`useAppUpdate.ts`, `usePointerDrag.ts`, `useVisualViewport.ts`).
- `specs/` — Living design specifications (`specs/README.md`, `campaign-progression.md`, `mechanics.md`, `assets-checklist.md`, `ART_STYLE_GUIDE.md`).

## Code & PWA Conventions

- **Public asset URLs**: Wrap root-relative paths to `public/` assets with `assetUrl()` from `src/utils/assetUrl.ts` so they resolve both at `/` and under GitHub Pages `VITE_BASE_PATH` subpaths.
- **PWA versioning & updates**: `vite.config.ts` reads `version` and `releaseNotes` from `package.json`, injects `__APP_VERSION__` / `__BUILD_DATE__` / `__APP_COMMIT__`, and emits `version.json` (served `NetworkOnly` and excluded from Workbox precaching). Installed PWAs rely on `package.json`'s `version` changing to detect updates.
- **Type safety & tests**: Keep `tsc --noEmit` clean and add/update `bun test` unit tests under `src/engine/__tests__/` for engine, campaign, telemetry, or version changes.

## Finishing a Change (Required)

Whenever you finish making a change to this repository:

1. **Verify**: Run `bun test` and `bun run build` (`tsc --noEmit && vite build`) and confirm both pass.
2. **Bump the version**: Bump the semantic version in `package.json` before committing so deployed PWA clients detect the new build. Prefer the release helper:
   ```bash
   bun scripts/release.mjs patch --notes "Short summary of the change"
   ```
   (Use `minor` or `major` when appropriate; `release.mjs` updates `package.json` and runs `bun run build` unless `--no-build` is passed.)
3. **Commit and push to `main`**: Stage your changes (including the bumped `package.json`), commit with a concise message (e.g., `Fix: ... (vX.Y.Z)` or `Feat: ... (vX.Y.Z)`), and push to `origin main` (`git push origin main`). Pushing to `main` triggers the GitHub Pages deployment workflow.

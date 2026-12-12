# SEMA Production Integration Manifest (`ui-redesign` → Production Site)

This repository branch (`ui-redesign`) holds the complete **Saints' Travels (`众生行记`)** UI system, interactive character Live2D engine, themes, backdrops, and character sprites ready for Codex to integrate into the production site.

## 1. Complete UI & Core Pages (Ready for Production Merge)
- **Lobby & Theme/Character Atelier**: `index.html`, `sema-lobby.css`, `sema-lobby.js`, `sema-data.js`
- **Event Hub (5-Course Orbital Overview)**: `event.html`, `sema-event.css`, `sema-event.js`
- **Course Chapter Maps**: `map-6145.html`, `map-6111.html`, `map-6101.html`, `map-5110.html`, `map-6123.html`, `sema-map.css`, `sema-map.js`
- **Study Modules & Calendar/Archive**: `today.html`, `plan.html`, `recall.html`, `archive.html`, `records.html`, `sema-atlas.css`, `sema-atlas.js`
- **Academic Workbench & Cheatsheets**: `academic-workbench.html`, `cheatsheet-6101.html`, `cheatsheet-6111.html`
- **Interactive Stage III Live2D + Video Hook + 650 Voice Lines**: `sema-live2d.js?v=22`, `sema-stage3-lines.js?v=1`

## 2. Current Themes, Backdrops & Character Sprites (Must All Appear on Production Site)
All theme/backdrop/character assets live under `sema-atlas/` and are configured in `ATELIER_CONFIG` inside `sema-data.js`:
- **Site Theme**: `saints-travels` (`众生行记`) — mist-white/cobalt editorial base `sema-atlas/home-flat-bg.jpg`
- **Character 1 — 棘刺 (Thorns)**:
  - `formal` (`I 溯海长袍`): `sema-atlas/home-scholar-e2.png?v=9` + backdrop `sema-atlas/home-vignette-stage1.png?v=2` + silhouette `sema-atlas/home-sil-e2.png?v=4`
  - `strap` (`II 碎影潮服`): `sema-atlas/home-scholar-ark.png?v=6` + backdrop `sema-atlas/home-vignette-stage2.png?v=2` + silhouette `sema-atlas/home-sil-ark.png?v=3`
  - `indigo` (`III 栖渊圣咏`):
    - Static composite: `sema-atlas/home-scholar-stage3.png?v=8`
    - Live2D layers: `sema-atlas/home-stage3-body.png?v=5`, `sema-atlas/home-stage3-ribbon-l.png?v=3`, `sema-atlas/home-stage3-ribbon-r.png?v=2`
    - Backdrop & silhouette: `sema-atlas/home-vignette-stage3.png?v=1`, `sema-atlas/home-sil-stage3.png?v=5`
    - 3-View Turnaround Sheet (`三视图`): `sema-atlas/thorns-stage3-3view.jpg`
    - Waist-String Tease Video drop-in slot (already wired in `sema-live2d.js?v=22`): `sema-atlas/stage3-waist-tease.webm` (preferred alpha) or `sema-atlas/stage3-waist-tease.mp4` (see `docs/CODEX_VIDEO_HANDOFF.md`)
- **Character 2 — 越前龙马 (Ryoma Echizen, In-Progress Asset Drop)**:
  - `ryoma-stage1.png` (`I 青学正选` transparent `960×1360` cutout) is already committed in `sema-atlas/ryoma-stage1.png`.
  - Remaining Ryoma outfits (`II 龙樱晴日`, `III 英伦学院`) & 3 backdrops (`ryoma-bg-1/2/3.jpg`) will be added directly into `sema-atlas/` and registered in `ATELIER_CONFIG` in future updates for incremental Codex sync.

## 3. Ongoing Sync Workflow (Theme / Backdrop / Sprite Updates)
To keep future theme, backdrop, and character updates effortless to re-merge into production:
1. Keep all theme/character/backdrop registries centralized in `sema-data.js` (`ATELIER_CONFIG`) and `sema-atlas/`.
2. When Antigravity pushes new themes, backdrops, or character sprites to `ui-redesign`, Codex only needs to pull `sema-atlas/*` + the registry delta in `sema-data.js` / `sema-lobby.js` / `sema-event.js` / `sema-atlas.js` without re-touching production backend/routing code.

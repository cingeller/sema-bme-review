# Codex Video Handoff — Stage III Thorns Waist-String Tease Video

## 1. Goal
Generate a short, seamless, high-quality 2D anime interactive video clip for Thorns (`棘刺`) Stage III (`III 栖渊圣咏`) that plays directly in-place on `index.html` and `event.html` whenever the user clicks the **waist pearl-and-blue-silk string (`细绳`)** hotspot.

## 2. Action & Expression Script (Strictly Clothed, Non-Explicit)
- **Duration**: `2.6s – 3.5s` (`24` or `30` fps)
- **Resolution & Framing**: `960 × 1360` portrait (must match `CANVAS_W × CANVAS_H` in `sema-live2d.js` so the character stays pixel-aligned with the Live2D canvas!)
- **Beat Sheet**:
  1. **`0.0s – 0.35s` (Match Idle Frame)**: Start from the exact standing pose & framing of `sema-atlas/home-stage3-body.png` (and `sema-atlas/home-scholar-stage3.png`).
  2. **`0.35s – 1.80s` (Lift Waist String + Arrogant Teasing Smirk)**: Thorns smoothly shifts his hand down to hook a finger onto the decorative **pearl-and-sapphire waist string (`细绳`)**, gently lifting/tugging it slightly to show it off while leaning his head slightly with an **arrogant, confident, provocative teasing smirk (`嚣张的笑容、挑衅的意图`)** and half-lidded amber gaze. **Strictly clothed** throughout — the sapphire-blue silk wrap remains fully intact and opaque.
  3. **`1.80s – 2.60s` (Release & Return to Idle)**: He casually lets the waist string drop back into place, smooths his expression back to composed cool confidence, and returns smoothly to the exact initial idle pose so the player seamlessly hands control back to Live2D on `ended`.

## 3. Reference Assets Already Committed in This Repo (`ui-redesign`)
| Asset | Path | Notes |
| --- | --- | --- |
| **3-View Turnaround Sheet (`三视图`)** | `sema-atlas/thorns-stage3-3view.jpg` | Front / Side / Back aligned character sheet — primary reference for consistent anatomy, hair, gold cross, pearl waist chains, blue silk wrap & draped white robes |
| **Stage III Live2D Base Body** | `sema-atlas/home-stage3-body.png` | `960 × 1360` transparent PNG (exact pose, scale, and feet baseline `y ≈ 1315`) |
| **Stage III Full Composite** | `sema-atlas/home-scholar-stage3.png` | `960 × 1360` transparent PNG including left/right floating silk ribbons |
| **Left / Right Silk Ribbons** | `sema-atlas/home-stage3-ribbon-l.png`, `sema-atlas/home-stage3-ribbon-r.png` | Separate silk ribbon layers |
| **Stage III Sanctuary Vignette BG** | `sema-atlas/home-vignette-stage3.png` | Stage III sanctuary background behind Thorns |
| **Lobby Editorial Flat BG** | `sema-atlas/home-flat-bg.jpg` | `众生行记` mist-white / cobalt-blue paper base |

## 4. Drop-In Output Contract (Already Wired in `sema-live2d.js?v=22`)
Place the rendered video at either (or both) of these paths — **zero frontend code changes required**:
1. **Preferred (transparent alpha VP9 WebM)**: `sema-atlas/stage3-waist-tease.webm`
2. **Standard H.264 MP4 fallback**: `sema-atlas/stage3-waist-tease.mp4`

### Wired Hotspot & Behavior in `sema-live2d.js?v=22`
- **Trigger Hotspot** (normalized to `#char-talk-btn` / Stage III canvas): `rx ∈ [0.41, 0.65]`, `ry ∈ [0.46, 0.63]` (directly over the pearl-and-blue-silk waist string).
- When clicked on `index.html` or `event.html`, `sema-live2d.js` automatically fades in `<video class="sema-live2d-video">`, plays the clip once (`playsinline`, `muted`), suppresses the slime overlay during playback, and smoothly fades back to the live interactive Canvas on `ended`.
- If the video file is not present yet, it gracefully falls back to the normal `waist` Live2D reaction with zero console errors.

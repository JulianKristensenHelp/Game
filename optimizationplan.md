# Optimization plan

Written 2026-12-02 against v7.7 (commit `178ffa1`). Target: a locked-down office PC with no GPU acceleration,
running the game in a browser at 1080p.

**Status: implemented in v7.8 (2026-12-02), items A, 1–7, B and C.** The estimates in the tables below are the
original ones, kept for comparison. The measured figures are in "Measured results"; where an item was built
differently from its description, "What was built differently" says how and why.

## Measured results

Measured in headless Chrome with `--disable-gpu` at 1920 × 1080, frame-rate limit off, `?debug&utenGPU`, the stress
test with a fixed run seed, quality pinned to full, 12 seconds per scenario, two rounds each, old and new code
interleaved. This is the development machine, not an office PC: read the ratios, not the absolute numbers. It has
not been measured on target hardware.

| Scenario | Before | After | Saved per frame |
|---|---|---|---|
| `kombo1` (cable, pulse, toner, keys) | 138 FPS (7.2 ms) | 157 FPS (6.4 ms) | 0.9 ms |
| `kombo2` (beam, mice, Ctrl+Alt+Del, remote) | 139 FPS (7.2 ms) | 196 FPS (5.1 ms) | 2.1 ms |
| `main` (The Matrix and Anonymous) | 143 FPS (7.0 ms) | 175 FPS (5.7 ms) | 1.3 ms |

- **Items 1 and 2 alone saved 0.4–0.6 ms**, against an estimate of 2.5–5.5 ms. The headless software compositor
  blends an unchanged transparent layer more cheaply than assumed. A real office PC may differ; measure there.
- **Items 3–7 saved the rest (0.5–1.5 ms)**, more than estimated. JavaScript time is only about a third of the
  frame; the canvas calls are rasterised after the script returns, so fewer calls save more than "tegning ms" shows.
- Run-to-run noise is about ±5 %, and a scenario without a fixed seed varies by more than these savings. Always
  compare with `&seed=…` and interleave old and new.
- A micro-benchmark of the candidate techniques (microseconds per frame, same setup):

  | What | Before | After |
  |---|---|---|
  | 400 lawyers, shadow + figure → figure with baked shadow | 1230 | 600 |
  | Outlined text, 17 glyphs → cached label | 195 | 2 |
  | Code rain, 240 glyphs → 40 strips | 470 | 150 |
  | Cable, 471 small rectangles → two path fills | 210 | 100 |
  | Two beams, 400 rectangles → four rotated strips | 105 | 90 |

- Functional checks in the same browser: start screen 30 draws a second, game 60, last quality step 30, pause 0;
  quality stays at full on a 60 Hz frame clock (smoothed 16.7 ms); overlay, joystick and clock canvases appear and
  hide; no console errors. `npm run simulate` is green including the determinism and "annet utseende" checks.

## What was built differently

- **Item 1.** The boss/capture clock got its own small canvas instead of living in the top strip, so the strip stays
  low. The touch joystick also got its own small canvas, so a finger on the screen does not keep the window-sized
  overlay alive.
- **Item 3, beam.** Rotated strips measured no faster than the rectangles (see the table), so the outline and the
  empty bar are each one path fill, and the striped filled part is still drawn square by square (its stripes come
  from the order the two colours overlap in). The label is cached.
- **Item 3, cable and the other dotted lines.** One path and one fill per colour. A sprite cache would need one
  sprite per radius, angle and sweep step.
- **Item 4.** Lawyers on their way out and Frida's friends in a pose still get a separate shadow, so nothing looks
  different. The happy frame has no shadow, as before.
- **Item 5.** The budget is in pixels (`CONFIG.quality.ringCachePixels`). Trimming keeps rings used recently and
  drops the oldest others one at a time.
- **Item 7.** The strips reproduce the old glyph sequence exactly, so the rain looks the same.
- **Item C.** Time-based (draw when 1/30 s has passed), not "every second frame": on a machine where a frame already
  takes two screen refreshes, skipping every second frame would give 20 FPS. Leaving the step takes 30 s of good
  frames (`upAfterHalfRate`) so a borderline machine does not flip back and forth.

## Not done

- Measuring on a real office PC, or in a windowed browser started with `--disable-gpu`.
- `drawCable` still reads the base arc width (`CONFIG.weapons.hdmi.base.arc`), not the upgraded one. This is an old
  cosmetic mismatch, left alone because it is not a performance matter.

## Where the time goes

- **Game logic is negligible.** `npm run simulate` runs a 14:24 shift (about 52,000 ticks) in 0.43 s, which is
  about 0.01 ms per tick. Even on a CPU ten times slower that is under 1 % of a frame. Optimising spawning,
  collisions or weapons buys no frame rate.
- **Drawing and compositing are the whole cost.** Without a GPU the browser blends every page layer on the CPU
  each frame, on top of the canvas draw calls.

Total estimated saving for items 1–7: roughly 4–8 ms per frame in a busy late-game scene.

## Recommended order

1. Fix the auto-quality threshold (item A), so measurements are not taken at forced low quality.
2. Items 1 and 2, then measure.
3. Items 3, 4 and 5, then measure.
4. Items 6 and 7, then B and C.

## Optimisations that raise the frame rate

The FPS column assumes a machine currently at 40 FPS (25 ms per frame).

| # | Change | Saves per frame | FPS at a 40 baseline | Confidence |
|---|---|---|---|---|
| 1 | Split the HUD into small canvases | 2–4 ms | +3 to +8 | Medium |
| 2 | Make the game canvas and map opaque | 0.5–1.5 ms | +1 to +2 | Medium |
| 3 | Pre-render the per-pixel effects | 0.3–1.0 ms in those builds | +0.5 to +1.5 | High |
| 4 | Bake shadows into the lawyer sheets | 0.3–0.8 ms at 200 lawyers | +0.5 to +1 | High |
| 5 | Fix the ring sprite cache | 0.2–0.5 ms, plus removes hitches | +0.5, smoother | High |
| 6 | Cache in-world text as sprites | 0.1–0.3 ms | under +0.5 | High |
| 7 | Pre-render code-rain columns | 0.2–0.4 ms during rain only | +0.5 during rain | High |

### 1. Split the HUD into small canvases

- **Problem.** The HUD is one window-sized canvas at device resolution (`Hud.fit`, `js/hud.js:80`; CSS `#hud`
  with `inset: 0`). It is mostly transparent, so a software compositor blends about 2 million pixels over the
  game every frame, even when the HUD has not changed. The minimap refresh (10 times a second) also marks the
  whole HUD dirty, which clears and redraws the full canvas (`Hud.update` / `Hud.draw`).
- **Change.** Use separate small canvases positioned over the play area: the top strip (experience bar, energy,
  time, score, multiplier, boss or capture clock), the minimap, and the icon row. Banner, boss intro, «DU HAR
  FÅTT SPARKEN!» and the touch joystick can share one overlay canvas that is hidden when none of them is active.
  Each canvas redraws only when its own values change.
- **Keep.** Same pixel font, same sizes and positions, `hud.marginLogical` and `hud.minimapRect` (film mode
  reads it).

### 2. Make the game canvas and the map opaque

- **Problem.** `ctx2d` (`js/pixel.js:157`) creates contexts with an alpha channel. The browser therefore blends
  the game canvas against the page background, and the full-screen map blit (`Renderer.draw`,
  `js/renderer.js:232`) is a blend rather than a copy.
- **Change.** Create the game canvas context and the pre-rendered map canvas (`Renderer.makeMap`) with
  `{ alpha: false }`. Leave sprite canvases as they are; they need transparency.
- **Watch.** The `?utenGPU` hook in `js/main.js:30` wraps `getContext` and must keep passing the option through.

### 3. Pre-render the per-pixel effects

- **Problem.** Several effects are drawn as hundreds of 1–3 pixel `fillRect` calls every frame:
  - HDMI cable arc, `drawCable` (`js/renderer.js:619`): about 6 calls per pixel of radius for a full circle.
  - Update beam, `drawBeam` (`js/renderer.js:643`): three passes along the length; the combination draws two
    beams and is always on, about 400 calls per frame.
  - Capture progress ring in `drawCapture`, the fishing line for the `hook` shot, the headset charge ring in
    `drawPlayer`, the sprint and hook warning lines in `drawBoss`, the floor band in `drawWall`.
- **Change.** Cache arcs and rings as sprites keyed by quantised radius and progress step, or build one path and
  fill once per colour. For the beam, pre-render the bar for a set of quantised angles, or draw it once into a
  small strip and blit with a rotation transform.

### 4. Bake shadows into the lawyer sheets

- **Problem.** Each lawyer is two draw calls: shadow, then figure (`js/renderer.js:350`). The shadow sits at a
  fixed offset from the figure, so the result is identical if it is part of the sheet. `Figures.sheet`
  (`js/figures.js:931`) also builds a string key (`type + variant`) per lawyer per frame, and is called again in
  `drawBars`, `drawBubbles` and `drawBossClocks`.
- **Change.** Draw the shadow into the walk and blink frames when the sheet is built. Look the sheet up once per
  lawyer (for example a per-type array indexed by variant, or a render-side cache keyed by `uid`) rather than by
  string.
- **Watch.** Leaving lawyers are drawn at 60 % alpha, so their shadow would fade with them. The happy frame has
  no shadow today; keep it that way or accept the small change.

### 5. Fix the ring sprite cache

- **Problem.** `ring()` (`js/sprites.js:1093`) builds a template-string key on every call and creates a new
  canvas for every distinct radius, computing `Math.hypot` and `atan2` per pixel. At 800 entries the whole cache
  is cleared, which causes multi-millisecond hitches while it refills and can hold tens of MB of canvases.
- **Change.** Quantise animated radii to 2 px steps, use a numeric or nested-map key, and evict the oldest entry
  instead of clearing everything. Consider a size budget in pixels rather than an entry count.

### 6. Cache in-world text as sprites

- **Problem.** `BitmapFont.draw` with an outline is six passes of one `drawImage` per glyph
  (`js/pixelfont.js:232`). It runs every frame for the boss countdown (`drawBossClocks`), «Oppdaterer… 47 %»
  (`drawBeam`, which also builds a new string each frame), «PAPIRSTOPP!», «Vi ringer deg tilbake …» and
  «Sakte …».
- **Change.** Route these through `labelCanvas`-style caches. The beam text has only 100 variants; the boss clock
  changes once a second.

### 7. Pre-render code-rain columns

- **Problem.** `drawCodeRain` (`js/renderer.js:862`) does up to 240 glyph draws per frame, each with its own
  `globalAlpha`.
- **Change.** Pre-render a handful of six-glyph column strips with the fade baked in and draw one strip per
  column (about 40 draws). Keep the reduced-flashing behaviour and the per-quality column counts.

## Changes that do not raise FPS but matter on a weak PC

### A. Auto-quality threshold bug (do this first)

- **Problem.** `CONFIG.quality.limitMs` is 16.5 (`js/config.js:1153`) and `measurePerf` compares the raw frame
  time against it (`js/main.js:786`). A 60 Hz screen delivers a frame every 16.7 ms, so every frame counts as
  slow, quality drops to low after about three seconds and never recovers. Low quality hides hit numbers,
  speech bubbles and the ordinary frustration bars. An earlier fix for this was never committed and has been
  overwritten.
- **Change.** Judge a smoothed frame time against about 21 ms (clear of both 60 Hz and 50 Hz screens), with the
  smoothing weight as a commented field in `CONFIG.quality`. Update the quality paragraph in `DOKUMENTASJON.md`
  and add an `ENDRINGSLOGG.md` entry.

### B. Stop redrawing when nothing changes

- **Problem.** `frame()` calls `renderer.draw` and `hud.update` every frame in every mode (`js/main.js:751`).
  During pause, level-up, package and settings the world is static but is still redrawn and recomposited
  60 times a second under a translucent full-screen overlay.
- **Change.** Draw once when entering a paused mode and skip until the mode changes or the window resizes. The
  start screen's slow camera pan can run at a lower rate.

### C. Stable 30 FPS as the last quality step

- **Problem.** A machine that cannot hold 60 gives an uneven 35–45 FPS.
- **Change.** The logic already runs on a fixed 60-tick step, so add a quality step that draws every second
  frame. It gives an even 30 and halves the drawing cost. This is visual only and must not touch the tick loop,
  so determinism is unaffected.

## How to verify

- The stress test's "tegning ms" only times JavaScript. It will show items 3–7 but not items 1 and 2.
- `?debug&utenGPU` forces CPU-backed canvases but keeps the GPU compositor on a development machine. To see
  items 1 and 2, start Chrome or Edge with `--disable-gpu` and judge on the FPS figure in the debug overlay.
- Run `npm run simulate` after each step. All of this is rendering-only, so the determinism checks must stay
  green and the "annet utseende" run must match exactly.
- Check each visual change with reduced flashing on and off, and at all three quality levels.

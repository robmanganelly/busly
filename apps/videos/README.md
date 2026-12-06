# Busly videos

Remotion project, part of repo pnpm workspace (`apps/*`). No `build` script → not in build/release pipeline.

## Videos

- `BuslyOverview`: 30 s sketch-style overview. 1080×1080 (1:1, for X), 30 fps, H.264, yuv420p, faststart.

## Use

From repo root:

```bash
pnpm install
pnpm studio:video   # live preview, scrub timeline
pnpm render:video   # → apps/videos/out/busly-overview.mp4 + busly-overview-poster.jpg (frame 885)
```

Or inside `apps/videos`: `pnpm studio`, `pnpm render`, `pnpm poster`.

`out/` gitignored.

## Music

Drop licensed instrumental track at `public/music.mp3` → picked up automatically, fade in 0–0.5 s, fade out 28–30 s. No file → silent video. Keep license info next to it (`public/MUSIC.txt`).

## Spec

`storyboard.md` = source spec (written for 16:9). Square version differs:

- 1080×1080, positions re-laid for square.
- Subtitle + 2 captions split on 2 lines (too wide for square).
- Scene 4: Tab 2 stacked **below** Tab 1 (not beside); dashed bus link runs down right side.
- Failed links in scene 2: dashed curves under boxes, no arrowhead.
- Font sizes tuned for square (labels 46, feature list 56, title 200).

Code: `src/BuslyOverview.tsx` (scenes, timings in seconds), `src/lib/anim.tsx` (DRAW-ON, WRITE-ON, ERASE, envelope move), `src/lib/shapes.ts` (rough.js hand-drawn paths).

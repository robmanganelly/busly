# Task: 30-second hand-sketched overview video for Busly

Make a 30-second animated video in a "hand drawn on paper" style. It gives a quick overview of Busly, an open-source JavaScript library. There is no voiceover and no narration: the only sound is background music. The video will be embedded on the Busly documentation website, where it may autoplay muted. It must therefore be completely understandable with the sound off.

Follow this document exactly. It specifies every element, its position, its timing and how it appears and disappears. Do not add, remove, reorder or reword anything. If something is technically impossible, stop and report it; don't substitute something else silently.

## 1. What Busly is (context only; do not put this text on screen)

Busly is an event bus for micro-frontends. A micro-frontend setup puts several separate web apps together on one page, often written in different frameworks (plain JavaScript, Angular, React). These apps normally can't talk to each other. Busly gives them one shared channel. One app sends an event (a small message) and every other app listening for it receives it, whatever its framework. It also works across browser tabs of the same website, using the browser's built-in BroadcastChannel.

The story of the video: **problem** (apps in different frameworks can't talk), then **solution** (Busly connects them through one shared bus), then **bonus** (it works across tabs too), then **key features**, then the **end card** with the website.

## 2. Technical output specification

| Property | Value |
|---|---|
| Duration | Exactly 30.0 seconds (900 frames) |
| Resolution | 1920 × 1080 (16:9) |
| Frame rate | 30 fps, constant |
| Video codec | H.264 (High profile), yuv420p |
| Audio | AAC, 48 kHz, stereo, 192 kbps |
| Container | .mp4 with the moov atom at the front (`-movflags +faststart`) |
| Target file size | 8 MB or less |

Deliverables:
1. `busly-overview.mp4`, the video.
2. `busly-overview-poster.jpg`, 1920 × 1080: an exact still of frame 885 (29.5 s), which shows the end card.
3. `MUSIC.txt`: the track title, artist, source URL, license name, and the exact attribution text if the license requires one.
4. The source project (for example, Remotion, After Effects or Motion Canvas files), so the video can be edited later.

## 3. Visual style (applies to every frame)

- **Background:** off-white paper, `#FAF7F0`, with a very subtle static paper grain. The grain must not flicker or animate. The background fills the whole frame for the whole video. No other background ever appears.
- **Ink:** `#222222`. Used for all lines and text unless this document names another color.
- **Accent blue:** `#2563EB`. Used **only** for the bus line, the "Busly" label on the bus, the envelope icon, the checkmarks and the underline under the title.
- **Red:** `#DC2626`. Used **only** for the two ✕ marks in Scene 2.
- **No other colors.** No fills, gradients, shadows or glows. Everything is an outline drawing.
- **Lines:** 6 px stroke at 1080p, with round caps and round joins. Lines are slightly imperfect, like a confident hand-drawn marker line (a very slight wobble, not ruler-straight). Once a line is drawn it stays perfectly still: no "boiling", jitter or re-drawing.
- **Font:** Caveat Bold (Google Fonts, SIL Open Font License) for all text, without exception.
- **Text sizes** (cap height at 1080p): title 180 px; subtitle 56 px; captions 60 px; box labels 48 px; tab labels 40 px; feature list 64 px; URL 64 px.
- **Captions:** a single line, horizontally centered, with the baseline at y = 88% of frame height.
- **Safe area:** all content stays inside the central 90% of the frame (5% margin on every side).
- **No hand and no pen are ever visible.** Lines draw themselves as if an invisible pen were drawing them.
- **Never** use framework logos or trademarks (no Angular shield, no React atom, no JavaScript yellow square). Framework names appear only as handwritten words.
- **Never** show code, photos, 3D, emoji, people or any text not listed in this document.

## 4. Transition and animation glossary

These are the only animation types allowed. Each storyboard step uses one of these names.

- **DRAW-ON:** a shape is revealed along its own path from start to end, at constant speed, like ink following a pen tip (stroke-dashoffset style). Rectangles start at the top-left corner and go clockwise. A straight line goes in the direction given in the step. The shape appears nowhere ahead of the "pen tip".
- **WRITE-ON:** text is revealed letter by letter in reading order, as if handwritten, with each letter revealed by its strokes or by a left-to-right soft mask. All letters take equal time and the whole string fits the duration given. Letters must never pop in whole, typewriter style.
- **ERASE:** the named elements disappear behind a soft-edged mask that sweeps left to right across them, over 0.4 s, ease-in. Elements not named stay untouched. No eraser is shown.
- **ERASE-ALL:** ERASE applied to everything on the page at once, over 0.4 s. Only blank paper is left afterwards.
- **CAMERA MOVE:** the whole drawing scales and translates together, with cubic ease-in-out. No rotation, no shake, no motion blur.
- **MOVE:** the envelope icon travels along a stated path at constant speed, with a short ease-in at the start and ease-out at the end. It stays upright and doesn't rotate.
- **FADE-OUT:** opacity goes from 100% to 0% over the stated duration. It is used **only** for the envelopes when they arrive.
- **HOLD:** nothing moves.

Forbidden between scenes or anywhere else: cross-dissolves, slides, pushes, page turns, zoom transitions (other than the single CAMERA MOVE in Scene 4), fades to black or white, flashes.

## 5. Storyboard

All times are in seconds from the start of the video. Positions are percentages of frame width (x, left = 0%) and frame height (y, top = 0%). Each step starts exactly when the previous one ends, unless it says "at the same time".

### Scene 1: Title (0.0 to 4.0)

| Time | Action |
|---|---|
| 0.0–0.5 | HOLD on blank paper. Music fades in. |
| 0.5–1.7 | WRITE-ON "Busly" (title size, ink), centered at x = 50%, y = 42%. |
| 1.7–2.1 | DRAW-ON a single curved underline swoosh in accent blue, left to right, just under "Busly", as wide as the word. |
| 2.1–3.1 | WRITE-ON "An event bus for real-world micro-frontends" (subtitle size, ink), centered at x = 50%, y = 60%. |
| 3.1–3.6 | HOLD. |
| 3.6–4.0 | ERASE-ALL. |

### Scene 2: The problem (4.0 to 9.5)

Layout:
- **Browser frame:** a large rounded rectangle from x = 10% to 90% and y = 12% to 72%. It has a thin top bar: a horizontal line 6% of frame height below the top edge, with three small circles (window buttons) at its left end.
- **Three app boxes** inside the browser frame: equal rounded rectangles, each 20% wide and 22% tall, spanning y = 26% to 48%. Their centers are at x = 26.7%, 50% and 73.3%.

| Time | Action |
|---|---|
| 4.0–4.8 | DRAW-ON the browser frame (outline first, then the top bar line, then the three circles). |
| 4.8–5.3 | DRAW-ON the left box (0.3 s), then WRITE-ON "JavaScript" (label size) centered inside it (0.2 s). |
| 5.3–5.8 | The same for the middle box with "Angular". |
| 5.8–6.3 | The same for the right box with "React". |
| 6.3–6.6 | DRAW-ON a dashed ink arrow from the right edge of the JavaScript box toward the Angular box, left to right. It **stops halfway across the gap** and never reaches the Angular box. |
| 6.6–6.85 | DRAW-ON a red ✕ (two strokes) at the tip of that arrow. |
| 6.85–7.15 | DRAW-ON a dashed arrow from the Angular box toward the React box, which also stops halfway across the gap. |
| 7.15–7.4 | DRAW-ON a red ✕ at the tip of that arrow. |
| 7.4–8.0 | WRITE-ON the caption "Different frameworks can't talk to each other". |
| 8.0–9.1 | HOLD. |
| 9.1–9.5 | ERASE the two dashed arrows, the two ✕ marks and the caption only. The browser frame, the three boxes and their labels stay. |

### Scene 3: The solution (9.5 to 16.0)

Layout:
- **Bus line:** a thick horizontal accent-blue line (10 px stroke, the only exception to the 6 px rule) at y = 60%. It runs from the left edge of the JavaScript box (x = 16.7%) to the right edge of the React box (x = 83.3%).
- **Connectors:** three vertical accent-blue lines (6 px), one from the bottom-center of each box (y = 48%) straight down to the bus line.
- **Envelope icon:** a small accent-blue outline envelope (a rectangle with a V flap), about 4% of frame width.

| Time | Action |
|---|---|
| 9.5–10.3 | DRAW-ON the bus line, left to right. |
| 10.3–10.7 | WRITE-ON "Busly" (label size, accent blue), centered just below the bus line at x = 50%, y = 65%. |
| 10.7–11.2 | DRAW-ON all three connectors at the same time, top to bottom. |
| 11.2–11.5 | DRAW-ON the envelope, sitting on the left connector just below the JavaScript box. |
| 11.5–12.7 | MOVE the envelope down the left connector to the bus, then right along the bus. When it reaches the middle connector it **splits into two identical envelopes**: one goes up the middle connector into the Angular box, and the other continues right along the bus and up the right connector into the React box. Both arrive at the bottom edge of their boxes at exactly 12.7. |
| 12.7–13.0 | At the same time: FADE-OUT both envelopes (0.2 s), and DRAW-ON a small accent-blue checkmark at the top-right corner inside the Angular box and inside the React box (0.3 s). |
| 13.0–13.6 | WRITE-ON the caption "One shared event bus. Any framework." |
| 13.6–15.6 | HOLD. |
| 15.6–16.0 | ERASE the caption and the two checkmarks only. Everything else stays. |

### Scene 4: Across tabs (16.0 to 23.0)

The whole existing drawing (browser frame, boxes, labels, bus, "Busly" label, connectors) becomes "Tab 1", and a second browser window, "Tab 2", appears beside it.

| Time | Action |
|---|---|
| 16.0–17.0 | CAMERA MOVE: the existing drawing scales to 55% and moves so that the browser frame spans x = 4% to 48% and is centered vertically at y = 45%. Its labels shrink with it; that is expected. |
| 17.0–17.8 | DRAW-ON a second browser frame, identical in style and the same size as the scaled first one, spanning x = 52% to 96% at the same vertical position. Draw the outline, then the top bar, then the three circles. |
| 17.8–18.2 | At the same time: WRITE-ON "Tab 1" in the top bar of the left frame, and "Tab 2" in the top bar of the right frame (tab label size, ink, unscaled). |
| 18.2–18.7 | In the right frame, DRAW-ON one app box (same scaled size as the boxes in Tab 1, centered horizontally in the right frame, at the same height as Tab 1's boxes). Then WRITE-ON "Angular" inside it, at the same scaled label size. |
| 18.7–19.3 | DRAW-ON, left to right, an extension of the blue bus line: from the right end of Tab 1's bus, as a **dashed** blue line across the gap between the two frames, then solid inside Tab 2 to below the new box's center. Then DRAW-ON a solid blue vertical connector up from the bus to the bottom-center of the new box. |
| 19.3–20.3 | DRAW-ON a new envelope below Tab 1's JavaScript box (0.1 s, at the start of this range). Then MOVE it down the connector, right along the bus, across the dashed gap, along Tab 2's bus, and up into the Tab 2 box. It does **not** split this time. |
| 20.3–20.6 | At the same time: FADE-OUT the envelope (0.2 s), and DRAW-ON an accent-blue checkmark at the top-right corner inside the Tab 2 box (0.3 s). |
| 20.6–21.2 | WRITE-ON the caption "Across browser tabs, too." |
| 21.2–22.6 | HOLD. |
| 22.6–23.0 | ERASE-ALL. |

### Scene 5: Key features (23.0 to 27.0)

Three lines, left-aligned with each other. The block is centered horizontally as a whole, and the lines sit at y = 34%, 50% and 66%. Each line is a hand-drawn square checkbox (ink) followed by text (feature-list size, ink).

| Time | Action |
|---|---|
| 23.0–23.8 | Line 1: DRAW-ON the checkbox (0.2 s), DRAW-ON an accent-blue checkmark inside it (0.2 s), WRITE-ON "Type-safe events" (0.4 s). |
| 23.8–24.6 | Line 2, the same steps, with "Small, no extra dependencies". |
| 24.6–25.4 | Line 3, the same steps, with "JavaScript, Angular, React and more". |
| 25.4–26.6 | HOLD. |
| 26.6–27.0 | ERASE-ALL. |

### Scene 6: End card (27.0 to 30.0)

| Time | Action |
|---|---|
| 27.0–27.8 | WRITE-ON "Busly" (title size, ink), at exactly the same position and size as in Scene 1 (x = 50%, y = 42%). |
| 27.8–28.1 | DRAW-ON the same accent-blue underline swoosh as in Scene 1. |
| 28.1–28.7 | WRITE-ON "busly.obsidiancodes.com" (URL size, ink), centered at x = 50%, y = 60%. Write it all in lowercase. |
| 28.7–30.0 | HOLD. The final frame shows the complete end card: no fade to black, no erase. |

## 6. Exact on-screen text

This is the complete list. No other text may appear, and spelling, capitalization and punctuation must match exactly:

1. `Busly`
2. `An event bus for real-world micro-frontends`
3. `JavaScript`
4. `Angular`
5. `React`
6. `Different frameworks can't talk to each other`
7. `One shared event bus. Any framework.`
8. `Tab 1`
9. `Tab 2`
10. `Across browser tabs, too.`
11. `Type-safe events`
12. `Small, no extra dependencies`
13. `JavaScript, Angular, React and more`
14. `busly.obsidiancodes.com`

## 7. Music

- **Instrumental only:** no vocals, no voiceover and no sound effects (no pencil-scratching or whoosh sounds).
- **Mood:** light, friendly, upbeat and curious. Think acoustic guitar or ukulele with soft percussion, or gentle lo-fi. Around 100–120 BPM.
- **License:** the track must be licensed for commercial use on a public website. Prefer a license that needs no attribution. Never use a track you can't document in `MUSIC.txt`.
- **Fades:** fade in from silence over 0.0–0.5 s, and fade out to silence over 28.0–30.0 s.
- **Loudness:** −16 LUFS integrated, true peak at −1 dBTP or lower.
- **Beat sync (nice to have):** it's welcome if scene boundaries (4.0, 9.5, 16.0, 23.0, 27.0) land on beats, but **never** change any timing in this document to achieve it.

## 8. Acceptance checklist (verify every item before delivering)

- [ ] The video is exactly 900 frames, 1920 × 1080, 30 fps, H.264 + AAC, faststart, 8 MB or less.
- [ ] Every step happens at the listed times, within ±2 frames.
- [ ] Only the four colors in section 3 appear (paper, ink, accent blue, red), each used only where allowed.
- [ ] All text uses Caveat Bold and matches section 6 character for character.
- [ ] No hand, pen, logo, code, emoji, photo or extra text appears anywhere.
- [ ] No transition outside the section 4 glossary is used.
- [ ] Lines stay perfectly still after they are drawn (no jitter or boiling).
- [ ] The video tells the full story with the sound muted.
- [ ] The poster JPG is frame 885 and shows the complete end card.
- [ ] `MUSIC.txt` documents the track and its license.

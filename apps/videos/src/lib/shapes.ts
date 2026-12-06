import rough from "roughjs";

const gen = rough.generator();
const cache = new Map<string, string>();

/** Hand-drawn version of an SVG path: deterministic (seeded), single stroke, cached. */
export const sketch = (d: string, seed: number, roughness = 0.7): string => {
  const key = `${seed}|${roughness}|${d}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const drawable = gen.path(d, {
    seed,
    roughness,
    bowing: 0.6,
    disableMultiStroke: true,
    stroke: "#000",
  });
  const out = gen
    .toPaths(drawable)
    .map((p) => p.d)
    .join(" ");
  cache.set(key, out);
  return out;
};

/** Rounded rectangle, drawn clockwise from the top-left corner. */
export const roundRect = (x: number, y: number, w: number, h: number, r: number) =>
  [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${y + h - r}`,
    `Q ${x + w} ${y + h} ${x + w - r} ${y + h}`,
    `L ${x + r} ${y + h}`,
    `Q ${x} ${y + h} ${x} ${y + h - r}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
  ].join(" ");

export const circle = (cx: number, cy: number, r: number) =>
  `M ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy}`;

export const line = (...pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");

export const checkmark = (cx: number, cy: number, s = 1) =>
  line([cx - 18 * s, cy], [cx - 5 * s, cy + 13 * s], [cx + 20 * s, cy - 16 * s]);

export const cross = (cx: number, cy: number, r = 20) =>
  `${line([cx - r, cy - r], [cx + r, cy + r])} ${line([cx + r, cy - r], [cx - r, cy + r])}`;

/** Envelope centered on (0, 0): body, then the V flap. */
export const envelope = (w = 46, h = 32) => {
  const x = -w / 2;
  const y = -h / 2;
  return `${roundRect(x, y, w, h, 3)} ${line([x, y], [0, y + h * 0.55], [x + w, y])}`;
};

type Pt = [number, number];

const segLens = (pts: Pt[]) =>
  pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));

export const polyLength = (pts: Pt[]) => segLens(pts).reduce((a, b) => a + b, 0);

/** Point at fraction `p` (0..1) of a polyline's length: constant speed. */
export const pointOn = (pts: Pt[], p: number): Pt => {
  const lens = segLens(pts);
  let d = Math.min(Math.max(p, 0), 1) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? Math.min(d / lens[i], 1) : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    d -= lens[i];
  }
  return pts[pts.length - 1];
};

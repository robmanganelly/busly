// Generates the hand-drawn diagrams for the landing page.
// Same sketch style as the overview video (roughjs + Caveat).
// Run: pnpm --filter @busly/docs diagram
import { writeFileSync } from 'node:fs';
import rough from 'roughjs';

const BLUE = '#2563EB';
const RED = '#DC2626';
const INK = 'currentColor';

const gen = rough.generator();
const sketch = (d, seed, roughness = 0.7) =>
  gen
    .toPaths(gen.path(d, { seed, roughness, bowing: 0.6, disableMultiStroke: true, stroke: '#000' }))
    .map((p) => p.d)
    .join(' ');

const roundRect = (x, y, w, h, r) =>
  `M ${x + r} ${y} L ${x + w - r} ${y} Q ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r} ` +
  `Q ${x + w} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} Q ${x} ${y + h} ${x} ${y + h - r} ` +
  `L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y}`;
const line = (...pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
const circle = (cx, cy, r) => `M ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy}`;
const arrowDown = (x, y1, y2) => `${line([x, y1], [x, y2])} ${line([x - 8, y2 - 12], [x, y2], [x + 8, y2 - 12])}`;
const arrowUp = (x, y1, y2) => `${line([x, y1], [x, y2])} ${line([x - 8, y2 + 12], [x, y2], [x + 8, y2 + 12])}`;

let seed = 1;
let out = [];
const stroke = (d, { color = INK, width = 3, dashed = false, roughness } = {}) =>
  out.push(
    `<path d="${sketch(d, seed++, roughness)}" fill="none" stroke="${color}" stroke-width="${width}" ` +
      `stroke-linecap="round" stroke-linejoin="round"${dashed ? ` stroke-dasharray="${width * 3} ${width * 3}"` : ''}/>`,
  );
const text = (x, y, s, { size = 26, color = INK, anchor = 'middle', opacity = 1 } = {}) =>
  out.push(
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}"` +
      `${opacity < 1 ? ` opacity="${opacity}"` : ''}>${s}</text>`,
  );
const badge = (cx, cy, n) => {
  stroke(circle(cx, cy, 15), { color: BLUE, width: 2.5, roughness: 0.4 });
  text(cx, cy + 8, String(n), { size: 24, color: BLUE });
};
const box = (x, y, w, h, title, sub) => {
  stroke(roundRect(x, y, w, h, 12));
  text(x + w / 2, y + h / 2 - 2, title, { size: 28 });
  if (sub) text(x + w / 2, y + h / 2 + 24, sub, { size: 22, opacity: 0.65 });
};

const drawOverview = () => {
  // the tab, drawn as a browser window
  stroke(roundRect(20, 20, 640, 500, 18));
  stroke(line([20, 64], [660, 64]), { width: 2.5 });
  for (let i = 0; i < 3; i++) stroke(circle(44 + i * 18, 42, 5), { width: 2, roughness: 0.3 });
  text(104, 50, 'app.example.com', { size: 22, anchor: 'start', opacity: 0.65 });

  // 1. shared contract
  box(215, 95, 210, 70, 'cart.events.ts', null);
  text(441, 137, 'shared contract', { size: 22, anchor: 'start', opacity: 0.65 });
  badge(187, 130, 1);

  // micro-frontends in the tab
  box(60, 245, 170, 90, 'React MFE', 'dispatches');
  box(290, 245, 170, 90, 'Angular shell', 'listens');

  // worker: same origin, outside the tab
  box(760, 250, 180, 90, 'worker', 'listens');

  // contract feeds every context
  for (const [x, y] of [[145, 243], [375, 243], [758, 290]]) {
    stroke(line([320, 165], [x, y]), { dashed: true, width: 2, roughness: 0.4 });
  }

  // the bus, leaving the tab to reach the worker
  stroke(line([80, 430], [850, 430]), { color: BLUE, width: 8 });
  text(465, 478, 'Busly · BroadcastChannel', { size: 28, color: BLUE });
  badge(52, 430, 3);

  // 2. dispatch down, deliver up (sender included)
  stroke(arrowDown(125, 340, 420), { color: BLUE, width: 3 });
  badge(100, 378, 2);
  for (const x of [175, 375]) stroke(arrowUp(x, 420, 342), { width: 2.5 });
  stroke(arrowUp(850, 420, 347), { width: 2.5 });

  // event on the wire
  envelope(255, 430, '[Cart] added');

  // 4. other origins can't take part
  box(760, 90, 180, 90, 'other origin', 'unreachable');
  stroke(line([660, 135], [758, 135]), { dashed: true, width: 2, roughness: 0.4 });
  stroke(`${line([696, 123], [722, 147])} ${line([722, 123], [696, 147])}`, { color: RED, width: 4, roughness: 0.4 });
  badge(965, 135, 4);
};

const envelope = (ex, ey, label) => {
  out.push(`<rect x="${ex - 26}" y="${ey - 18}" width="52" height="36" rx="4" fill="var(--diagram-bg, #fff)"/>`);
  stroke(`${roundRect(ex - 24, ey - 16, 48, 32, 3)} ${line([ex - 24, ey - 16], [ex, ey + 2], [ex + 24, ey - 16])}`, {
    width: 2.5,
    roughness: 0.4,
  });
  text(ex, ey - 26, label, { size: 22 });
};

const browser = (x, y, w, h, url) => {
  stroke(roundRect(x, y, w, h, 16));
  stroke(line([x, y + 42], [x + w, y + 42]), { width: 2.5 });
  for (let i = 0; i < 3; i++) stroke(circle(x + 22 + i * 18, y + 21, 5), { width: 2, roughness: 0.3 });
  text(x + 84, y + 29, url, { size: 22, anchor: 'start', opacity: 0.65 });
};

const drawTabs = () => {
  const Y = 30, W = 290, H = 230, BUS = 390;
  const X = [25, 355, 685];

  // tab 1: product page dispatches
  browser(X[0], Y, W, H, '/product');
  text(X[0] + W / 2, Y + 90, 'Product page', { size: 30 });
  stroke(roundRect(X[0] + 70, Y + 120, 150, 50, 10), { color: BLUE, width: 3 });
  text(X[0] + W / 2, Y + 153, 'Add to cart', { size: 26, color: BLUE });
  text(X[0] + W / 2, Y + 205, 'cart · 3 items', { size: 22, opacity: 0.65 });
  badge(X[0] + 48, Y + 145, 1);

  // tab 2: checkout listens
  browser(X[1], Y, W, H, '/checkout');
  text(X[1] + W / 2, Y + 90, 'Checkout', { size: 30 });
  text(X[1] + W / 2, Y + 150, 'cart · 3 items', { size: 28 });
  text(X[1] + W / 2, Y + 205, 'updated', { size: 22, opacity: 0.65 });

  // tab 3: home listens
  browser(X[2], Y, W, H, '/');
  text(X[2] + W / 2, Y + 90, 'Home', { size: 30 });
  text(X[2] + W / 2, Y + 150, 'cart badge · 3', { size: 28 });
  text(X[2] + W / 2, Y + 205, 'updated', { size: 22, opacity: 0.65 });
  badge(X[2] + W - 10, Y + 245, 3);

  // the bus, across tabs
  stroke(line([60, BUS], [940, BUS]), { color: BLUE, width: 8 });
  text(500, BUS + 48, 'Busly · BroadcastChannel', { size: 28, color: BLUE });
  badge(36, BUS, 2);

  // dispatch from tab 1, delivery to every tab (sender included)
  const cx = X.map((x) => x + W / 2);
  stroke(arrowDown(cx[0] - 30, Y + H + 4, BUS - 10), { color: BLUE, width: 3 });
  for (const x of [cx[0] + 30, cx[1], cx[2]]) stroke(arrowUp(x, BUS - 10, Y + H + 6), { width: 2.5 });

  envelope(335, BUS, '[Cart] added');
};

const write = (name, viewBox, title, draw) => {
  seed = 1;
  out = [];
  draw();
  const id = `busly-diagram-${name}-title`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-labelledby="${id}">\n` +
    `<title id="${id}">${title}</title>\n` +
    `<g font-family="Caveat, cursive" font-weight="700">\n${out.join('\n')}\n</g>\n</svg>\n`;
  const file = new URL(`../.vitepress/theme/diagram-${name}.svg`, import.meta.url);
  writeFileSync(file, svg);
  console.log(`wrote ${file.pathname}`);
};

write(
  'overview',
  '0 0 1000 540',
  'A browser tab on app.example.com holds a React micro-frontend and an Angular shell; a worker on the same origin sits outside it. A shared event contract feeds all three. ' +
    'The React app dispatches an event onto the Busly bus, which delivers it to every context, the sender included. ' +
    "A page on another origin can't take part.",
  drawOverview,
);

write(
  'tabs',
  '0 0 1000 460',
  'Three tabs of the same site are open: a product page, checkout and home. Adding an item on the product page dispatches ' +
    'a cart event over the Busly bus, and every tab, the product page included, updates its cart count.',
  drawTabs,
);

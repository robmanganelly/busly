import { useEffect, useState, type ReactNode } from "react";
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  Easing,
  getStaticFiles,
  interpolate,
  staticFile,
} from "remotion";
import { DrawOn, Envelope, Erase as EraseSquare, textWidth, useProgress, WriteOn } from "./lib/anim";
import { checkmark, circle, cross, line, pointOn, polyLength, roundRect } from "./lib/shapes";
import { BLUE, BUS_LINE, PAPER, RED, fontReady, t } from "./lib/theme";

/*
 * Wide (1920 × 1080) version of storyboard.md, which was written for 16:9.
 * Same scenes, timings, text and animation helpers as the square BuslyOverview.
 * Coordinates are pixels in a 1920 × 1080 SVG. Times are seconds.
 * Deviation from the storyboard, shared with the square version: the failed links in scene 2
 * are dashed curves under the boxes (the gap between boxes is too narrow for an arrow plus a ✕).
 */

export const WIDE_W = 1920;
export const WIDE_H = 1080;
const W = WIDE_W;
const H = WIDE_H;

const MUSIC = "music.mp3";

// Text sizes.
const TITLE = 200;
const SUBTITLE = 60;
const CAPTION = 62;
const LABEL = 48;
const TAB = 30;
const FEATURE = 60;
const URL = 64;

// Captions: one line, centered, at 88% of the frame height.
const CAPTION_Y = H * 0.88;

// Browser window and app boxes (Tab 1 layout, before the camera move).
const FRAME = { x: W * 0.1, y: H * 0.12, w: W * 0.8, h: H * 0.6 };
const BAR_Y = FRAME.y + H * 0.06;
const BOX = { y: H * 0.26, w: W * 0.2, h: H * 0.22 };
const BOX_X = [W * 0.267, W * 0.5, W * 0.733]; // centers
const BOX_BOTTOM = BOX.y + BOX.h;
const LABEL_Y = BOX.y + BOX.h / 2;
const BUS_Y = H * 0.6;
const BUS = { x1: BOX_X[0] - BOX.w / 2, x2: BOX_X[2] + BOX.w / 2 };

// Scene 4 camera: Tab 1 scales to 55% on the left half, Tab 2 sits beside it with the same geometry.
const SCALE = 0.55;
const PIVOT_X = FRAME.x + FRAME.w / 2;
const PIVOT_Y = FRAME.y + FRAME.h / 2;
const TAB_Y = H * 0.45;
const TAB1_X = W * 0.26; // frame spans 4%–48%
const TAB2_X = W * 0.74; // frame spans 52%–96%
const toTab = (cx: number) => (x: number, y: number): [number, number] => [
  cx + (x - PIVOT_X) * SCALE,
  TAB_Y + (y - PIVOT_Y) * SCALE,
];
const tab1 = toTab(TAB1_X);
const tab2 = toTab(TAB2_X);
const tabTransform = (s: number, cx: number, cy: number) =>
  `translate(${cx - PIVOT_X * s} ${cy - PIVOT_Y * s}) scale(${s})`;

const boxPath = (cx: number) => roundRect(cx - BOX.w / 2, BOX.y, BOX.w, BOX.h, 18);
const checkAt = (cx: number) => checkmark(cx + BOX.w / 2 - 38, BOX.y + 38);

/** ERASE sweeping the full wide frame. */
const Erase = (props: { from: number; to: number; children: ReactNode }) => <EraseSquare span={W} {...props} />;

const Paper = () => (
  <>
    <rect width={W} height={H} fill={PAPER} />
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={3} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width={W} height={H} filter="url(#grain)" opacity={0.05} />
  </>
);

/** Browser window: outline, then top bar, then the three window buttons. */
const BrowserFrame = ({ from, to, seed }: { from: number; to: number; seed: number }) => {
  const d = to - from;
  const a = from + d * 0.68;
  const b = from + d * 0.87;
  return (
    <>
      <DrawOn d={roundRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h, 26)} from={from} to={a} seed={seed} />
      <DrawOn d={line([FRAME.x, BAR_Y], [FRAME.x + FRAME.w, BAR_Y])} from={a} to={b} seed={seed + 1} />
      {[0, 1, 2].map((i) => (
        <DrawOn key={i} d={circle(FRAME.x + 38 + i * 32, FRAME.y + 32, 9)} from={b} to={to} seed={seed + 2 + i} roughness={0.3} />
      ))}
    </>
  );
};

/** Title + blue underline swoosh, shared by Scene 1 and the end card. */
const TITLE_Y = H * 0.42;
const Title = ({ from, mid, to }: { from: number; mid: number; to: number }) => {
  const w = textWidth("Busly", TITLE);
  const x1 = W / 2 - w / 2;
  const x2 = W / 2 + w / 2;
  return (
    <>
      <WriteOn text="Busly" x={W / 2} y={TITLE_Y} size={TITLE} from={from} to={mid} />
      <DrawOn d={`M ${x1} ${TITLE_Y + 98} Q ${W / 2} ${TITLE_Y + 130} ${x2} ${TITLE_Y + 88}`} from={mid} to={to} color={BLUE} width={8} seed={41} />
    </>
  );
};

const Scene1 = () => (
  <Erase from={3.6} to={4.0}>
    <Title from={0.5} mid={1.7} to={2.1} />
    <WriteOn text="An event bus for real-world micro-frontends" x={W / 2} y={H * 0.6} size={SUBTITLE} from={2.1} to={3.1} />
  </Erase>
);

/** Scenes 2–3 drawing in Tab 1 coordinates; moved by the camera in Scene 4. */
const Tab1Drawing = () => {
  const s3Shared: [number, number][] = [[BOX_X[0], BOX_BOTTOM + 26], [BOX_X[0], BUS_Y], [BOX_X[1], BUS_Y]];
  const toAngular: [number, number][] = [[BOX_X[1], BUS_Y], [BOX_X[1], BOX_BOTTOM + 20]];
  const toReact: [number, number][] = [[BOX_X[1], BUS_Y], [BOX_X[2], BUS_Y], [BOX_X[2], BOX_BOTTOM + 20]];
  const shared = polyLength(s3Shared);
  const split = shared / (shared + (polyLength(toAngular) + polyLength(toReact)) / 2);
  const branch = (b: [number, number][]) => (p: number) =>
    p < split ? pointOn(s3Shared, p / split) : pointOn(b, (p - split) / (1 - split));

  return (
    <>
      {/* Scene 2 */}
      <BrowserFrame from={4.0} to={4.8} seed={10} />
      {["JavaScript", "Angular", "React"].map((name, i) => {
        const at = 4.8 + i * 0.5;
        return (
          <g key={name}>
            <DrawOn d={boxPath(BOX_X[i])} from={at} to={at + 0.3} seed={20 + i} />
            <WriteOn text={name} x={BOX_X[i]} y={LABEL_Y} size={LABEL} from={at + 0.3} to={at + 0.5} />
          </g>
        );
      })}

      {/* Scene 3 */}
      <DrawOn d={line([BUS.x1, BUS_Y], [BUS.x2, BUS_Y])} from={9.5} to={10.3} color={BLUE} width={BUS_LINE} seed={30} />
      <WriteOn text="Busly" x={W / 2} y={H * 0.65} size={LABEL} from={10.3} to={10.7} color={BLUE} />
      {BOX_X.map((x, i) => (
        <DrawOn key={x} d={line([x, BOX_BOTTOM], [x, BUS_Y])} from={10.7} to={11.2} color={BLUE} seed={31 + i} />
      ))}
      <Envelope drawFrom={11.2} drawTo={11.5} moveFrom={11.5} moveTo={12.7} fadeTo={12.9} at={branch(toAngular)} color={BLUE} />
      <Envelope drawFrom={11.2} drawTo={11.5} moveFrom={11.5} moveTo={12.7} fadeTo={12.9} at={branch(toReact)} color={BLUE} />
      <Erase from={15.6} to={16.0}>
        <DrawOn d={checkAt(BOX_X[1])} from={12.7} to={13.0} color={BLUE} seed={35} />
        <DrawOn d={checkAt(BOX_X[2])} from={12.7} to={13.0} color={BLUE} seed={36} />
      </Erase>
    </>
  );
};

/** Scene 2's failed connections: dashed curves that stop halfway, then a red ✕. */
const FailedLinks = () => {
  const curve = (x1: number, x2: number) => {
    const mid = (x1 + x2) / 2;
    return `M ${x1} ${BOX_BOTTOM + 10} C ${x1 + 5} ${BOX_BOTTOM + 80}, ${x1 + 90} ${BOX_BOTTOM + 105}, ${mid} ${BOX_BOTTOM + 105}`;
  };
  const xAt = (x1: number, x2: number) => (x1 + x2) / 2 + 14;
  return (
    <>
      <DrawOn d={curve(BOX_X[0], BOX_X[1])} from={6.3} to={6.6} dashed seed={50} />
      <DrawOn d={cross(xAt(BOX_X[0], BOX_X[1]), BOX_BOTTOM + 105)} from={6.6} to={6.85} color={RED} seed={51} roughness={0.4} />
      <DrawOn d={curve(BOX_X[1], BOX_X[2])} from={6.85} to={7.15} dashed seed={52} />
      <DrawOn d={cross(xAt(BOX_X[1], BOX_X[2]), BOX_BOTTOM + 105)} from={7.15} to={7.4} color={RED} seed={53} roughness={0.4} />
    </>
  );
};

/** Scene 4 additions, in screen coordinates (Tab 2 drawn with Tab 1's geometry at the same scale). */
const Tab2 = () => {
  const [bus1End, busY] = tab1(BUS.x2, BUS_Y);
  const [frame2Left] = tab2(FRAME.x, BUS_Y);
  const [jsX, jsBottom] = tab1(BOX_X[0], BOX_BOTTOM);
  const [box2X, box2Bottom] = tab2(BOX_X[1], BOX_BOTTOM);
  const path: [number, number][] = [
    [jsX, jsBottom + 18 * SCALE],
    [jsX, busY],
    [box2X, busY],
    [box2X, box2Bottom + 14 * SCALE],
  ];
  return (
    <>
      <g transform={tabTransform(SCALE, TAB2_X, TAB_Y)}>
        <BrowserFrame from={17.0} to={17.8} seed={60} />
        <DrawOn d={boxPath(BOX_X[1])} from={18.2} to={18.5} seed={66} />
        <WriteOn text="Angular" x={BOX_X[1]} y={LABEL_Y} size={LABEL} from={18.5} to={18.7} />
        <DrawOn d={line([FRAME.x, BUS_Y], [BOX_X[1], BUS_Y])} from={19.0} to={19.15} color={BLUE} width={BUS_LINE} seed={68} />
        <DrawOn d={line([BOX_X[1], BUS_Y], [BOX_X[1], BOX_BOTTOM])} from={19.15} to={19.3} color={BLUE} seed={69} />
        <DrawOn d={checkAt(BOX_X[1])} from={20.3} to={20.6} color={BLUE} seed={70} />
      </g>
      <WriteOn text="Tab 1" x={TAB1_X} y={tab1(0, (FRAME.y + BAR_Y) / 2)[1]} size={TAB} from={17.8} to={18.2} />
      <WriteOn text="Tab 2" x={TAB2_X} y={tab2(0, (FRAME.y + BAR_Y) / 2)[1]} size={TAB} from={17.8} to={18.2} />
      <DrawOn
        d={line([bus1End, busY], [frame2Left, busY])}
        from={18.7}
        to={19.0}
        color={BLUE}
        width={BUS_LINE * SCALE}
        dashed
        seed={67}
      />
      <Envelope drawFrom={19.3} drawTo={19.4} moveFrom={19.4} moveTo={20.3} fadeTo={20.5} at={(p) => pointOn(path, p)} color={BLUE} scale={SCALE} />
    </>
  );
};

/** Tab 1 drawing under the Scene 4 camera move. */
const Camera = ({ children }: { children: ReactNode }) => {
  const p = useProgress(16.0, 17.0, Easing.inOut(Easing.cubic));
  const s = 1 + (SCALE - 1) * p;
  const cx = PIVOT_X + (TAB1_X - PIVOT_X) * p;
  const cy = PIVOT_Y + (TAB_Y - PIVOT_Y) * p;
  return <g transform={tabTransform(s, cx, cy)}>{children}</g>;
};

const Scenes2to4 = () => (
  <Erase from={22.6} to={23.0}>
    <Camera>
      <Tab1Drawing />
    </Camera>
    <Erase from={9.1} to={9.5}>
      <FailedLinks />
      <WriteOn text="Different frameworks can't talk to each other" x={W / 2} y={CAPTION_Y} size={CAPTION} from={7.4} to={8.0} />
    </Erase>
    <Erase from={15.6} to={16.0}>
      <WriteOn text="One shared event bus. Any framework." x={W / 2} y={CAPTION_Y} size={CAPTION} from={13.0} to={13.6} />
    </Erase>
    <Tab2 />
    <WriteOn text="Across browser tabs, too." x={W / 2} y={CAPTION_Y} size={CAPTION} from={20.6} to={21.2} />
  </Erase>
);

const FEATURES = ["Type-safe events", "Small, no extra dependencies", "JavaScript, Angular, React and more"];

const Scene5 = () => {
  const box = 46;
  const gap = 30;
  const blockW = box + gap + Math.max(...FEATURES.map((f) => textWidth(f, FEATURE)));
  const left = (W - blockW) / 2;
  return (
    <Erase from={26.6} to={27.0}>
      {FEATURES.map((f, i) => {
        const y = H * [0.34, 0.5, 0.66][i];
        const at = 23.0 + i * 0.8;
        return (
          <g key={f}>
            <DrawOn d={roundRect(left, y - box / 2, box, box, 6)} from={at} to={at + 0.2} seed={80 + i} />
            <DrawOn d={checkmark(left + box / 2, y, 0.9)} from={at + 0.2} to={at + 0.4} color={BLUE} seed={90 + i} />
            <WriteOn text={f} x={left + box + gap} y={y} size={FEATURE} from={at + 0.4} to={at + 0.8} anchor="start" />
          </g>
        );
      })}
    </Erase>
  );
};

const Scene6 = () => (
  <>
    <Title from={27.0} mid={27.8} to={28.1} />
    <WriteOn text="busly.obsidiancodes.com" x={W / 2} y={H * 0.6} size={URL} from={28.1} to={28.7} />
  </>
);

/** Waits for the font, so text measurement and rendering use Caveat. */
const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Loading Caveat"));
  useEffect(() => {
    fontReady().then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [handle]);
  return ready;
};

export const BuslyOverviewWide = () => {
  const ready = useFont();
  const hasMusic = getStaticFiles().some((f) => f.name === MUSIC);
  return (
    <AbsoluteFill>
      {hasMusic && (
        <Audio
          src={staticFile(MUSIC)}
          volume={(f) => interpolate(f, [0, t(0.5), t(28), t(30)], [0, 1, 1, 0], { extrapolateRight: "clamp" })}
        />
      )}
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <Paper />
        {ready && (
          <>
            <Scene1 />
            <Scenes2to4 />
            <Scene5 />
            <Scene6 />
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
};

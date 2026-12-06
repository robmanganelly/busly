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
import { DrawOn, Envelope, Erase, textWidth, useProgress, WriteLines, WriteOn } from "./lib/anim";
import { checkmark, circle, cross, line, pointOn, polyLength, roundRect } from "./lib/shapes";
import { BLUE, BUS_LINE, PAPER, RED, SIZE, fontReady, t } from "./lib/theme";

/*
 * Square (1080 × 1080) adaptation of storyboard.md (written for 16:9; see README.md for the differences).
 * Coordinates are pixels in a 1080 × 1080 SVG. Times are seconds.
 */

const MUSIC = "music.mp3";

// Text sizes.
const TITLE = 200;
const SUBTITLE = 64;
const CAPTION = 62;
const LABEL = 46;
const TAB = 34;
const FEATURE = 56;
const URL = 68;

// Captions: one or two lines, centered.
const CAPTION_Y = 800;
const CAPTION_GAP = 70;

// Browser window and app boxes (Tab 1 layout, before the camera move).
const FRAME = { x: 65, y: 150, w: 950, h: 530 };
const BAR_Y = FRAME.y + 65;
const BOX = { y: 280, w: 240, h: 190 };
const BOX_X = [225, 540, 855]; // centers
const BOX_BOTTOM = BOX.y + BOX.h;
const LABEL_Y = BOX.y + BOX.h / 2;
const BUS_Y = 560;
const BUS = { x1: BOX_X[0] - BOX.w / 2, x2: BOX_X[2] + BOX.w / 2 };

// Scene 4 camera: Tab 1 shrinks to the top half, Tab 2 sits below it with the same geometry.
const SCALE = 0.7;
const PIVOT_Y = FRAME.y + FRAME.h / 2;
const TAB1_Y = 245;
const TAB2_Y = 690;
const toTab = (cy: number) => (x: number, y: number): [number, number] => [
  SIZE / 2 + (x - SIZE / 2) * SCALE,
  cy + (y - PIVOT_Y) * SCALE,
];
const tab1 = toTab(TAB1_Y);
const tab2 = toTab(TAB2_Y);
const tabTransform = (s: number, cy: number) => `translate(${(SIZE / 2) * (1 - s)} ${cy - PIVOT_Y * s}) scale(${s})`;

const boxPath = (cx: number) => roundRect(cx - BOX.w / 2, BOX.y, BOX.w, BOX.h, 18);
const checkAt = (cx: number) => checkmark(cx + BOX.w / 2 - 38, BOX.y + 38);

const Paper = () => (
  <>
    <rect width={SIZE} height={SIZE} fill={PAPER} />
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={3} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width={SIZE} height={SIZE} filter="url(#grain)" opacity={0.05} />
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
const Title = ({ from, mid, to }: { from: number; mid: number; to: number }) => {
  const w = textWidth("Busly", TITLE);
  const x1 = SIZE / 2 - w / 2;
  const x2 = SIZE / 2 + w / 2;
  return (
    <>
      <WriteOn text="Busly" x={SIZE / 2} y={430} size={TITLE} from={from} to={mid} />
      <DrawOn d={`M ${x1} 528 Q ${SIZE / 2} 560 ${x2} 518`} from={mid} to={to} color={BLUE} width={8} seed={41} />
    </>
  );
};

const Scene1 = () => (
  <Erase from={3.6} to={4.0}>
    <Title from={0.5} mid={1.7} to={2.1} />
    <WriteLines lines={["An event bus for", "real-world micro-frontends"]} x={SIZE / 2} y={640} gap={75} size={SUBTITLE} from={2.1} to={3.1} />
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
      <WriteOn text="Busly" x={SIZE / 2} y={BUS_Y + 52} size={50} from={10.3} to={10.7} color={BLUE} />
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
    return `M ${x1} ${BOX_BOTTOM + 10} C ${x1 + 5} ${BOX_BOTTOM + 90}, ${x1 + 70} ${BOX_BOTTOM + 125}, ${mid} ${BOX_BOTTOM + 125}`;
  };
  const xAt = (x1: number, x2: number) => (x1 + x2) / 2 + 14;
  return (
    <>
      <DrawOn d={curve(BOX_X[0], BOX_X[1])} from={6.3} to={6.6} dashed seed={50} />
      <DrawOn d={cross(xAt(BOX_X[0], BOX_X[1]), BOX_BOTTOM + 125)} from={6.6} to={6.85} color={RED} seed={51} roughness={0.4} />
      <DrawOn d={curve(BOX_X[1], BOX_X[2])} from={6.85} to={7.15} dashed seed={52} />
      <DrawOn d={cross(xAt(BOX_X[1], BOX_X[2]), BOX_BOTTOM + 125)} from={7.15} to={7.4} color={RED} seed={53} roughness={0.4} />
    </>
  );
};

/** Scene 4 additions, in screen coordinates (Tab 2 drawn with Tab 1's geometry at the same scale). */
const Tab2 = () => {
  const [busEndX] = tab1(BUS.x2, BUS_Y);
  const [, bus1Y] = tab1(0, BUS_Y);
  const [frame2Right, bus2Y] = tab2(FRAME.x + FRAME.w, BUS_Y);
  const outside = 935;
  const [jsX, jsBottom] = tab1(BOX_X[0], BOX_BOTTOM);
  const [, box2Bottom] = tab2(0, BOX_BOTTOM);
  const path: [number, number][] = [
    [jsX, jsBottom + 18],
    [jsX, bus1Y],
    [outside, bus1Y],
    [outside, bus2Y],
    [SIZE / 2, bus2Y],
    [SIZE / 2, box2Bottom + 14],
  ];
  return (
    <>
      <g transform={tabTransform(SCALE, TAB2_Y)}>
        <BrowserFrame from={17.0} to={17.8} seed={60} />
        <DrawOn d={boxPath(BOX_X[1])} from={18.2} to={18.5} seed={66} />
        <WriteOn text="Angular" x={BOX_X[1]} y={LABEL_Y} size={LABEL} from={18.5} to={18.7} />
        <DrawOn d={line([FRAME.x + FRAME.w, BUS_Y], [BOX_X[1], BUS_Y])} from={19.05} to={19.2} color={BLUE} width={BUS_LINE} seed={68} />
        <DrawOn d={line([BOX_X[1], BUS_Y], [BOX_X[1], BOX_BOTTOM])} from={19.2} to={19.3} color={BLUE} seed={69} />
        <DrawOn d={checkAt(BOX_X[1])} from={20.3} to={20.6} color={BLUE} seed={70} />
      </g>
      <WriteOn text="Tab 1" x={SIZE / 2} y={tab1(0, (FRAME.y + BAR_Y) / 2)[1]} size={TAB} from={17.8} to={18.2} />
      <WriteOn text="Tab 2" x={SIZE / 2} y={tab2(0, (FRAME.y + BAR_Y) / 2)[1]} size={TAB} from={17.8} to={18.2} />
      <DrawOn
        d={line([busEndX, bus1Y], [outside, bus1Y], [outside, bus2Y], [frame2Right, bus2Y])}
        from={18.7}
        to={19.05}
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
  const cy = PIVOT_Y + (TAB1_Y - PIVOT_Y) * p;
  return <g transform={tabTransform(s, cy)}>{children}</g>;
};

const Scenes2to4 = () => (
  <Erase from={22.6} to={23.0}>
    <Camera>
      <Tab1Drawing />
    </Camera>
    <Erase from={9.1} to={9.5}>
      <FailedLinks />
      <WriteLines lines={["Different frameworks", "can't talk to each other"]} x={SIZE / 2} y={CAPTION_Y} gap={CAPTION_GAP} size={CAPTION} from={7.4} to={8.0} />
    </Erase>
    <Erase from={15.6} to={16.0}>
      <WriteLines lines={["One shared event bus.", "Any framework."]} x={SIZE / 2} y={CAPTION_Y} gap={CAPTION_GAP} size={CAPTION} from={13.0} to={13.6} />
    </Erase>
    <Tab2 />
    <WriteOn text="Across browser tabs, too." x={SIZE / 2} y={965} size={CAPTION} from={20.6} to={21.2} />
  </Erase>
);

const FEATURES = ["Type-safe events", "Small, no extra dependencies", "JavaScript, Angular, React and more"];

const Scene5 = () => {
  const box = 44;
  const gap = 28;
  const blockW = box + gap + Math.max(...FEATURES.map((f) => textWidth(f, FEATURE)));
  const left = (SIZE - blockW) / 2;
  return (
    <Erase from={26.6} to={27.0}>
      {FEATURES.map((f, i) => {
        const y = [367, 540, 713][i];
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
    <WriteOn text="busly.obsidiancodes.com" x={SIZE / 2} y={640} size={URL} from={28.1} to={28.7} />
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

export const BuslyOverview = () => {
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
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE}>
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


import { useId, type ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { evolvePath } from "@remotion/paths";
import { measureText } from "@remotion/layout-utils";
import { FONT, INK, LINE, SIZE, t } from "./theme";
import { envelope, sketch } from "./shapes";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Progress 0..1 between two times in seconds. */
export const useProgress = (from: number, to: number, easing?: (n: number) => number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [t(from), t(to)], [0, 1], { ...clamp, easing });
};

const useMaskId = () => `m${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

/** Mask region big enough for any element, in user space (thin lines have zero-size bounding boxes). */
const region = { maskUnits: "userSpaceOnUse", x: -SIZE, y: -SIZE, width: SIZE * 3, height: SIZE * 3 } as const;

type DrawOnProps = {
  d: string;
  from: number;
  to: number;
  color?: string;
  width?: number;
  dashed?: boolean;
  seed?: number;
  roughness?: number;
};

/** DRAW-ON: the stroke is revealed along its path at constant speed, like a pen tip. */
export const DrawOn = ({ d, from, to, color = INK, width = LINE, dashed, seed = 1, roughness }: DrawOnProps) => {
  const id = useMaskId();
  const p = useProgress(from, to);
  if (p <= 0) return null;
  const path = sketch(d, seed, roughness);
  const stroke = {
    fill: "none",
    strokeWidth: width,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <>
      {p < 1 && (
        <mask id={id} {...region}>
          <path d={path} stroke="#fff" {...stroke} strokeWidth={width + 10} {...evolvePath(p, path)} />
        </mask>
      )}
      <path
        d={path}
        stroke={color}
        {...stroke}
        strokeDasharray={dashed ? `${width * 2.6} ${width * 2.4}` : undefined}
        mask={p < 1 ? `url(#${id})` : undefined}
      />
    </>
  );
};

type WriteOnProps = {
  text: string;
  x: number;
  y: number;
  size: number;
  from: number;
  to: number;
  color?: string;
  anchor?: "start" | "middle";
};

export const textWidth = (text: string, size: number) =>
  measureText({ text, fontFamily: FONT, fontSize: size, fontWeight: "700" }).width;

/** WRITE-ON: text revealed left to right in reading order behind a soft-edged mask, as if handwritten. */
export const WriteOn = ({ text, x, y, size, from, to, color = INK, anchor = "middle" }: WriteOnProps) => {
  const id = useMaskId();
  const p = useProgress(from, to);
  if (p <= 0) return null;
  const w = textWidth(text, size);
  const left = anchor === "middle" ? x - w / 2 : x;
  const soft = size * 0.35;
  const edge = left + p * (w + soft);
  return (
    <>
      {p < 1 && (
        <mask id={id} {...region}>
          <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={edge - soft} x2={edge} y1={0} y2={0}>
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <rect x={left - size} y={y - size} width={w + size * 2} height={size * 2} fill={`url(#${id}g)`} />
        </mask>
      )}
      <text
        x={x}
        y={y}
        fill={color}
        fontFamily={FONT}
        fontWeight={700}
        fontSize={size}
        textAnchor={anchor}
        dominantBaseline="central"
        mask={p < 1 ? `url(#${id})` : undefined}
      >
        {text}
      </text>
    </>
  );
};

/** Several lines written one after the other, each taking time in proportion to its length. */
export const WriteLines = ({ lines, x, y, size, gap, from, to, color }: {
  lines: string[];
  x: number;
  y: number;
  size: number;
  gap: number;
  from: number;
  to: number;
  color?: string;
}) => {
  const total = lines.reduce((n, l) => n + l.length, 0);
  let at = from;
  return (
    <>
      {lines.map((l, i) => {
        const start = at;
        at += ((to - from) * l.length) / total;
        return <WriteOn key={i} text={l} x={x} y={y + i * gap} size={size} from={start} to={at} color={color} />;
      })}
    </>
  );
};

/** ERASE: children disappear behind a soft mask sweeping left to right across the frame, ease-in. */
export const Erase = ({ from, to, span = SIZE, children }: { from: number; to: number; span?: number; children: ReactNode }) => {
  const id = useMaskId();
  const p = useProgress(from, to, Easing.in(Easing.quad));
  if (p >= 1) return null;
  if (p <= 0) return <g>{children}</g>;
  const soft = 160;
  const edge = -span * 0.2 + p * (span * 1.4 + soft);
  return (
    <g mask={`url(#${id})`}>
      <mask id={id} {...region}>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={edge - soft} x2={edge} y1={0} y2={0}>
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <rect {...region} fill={`url(#${id}g)`} />
      </mask>
      {children}
    </g>
  );
};

const moveEase = Easing.bezier(0.35, 0, 0.65, 1);

/** Envelope: drawn on, then carried along `at(progress)`, then faded out on arrival. */
export const Envelope = ({ drawFrom, drawTo, moveFrom, moveTo, fadeTo, at, color, scale = 1, seed = 7 }: {
  drawFrom: number;
  drawTo: number;
  moveFrom: number;
  moveTo: number;
  fadeTo: number;
  at: (p: number) => [number, number];
  color: string;
  scale?: number;
  seed?: number;
}) => {
  const move = useProgress(moveFrom, moveTo, moveEase);
  const fade = useProgress(moveTo, fadeTo);
  const drawn = useProgress(drawFrom, drawTo);
  if (drawn <= 0 || fade >= 1) return null;
  const [x, y] = at(move);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={1 - fade}>
      <DrawOn d={envelope()} from={drawFrom} to={drawTo} color={color} width={LINE / scale * 0.8} seed={seed} roughness={0.4} />
    </g>
  );
};

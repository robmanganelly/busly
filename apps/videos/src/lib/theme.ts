import { loadFont } from "@remotion/google-fonts/Caveat";

export const FPS = 30;
export const SIZE = 1080;

export const PAPER = "#FAF7F0";
export const INK = "#222222";
export const BLUE = "#2563EB";
export const RED = "#DC2626";

export const LINE = 6;
export const BUS_LINE = 10;

export const { fontFamily: FONT, waitUntilDone: fontReady } = loadFont("normal", {
  weights: ["700"],
  subsets: ["latin"],
});

/** Seconds → frame. */
export const t = (sec: number) => Math.round(sec * FPS);

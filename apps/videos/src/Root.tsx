import { Composition } from "remotion";
import { BuslyOverview } from "./BuslyOverview";
import { BuslyOverviewWide, WIDE_H, WIDE_W } from "./BuslyOverviewWide";
import { FPS, SIZE } from "./lib/theme";

export const Root = () => (
  <>
    <Composition
      id="BuslyOverview"
      component={BuslyOverview}
      width={SIZE}
      height={SIZE}
      fps={FPS}
      durationInFrames={30 * FPS}
    />
    <Composition
      id="BuslyOverviewWide"
      component={BuslyOverviewWide}
      width={WIDE_W}
      height={WIDE_H}
      fps={FPS}
      durationInFrames={30 * FPS}
    />
  </>
);

import { Composition } from "remotion";
import { BuslyOverview } from "./BuslyOverview";
import { FPS, SIZE } from "./lib/theme";

export const Root = () => (
  <Composition
    id="BuslyOverview"
    component={BuslyOverview}
    width={SIZE}
    height={SIZE}
    fps={FPS}
    durationInFrames={30 * FPS}
  />
);

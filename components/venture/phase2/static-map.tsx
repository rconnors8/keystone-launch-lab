"use client";

import { PositioningMap, type MapPoint } from "./positioning-map";

/** Read only positioning map for the battlecard page. */
export function StaticMap(props: { xAxis: string; yAxis: string; points: MapPoint[] }) {
  return <PositioningMap {...props} onMove={() => {}} />;
}

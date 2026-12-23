import type { PanelLayout } from "./cockpitLayout.ts";

export function gridDeltaFromPointer({ dx, dy, cellWidth, cellHeight }: { dx: number; dy: number; cellWidth: number; cellHeight: number }): [number, number] {
  return [Math.round(dx / Math.max(cellWidth, 1)), Math.round(dy / Math.max(cellHeight, 1))];
}

export function resizeDeltaFromPointer({ dx, dy, cellWidth, cellHeight }: { dx: number; dy: number; cellWidth: number; cellHeight: number }): [number, number] {
  return gridDeltaFromPointer({ dx, dy, cellWidth, cellHeight });
}

export type ResizeEdge = "left" | "right" | "top" | "bottom";

function clampDelta(delta: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, Number.isFinite(delta) ? Math.round(delta) : 0));
}

export function resizePanelBounds(panel: PanelLayout, side: ResizeEdge, delta: number): Pick<PanelLayout, "x" | "y" | "width" | "height"> {
  if (side === "left") {
    const applied = clampDelta(delta, -(panel.x), panel.width - 3);
    return { x: panel.x + applied, y: panel.y, width: panel.width - applied, height: panel.height };
  }
  if (side === "right") {
    const applied = clampDelta(delta, -(panel.width - 3), 12 - panel.x - panel.width);
    return { x: panel.x, y: panel.y, width: panel.width + applied, height: panel.height };
  }
  if (side === "top") {
    const applied = clampDelta(delta, -(panel.y), panel.height - 2);
    return { x: panel.x, y: panel.y + applied, width: panel.width, height: panel.height - applied };
  }
  const applied = clampDelta(delta, -(panel.height - 2), 12 - panel.height);
  return { x: panel.x, y: panel.y, width: panel.width, height: panel.height + applied };
}

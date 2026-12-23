import { resizePanelBounds } from "./cockpitInteractions.ts";
import type { PanelLayout } from "./cockpitLayout.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const panel: PanelLayout = { id: "chart", type: "chart", x: 2, y: 3, width: 4, height: 4, minimized: false, visible: true };
const left = resizePanelBounds(panel, "left", -1);
assert(left.x === 1 && left.width === 5, "expande a borda esquerda para fora");
const right = resizePanelBounds(panel, "right", 2);
assert(right.x === 2 && right.width === 6, "expande a borda direita");
const top = resizePanelBounds(panel, "top", 1);
assert(top.y === 4 && top.height === 3, "encolhe pelo topo e desloca o painel");
const bottom = resizePanelBounds(panel, "bottom", 2);
assert(bottom.y === 3 && bottom.height === 6, "expande pela borda inferior");
const minimum = resizePanelBounds(panel, "bottom", -99);
assert(minimum.height === 2, "respeita a altura mínima");
const gridLimit = resizePanelBounds({ ...panel, x: 8, width: 4 }, "right", 99);
assert(gridLimit.width === 4, "respeita o limite direito do grid");

const pinned = { ...panel, y: 10, height: 7 };
const shrunk = { ...pinned, ...resizePanelBounds(pinned, "bottom", -5) };
const expanded = resizePanelBounds(shrunk, "bottom", 5);
assert(shrunk.height === 2 && expanded.height === 7 && expanded.y === 10, "restaura a altura pela borda inferior mesmo nas linhas mais baixas");

console.log("cockpit interaction tests passed");

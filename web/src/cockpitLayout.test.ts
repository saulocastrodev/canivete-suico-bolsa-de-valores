import { DEFAULT_COCKPIT_LAYOUT, findFirstFreePanelPosition, loadCockpitLayout, movePanel, movePanelToFreeSpace, normalizeCockpitLayout, resizePanel, restorePanel } from "./cockpitLayout.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const normalized = normalizeCockpitLayout([
  { id: "price", type: "chart", x: -4, y: -2, width: 99, height: 0, minimized: false, visible: true },
  { id: "price", type: "scanner", x: 0, y: 0, width: 2, height: 2, minimized: false, visible: true },
  { id: "scanner", type: "scanner", x: 4, y: 3, width: 4, height: 3, minimized: false, visible: false },
]);
assert(normalized.length === 2, "remove duplicados por id");
assert(normalized[0].x === 0 && normalized[0].y === 0, "limita posição mínima");
assert(normalized[0].width <= 12 && normalized[0].height >= 2, "limita dimensões do painel");
assert(normalized[1].visible === false, "preserva painel fechado");

const repaired = normalizeCockpitLayout([
  { id: "one", type: "chart", x: 0, y: 0, width: 6, height: 4, minimized: false, visible: true },
  { id: "two", type: "scanner", x: 2, y: 1, width: 6, height: 4, minimized: false, visible: true },
]);
assert(repaired[1].x !== 2 || repaired[1].y !== 1, "não aceita layout salvo com cards sobrepostos");

const refreshed = loadCockpitLayout([
  { id: "price", type: "chart", x: 0, y: 0, width: 8, height: 6, minimized: false, visible: true },
  { id: "risk", type: "risk", x: 8, y: 0, width: 4, height: 4, minimized: false, visible: true },
]);
assert(refreshed.find((panel) => panel.type === "risk")?.visible === true, "preserva painel auxiliar aberto no workspace salvo");
assert(!loadCockpitLayout(null).some((panel) => ["volume", "indicator", "context", "risk"].includes(panel.type)), "mantém o layout inicial sem painéis auxiliares vazios");

const moved = movePanel(DEFAULT_COCKPIT_LAYOUT[0], 99, -4);
assert(moved.x === 4 && moved.y === 0, "limita movimento ao grid");

const resized = resizePanel(DEFAULT_COCKPIT_LAYOUT[0], -20, 99);
assert(resized.width >= 3 && resized.height <= 12, "limita redimensionamento");

const freePosition = findFirstFreePanelPosition([
  { ...DEFAULT_COCKPIT_LAYOUT[0], width: 4, height: 3 },
  { ...DEFAULT_COCKPIT_LAYOUT[1], x: 4, width: 4, height: 3 },
  { id: "closed", type: "market", x: 0, y: 3, width: 8, height: 7, minimized: false, visible: false, ticker: "PETR4" },
], 8, 7);
assert(freePosition.x === 0 && freePosition.y === 3, "encontra o primeiro espaço livre e ignora painéis fechados");

const reopenedPosition = findFirstFreePanelPosition([
  ...normalizeCockpitLayout([
    { id: "watchlist", type: "watchlist", x: 0, y: 0, width: 4, height: 4, minimized: false, visible: true },
    { id: "market", type: "market", x: 4, y: 0, width: 8, height: 4, minimized: false, visible: true },
    { id: "price", type: "chart", x: 0, y: 4, width: 8, height: 6, minimized: false, visible: true },
    { id: "scanner", type: "scanner", x: 8, y: 4, width: 4, height: 6, minimized: false, visible: true },
  ]),
  { id: "market-PETR4", type: "market", x: 0, y: 30, width: 8, height: 7, minimized: false, visible: false, ticker: "PETR4" },
], 8, 7, "market-PETR4");
assert(reopenedPosition.y === 10, "reposiciona card fechado no primeiro espaço livre ao reabrir");

const restored = restorePanel([
  { id: "price", type: "chart", x: 0, y: 0, width: 4, height: 3, minimized: false, visible: true },
  { id: "scanner", type: "scanner", x: 4, y: 0, width: 4, height: 3, minimized: false, visible: true },
  { id: "closed-card", type: "market", x: 0, y: 40, width: 4, height: 3, minimized: true, visible: false, ticker: "VALE3" },
], "closed-card");
const restoredCard = restored.find((panel) => panel.id === "closed-card");
assert(restoredCard?.visible === true && restoredCard.minimized === false, "reabre o painel restaurado");
assert(restoredCard?.x === 8 && restoredCard.y === 0, "reabre no primeiro espaço livre em vez da posição antiga");

const movedToFreeSpace = movePanelToFreeSpace([
  { id: "left", type: "chart", x: 0, y: 0, width: 4, height: 3, minimized: false, visible: true },
  { id: "right", type: "scanner", x: 4, y: 0, width: 4, height: 3, minimized: false, visible: true },
], "left", 4, 0);
const movedPanel = movedToFreeSpace.find((panel) => panel.id === "left");
assert(movedPanel?.x === 4 && movedPanel.y === 3, "evita sobreposição escolhendo a posição livre mais próxima");

console.log("cockpit layout tests passed");

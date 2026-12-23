export type PanelType = "chart" | "volume" | "indicator" | "scanner" | "context" | "risk" | "watchlist" | "market";

export type PanelLayout = {
  id: string;
  type: PanelType;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  visible: boolean;
  ticker?: string;
};

const GRID_COLUMNS = 12;
const MIN_WIDTH = 3;
const MIN_HEIGHT = 2;
export type PanelPosition = Pick<PanelLayout, "x" | "y">;

export const DEFAULT_COCKPIT_LAYOUT: PanelLayout[] = [
  { id: "price", type: "chart", x: 0, y: 0, width: 8, height: 6, minimized: false, visible: true },
  { id: "scanner", type: "scanner", x: 8, y: 0, width: 4, height: 6, minimized: false, visible: true },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? Math.round(value) : min));
}

function normalizePanel(panel: PanelLayout): PanelLayout {
  const width = clamp(panel.width, MIN_WIDTH, GRID_COLUMNS);
  const height = clamp(panel.height, MIN_HEIGHT, 12);
  return {
    id: panel.id,
    type: panel.type,
    x: clamp(panel.x, 0, GRID_COLUMNS - width),
    y: clamp(panel.y, 0, 999),
    width,
    height,
    minimized: Boolean(panel.minimized),
    visible: panel.visible !== false,
    ...((panel.type === "market" || panel.type === "chart") && panel.ticker ? { ticker: panel.ticker } : {}),
  };
}

export function normalizeCockpitLayout(value: unknown): PanelLayout[] {
  if (!Array.isArray(value)) return DEFAULT_COCKPIT_LAYOUT.map((panel) => ({ ...panel }));
  const accepted = new Set<PanelType>(["chart", "volume", "indicator", "scanner", "context", "risk", "watchlist", "market"]);
  const seen = new Set<string>();
  const result: PanelLayout[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object") continue;
    const panel = candidate as Partial<PanelLayout>;
    if (typeof panel.id !== "string" || seen.has(panel.id) || typeof panel.type !== "string" || !accepted.has(panel.type as PanelType)) continue;
    seen.add(panel.id);
    result.push(normalizePanel({
      id: panel.id,
      type: panel.type as PanelType,
      x: Number(panel.x ?? 0), y: Number(panel.y ?? 0), width: Number(panel.width ?? MIN_WIDTH), height: Number(panel.height ?? MIN_HEIGHT),
      minimized: Boolean(panel.minimized), visible: panel.visible !== false,
      ticker: typeof panel.ticker === "string" ? panel.ticker.trim().toUpperCase().slice(0, 30) : undefined,
    }));
  }
  if (result.length === 0) return DEFAULT_COCKPIT_LAYOUT.map((panel) => ({ ...panel }));
  const arranged: PanelLayout[] = [];
  for (const panel of result) {
    if (panel.visible === false || !arranged.some((other) => other.visible !== false && panelsOverlap(panel, other))) {
      arranged.push(panel);
      continue;
    }
    const position = findFirstFreePanelPosition(arranged, panel.width, panel.height, panel.id);
    arranged.push({ ...panel, ...position });
  }
  return arranged;
}

export function findFirstFreePanelPosition(panels: PanelLayout[], width: number, height: number, ignoredPanelId?: string): PanelPosition {
  const normalizedWidth = clamp(width, MIN_WIDTH, GRID_COLUMNS);
  const normalizedHeight = clamp(height, MIN_HEIGHT, 12);
  const visiblePanels = panels.filter((panel) => panel.visible !== false && panel.id !== ignoredPanelId).map(normalizePanel);
  const overlaps = (x: number, y: number, panel: PanelLayout) => {
    const panelHeight = panel.minimized ? 1 : panel.height;
    return x < panel.x + panel.width && x + normalizedWidth > panel.x && y < panel.y + panelHeight && y + normalizedHeight > panel.y;
  };
  for (let y = 0; y < 1000; y += 1) {
    for (let x = 0; x <= GRID_COLUMNS - normalizedWidth; x += 1) {
      if (!visiblePanels.some((panel) => overlaps(x, y, panel))) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}

export function movePanel(panel: PanelLayout, deltaX: number, deltaY: number): PanelLayout {
  const normalized = normalizePanel(panel);
  return { ...normalized, x: clamp(normalized.x + deltaX, 0, GRID_COLUMNS - normalized.width), y: clamp(normalized.y + deltaY, 0, 999) };
}

function panelsOverlap(left: PanelLayout, right: PanelLayout): boolean {
  const leftHeight = left.minimized ? 1 : left.height;
  const rightHeight = right.minimized ? 1 : right.height;
  return left.x < right.x + right.width && left.x + left.width > right.x
    && left.y < right.y + rightHeight && left.y + leftHeight > right.y;
}

export function layoutHasOverlap(panels: PanelLayout[], panelId: string): boolean {
  const target = panels.find((panel) => panel.id === panelId && panel.visible !== false);
  if (!target) return false;
  return panels.filter((panel) => panel.id !== panelId && panel.visible !== false).some((panel) => panelsOverlap(target, panel));
}

function findNearestFreePanelPosition(panels: PanelLayout[], width: number, height: number, x: number, y: number, ignoredPanelId: string): PanelPosition {
  const normalizedWidth = clamp(width, MIN_WIDTH, GRID_COLUMNS);
  const normalizedHeight = clamp(height, MIN_HEIGHT, 12);
  const requestedX = clamp(x, 0, GRID_COLUMNS - normalizedWidth);
  const requestedY = clamp(y, 0, 999);
  const visiblePanels = panels.filter((panel) => panel.visible !== false && panel.id !== ignoredPanelId).map(normalizePanel);
  const candidates: PanelPosition[] = [];
  for (let candidateY = 0; candidateY < 1000; candidateY += 1) {
    for (let candidateX = 0; candidateX <= GRID_COLUMNS - normalizedWidth; candidateX += 1) {
      const candidate = { x: candidateX, y: candidateY, width: normalizedWidth, height: normalizedHeight, minimized: false } as PanelLayout;
      if (!visiblePanels.some((panel) => panelsOverlap(candidate, panel))) candidates.push({ x: candidateX, y: candidateY });
    }
  }
  candidates.sort((left, right) => {
    const leftDistance = Math.abs(left.x - requestedX) + Math.abs(left.y - requestedY);
    const rightDistance = Math.abs(right.x - requestedX) + Math.abs(right.y - requestedY);
    if (leftDistance !== rightDistance) return leftDistance - rightDistance;
    if (left.y !== right.y) return left.y - right.y;
    const leftSide = left.x >= requestedX ? 0 : 1;
    const rightSide = right.x >= requestedX ? 0 : 1;
    return leftSide - rightSide || left.x - right.x;
  });
  return candidates[0] ?? { x: 0, y: 0 };
}

export function movePanelToFreeSpace(panels: PanelLayout[], panelId: string, x: number, y: number): PanelLayout[] {
  const target = panels.find((panel) => panel.id === panelId);
  if (!target) return panels;
  const normalized = normalizePanel({ ...target, x, y });
  const position = findNearestFreePanelPosition(panels, normalized.width, normalized.height, normalized.x, normalized.y, panelId);
  return normalizeCockpitLayout(panels.map((panel) => panel.id === panelId ? { ...panel, ...position } : panel));
}

export function loadCockpitLayout(value: unknown): PanelLayout[] {
  // The initial layout contains only panels with useful content. Once a user
  // has explicitly opened an auxiliary panel, its saved visibility is part of
  // the workspace preference and must survive a reload.
  const layout = normalizeCockpitLayout(value);
  if (layout.some((panel) => panel.type === "watchlist")) return layout;
  return normalizeCockpitLayout([
    { id: "watchlist", type: "watchlist", x: 0, y: 0, width: 4, height: 4 },
    { id: "market", type: "market", x: 4, y: 0, width: 8, height: 4 },
    ...layout.map((panel) => ({ ...panel, y: panel.y + 4 })),
  ]);
}

export function resizePanel(panel: PanelLayout, deltaWidth: number, deltaHeight: number): PanelLayout {
  const normalized = normalizePanel(panel);
  return { ...normalized, width: clamp(normalized.width + deltaWidth, MIN_WIDTH, GRID_COLUMNS - normalized.x), height: clamp(normalized.height + deltaHeight, MIN_HEIGHT, 12) };
}

export function restorePanel(panels: PanelLayout[], panelId: string): PanelLayout[] {
  const target = panels.find((panel) => panel.id === panelId);
  if (!target) return panels;
  const position = findFirstFreePanelPosition(panels, target.width, target.height, panelId);
  return normalizeCockpitLayout(panels.map((panel) => panel.id === panelId
    ? { ...panel, ...position, visible: true, minimized: false }
    : panel));
}

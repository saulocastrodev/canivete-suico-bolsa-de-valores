import type { PanelLayout, PanelType } from "./cockpitLayout.ts";

export const AUXILIARY_PANEL_TYPES = ["volume", "indicator", "context", "risk"] as const satisfies readonly PanelType[];
export type AuxiliaryPanelType = typeof AUXILIARY_PANEL_TYPES[number];

const LABELS: Record<PanelType, string> = {
  chart: "Gráfico",
  volume: "Volume",
  indicator: "Indicadores",
  scanner: "Desempenho do dia",
  context: "Contexto",
  risk: "Risco",
  watchlist: "Acompanhamento",
  market: "Mercado",
};

export function panelTypeLabel(type: PanelType): string {
  return LABELS[type];
}

export function nextCockpitPanelId(type: AuxiliaryPanelType, panels: Array<Pick<PanelLayout, "id">>): string {
  const ids = new Set(panels.map((panel) => panel.id));
  for (let index = 1; index < 1000; index += 1) {
    const candidate = `${type}-${index}`;
    if (!ids.has(candidate)) return candidate;
  }
  return `${type}-${Date.now()}`;
}

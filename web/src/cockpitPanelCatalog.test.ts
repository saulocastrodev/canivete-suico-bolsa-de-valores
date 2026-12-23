import { AUXILIARY_PANEL_TYPES, nextCockpitPanelId, panelTypeLabel } from "./cockpitPanelCatalog.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

assert(AUXILIARY_PANEL_TYPES.length === 4, "mantém os quatro painéis auxiliares do Cockpit");
assert(panelTypeLabel("volume") === "Volume", "rotula o painel de volume");
assert(panelTypeLabel("indicator") === "Indicadores", "rotula o painel de indicadores");
assert(panelTypeLabel("chart") === "Gráfico", "rotula o painel de gráfico fechado");
assert(panelTypeLabel("scanner") === "Desempenho do dia", "rotula o scanner fechado");
assert(nextCockpitPanelId("volume", []) === "volume-1", "cria o primeiro id auxiliar");
assert(nextCockpitPanelId("volume", [{ id: "volume-1" }]) === "volume-2", "evita colisão de id");
assert(nextCockpitPanelId("volume", [{ id: "volume-2" }, { id: "volume-4" }]) === "volume-1", "preenche o menor slot livre");

console.log("cockpit panel catalog tests passed");

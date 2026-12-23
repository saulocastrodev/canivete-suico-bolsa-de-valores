import { buildScenarioPlanSuggestion, mergeScenarioSuggestion, type ScenarioPlanDraft } from "./cockpitScenarioPlan.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const buy = buildScenarioPlanSuggestion({
  name: "continuação de alta",
  side: "compra",
  entryPrice: 100,
  stopPrice: 98,
  targetPrice: 104,
  confirmation: "sustenta a máxima",
  invalidation: "perde o fundo",
});
assert(buy.side === "compra" && buy.entryPrice === 100 && buy.targetPrice === 104, "monta sugestão de compra");

const sell = buildScenarioPlanSuggestion({
  name: "continuação de baixa",
  side: "venda",
  entryPrice: 100,
  stopPrice: 102,
  targetPrice: 96,
  confirmation: "sustenta a mínima",
  invalidation: "recupera o topo",
});
assert(sell.side === "venda" && sell.stopPrice === 102 && sell.targetPrice === 96, "monta sugestão de venda");

const withoutLevels = buildScenarioPlanSuggestion({ name: "aguardar", confirmation: "dados atualizados", invalidation: "rompimento" });
assert(withoutLevels.entryPrice === null && withoutLevels.stopPrice === null && withoutLevels.targetPrice === null, "não inventa níveis ausentes");

const draft: ScenarioPlanDraft = { side: "venda", entryPrice: 101, stopPrice: null, targetPrice: null, entryReason: "edição manual", invalidation: "" };
const merged = mergeScenarioSuggestion(buy, draft);
assert(merged.side === "venda" && merged.entryPrice === 101, "preserva campos editados");
assert(merged.stopPrice === 98 && merged.targetPrice === 104, "preenche apenas campos ainda vazios");
assert(merged.entryReason === "edição manual", "preserva o motivo editado manualmente");

console.log("cockpit scenario plan tests passed");

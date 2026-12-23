import { buildScenarioPlanSuggestion, type ScenarioPlanDraft } from "./cockpitScenarioPlan.ts";

export type ScenarioPlanSource = {
  name: string;
  side?: "compra" | "venda";
  confirmation: string;
  invalidation: string;
};

export type ScenarioPlanPrefill = ScenarioPlanDraft;

export function buildScenarioPlanPrefill(scenario: ScenarioPlanSource | null): ScenarioPlanPrefill | null {
  if (!scenario) return null;
  const suggestion = buildScenarioPlanSuggestion(scenario);
  return {
    side: suggestion.side,
    entryPrice: suggestion.entryPrice,
    stopPrice: suggestion.stopPrice,
    targetPrice: suggestion.targetPrice,
    entryReason: suggestion.entryReason,
    invalidation: suggestion.invalidation,
  };
}

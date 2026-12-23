export type ScenarioPlanSource = {
  name: string;
  side?: "compra" | "venda";
  entryPrice?: number | null;
  stopPrice?: number | null;
  targetPrice?: number | null;
  confirmation: string;
  invalidation: string;
};

export type ScenarioPlanSuggestion = {
  side: "compra" | "venda" | null;
  entryPrice: number | null;
  stopPrice: number | null;
  targetPrice: number | null;
  entryReason: string;
  invalidation: string;
  sourceName: string;
};

export type ScenarioPlanDraft = Omit<ScenarioPlanSuggestion, "sourceName">;

export function buildScenarioPlanSuggestion(source: ScenarioPlanSource): ScenarioPlanSuggestion {
  return {
    side: source.side ?? null,
    entryPrice: Number.isFinite(source.entryPrice) ? source.entryPrice ?? null : null,
    stopPrice: Number.isFinite(source.stopPrice) ? source.stopPrice ?? null : null,
    targetPrice: Number.isFinite(source.targetPrice) ? source.targetPrice ?? null : null,
    entryReason: [source.name.trim(), source.confirmation.trim()].filter(Boolean).join(" · ").slice(0, 500),
    invalidation: source.invalidation.trim().slice(0, 500),
    sourceName: source.name.trim(),
  };
}

export function mergeScenarioSuggestion(suggestion: ScenarioPlanSuggestion, draft: ScenarioPlanDraft): ScenarioPlanDraft {
  return {
    side: draft.side ?? suggestion.side,
    entryPrice: draft.entryPrice ?? suggestion.entryPrice,
    stopPrice: draft.stopPrice ?? suggestion.stopPrice,
    targetPrice: draft.targetPrice ?? suggestion.targetPrice,
    entryReason: draft.entryReason.trim() || suggestion.entryReason,
    invalidation: draft.invalidation.trim() || suggestion.invalidation,
  };
}

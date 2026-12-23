export type CockpitPlanState = "empty" | "suggested" | "ready" | "invalidated";

export type CockpitStudyContext = {
  ticker: string;
  revision: number;
  planState: CockpitPlanState;
  invalidationReason: string | null;
};

export function selectCockpitTicker(current: CockpitStudyContext, ticker: string): CockpitStudyContext {
  const normalizedTicker = ticker.trim().toUpperCase();
  if (!normalizedTicker || normalizedTicker === current.ticker) return current;
  const hasPlan = current.planState === "suggested" || current.planState === "ready";
  return {
    ticker: normalizedTicker,
    revision: current.revision + 1,
    planState: hasPlan ? "invalidated" : "empty",
    invalidationReason: hasPlan ? "ativo alterado" : null,
  };
}

export function invalidateCockpitPlan(current: CockpitStudyContext, reason: string): CockpitStudyContext {
  const hasPlan = current.planState === "suggested" || current.planState === "ready";
  if (!hasPlan) return current;
  return { ...current, planState: "invalidated", invalidationReason: reason.trim() || "contexto alterado" };
}

export type TradePlanSummaryInput = {
  ticker: string;
  side: string;
  quantity: number;
  entry_price: number;
  stop_price: number;
  target_price: number;
  risk_per_unit: number;
  max_loss: number;
  estimated_cost: number;
  reward_risk: number;
  execution_model: string;
  entry_reason?: string;
  invalidation?: string;
};

export type TradePlanSummary = {
  ticker: string;
  sideLabel: string;
  quantity: number;
  entryPrice: number;
  stopPrice: number;
  targetPrice: number;
  riskPerUnit: number;
  maxLoss: number;
  estimatedCost: number;
  rewardRisk: number;
  entryReason: string;
  invalidation: string;
  executionModel: string;
};

export function buildTradePlanSummary(plan: TradePlanSummaryInput | null | undefined, ticker: string): TradePlanSummary | null {
  if (!plan || plan.ticker.trim().toUpperCase() !== ticker.trim().toUpperCase()) return null;
  const numericValues = [plan.quantity, plan.entry_price, plan.stop_price, plan.target_price, plan.risk_per_unit, plan.max_loss, plan.estimated_cost, plan.reward_risk];
  if (!numericValues.every((value) => Number.isFinite(value))) return null;
  return {
    ticker: plan.ticker,
    sideLabel: plan.side === "compra" ? "Compra" : "Venda",
    quantity: plan.quantity,
    entryPrice: plan.entry_price,
    stopPrice: plan.stop_price,
    targetPrice: plan.target_price,
    riskPerUnit: plan.risk_per_unit,
    maxLoss: plan.max_loss,
    estimatedCost: plan.estimated_cost,
    rewardRisk: plan.reward_risk,
    executionModel: plan.execution_model?.trim() || "paper · preço de referência; sem fila ou liquidez real",
    entryReason: plan.entry_reason?.trim() ?? "",
    invalidation: plan.invalidation?.trim() ?? "",
  };
}

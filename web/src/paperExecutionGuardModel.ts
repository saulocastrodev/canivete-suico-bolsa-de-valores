import { buildPaperOrderPreflight } from "./paperOrderPreflightModel.ts";
import { buildPaperPlanConsistency } from "./paperOrderConsistencyModel.ts";

export type PaperExecutionGuardInput = {
  side: "buy" | "sell";
  quantity: number;
  price: number;
  cash?: number;
  maxOrderValue?: number;
  dailyLossRemaining?: number;
  plannedMaxLoss?: number | null;
  plannedSide?: string | null;
  plannedQuantity?: number | null;
  plannedEntryPrice?: number | null;
  plannedStopPrice?: number | null;
  plannedTargetPrice?: number | null;
  tickSize?: number | null;
  positionQuantity?: number;
};

export function buildPaperExecutionGuard(input: PaperExecutionGuardInput) {
  const consistency = buildPaperPlanConsistency({
    orderSide: input.side,
    orderQuantity: input.quantity,
    orderPrice: input.price,
    plannedSide: input.plannedSide,
    plannedQuantity: input.plannedQuantity,
    plannedEntryPrice: input.plannedEntryPrice,
    plannedStopPrice: input.plannedStopPrice,
    plannedTargetPrice: input.plannedTargetPrice,
    tickSize: input.tickSize,
  });
  const hasValuation = Number.isFinite(input.cash) && Number.isFinite(input.maxOrderValue) && Number.isFinite(input.dailyLossRemaining);
  const preflight = hasValuation ? buildPaperOrderPreflight({
    side: input.side,
    quantity: input.quantity,
    price: input.price,
    cash: input.cash as number,
    maxOrderValue: input.maxOrderValue as number,
    dailyLossRemaining: input.dailyLossRemaining as number,
    plannedMaxLoss: input.plannedMaxLoss,
    positionQuantity: input.positionQuantity,
  }) : null;
  const failedChecks = preflight?.checks.filter((check) => !check.ok).map((check) => check.label.toLowerCase()) ?? [];
  const reasons = [...consistency.warnings, ...failedChecks].filter((reason, index, all) => all.indexOf(reason) === index);
  return { consistency, preflight, reasons, ready: reasons.length === 0 };
}

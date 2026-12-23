import { prioritizePlanReviews, reviewPlanAdherence, summarizePlanAdherence } from "./planAdherenceModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const inside = reviewPlanAdherence({ side: "buy", price: 100.2, realized_pnl: 8, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } });
assert(inside.label === "dentro do plano", "aceita execução próxima da entrada planejada");

const outside = reviewPlanAdherence({ side: "buy", price: 102, realized_pnl: 2, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } });
assert(outside.label === "entrada desviada", "sinaliza entrada distante do plano");

const exceeded = reviewPlanAdherence({ side: "buy", price: 100, realized_pnl: -12, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } });
assert(exceeded.label === "perda acima do risco" && exceeded.riskExceeded === true, "sinaliza perda acima do risco máximo");

const exitAtTarget = reviewPlanAdherence({ side: "sell", price: 104.1, realized_pnl: 8, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } });
assert(exitAtTarget.label === "dentro do plano" && exitAtTarget.exitDeviationPct !== null, "aceita saída próxima do alvo planejado");

const exitOutside = reviewPlanAdherence({ side: "sell", price: 101, realized_pnl: 1, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } });
assert(exitOutside.label === "saída desviada", "sinaliza saída distante do alvo e do stop");

const summary = summarizePlanAdherence([
  { side: "buy", price: 100, realized_pnl: 4, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } },
  { side: "buy", price: 102, realized_pnl: -12, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } },
  { price: 100, realized_pnl: 0, plan: null },
]);
assert(summary.total === 2 && summary.withinPlan === 1 && summary.outsidePlan === 1 && summary.lossesBeyondRisk === 1, "resume aderência sem contar trades sem plano");

const prioritized = prioritizePlanReviews([
  { id: 1, side: "buy", price: 100, realized_pnl: 4, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } },
  { id: 2, side: "buy", price: 102, realized_pnl: -12, plan: { side: "compra", entry_price: 100, stop_price: 98, target_price: 104, max_loss: 10 } },
]);
assert(prioritized[0].id === 2, "prioriza desvios e perdas acima do risco para revisão");

console.log("plan adherence tests passed");

import { buildPaperExecutionGuard } from "./paperExecutionGuardModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const base = {
  side: "buy" as const,
  quantity: 2,
  price: 100,
  cash: 1000,
  maxOrderValue: 500,
  dailyLossRemaining: 100,
  plannedMaxLoss: 20,
  plannedSide: "compra",
  plannedQuantity: 2,
  plannedEntryPrice: 100,
  plannedStopPrice: 95,
  plannedTargetPrice: 110,
  positionQuantity: 0,
};

const ready = buildPaperExecutionGuard(base);
assert(ready.ready, "aceita uma operação coerente dentro dos limites");
assert(ready.reasons.length === 0, "não cria bloqueios artificiais");

const mismatched = buildPaperExecutionGuard({ ...base, plannedQuantity: 1 });
assert(!mismatched.ready, "bloqueia divergência entre plano e ordem");
assert(mismatched.reasons.includes("a quantidade foi alterada"), "explica a divergência do plano");

const overLimit = buildPaperExecutionGuard({ ...base, plannedMaxLoss: 120 });
assert(!overLimit.ready, "bloqueia risco acima do limite diário");
assert(overLimit.reasons.includes("limite de perda"), "explica o limite de perda");

const withoutValuation = buildPaperExecutionGuard({ ...base, cash: undefined, maxOrderValue: undefined, dailyLossRemaining: undefined });
assert(withoutValuation.preflight === null, "não inventa limites quando a conta ainda não foi avaliada");
assert(withoutValuation.ready, "mantém a consistência do plano mesmo sem avaliação de conta");

console.log("paper execution guard model tests passed");

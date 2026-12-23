import { buildPaperPlanConsistency } from "./paperOrderConsistencyModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const changed = buildPaperPlanConsistency({ orderSide: "sell", orderQuantity: 2, orderPrice: 105, plannedSide: "compra", plannedQuantity: 1, plannedEntryPrice: 100 });
assert(changed.hasPlan, "reconhece um plano preparado");
assert(!changed.aligned, "detecta alterações na ordem");
assert(changed.warnings.length === 3, "explica todas as divergências");

const aligned = buildPaperPlanConsistency({ orderSide: "buy", orderQuantity: 1, orderPrice: 100, plannedSide: "compra", plannedQuantity: 1, plannedEntryPrice: 100 });
assert(aligned.aligned, "mantém o plano quando os dados coincidem");

const invalidTick = buildPaperPlanConsistency({ orderSide: "buy", orderQuantity: 1, orderPrice: 5800.25, plannedSide: "compra", plannedQuantity: 1, plannedEntryPrice: 5800.5, plannedStopPrice: 5799.5, plannedTargetPrice: 5801.5, tickSize: 0.5 });
assert(!invalidTick.aligned, "bloqueia preço de futuro fora do tick");
assert(invalidTick.warnings.some((warning) => warning.includes("tick")), "explica o tick inválido");

console.log("paper order consistency model tests passed");

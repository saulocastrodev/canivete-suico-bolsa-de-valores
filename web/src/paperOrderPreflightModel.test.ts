import { buildPaperOrderPreflight } from "./paperOrderPreflightModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const blocked = buildPaperOrderPreflight({ side: "buy", quantity: 10, price: 20, cash: 100, maxOrderValue: 500, dailyLossRemaining: 50, plannedMaxLoss: 60 });
assert(blocked.orderValue === 200, "calcula o valor da ordem");
assert(!blocked.ready, "bloqueia visualmente uma ordem acima do risco disponível");
assert(blocked.checks.find((check) => check.key === "risk")?.ok === false, "identifica o limite de perda");

const ready = buildPaperOrderPreflight({ side: "sell", quantity: 1, price: 20, cash: 0, maxOrderValue: 500, dailyLossRemaining: 50 });
assert(ready.ready, "permite venda dentro dos limites sem exigir caixa");
assert(!ready.hasPlan, "indica quando não há plano preparado");

const noPosition = buildPaperOrderPreflight({ side: "sell", quantity: 2, price: 20, cash: 0, maxOrderValue: 500, dailyLossRemaining: 50, positionQuantity: 1 });
assert(!noPosition.ready, "sinaliza venda acima da posição disponível");
assert(noPosition.checks.find((check) => check.key === "position")?.ok === false, "identifica posição insuficiente");

console.log("paper order preflight model tests passed");

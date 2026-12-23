import { invalidateCockpitPlan, selectCockpitTicker, type CockpitStudyContext } from "./cockpitStudyContext.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const assertEquals = (actual: unknown, expected: unknown, message: string) => {
  assert(actual === expected, `${message}: esperado ${String(expected)}, recebido ${String(actual)}`);
};

const ready: CockpitStudyContext = {
  ticker: "PETR4.SA",
  revision: 3,
  planState: "ready",
  invalidationReason: null,
};

const changed = selectCockpitTicker(ready, "VALE3.SA");
assertEquals(changed.ticker, "VALE3.SA", "troca o ativo oficial do estudo");
assertEquals(changed.revision, 4, "incrementa a revisão ao trocar de ativo");
assertEquals(changed.planState, "invalidated", "invalida o plano ao trocar de ativo");
assertEquals(changed.invalidationReason, "ativo alterado", "explica a invalidação do plano");

const same = selectCockpitTicker(ready, "PETR4.SA");
assertEquals(same.revision, 3, "preserva a revisão do mesmo ativo");
assertEquals(same.planState, "ready", "preserva o plano do mesmo ativo");

const empty = invalidateCockpitPlan({ ...ready, planState: "empty" }, "dados atualizados");
assertEquals(empty.planState, "empty", "não cria invalidação para contexto sem plano");
assertEquals(empty.invalidationReason, null, "não registra motivo sem plano");
assert(empty.ticker === "PETR4.SA", "mantém o ativo ao invalidar o plano");

console.log("cockpit study context tests passed");

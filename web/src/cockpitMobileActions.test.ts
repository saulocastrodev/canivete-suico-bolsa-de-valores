import { buildCockpitMobileActions } from "./cockpitMobileActions.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const blocked = buildCockpitMobileActions({ dataReady: false, planReady: true, preflightReady: true, orderStatus: null });
assert(blocked.buy.disabled && blocked.sell.disabled, "bloqueia ações quando os dados não estão prontos");
assert(blocked.nextAction === "corrigir bloqueios", "orienta corrigir bloqueios");

const ready = buildCockpitMobileActions({ dataReady: true, planReady: true, preflightReady: true, orderStatus: null });
assert(!ready.buy.disabled && !ready.sell.disabled, "mantém compra e venda acessíveis");
assert(ready.nextAction === "revisar plano", "orienta revisar antes de simular");

const accepted = buildCockpitMobileActions({ dataReady: true, planReady: true, preflightReady: true, orderStatus: "executed" });
assert(accepted.nextAction === "anotar resultado", "orienta revisão depois da execução");

console.log("cockpit mobile actions tests passed");

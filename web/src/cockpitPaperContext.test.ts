import { buildPaperMarketContext, canOpenPaperOrder, confirmPaperSessionContext, paperOrderAvailabilityReason } from "./cockpitPaperContext.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const context = buildPaperMarketContext({
  data_state: "ready",
  quality: "usable",
  capabilities: { intraday: true },
  observation_count: 42,
  timestamp_precision: "intraday",
  last_timestamp: "2026-12-05T14:35:00-03:00",
  source: "feed intraday de teste",
  flow_proxy: { classification: "comprador" },
});

assert(context.data_state === "ready", "preserva o estado do card");
assert(context.executable_quote, "marca o contexto intraday como executável");
assert(context.candle_count === 42, "preserva a quantidade de observações");
assert(context.last_timestamp?.includes("14:35"), "preserva o último horário do card");
assert(context.source === "feed intraday de teste", "preserva a fonte usada no card");
assert(context.flow_classification === "comprador", "preserva a classificação educativa do fluxo");
assert(canOpenPaperOrder(context), "permite paper trade somente com intraday utilizável");
assert(paperOrderAvailabilityReason(context) === null, "não há bloqueio quando o contexto é executável");

const limited = buildPaperMarketContext({
  data_state: "limited",
  quality: "dated",
  capabilities: { intraday: false },
  observation_count: 42,
  timestamp_precision: "date",
  last_timestamp: "2026-12-05",
});
assert(!limited.executable_quote, "não transforma histórico diário em cotação executável");
assert(!canOpenPaperOrder(limited), "bloqueia paper trade quando o card usa histórico diário");
assert(paperOrderAvailabilityReason(limited) === "os dados do mercado ainda não estão prontos", "explica por que o histórico limitado foi bloqueado");

assert(paperOrderAvailabilityReason({ ...context, session_status: "closed" }) === "a sessão de negociação está encerrada", "bloqueia sessão explicitamente encerrada");
assert(paperOrderAvailabilityReason({ ...context, freshness: "stale" }) === "a cotação está obsoleta ou sem horário confiável", "explica cotação obsoleta");
assert(confirmPaperSessionContext({ ...context, session_status: "not_provided" }, true).session_status === "confirmed", "confirma a sessão paper no contexto da ordem");

console.log("cockpit paper context tests passed");

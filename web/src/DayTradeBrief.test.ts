import { buildDayTradeBriefViewModel, buildTradeReadinessView } from "./dayTradeBriefModel.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const usable = buildDayTradeBriefViewModel(
  { source: "Yahoo Finance", last_timestamp: "2026-12-04T14:30:00Z", candle_count: 42, quality: "usable", freshness: "fresh", volume_available: true, executable_quote: true, session_status: "aberta", limitations: [] },
  [{ name: "Continuação", summary: "Preço acima da média", evidence: ["EMA alinhada"], confirmation: "volume confirma", invalidation: "perde a mínima" }],
  ["EMA 9 acima da EMA 21"],
  "tendência + VWAP",
  "compra",
);
assert(usable.trustLabel === "Dados utilizáveis", "mostra o nível de confiança");
assert(usable.metadata.includes("42 candles"), "mostra a quantidade de candles");
assert(usable.metadata.includes("sessão aberta"), "mostra o estado da sessão");
assert(usable.metadata.includes("dado fresco"), "mostra o frescor do dado");
assert(usable.scenarios[0].confirmation === "volume confirma", "mostra confirmação");
assert(usable.scenarios[0].invalidation === "perde a mínima", "mostra invalidação");
assert(!usable.actions.some((action) => /comprar|vender/i.test(action)), "não cria botão de compra ou venda automática");

const usableReadiness = buildTradeReadinessView(
  { source: "Yahoo Finance", last_timestamp: "2026-12-04T14:30:00Z", candle_count: 42, quality: "usable", freshness: "fresh", volume_available: true, executable_quote: true, session_status: "aberta", limitations: [] },
  usable.scenarios,
  "compra",
);
assert(usableReadiness.tone === "attention", "mantém a leitura como atenção, não como recomendação");
assert(usableReadiness.nextAction.includes("confirmação"), "indica a confirmação necessária antes do plano");
assert(usableReadiness.steps.some((step) => step.key === "dados" && step.status === "ok"), "confirma que os dados estão prontos");

const unknownSession = buildTradeReadinessView(
  { source: "Yahoo Finance", last_timestamp: "2026-12-04T14:30:00Z", candle_count: 42, quality: "usable", freshness: "fresh", volume_available: true, executable_quote: true, session_status: "not_provided", limitations: [] },
  usable.scenarios,
  "compra",
);
assert(unknownSession.steps.some((step) => step.key === "dados" && step.status === "blocked"), "não libera prontidão sem sessão confirmada");
assert(unknownSession.nextAction.includes("sessão"), "orienta confirmar a sessão quando o horário é desconhecido");

const blockedReadiness = buildTradeReadinessView(
  { source: "histórico diário", last_timestamp: null, candle_count: 12, quality: "insufficient", freshness: "unknown", volume_available: false, executable_quote: false, session_status: "not_provided", limitations: ["sem candles intraday"] },
  [],
  "aguardar",
);
assert(blockedReadiness.tone === "blocked", "bloqueia a montagem quando a base não é utilizável");
assert(blockedReadiness.nextAction.includes("não montar"), "explica para não montar o plano ainda");
assert(blockedReadiness.steps.some((step) => step.key === "cotacao" && step.status === "blocked"), "identifica a ausência de cotação executável");

const limited = buildDayTradeBriefViewModel(
  { source: "Yahoo Finance", last_timestamp: null, candle_count: 12, quality: "insufficient", freshness: "unknown", volume_available: false, executable_quote: false, session_status: "not_provided", limitations: ["volume não disponível", "proxy educativo"] },
  [], [], "sem alinhamento", "aguardar",
);
assert(limited.trustLabel === "Dados insuficientes", "sinaliza dados insuficientes");
assert(limited.limitations.join(" ").includes("volume não disponível"), "exibe limitações");

console.log("day trade brief tests passed");

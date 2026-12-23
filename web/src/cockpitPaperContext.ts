export type PaperMarketContext = {
  data_state: string;
  quality: string;
  executable_quote: boolean;
  candle_count: number;
  timestamp_precision: string;
  freshness?: string | null;
  last_timestamp: string | null;
  source?: string | null;
  session_status?: string | null;
  flow_classification?: string | null;
};

type MarketTrustSnapshot = {
  data_state: string;
  quality: string;
  capabilities?: { intraday?: boolean };
  observation_count: number;
  timestamp_precision: string;
  freshness?: string;
  last_timestamp: string | null;
  source?: string | null;
  session_status?: string | null;
  flow_proxy?: { classification?: string | null } | null;
};

export function buildPaperMarketContext(market: MarketTrustSnapshot): PaperMarketContext {
  return {
    data_state: market.data_state,
    quality: market.quality,
    executable_quote: Boolean(market.capabilities?.intraday && market.data_state === "ready"),
    candle_count: market.observation_count,
    timestamp_precision: market.timestamp_precision,
    freshness: market.freshness,
    last_timestamp: market.last_timestamp,
    ...(market.source ? { source: market.source } : {}),
    ...(market.session_status ? { session_status: market.session_status } : {}),
    ...(market.flow_proxy?.classification ? { flow_classification: market.flow_proxy.classification } : {}),
  };
}

export function canOpenPaperOrder(context: PaperMarketContext | undefined): boolean {
  return paperOrderAvailabilityReason(context) === null;
}

export function confirmPaperSessionContext(context: PaperMarketContext, canPaperTrade: boolean): PaperMarketContext {
  if (!canPaperTrade) return context;
  const status = (context.session_status ?? "").toLowerCase();
  if (["closed", "market_closed", "not_trading", "fechado", "fora_do_pregao", "replay"].includes(status)) return context;
  if (status === "open" || status === "confirmed") return context;
  return { ...context, session_status: "confirmed" };
}

export function paperOrderAvailabilityReason(context: PaperMarketContext | undefined): string | null {
  if (!context) return "dados do mercado indisponíveis";
  if (context.data_state !== "ready") return "os dados do mercado ainda não estão prontos";
  if (context.quality !== "usable") return "a qualidade do histórico não é suficiente";
  if (!context.executable_quote) return "não há cotação intraday executável";
  if (context.candle_count < 1) return "não há candles intraday suficientes";
  if (["closed", "market_closed", "not_trading", "fechado", "fora_do_pregao"].includes((context.session_status ?? "").toLowerCase())) return "a sessão de negociação está encerrada";
  if ((context.session_status ?? "").toLowerCase() === "replay" || (context.source ?? "").toLowerCase() === "replay histórico local") return "o replay histórico é somente para estudo e não permite lançar simulações";
  if (context.freshness === "stale" || context.freshness === "unknown") return "a cotação está obsoleta ou sem horário confiável";
  if (context.freshness !== undefined && context.freshness !== null && context.freshness !== "fresh" && context.freshness !== "delayed") return "o frescor da cotação não foi confirmado";
  return null;
}

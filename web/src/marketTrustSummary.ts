export type MarketTrustSummaryInput = {
  data_state: string;
  quality: string;
  freshness: string;
  session_status?: string | null;
  observation_count: number;
  period: string;
  effective_period?: string;
  timestamp_precision: string;
};

function freshnessLabel(value: string): string {
  return ({ fresh: "fresco", delayed: "atrasado", stale: "obsoleto", dated: "histórico datado" } as Record<string, string>)[value] ?? "não informado";
}

function sessionLabel(value: string | null | undefined): string {
  return ({ open: "aberta", aberta: "aberta", closed: "fechada", fechada: "fechada", pre_abertura: "pré-abertura", pos_fechamento: "pós-fechamento", not_provided: "não informada", unknown: "não verificada" } as Record<string, string>)[value ?? "unknown"] ?? value ?? "não verificada";
}

export function buildMarketTrustSummary(input: MarketTrustSummaryInput) {
  const label = input.data_state === "ready" ? "Dados prontos" : input.data_state === "limited" ? "Dados limitados" : "Dados indisponíveis";
  const period = input.effective_period && input.effective_period !== input.period ? `${input.effective_period} (solicitada: ${input.period})` : input.effective_period ?? input.period;
  return {
    label,
    detail: `${input.observation_count} observações · janela ${period} · precisão ${input.timestamp_precision === "intraday" ? "intraday" : input.timestamp_precision === "date" ? "diária" : "não informada"} · frescor ${freshnessLabel(input.freshness)} · sessão ${sessionLabel(input.session_status)}`,
  };
}

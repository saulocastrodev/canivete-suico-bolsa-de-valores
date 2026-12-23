export type DataTrustView = {
  source: string;
  last_timestamp: string | null;
  candle_count: number;
  quality: string;
  freshness: "fresh" | "delayed" | "stale" | "unknown";
  volume_available: boolean;
  executable_quote: boolean;
  session_status?: string | null;
  limitations: string[];
};

export type TradeScenarioView = { name: string; summary: string; evidence: string[]; confirmation: string; invalidation: string };
export type DayTradeBriefViewModel = { trustLabel: string; metadata: string; limitations: string[]; scenarios: TradeScenarioView[]; actions: string[] };
export type TradeReadinessStep = { key: "dados" | "cotacao" | "cenario"; label: string; status: "ok" | "attention" | "blocked"; detail: string };
export type TradeReadinessView = { tone: "attention" | "blocked"; label: string; nextAction: string; steps: TradeReadinessStep[] };

function freshnessLabel(freshness: DataTrustView["freshness"]): string {
  return freshness === "fresh" ? "fresco" : freshness === "delayed" ? "atrasado" : freshness === "stale" ? "obsoleto" : "sem horário confirmado";
}

function sessionLabel(sessionStatus: DataTrustView["session_status"]): string {
  const normalized = (sessionStatus ?? "").trim().toLowerCase();
  if (["aberta", "open", "trading"].includes(normalized)) return "aberta";
  if (["fechada", "closed", "market_closed", "not_trading"].includes(normalized)) return "encerrada";
  if (normalized === "open" || normalized === "aberta") return "aberta";
  return "não confirmada";
}

export function buildDayTradeBriefViewModel(dataTrust: DataTrustView, scenarios: TradeScenarioView[], explanation: string[], setup: string, signal: string): DayTradeBriefViewModel {
  const trustLabel = dataTrust.quality === "usable" ? "Dados utilizáveis" : dataTrust.quality === "limited" ? "Dados limitados" : "Dados insuficientes";
  const metadata = `${dataTrust.source} · ${dataTrust.candle_count} candles${dataTrust.last_timestamp ? ` · último ${dataTrust.last_timestamp}` : ""} · dado ${freshnessLabel(dataTrust.freshness)} · sessão ${sessionLabel(dataTrust.session_status)}${dataTrust.volume_available ? " · volume disponível" : " · volume ausente"}`;
  return { trustLabel, metadata, limitations: dataTrust.limitations, scenarios, actions: [signal, setup, ...explanation] };
}

export function buildTradeReadinessView(dataTrust: DataTrustView, scenarios: TradeScenarioView[], signal: string): TradeReadinessView {
  const sessionStatus = (dataTrust.session_status ?? "").trim().toLowerCase();
  const sessionReady = ["aberta", "open", "trading"].includes(sessionStatus);
  const dataReady = dataTrust.quality === "usable" && dataTrust.candle_count >= 20 && dataTrust.freshness !== "stale" && dataTrust.freshness !== "unknown" && sessionReady;
  const quoteReady = dataTrust.executable_quote;
  const scenarioReady = scenarios.length > 0 && signal !== "aguardar";
  const steps: TradeReadinessStep[] = [
    {
      key: "dados",
      label: "Dados",
      status: dataReady ? "ok" : "blocked",
      detail: dataReady ? "amostra, horário e sessão suficientes para estudar" : sessionReady ? "a amostra ou o horário do dado ainda não sustentam o estudo" : "a sessão de negociação ainda não foi confirmada",
    },
    {
      key: "cotacao",
      label: "Cotação",
      status: quoteReady ? "ok" : "blocked",
      detail: quoteReady ? "há preço intraday executável para simulação" : "não há preço intraday executável nesta leitura",
    },
    {
      key: "cenario",
      label: "Cenário",
      status: scenarioReady ? "attention" : "blocked",
      detail: scenarioReady ? "há hipótese direcional; confirme antes de montar" : "aguarde alinhamento antes de preparar entrada, stop e alvo",
    },
  ];
  const blocked = steps.some((step) => step.status === "blocked");
  return {
    tone: blocked ? "blocked" : "attention",
    label: blocked ? "Ainda não montar" : "Montar sob confirmação",
    nextAction: blocked ? (sessionReady ? "Ainda não montar o plano; corrija os itens bloqueados." : "Ainda não montar o plano; confirme a sessão de negociação e corrija os itens bloqueados.") : "Faça a confirmação do cenário e só então revise entrada, stop e alvo.",
    steps,
  };
}

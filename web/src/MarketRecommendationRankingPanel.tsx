import { useEffect, useRef, useState, type FormEvent } from "react";

type Horizon = "curto" | "medio" | "longo";
type RecommendationEntry = {
  rank: number;
  ticker: string;
  score: number | null;
  component_scores: { prediction: number | null; technical: number | null; fundamental: number | null };
  coverage_pct: number;
  signal: string;
  abstain: boolean;
  model: string | null;
  confidence_pct: number | null;
  predicted_return_pct: number | null;
  predicted_direction: string | null;
  expected_return_pct: number | null;
  hit_rate_pct: number | null;
  max_drawdown_pct: number | null;
  observations: number;
  technical_classification: string | null;
  fundamental_source: string | null;
  fundamental_cached_at: string | null;
  fundamental_metrics: Record<string, number | null>;
  fundamental_warnings: string[];
  evidence: string[];
  risks: string[];
};
type RankingPayload = {
  market: string;
  horizon: Horizon;
  candidate_count: number;
  returned_count: number;
  weights: Record<string, number>;
  entries: RecommendationEntry[];
  note: string;
};
type Props = { markets: string[]; authenticated: boolean; onLogin: () => void };

const horizons: Array<{ id: Horizon; label: string }> = [
  { id: "curto", label: "Curto prazo" },
  { id: "medio", label: "Médio prazo" },
  { id: "longo", label: "Longo prazo" },
];

const formatNumber = (value: number | null | undefined, suffix = "") =>
  value !== null && value !== undefined && Number.isFinite(value) ? `${value.toFixed(1)}${suffix}` : "n/d";

const formatMetric = (value: number | null | undefined, suffix = "") =>
  value !== null && value !== undefined && Number.isFinite(value) ? `${value.toFixed(2)}${suffix}` : "n/d";

export function MarketRecommendationRankingPanel({ markets, authenticated, onLogin }: Props) {
  const [horizon, setHorizon] = useState<Horizon>("curto");
  const [limit, setLimit] = useState("5");
  const [tickerFilter, setTickerFilter] = useState("");
  const [result, setResult] = useState<RankingPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestVersion = useRef(0);
  const inFlightRequests = useRef(0);
  const marketKey = markets.slice().sort().join(",");

  useEffect(() => {
    requestVersion.current += 1;
    setResult(null);
    setError("");
  }, [marketKey]);

  async function generateRanking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!authenticated) {
      onLogin();
      return;
    }
    const parsedLimit = Number(limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 20) {
      setError("Informe um número inteiro entre 1 e 20.");
      return;
    }

    inFlightRequests.current += 1;
    setLoading(true);
    setError("");
    const currentVersion = ++requestVersion.current;
    try {
      const response = await fetch("/api/market/recommendation-ranking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ markets, horizon, limit: parsedLimit, ticker: tickerFilter.trim().toUpperCase().replace("/", "") || null }),
      });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as RankingPayload & { detail?: unknown } : {} as RankingPayload & { detail?: unknown };
      if (!response.ok || !Array.isArray(data.entries)) {
        const detail = typeof data.detail === "string" ? data.detail : "Não foi possível calcular o ranking selecionado.";
        throw new Error(detail);
      }
      if (currentVersion === requestVersion.current) setResult(data as RankingPayload);
    } catch (requestError) {
      if (currentVersion === requestVersion.current) {
        setError(requestError instanceof TypeError ? "Não foi possível conectar à API." : requestError instanceof Error ? requestError.message : "Falha ao calcular o ranking.");
        setResult(null);
      }
    } finally {
      inFlightRequests.current = Math.max(0, inFlightRequests.current - 1);
      setLoading(inFlightRequests.current > 0);
    }
  }

  return <section className="market-recommendation-panel" aria-label="Ranking preditivo por mercado">
    <div className="market-recommendation-heading">
      <div><span className="eyebrow">estudo quantitativo</span><h2>Quais ativos merecem atenção?</h2><p>Combine previsão validada, análise técnica e fundamentos disponíveis para o mercado selecionado.</p></div>
      <form className="market-recommendation-controls" onSubmit={(event) => void generateRanking(event)}>
        <label>Horizonte<select value={horizon} onChange={(event) => { setHorizon(event.target.value as Horizon); setResult(null); }} disabled={loading}>{horizons.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <label>Quantidade de ativos<input type="number" min="1" max="20" step="1" required value={limit} onChange={(event) => { setLimit(event.target.value); setResult(null); }} disabled={loading} /></label>
        <label>Filtrar pares cripto (opcional)<input value={tickerFilter} onChange={(event) => { setTickerFilter(event.target.value); setResult(null); }} placeholder="BRL, USD, USDT ou BTC/BRL" disabled={loading} /></label>
        <button type="submit" className="primary-small-button" disabled={loading}>{loading ? "Analisando mercado…" : "Gerar ranking"}</button>
      </form>
    </div>
    {!authenticated && <p className="field-help">Entre na sua conta para executar os modelos preditivos.</p>}
    {error && <div className="error-box" role="alert">{error}</div>}
    {loading && <p className="field-help" role="status">Avaliando o universo do mercado, modelos e fundamentos. Isso pode levar alguns instantes.</p>}
    {result && <div className="market-recommendation-results">
      <div className="market-recommendation-summary"><strong>{result.market} · {horizons.find((item) => item.id === result.horizon)?.label}</strong><span>{result.returned_count} de {result.candidate_count} ativos · pesos: previsão {result.weights.prediction}% · técnica {result.weights.technical}% · fundamentos {result.weights.fundamental}%</span></div>
      {result.entries.length === 0 ? <p className="field-help">Não foram encontrados ativos com dados suficientes para este mercado e horizonte.</p> : <div className="market-recommendation-list">{result.entries.map((entry) => <article className="market-recommendation-row" key={entry.ticker}>
        <div className="market-recommendation-row-heading"><span className="ranking-position">{entry.rank}</span><div><strong>{entry.ticker}</strong><small className={`classification ${entry.abstain ? "neutro" : entry.signal.includes("atenção") ? "atenção" : entry.signal.includes("favorável") ? "favorável" : "neutro"}`}>{entry.signal}</small></div><span className="market-recommendation-total">{formatNumber(entry.score)}<small>/100</small></span></div>
        <div className="market-recommendation-scores"><span>Previsão <b>{formatNumber(entry.component_scores.prediction)}</b></span><span>Técnica <b>{formatNumber(entry.component_scores.technical)}</b></span><span>Fundamental <b>{formatNumber(entry.component_scores.fundamental)}</b></span><span>Cobertura <b>{formatNumber(entry.coverage_pct, "%")}</b></span></div>
        <p className="market-recommendation-model">{entry.model ? `Modelo ${entry.model}` : "Modelo indisponível"} · projeção {entry.predicted_direction ?? "n/d"} {formatNumber(entry.predicted_return_pct, "%")} · confiança {formatNumber(entry.confidence_pct, "%")} · amostra {entry.observations} · retorno histórico OOS {formatNumber(entry.expected_return_pct, "%")} · acerto {formatNumber(entry.hit_rate_pct, "%")} · drawdown {formatNumber(entry.max_drawdown_pct, "%")}</p>
        {Object.values(entry.fundamental_metrics).some((value) => value !== null && value !== undefined) && <p className="market-recommendation-fundamentals">Fundamentos ({entry.fundamental_source ?? "fonte não informada"}{entry.fundamental_cached_at ? ` · cache consultado ${new Date(entry.fundamental_cached_at).toLocaleString("pt-BR")}` : ""}): P/L {formatMetric(entry.fundamental_metrics.trailing_pe)} · P/VP {formatMetric(entry.fundamental_metrics.price_to_book)} · dividend yield {formatMetric(entry.fundamental_metrics.dividend_yield_pct, "%")} · dívida/patrimônio {formatMetric(entry.fundamental_metrics.debt_to_equity)} · ROE {formatMetric(entry.fundamental_metrics.return_on_equity, "%")} · margem {formatMetric(entry.fundamental_metrics.profit_margin, "%")} · lucro líquido informado {formatMetric(entry.fundamental_metrics.net_income)}</p>}
        {entry.evidence.length > 0 && <p className="market-recommendation-evidence"><b>Evidências:</b> {entry.evidence.join(" · ")}</p>}
        {entry.risks.length > 0 && <p className="market-recommendation-risks"><b>Riscos:</b> {entry.risks.join(" · ")}</p>}
        {entry.fundamental_warnings.length > 0 && <p className="field-help">Fundamentos: {entry.fundamental_warnings.join(" · ")}</p>}
      </article>)}</div>}
      <p className="field-help">{result.note} O ranking é educativo, não envia ordens e não garante rentabilidade.</p>
    </div>}
  </section>;
}

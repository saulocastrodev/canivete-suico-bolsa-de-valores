import { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, useEffect, useState } from "react";

type ScannerItem = { ticker: string; last_price: number; change_pct: number; volatility_pct?: number; last_date?: string | null; last_timestamp?: string | null; last_volume?: number | null; volume_available?: boolean; trading_readiness?: "observed" | "historical_only"; liquidity_status?: "confirmed" | "limited" | "unknown"; quality?: string; source?: string; reason?: string };
type ScannerPage = { items: ScannerItem[]; total: number; page: number; page_size: number; sort?: string; dataset?: { period?: string; source?: string }; warnings?: string[]; unavailable?: Record<string, string> };

function money(value: number) { return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }

export function CockpitScanner({ onAssetContextMenu, onAssetSelect, selectedTicker }: { onAssetContextMenu?: (event: ReactMouseEvent<HTMLElement>, ticker: string) => void; onAssetSelect?: (ticker: string) => void; selectedTicker?: string }) {
  const [page, setPage] = useState<ScannerPage | null>(null);
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("acoes-com-clareza-ui-preferences") ?? "null") as { selectedMarkets?: unknown } | null;
      return Array.isArray(stored?.selectedMarkets) ? stored.selectedMarkets.filter((market): market is string => typeof market === "string" && market !== "Todos") : [];
    } catch { return []; }
  });
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("change_pct");
  const [performance, setPerformance] = useState<"all" | "positive" | "negative">("all");
  const [volume, setVolume] = useState<"all" | "available" | "missing">("all");
  // Start broad so the panel remains useful with historical B3 datasets.
  // Conservative volume/liquidity filters remain available for refinement.
  const [readiness, setReadiness] = useState<"all" | "observed" | "historical_only">("all");
  const [liquidity, setLiquidity] = useState<"all" | "confirmed" | "limited" | "unknown">("all");
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);

  function selectAsset(ticker: string) {
    if (onAssetSelect) onAssetSelect(ticker);
    else window.dispatchEvent(new CustomEvent("cockpit:select-asset", { detail: ticker }));
  }

  useEffect(() => {
    const handleMarketFilter = (event: Event) => {
      const markets = (event as CustomEvent<unknown>).detail;
      if (Array.isArray(markets)) setSelectedMarkets(markets.filter((market): market is string => typeof market === "string" && market !== "Todos"));
    };
    window.addEventListener("acoes:market-filter", handleMarketFilter);
    return () => window.removeEventListener("acoes:market-filter", handleMarketFilter);
  }, []);

  useEffect(() => {
    // Preserve the browser's focus position when the scanner refreshes its page.
    if (!selectedTicker) return;
    Array.from(document.querySelectorAll<HTMLElement>(".cockpit-scanner-row"))
      .find((row) => row.dataset.ticker === selectedTicker)?.scrollIntoView({ block: "nearest" });
  }, [page, selectedTicker]);
  /*
   * Keep the row interaction in React instead of a document-level listener.
   * This matters when more than one workspace/scanner is mounted: selecting
   * an asset must affect only the scanner row the user activated.
   */
  function handleRowKeyDown(event: ReactKeyboardEvent<HTMLElement>, ticker: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectAsset(ticker);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      fetch(`/api/cockpit/scanner?query=${encodeURIComponent(query)}&page=${pageNumber}&page_size=8&sort=${sort}&direction=desc&period=1d&quality=usable&performance=${performance}&volume=${volume}&readiness=${readiness}&liquidity=${liquidity}&markets=${encodeURIComponent(selectedMarkets.join(","))}`, { signal: controller.signal })
        .then(async (response) => { if (!response.ok) throw new Error((await response.json().catch(() => null))?.detail ?? "Não foi possível carregar o scanner."); return response.json() as Promise<ScannerPage>; })
        .then((payload) => { setPage(payload); setLastUpdatedAt(new Date().toISOString()); setError(""); })
        .catch((reason: unknown) => { if ((reason as Error).name !== "AbortError") setError(reason instanceof Error ? reason.message : "Falha ao carregar o scanner."); })
        .finally(() => setLoading(false));
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, pageNumber, sort, performance, volume, readiness, liquidity, refreshKey, selectedMarkets]);
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => setRefreshKey((value) => value + 1), 30_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh]);
  const pages = page ? Math.max(1, Math.ceil(page.total / page.page_size)) : 1;
  const best = page?.items[0];
  return <div className="cockpit-scanner"><div className="cockpit-scanner-toolbar"><label>Buscar ativo<input value={query} autoComplete="off" onChange={(event) => { setQuery(event.target.value); setPageNumber(1); }} placeholder="PETR4, VALE3…" /></label><label>Ordenar<select value={sort} onChange={(event) => { setSort(event.target.value); setPageNumber(1); }}><option value="change_pct">Melhor desempenho</option><option value="volatility_pct">Volatilidade</option><option value="last_price">Preço</option><option value="ticker">Ticker</option></select></label><label>Desempenho<select value={performance} onChange={(event) => { setPerformance(event.target.value as typeof performance); setPageNumber(1); }}><option value="all">Todos</option><option value="positive">Somente altas</option><option value="negative">Somente baixas</option></select></label><label>Prontidão<select value={readiness} onChange={(event) => { setReadiness(event.target.value as typeof readiness); setPageNumber(1); }}><option value="observed">Dados com volume observado</option><option value="all">Todos (inclui histórico)</option><option value="historical_only">Somente histórico</option></select></label><label>Liquidez<select value={liquidity} onChange={(event) => { setLiquidity(event.target.value as typeof liquidity); setPageNumber(1); }}><option value="confirmed">Confirmada</option><option value="all">Todas</option><option value="limited">Limitada/irregular</option><option value="unknown">Não confirmada</option></select></label><label>Volume<select value={volume} onChange={(event) => { setVolume(event.target.value as typeof volume); setPageNumber(1); }}><option value="all">Todos</option><option value="available">Com volume</option><option value="missing">Sem volume</option></select></label><div className="cockpit-scanner-controls"><button type="button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading}>Atualizar</button><label className="cockpit-scanner-auto"><input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)} /> Auto 30s</label></div><span>{page ? `${page.total} ${readiness === "observed" ? "ativos com volume observado" : "ativos recentes"}` : "Base local B3"}<small>{lastUpdatedAt ? ` · leitura ${new Date(lastUpdatedAt).toLocaleTimeString("pt-BR")}` : ""}</small></span></div>{best && sort === "change_pct" && <div className="cockpit-scanner-highlight"><span className="eyebrow">melhor desempenho observado</span><strong>{best.ticker} · {best.change_pct >= 0 ? "+" : ""}{best.change_pct.toFixed(2)}%</strong><small>{best.source ?? "fonte não informada"} · último dado {best.last_timestamp ?? best.last_date ?? "n/d"} · {best.trading_readiness === "observed" ? "volume positivo observado; confirme candles intraday" : "histórico recente; não tratar como oportunidade executável"} · {best.liquidity_status === "confirmed" ? "liquidez histórica confirmada" : "liquidez não confirmada"}</small></div>}{page?.warnings?.length ? <details className="cockpit-scanner-quality"><summary>{page.warnings[0]}</summary><small>{Object.entries(page.unavailable ?? {}).slice(0, 12).map(([ticker, reason]) => `${ticker}: ${reason}`).join(" · ")}</small></details> : null}{loading && <p className="field-help">Atualizando desempenho diário…</p>}{error && <p className="field-help" role="alert">{error}</p>}{!loading && !error && page?.items.length === 0 && <p className="cockpit-empty">Nenhum ativo atende aos filtros de volume e liquidez. Amplie “Liquidez” ou “Prontidão” para diagnóstico.</p>}{page?.items.length ? <div className="cockpit-scanner-list">{page.items.map((item, index) => <div className={`cockpit-scanner-row asset-context-target${item.ticker === selectedTicker ? " selected" : ""}`} data-ticker={item.ticker} role="button" tabIndex={0} aria-pressed={item.ticker === selectedTicker} title={item.reason ?? "Ativo observável com histórico utilizável"} key={item.ticker} onClick={() => selectAsset(item.ticker)} onKeyDown={(event) => handleRowKeyDown(event, item.ticker)} onContextMenu={(event) => onAssetContextMenu?.(event, item.ticker)}><span>{(pageNumber - 1) * page.page_size + index + 1}</span><strong>{item.ticker}</strong><span>{money(item.last_price)}</span><b className={item.change_pct >= 0 ? "positive" : "negative"}>{item.change_pct >= 0 ? "+" : ""}{item.change_pct.toFixed(2)}%</b><small><em className={`cockpit-scanner-readiness cockpit-scanner-readiness-${item.trading_readiness ?? "historical_only"}`}>{item.trading_readiness === "observed" ? "volume observado" : "histórico apenas"}</em><em className={`cockpit-scanner-liquidity cockpit-scanner-liquidity-${item.liquidity_status ?? "unknown"}`}>{item.liquidity_status === "confirmed" ? "liquidez confirmada" : item.liquidity_status === "limited" ? "liquidez limitada" : "liquidez não confirmada"}</em> · {item.reason ?? (item.volatility_pct === undefined ? "" : `Vol. ${item.volatility_pct.toFixed(2)}%`)} · {item.source ?? "fonte n/d"} · {item.last_timestamp ?? item.last_date ?? "data n/d"}{item.last_volume !== null && item.last_volume !== undefined ? ` · volume ${item.last_volume.toLocaleString("pt-BR")}` : " · volume n/d"}</small></div>)}</div> : null}<div className="cockpit-scanner-pagination"><button type="button" disabled={pageNumber <= 1 || loading} onClick={() => setPageNumber((value) => value - 1)}>Anterior</button><span>Página {pageNumber} de {pages}</span><button type="button" disabled={pageNumber >= pages || loading} onClick={() => setPageNumber((value) => value + 1)}>Próxima</button></div></div>;
}

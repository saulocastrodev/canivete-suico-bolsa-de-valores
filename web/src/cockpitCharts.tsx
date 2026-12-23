import { calculateIndicators } from "./cockpitChartData";

type CockpitChartProps = { prices: number[]; volumes?: number[]; source: string; quality: string; lastTimestamp: string | null };

const money = (value: number | null) => value === null ? "n/d" : `R$ ${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`;

export function CockpitIndicatorsPanel({ prices, volumes, source, quality, lastTimestamp }: CockpitChartProps) {
  const indicators = calculateIndicators(prices, volumes);
  const entries = [["SMA 20", indicators.sma20], ["EMA 9", indicators.ema9], ["RSI 14", indicators.rsi], ["MACD", indicators.macd], ["ATR 14", indicators.atr]] as Array<[string, number | null]>;
  const hasEnoughHistory = prices.length >= 2;
  return <div className="cockpit-indicator-panel">{!hasEnoughHistory && <div className="cockpit-indicator-empty"><strong>Indicadores aguardando histórico</strong><span>Selecione um ativo com pelo menos duas observações para calcular esta camada.</span></div>}<div className="cockpit-indicator-grid">{entries.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value === null ? "n/d" : label.startsWith("RSI") ? value.toFixed(1) : value.toFixed(2)}</strong></div>)}</div><small>Fonte: {source} · qualidade: {quality} · último dado: {lastTimestamp ?? "n/d"}</small></div>;
}

export function CockpitVolumePanel({ prices, volumes, source, quality, lastTimestamp }: CockpitChartProps) {
  const indicators = calculateIndicators(prices, volumes);
  const validVolumes = volumes?.filter((value) => Number.isFinite(value) && value >= 0) ?? [];
  const latest = validVolumes.length ? validVolumes[validVolumes.length - 1] : null;
  const average = validVolumes.length ? validVolumes.reduce((sum, value) => sum + value, 0) / validVolumes.length : null;
  const max = validVolumes.length ? Math.max(...validVolumes, 1) : 1;
  return <div className="cockpit-volume-panel">{latest === null ? <div className="cockpit-volume-empty"><strong>Volume não disponível</strong><span>Esta fonte não forneceu série de volume para o ativo selecionado.</span></div> : <div className="cockpit-volume-data"><div className="cockpit-volume-summary"><span>Último<strong>{latest.toLocaleString("pt-BR")}</strong></span><span>Média do período<strong>{average?.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}</strong></span><span>VWAP<strong>{money(indicators.vwap)}</strong></span></div><div className="cockpit-volume-bars" aria-label="Volume negociado ao longo do período">{validVolumes.slice(-36).map((value, index) => <span key={`${index}-${value}`} style={{ height: `${Math.max(4, (value / max) * 100)}%` }} title={`Volume: ${value.toLocaleString("pt-BR")}`} />)}</div></div>}<small>Fonte: {source} · qualidade: {quality} · último dado: {lastTimestamp ?? "n/d"}</small></div>;
}

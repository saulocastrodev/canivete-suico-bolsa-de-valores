import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { calculateIndicators } from "./cockpitChartData";
import { candleStudyNames, isOverlayStudyName, nonOverlayStudyNames } from "./cockpitStudyModel";
import { studiesForPreset, studyPresets } from "./cockpitStudyPresets";

type Candle = { high: number; low: number; close: number; volume: number };
type Series = { label: string; values: Array<number | null> };

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const deviation = (values: number[], mean: number) =>
  Math.sqrt(average(values.map((value) => (value - mean) ** 2)));

const names = [
  "ADX/DMS", "ATR Trailing Stops", "Canal Keltner",
  "Bandas de Bollinger", "Bandas máx. min.", "Canal Donchian", "Gráfico de Volume",
  "MACD", "Média Móvel", "On Balance Volume", "Oscilador Estocástico",
  "Oscilador de Volume", "Pontos de Pivô", "RSI", "VWAP", "Volatilidade Histórica", "Índice de Desempenho",
  "Nuvens Ichimoku", "Perfil de Volume", "SAR Parabólico", "ZigZag",
] as const;
export type StudyName = typeof names[number];
const studyColors = [
  "#4d9f35", "#0891b2", "#d97706", "#db2777", "#15803d", "#2563eb",
  "#6cae2d", "#0f766e", "#c2410c", "#be185d", "#2f712d", "#65a30d",
] as const;
export const requiresStudyCandles = (selected: StudyName[]) => selected.some((name) => candleStudyNames.has(name));

export function studySeries(name: StudyName, prices: number[], candles: Candle[]): Series[] {
  const closes = candleStudyNames.has(name) ? candles.map((candle) => candle.close) : prices;
  const series = (label: string, value: (index: number) => number | null): Series =>
    ({ label, values: closes.map((_, index) => value(index)) });
  const window = (index: number, count: number) => closes.slice(index + 1 - count, index + 1);
  const volume = candles.map((candle) => Number.isFinite(candle.volume) && candle.volume >= 0 ? candle.volume : null);
  const hasVolume = volume.every((value) => value !== null) && volume.some((value) => (value ?? 0) > 0);

  switch (name) {
    case "Nuvens Ichimoku": {
      const midpoint = (i: number, period: number) => {
        if (i + 1 < period) return null;
        const sample = candles.slice(i + 1 - period, i + 1);
        return (Math.max(...sample.map((bar) => bar.high)) + Math.min(...sample.map((bar) => bar.low))) / 2;
      };
      const conversion = series("Tenkan (9)", (i) => midpoint(i, 9));
      const base = series("Kijun (26)", (i) => midpoint(i, 26));
      const shifted: Series[] = [
        { label: "Senkou A (+26)", values: closes.map((_, i) => {
          const a = conversion.values[i], b = base.values[i];
          return a !== null && b !== null ? (a + b) / 2 : null;
        }) },
        series("Senkou B (+26)", (i) => midpoint(i, 52)),
      ];
      return [
        ...[conversion, base].map((line) => ({ ...line, values: [...line.values, ...Array<null>(26).fill(null)] })),
        ...shifted.map((line) => ({ ...line, values: [...Array<null>(26).fill(null), ...line.values] })),
        { label: "Chikou (−26)", values: [...closes.slice(26), ...Array<null>(Math.min(closes.length, 26) + 26).fill(null)] },
      ];
    }
    case "SAR Parabólico": {
      if (candles.length < 2) return [];
      let rising = candles[1].close >= candles[0].close;
      let extreme = rising ? candles[0].high : candles[0].low;
      let sar = rising ? candles[0].low : candles[0].high;
      let acceleration = 0.02;
      return [series("SAR (0,02 / 0,20)", (i) => {
        if (i === 0) return null;
        const bar = candles[i], previous = candles[i - 1], earlier = candles[Math.max(0, i - 2)];
        const projected = sar + acceleration * (extreme - sar);
        sar = rising ? Math.min(projected, previous.low, earlier.low) : Math.max(projected, previous.high, earlier.high);
        if (rising ? bar.low < sar : bar.high > sar) {
          sar = rising ? Math.max(extreme, bar.high) : Math.min(extreme, bar.low);
          rising = !rising;
          extreme = rising ? bar.high : bar.low;
          acceleration = 0.02;
        } else if (rising ? bar.high > extreme : bar.low < extreme) {
          extreme = rising ? bar.high : bar.low;
          acceleration = Math.min(0.2, acceleration + 0.02);
        }
        return sar;
      })];
    }
    case "ZigZag": {
      const values = closes.map((): number | null => null);
      if (!closes.length || closes[0] <= 0) return [];
      let extreme = 0;
      let direction = 0;
      values[0] = closes[0];
      for (let i = 1; i < closes.length; i++) {
        const change = closes[i] / closes[extreme] - 1;
        if (direction === 0) {
          if (Math.abs(change) >= .05) { direction = Math.sign(change); extreme = i; }
        } else if (change * direction > 0) {
          extreme = i;
        } else if (change * direction <= -.05) {
          values[extreme] = closes[extreme];
          extreme = i;
          direction = -direction;
        }
      }
      return [{ label: "Reversões confirmadas · 5%", values }];
    }
    case "Perfil de Volume": return [];
    case "ADX/DMS":
    case "ATR Trailing Stops":
    case "Canal Keltner": {
      const atr: Array<number | null> = [];
      const plus: Array<number | null> = [];
      const minus: Array<number | null> = [];
      const adx: Array<number | null> = [];
      const middle: Array<number | null> = [];
      const stops: Array<number | null> = [];
      let tr = 0, up = 0, down = 0, strength = 0, ema = 0;
      let trend = 1;
      let stop: number | null = null;
      candles.forEach((bar, i) => {
        const previous = candles[i - 1];
        const highMove = previous ? bar.high - previous.high : 0;
        const lowMove = previous ? previous.low - bar.low : 0;
        const trueRange = previous ? Math.max(bar.high - bar.low, Math.abs(bar.high - previous.close), Math.abs(bar.low - previous.close)) : 0;
        const positive = highMove > Math.max(0, lowMove) ? highMove : 0;
        const negative = lowMove > Math.max(0, highMove) ? lowMove : 0;
        tr = i <= 14 ? tr + trueRange : tr * 13 / 14 + trueRange;
        up = i <= 14 ? up + positive : up * 13 / 14 + positive;
        down = i <= 14 ? down + negative : down * 13 / 14 + negative;
        const dx = up + down > 0 ? 100 * Math.abs(up - down) / (up + down) : 0;
        if (i >= 14) strength = i <= 27 ? strength + dx : strength * 13 / 14 + dx;
        atr.push(i >= 14 ? tr / 14 : null);
        plus.push(i >= 14 && tr > 0 ? 100 * up / tr : null);
        minus.push(i >= 14 && tr > 0 ? 100 * down / tr : null);
        adx.push(i >= 27 ? strength / 14 : null);
        ema = i < 20 ? ema + bar.close / 20 : ema + (bar.close - ema) * 2 / 21;
        middle.push(i >= 19 ? ema : null);
        if (i >= 14) {
          if (stop !== null && (bar.close - stop) * trend < 0) { trend *= -1; stop = null; }
          const candidate = bar.close - trend * 3 * tr / 14;
          stop = stop === null ? candidate : trend > 0 ? Math.max(stop, candidate) : Math.min(stop, candidate);
        }
        stops.push(stop);
      });
      if (name === "ADX/DMS") return [{ label: "ADX14", values: adx }, { label: "+DI", values: plus }, { label: "−DI", values: minus }];
      if (name === "ATR Trailing Stops") return [{ label: "Stop · 3 × ATR14", values: stops }];
      return [-2, 0, 2].map((factor, index) => ({
        label: ["Inferior", "EMA20", "Superior"][index],
        values: middle.map((value, i) => value === null || atr[i] === null ? null : value + factor * (atr[i] ?? 0)),
      }));
    }
    case "Média Móvel": return [series("MM20", (i) => i >= 19 ? average(window(i, 20)) : null)];
    case "Bandas de Bollinger": return [-2, 0, 2].map((factor, index) =>
      series(["Inferior", "MM20", "Superior"][index], (i) => {
        if (i < 19) return null;
        const sample = window(i, 20);
        const mean = average(sample);
        return mean + factor * deviation(sample, mean);
      }));
    case "RSI":
    case "MACD": return [series(name === "RSI" ? "RSI14" : "Linha MACD (12, 26)", (i) => {
      if (i < Math.max(0, closes.length - 180)) return null;
      const indicator = calculateIndicators(closes.slice(0, i + 1));
      return name === "RSI" ? indicator.rsi : indicator.macd;
    })];
    case "Índice de Desempenho": return [series("Base 100", (i) => closes[0] > 0 ? closes[i] / closes[0] * 100 : null)];
    case "Volatilidade Histórica": return [series("20 retornos · % por observação", (i) => {
      if (i < 20) return null;
      const sample = window(i, 21);
      const returns = sample.slice(1).map((close, j) => Math.log(close / sample[j]));
      return deviation(returns, average(returns)) * 100;
    })];
    case "Canal Donchian":
    case "Bandas máx. min.": {
      const count = name === "Canal Donchian" ? 20 : 10;
      return [
        series(`Máxima · ${count}`, (i) => i + 1 >= count ? Math.max(...candles.slice(i + 1 - count, i + 1).map((bar) => bar.high)) : null),
        series(`Mínima · ${count}`, (i) => i + 1 >= count ? Math.min(...candles.slice(i + 1 - count, i + 1).map((bar) => bar.low)) : null),
      ];
    }
    case "Oscilador Estocástico": return [series("%K14", (i) => {
      if (i < 13) return null;
      const sample = candles.slice(i - 13, i + 1);
      const high = Math.max(...sample.map((bar) => bar.high));
      const low = Math.min(...sample.map((bar) => bar.low));
      return high > low ? 100 * (closes[i] - low) / (high - low) : null;
    })];
    case "Pontos de Pivô": return [series("Pivô do candle anterior", (i) => {
      const previous = candles[i - 1];
      return previous ? (previous.high + previous.low + previous.close) / 3 : null;
    })];
    case "Gráfico de Volume": return hasVolume ? [{ label: "Volume", values: volume }] : [];
    case "Oscilador de Volume": return hasVolume ? [series("SMA5 / SMA10 · %", (i) => {
      if (i < 9) return null;
      const slow = average(volume.slice(i - 9, i + 1) as number[]);
      return slow > 0 ? 100 * (average(volume.slice(i - 4, i + 1) as number[]) / slow - 1) : null;
    })] : [];
    case "On Balance Volume": {
      let balance = 0;
      return hasVolume ? [series("OBV", (i) => {
        if (i > 0) balance += Math.sign(closes[i] - closes[i - 1]) * (volume[i] ?? 0);
        return balance;
      })] : [];
    }
    case "VWAP": {
      let turnover = 0;
      let totalVolume = 0;
      return hasVolume ? [series("VWAP acumulado no intervalo", (i) => {
        const bar = candles[i];
        totalVolume += bar.volume;
        turnover += (bar.high + bar.low + bar.close) / 3 * bar.volume;
        return totalVolume > 0 ? turnover / totalVolume : null;
      })] : [];
    }
  }
}

function latestValue(values: Array<number | null>): number | null {
  return values.reduce<number | null>((latest, value) => value !== null && Number.isFinite(value) ? value : latest, null);
}

function MetricStrip({ name, prices, candles }: { name: StudyName; prices: number[]; candles: Candle[] }) {
  const lines = useMemo(() => studySeries(name, prices, candles).map((line) => ({
    ...line,
    values: line.values.slice(-120),
  })), [name, prices, candles]);
  const accent = studyColors[names.indexOf(name) % studyColors.length];
  const allValues = lines.flatMap((line) => line.values).filter((value): value is number => value !== null && Number.isFinite(value));
  const min = allValues.length ? Math.min(...allValues) : 0;
  const range = allValues.length ? Math.max(...allValues) - min || 1 : 1;
  const colors = [accent, "#0891b2", "#d97706", "#15803d", "#6cae2d"];
  const isProfile = name === "Perfil de Volume";

  if (!lines.length && !isProfile) return <div className="cockpit-metric-chip is-empty" style={{ "--study-accent": accent } as CSSProperties}>
    <strong><i className="study-accent-dot" />{name}</strong><span>dados insuficientes</span>
  </div>;

  return <article className="cockpit-metric-chip" style={{ "--study-accent": accent } as CSSProperties} aria-label={`Métrica ${name}`}>
    <header><strong><i className="study-accent-dot" />{name}</strong><span>{isProfile ? "distribuição" : "painel do card"}</span></header>
    {isProfile ? <ProfileMiniBars candles={candles} accent={accent} /> : <svg className="cockpit-metric-sparkline" viewBox="0 0 180 28" role="img" aria-label={`${name} em miniatura`}>
      {lines.map(({ label, values }, lineIndex) => {
        const points = values.flatMap((value, index) => value !== null && Number.isFinite(value)
          ? [`${4 + index / Math.max(1, values.length - 1) * 172},${25 - (value - min) / range * 22}`] : []);
        return <polyline key={label} points={points.join(" ")} fill="none" stroke={colors[lineIndex % colors.length]} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />;
      })}
    </svg>}
    <div className="cockpit-metric-values">{lines.length ? lines.map((line, index) => {
      const value = latestValue(line.values);
      return <span key={line.label}><i style={{ background: colors[index % colors.length] }} />{line.label}: <b>{value == null ? "n/d" : value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</b></span>;
    }) : <span>Volume intraday indisponível</span>}</div>
  </article>;
}

function ProfileMiniBars({ candles, accent }: { candles: Candle[]; accent: string }) {
  const bars = candles.filter(({ close, volume }) => Number.isFinite(close) && Number.isFinite(volume) && volume > 0);
  if (!bars.length) return <span className="cockpit-metric-empty">volume intraday indisponível</span>;
  const bins = Array<number>(8).fill(0);
  const low = Math.min(...bars.map((bar) => bar.close));
  const high = Math.max(...bars.map((bar) => bar.close));
  const step = (high - low) / bins.length;
  bars.forEach(({ close, volume }) => bins[step ? Math.min(bins.length - 1, Math.floor((close - low) / step)) : 0] += volume);
  const peak = Math.max(...bins) || 1;
  return <div className="cockpit-profile-mini" aria-label="Perfil de volume resumido">{bins.map((volume, index) => <i key={index} style={{ width: `${Math.max(4, volume / peak * 100)}%`, background: volume === peak ? accent : `${accent}99` }} />)}</div>;
}

export const isOverlayStudy = (name: StudyName) => isOverlayStudyName(name);
export const nonOverlayStudies = (selected: StudyName[]) => nonOverlayStudyNames(selected);

export function StudyOverlay({ selected, prices, candles, width, height, min, max, padding = 10 }: {
  selected: StudyName[]; prices: number[]; candles: Candle[]; width: number; height: number; min: number; max: number; padding?: number;
}) {
  const range = max - min || 1;
  const visibleStudies = selected.filter(isOverlayStudy);
  return <>{visibleStudies.flatMap((name) => studySeries(name, prices, candles).map((line, lineIndex) => {
    const values = line.values.slice(-Math.max(prices.length, candles.length || prices.length));
    const points = values.flatMap((value, index) => value !== null && Number.isFinite(value)
      ? [`${padding + (index / Math.max(1, values.length - 1)) * (width - padding * 2)},${height - padding - ((value - min) / range) * (height - padding * 2)}`]
      : []);
    if (points.length < 2) return [];
    const color = studyColors[names.indexOf(name) % studyColors.length];
    const dash = name === "Pontos de Pivô" || name === "VWAP" ? "5 3" : undefined;
    return [<polyline key={`${name}-${line.label}-${lineIndex}`} points={points.join(" ")} fill="none" stroke={color} strokeWidth="1.8" strokeDasharray={dash} opacity=".9"><title>{`${name} · ${line.label}`}</title></polyline>];
  }))}</>;
}

export function CockpitStudyPicker({ selected, onChange, compact = false }: {
  selected: StudyName[]; onChange: (selected: StudyName[]) => void; compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const pickerRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      const picker = pickerRef.current;
      if (picker && !picker.contains(event.target as Node)) picker.open = false;
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const matches = names.filter((name) => normalize(name).includes(normalize(query.trim())));
  const toggleStudy = (name: StudyName, checked: boolean) => onChange(checked ? [...selected, name] : selected.filter((item) => item !== name));
  const presetButtons = <div className="cockpit-study-presets" aria-label="Presets de métricas">
    <span>Objetivo</span>
    <div>
      {studyPresets.map((preset) => <button
        key={preset.id}
        type="button"
        className="cockpit-study-preset"
        title={preset.description}
        onClick={() => onChange(studiesForPreset(preset.id, selected))}
      >{preset.label}</button>)}
    </div>
  </div>;
  if (compact) return <details ref={pickerRef} className="cockpit-study-picker cockpit-study-picker-compact">
    <summary>Métricas <span>{selected.length || "nenhuma"}</span></summary>
    <div className="cockpit-study-menu">
      {presetButtons}
      <label>Buscar métrica <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: RSI, Ichimoku" /></label>
      <div className="cockpit-study-options">
        {matches.map((name) => <label key={name}>
          <input type="checkbox" checked={selected.includes(name)} onChange={(event) => toggleStudy(name, event.target.checked)} />
          {name}{candleStudyNames.has(name) && <small>Intraday</small>}
        </label>)}
        {!matches.length && <p>Nenhuma métrica encontrada.</p>}
      </div>
    </div>
  </details>;
  return <details ref={pickerRef} className="cockpit-study-picker">
    <summary>Escolher métricas ({selected.length})</summary>
    {presetButtons}
    <label>Buscar métrica <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: Média Móvel" /></label>
    <div className="cockpit-study-options">
      {matches.map((name) => <label key={name}>
        <input type="checkbox" checked={selected.includes(name)} onChange={(event) => toggleStudy(name, event.target.checked)} />
        {name}{candleStudyNames.has(name) && <small>Intraday</small>}
      </label>)}
      {!matches.length && <p>Nenhuma métrica encontrada.</p>}
    </div>
  </details>;
}

export function CockpitStudies({ selected, onChange, prices, candles, error }: {
  selected: StudyName[]; onChange: (selected: StudyName[]) => void; prices: number[]; candles: Candle[]; error: string;
}) {
  const lowerStudies = nonOverlayStudies(selected);
  return <section className="cockpit-studies" aria-label="Métricas técnicas">
    {error && requiresStudyCandles(selected) && <p className="field-help">{error}</p>}
    {selected.length > 0 && <p className="cockpit-study-note">Métricas de preço aparecem sobre o gráfico principal; osciladores e volume ficam nesta faixa compacta do mesmo card.</p>}
    {lowerStudies.length > 0 && <div className="cockpit-metric-rail" aria-label="Métricas complementares">
      {lowerStudies.map((name) => <MetricStrip key={name} name={name} prices={prices} candles={candles} />)}
    </div>}
  </section>;
}

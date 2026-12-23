export type VisibleStudyCandle = {
  timestamp?: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

type StudyCandleInput = Omit<VisibleStudyCandle, "volume"> & { volume?: number };

type SelectVisibleStudySeriesInput = {
  mode: "historical" | "intraday" | "aggregated";
  prices: number[];
  candles: StudyCandleInput[];
  start: number;
  end: number;
};

export function selectVisibleStudySeries({ mode, prices, candles, start, end }: SelectVisibleStudySeriesInput) {
  const safeStart = Math.max(0, Math.min(start, end));
  const safeEnd = Math.max(safeStart, end);
  if (mode === "intraday") {
    const visibleCandles = candles.slice(safeStart, safeEnd).map((candle) => ({ ...candle, volume: candle.volume ?? 0 }));
    return { prices: visibleCandles.map((candle) => candle.close), candles: visibleCandles };
  }
  if (mode === "aggregated") {
    const visibleCandles = candles.slice(safeStart, safeEnd).map((candle) => ({ ...candle, volume: candle.volume ?? 0 }));
    return { prices: visibleCandles.map((candle) => candle.close), candles: visibleCandles };
  }
  return { prices: prices.slice(safeStart, safeEnd), candles: [] as VisibleStudyCandle[] };
}

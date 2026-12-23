export type IntradayReadoutCandle = {
  timestamp?: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
};

export function buildIntradayReadout(candle: IntradayReadoutCandle | null, index = 0, total = 0) {
  if (!candle) return { active: false, index: null, total, values: null };
  return {
    active: true,
    index: index + 1,
    total,
    values: {
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
      volume: candle.volume ?? null,
      timestamp: candle.timestamp ?? null,
    },
  };
}

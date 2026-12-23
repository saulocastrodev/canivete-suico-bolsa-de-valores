export type IndicatorSnapshot = { sma20: number | null; ema9: number | null; vwap: number | null; rsi: number | null; macd: number | null; atr: number | null; volume: number | null };

const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

function ema(values: number[], period: number): number | null {
  if (values.length < period) return null;
  let current = average(values.slice(0, period)) as number;
  const multiplier = 2 / (period + 1);
  for (const value of values.slice(period)) current = (value - current) * multiplier + current;
  return current;
}

export function calculateIndicators(prices: number[], volume?: number[]): IndicatorSnapshot {
  const changes = prices.slice(1).map((value, index) => value - prices[index]);
  const seed = changes.slice(0, 14);
  let gain = (average(seed.map((change) => Math.max(0, change))) ?? 0);
  let loss = (average(seed.map((change) => Math.max(0, -change))) ?? 0);
  for (const change of changes.slice(14)) {
    gain = (gain * 13 + Math.max(0, change)) / 14;
    loss = (loss * 13 + Math.max(0, -change)) / 14;
  }
  const rsi = changes.length < 14 ? null : loss === 0 ? (gain === 0 ? 50 : 100) : 100 * gain / (gain + loss);
  const sma20 = prices.length >= 20 ? average(prices.slice(-20)) : null;
  const ema9 = ema(prices, 9);
  const fast = ema(prices, 12);
  const slow = ema(prices, 26);
  const macd = fast !== null && slow !== null ? fast - slow : null;
  const atr = prices.length >= 15 ? average(changes.slice(-14).map(Math.abs)) : null;
  const hasVolume = volume?.length === prices.length;
  const totalVolume = hasVolume ? volume.reduce((sum, value) => sum + Math.max(0, value), 0) : 0;
  const vwap = hasVolume && totalVolume > 0
    ? prices.reduce((sum, price, index) => sum + price * Math.max(0, volume[index]), 0) / totalVolume
    : null;
  return { sma20, ema9, vwap, rsi, macd, atr, volume: volume && volume.length ? volume[volume.length - 1] : null };
}

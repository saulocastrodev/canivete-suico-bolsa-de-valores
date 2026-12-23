export type ChartBar = { timestamp?: string; open: number; high: number; low: number; close: number };

function usablePrices(prices: number[]): number[] {
  return prices.filter((price) => Number.isFinite(price) && price > 0);
}

function bar(open: number, close: number, timestamp?: string): ChartBar {
  return { timestamp, open, close, high: Math.max(open, close), low: Math.min(open, close) };
}

export function heikinAshi(candles: ChartBar[]): ChartBar[] {
  const bars: ChartBar[] = [];
  for (const candle of candles) {
    const previous = bars[bars.length - 1];
    const open = previous ? (previous.open + previous.close) / 2 : (candle.open + candle.close) / 2;
    const close = (candle.open + candle.high + candle.low + candle.close) / 4;
    bars.push({ timestamp: candle.timestamp, open, close, high: Math.max(candle.high, open, close), low: Math.min(candle.low, open, close) });
  }
  return bars;
}

export function threeLineBreak(prices: number[], timestamps: string[] = []): ChartBar[] {
  const bars: ChartBar[] = [];
  for (const [offset, close] of prices.slice(1).entries()) {
    const timestamp = timestamps[offset + 1];
    const previous = bars[bars.length - 1];
    const open = previous?.close ?? prices[0];
    const recent = bars.slice(-3);
    const rising = previous ? previous.close > previous.open : close > open;
    const upper = rising ? open : Math.max(open, ...recent.map((bar) => bar.high));
    const lower = rising ? Math.min(open, ...recent.map((bar) => bar.low)) : open;
    if (close > upper || close < lower) {
      const start = previous && rising !== (close > open) ? previous.open : open;
      bars.push({ timestamp, open: start, close, high: Math.max(start, close), low: Math.min(start, close) });
    }
  }
  return bars;
}

/** Kagi educacional: muda de direção apenas após a reversão configurada. */
export function kagi(prices: number[], reversalPct = 0.01, timestamps: string[] = []): ChartBar[] {
  const values = usablePrices(prices);
  if (values.length < 2) return [];
  const threshold = Math.max(0.000001, Math.abs(reversalPct));
  const bars: ChartBar[] = [];
  let direction = 0;
  let extreme = values[0];
  let anchor = values[0];

  for (const [offset, price] of values.slice(1).entries()) {
    const timestamp = timestamps[offset + 1];
    if (direction === 0) {
      direction = price >= anchor ? 1 : -1;
      extreme = price;
      bars.push(bar(anchor, price, timestamp));
      continue;
    }
    if (direction > 0 && price >= extreme) {
      bars.push(bar(extreme, price, timestamp));
      extreme = price;
      continue;
    }
    if (direction < 0 && price <= extreme) {
      bars.push(bar(extreme, price, timestamp));
      extreme = price;
      continue;
    }
    const reversal = direction > 0 ? (extreme - price) / extreme : (price - extreme) / extreme;
    if (reversal >= threshold) {
      bars.push(bar(extreme, price, timestamp));
      direction *= -1;
      anchor = extreme;
      extreme = price;
    }
  }
  return bars;
}

/** Renko educacional baseado em tijolos de tamanho fixo. */
export function renko(prices: number[], brickSize?: number, timestamps: string[] = []): ChartBar[] {
  const values = usablePrices(prices);
  if (values.length < 2) return [];
  const size = brickSize && brickSize > 0 ? brickSize : Math.max(values[0] * 0.01, 0.000001);
  const bars: ChartBar[] = [];
  let close = values[0];
  for (const [offset, price] of values.slice(1).entries()) {
    const timestamp = timestamps[offset + 1];
    let bricks = 0;
    while (price >= close + size && bricks < 1000) {
      const next = close + size;
      bars.push(bar(close, next, timestamp));
      close = next;
      bricks += 1;
    }
    while (price <= close - size && bricks < 1000) {
      const next = close - size;
      bars.push(bar(close, next, timestamp));
      close = next;
      bricks += 1;
    }
  }
  return bars;
}

/** Range bars: cada bloco fecha quando a amplitude mínima é alcançada. */
export function rangeBars(prices: number[], rangeSize?: number, timestamps: string[] = []): ChartBar[] {
  const values = usablePrices(prices);
  if (values.length < 2) return [];
  const size = rangeSize && rangeSize > 0 ? rangeSize : Math.max(values[0] * 0.01, 0.000001);
  const bars: ChartBar[] = [];
  let anchor = values[0];
  for (const [offset, price] of values.slice(1).entries()) {
    const timestamp = timestamps[offset + 1];
    while (price >= anchor + size) {
      const next = anchor + size;
      bars.push(bar(anchor, next, timestamp));
      anchor = next;
    }
    while (price <= anchor - size) {
      const next = anchor - size;
      bars.push(bar(anchor, next, timestamp));
      anchor = next;
    }
  }
  return bars;
}

/** Ponto e Figura educacional: colunas simplificadas por caixas e reversão. */
export function pointAndFigure(prices: number[], boxSize?: number, reversalBoxes = 3, timestamps: string[] = []): ChartBar[] {
  const values = usablePrices(prices);
  if (values.length < 2) return [];
  const size = boxSize && boxSize > 0 ? boxSize : Math.max(values[0] * 0.01, 0.000001);
  const reversal = Math.max(1, Math.floor(reversalBoxes)) * size;
  const bars: ChartBar[] = [];
  let direction = 0;
  let column = values[0];
  let extreme = column;

  for (const [offset, price] of values.slice(1).entries()) {
    const timestamp = timestamps[offset + 1];
    if (direction === 0 && Math.abs(price - column) >= size) {
      direction = price > column ? 1 : -1;
      extreme = price;
      bars.push(bar(column, price, timestamp));
      continue;
    }
    if (direction > 0) {
      if (price >= extreme + size) {
        bars.push(bar(extreme, price, timestamp));
        extreme = price;
      } else if (price <= extreme - reversal) {
        bars.push(bar(extreme, price, timestamp));
        direction = -1;
        column = extreme;
        extreme = price;
      }
    } else if (direction < 0) {
      if (price <= extreme - size) {
        bars.push(bar(extreme, price, timestamp));
        extreme = price;
      } else if (price >= extreme + reversal) {
        bars.push(bar(extreme, price, timestamp));
        direction = 1;
        column = extreme;
        extreme = price;
      }
    }
  }
  return bars;
}

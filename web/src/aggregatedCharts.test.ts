import { kagi, pointAndFigure, rangeBars, renko } from "./aggregatedCharts.ts";

const prices = [100, 101, 103, 105, 104, 102, 99, 98, 101, 104, 106];
const timestamps = prices.map((_, index) => `2026-12-05T10:${String(index).padStart(2, "0")}:00`);
const bars = (name: string, result: unknown[]) => {
  if (result.length < 2) throw new Error(`${name} precisa formar pelo menos dois blocos`);
  for (const bar of result as Array<{ open: number; high: number; low: number; close: number }>) {
    if (!(bar.high >= Math.max(bar.open, bar.close) && bar.low <= Math.min(bar.open, bar.close))) {
      throw new Error(`${name} gerou OHLC inconsistente`);
    }
  }
};

bars("Kagi", kagi(prices, 0.01));
bars("Renko", renko(prices, 1));
bars("Range", rangeBars(prices, 2));
bars("Ponto e Figura", pointAndFigure(prices, 1, 3));
if (renko([100, 100.2], 1).length !== 0) throw new Error("Renko não deve criar tijolo abaixo do tamanho mínimo");
if (!kagi(prices, 0.01, timestamps).every((item) => item.timestamp)) throw new Error("Kagi perdeu o timestamp de formação");
if (!renko(prices, 1, timestamps).every((item) => item.timestamp)) throw new Error("Renko perdeu o timestamp de formação");
console.log("aggregated chart tests passed");

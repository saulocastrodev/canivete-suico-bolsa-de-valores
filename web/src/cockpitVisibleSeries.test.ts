import { selectVisibleStudySeries } from "./cockpitVisibleSeries.ts";

const candles = [
  { open: 1, high: 2, low: 0, close: 1, volume: 10 },
  { open: 2, high: 3, low: 1, close: 2, volume: 20 },
  { open: 3, high: 4, low: 2, close: 3, volume: 30 },
  { open: 4, high: 5, low: 3, close: 4, volume: 40 },
];

const intraday = selectVisibleStudySeries({
  mode: "intraday",
  prices: [1, 2, 3, 4],
  candles,
  start: 1,
  end: 3,
});
if (JSON.stringify(intraday.prices) !== JSON.stringify([2, 3])) throw new Error("intraday usa os preços dos candles visíveis");
if (intraday.candles.length !== 2 || intraday.candles[0].close !== 2) throw new Error("intraday recorta candles visíveis");

const aggregate = selectVisibleStudySeries({
  mode: "aggregated",
  prices: [9, 8, 7, 6],
  candles,
  start: 2,
  end: 4,
});
if (JSON.stringify(aggregate.prices) !== JSON.stringify([3, 4])) throw new Error("agregado usa candles visíveis");

const historical = selectVisibleStudySeries({
  mode: "historical",
  prices: [9, 8, 7, 6],
  candles,
  start: 0,
  end: 2,
});
if (JSON.stringify(historical.prices) !== JSON.stringify([9, 8])) throw new Error("histórico preserva preços visíveis");
if (historical.candles.length !== 0) throw new Error("histórico não injeta candles intraday");

console.log("cockpit visible series tests passed");

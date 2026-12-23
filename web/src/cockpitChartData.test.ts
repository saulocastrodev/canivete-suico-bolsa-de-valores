import { calculateIndicators } from "./cockpitChartData.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const insufficient = calculateIndicators([10, 11, 12]);
assert(insufficient.sma20 === null && insufficient.rsi === null, "respeita aquecimento dos indicadores");
assert(insufficient.volume === null, "não inventa volume ausente");

const prices = Array.from({ length: 30 }, (_, index) => 10 + index * 0.2);
const indicators = calculateIndicators(prices);
assert(indicators.sma20 !== null && indicators.ema9 !== null, "calcula médias quando há histórico");
assert(indicators.rsi !== null && indicators.macd !== null && indicators.atr !== null, "calcula indicadores padrão");

console.log("cockpit chart data tests passed");

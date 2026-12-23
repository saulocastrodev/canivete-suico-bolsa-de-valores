import { buildMarketTrustSummary } from "./marketTrustSummary.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const ready = buildMarketTrustSummary({ data_state: "ready", quality: "usable", freshness: "fresh", session_status: "aberta", observation_count: 42, period: "1mo", effective_period: "5d", timestamp_precision: "intraday" });
assert(ready.label === "Dados prontos", "identifica dados prontos");
assert(ready.detail.includes("janela 5d (solicitada: 1mo)"), "expõe a janela efetiva e a solicitada");
assert(ready.detail.includes("sessão aberta"), "expõe a sessão");

const limited = buildMarketTrustSummary({ data_state: "limited", quality: "dated", freshness: "dated", observation_count: 8, period: "1mo", timestamp_precision: "date" });
assert(limited.label === "Dados limitados", "identifica dados limitados");
assert(limited.detail.includes("histórico datado") && limited.detail.includes("sessão não verificada"), "explica limitações sem inventar estado");

console.log("market trust summary tests passed");

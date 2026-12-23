import { buildDiaryGuardrails } from "./diaryGuardrails.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const clear = buildDiaryGuardrails({ dailyLossRemaining: 180, dailyLossLimit: 200, tradesToday: 1, maxTradesPerDay: 5 });
assert(clear.length === 0, "não cria alerta quando os limites estão confortáveis");

const lossWarning = buildDiaryGuardrails({ dailyLossRemaining: 35, dailyLossLimit: 200, tradesToday: 1, maxTradesPerDay: 5 });
assert(lossWarning.some((item) => item.key === "daily-loss" && item.tone === "warning"), "avisa quando a perda diária restante fica curta");

const tradeLimit = buildDiaryGuardrails({ dailyLossRemaining: 200, dailyLossLimit: 200, tradesToday: 5, maxTradesPerDay: 5 });
assert(tradeLimit.some((item) => item.key === "trade-count" && item.tone === "critical"), "alerta quando o limite de operações é atingido");

const unavailable = buildDiaryGuardrails({ dailyLossRemaining: null, dailyLossLimit: null, tradesToday: null, maxTradesPerDay: 5 });
assert(unavailable.length === 0, "não infere alerta quando a conta não fornece os dados");

console.log("diary guardrails tests passed");

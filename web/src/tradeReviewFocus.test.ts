import { buildTradeReviewFocus } from "./tradeReviewFocus.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const emptyNotes = { annotated_count: 0, by_setup: {}, by_emotion: {} };
const noData = buildTradeReviewFocus({ has_data: false, win_rate_pct: null, profit_factor: null, max_drawdown: null, average_loss: null, current_streak: 0, streak_type: null }, emptyNotes);
assert(noData[0].title === "Crie uma amostra", "orienta quando ainda não há operações fechadas");

const focus = buildTradeReviewFocus({ has_data: true, win_rate_pct: 30, profit_factor: 0.7, max_drawdown: 12, average_loss: -4, current_streak: 3, streak_type: "loss" }, { annotated_count: 2, by_setup: { rompimento: { operations: 2, net_pnl: 8, win_rate_pct: 100 } } });
assert(focus.length === 3, "limita o foco aos três pontos mais úteis");
assert(focus.some((item) => item.title.includes("sequência")), "identifica sequência de perdas");
assert(focus.some((item) => item.title.includes("fator")), "identifica fator de lucro baixo");

const emotionFocus = buildTradeReviewFocus({ has_data: true, win_rate_pct: 60, profit_factor: 1.2, max_drawdown: 0, average_loss: -2, current_streak: 0, streak_type: null }, { annotated_count: 3, by_setup: {}, by_emotion: { ansioso: { operations: 2, net_pnl: -9, win_rate_pct: 0 }, calmo: { operations: 1, net_pnl: 4, win_rate_pct: 100 } } });
assert(emotionFocus.some((item) => item.title.includes("estado")), "sugere comparar estado emocional quando há amostra suficiente");
assert(emotionFocus.some((item) => item.detail.includes("correlação")), "trata o estado como hipótese de estudo, não como causa");

console.log("trade review focus tests passed");

import { formatPositionPct, formatPositionMoney, positionTone } from "./paperPositionTrackerModel.ts";

if (formatPositionMoney(12.5) !== "R$ 12,50") throw new Error("formata P/L em reais");
if (formatPositionPct(4.25) !== "+4,25%") throw new Error("formata P/L percentual positivo");
if (formatPositionPct(-2) !== "-2,00%") throw new Error("formata P/L percentual negativo");
if (positionTone(1) !== "positive" || positionTone(-1) !== "negative" || positionTone(null) !== "neutral") throw new Error("classifica P/L");
console.log("paper position tracker model tests passed");

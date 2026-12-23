import { shouldRenderIntradayChart } from "./cockpitStudyModel.ts";

if (!shouldRenderIntradayChart("line", ["Nuvens Ichimoku"])) throw new Error("Ichimoku deve ativar dados intraday");
if (!shouldRenderIntradayChart("line", ["Perfil de Volume"])) throw new Error("Perfil de Volume deve ativar candles");
if (shouldRenderIntradayChart("line", ["RSI"])) throw new Error("RSI histórico não deve forçar candles");
if (!shouldRenderIntradayChart("candles", [])) throw new Error("tipo Candles deve ativar dados intraday");
console.log("cockpit study mode tests passed");

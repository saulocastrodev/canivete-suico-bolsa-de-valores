import { resolveAggregatedChartSettings } from "./aggregatedChartSettings.ts";

const kagi = resolveAggregatedChartSettings("kagi", "2");
if (kagi.reversalPct !== 0.02 || kagi.brickSize !== undefined) throw new Error("Kagi deve interpretar o tamanho como percentual de reversão");

const renko = resolveAggregatedChartSettings("renko", "1,5");
if (renko.brickSize !== 1.5 || renko.reversalBoxes !== 3) throw new Error("Renko deve aceitar tamanho decimal e reversão padrão");

const figure = resolveAggregatedChartSettings("point-figure", "2", "4");
if (figure.brickSize !== 2 || figure.reversalBoxes !== 4) throw new Error("Ponto e Figura deve aceitar caixas de reversão");

if (resolveAggregatedChartSettings("range", "-1").brickSize !== undefined) throw new Error("Tamanho inválido deve voltar ao automático");
console.log("aggregated chart settings tests passed");

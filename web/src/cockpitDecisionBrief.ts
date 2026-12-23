export type DecisionBriefScenario = {
  name: string;
  summary: string;
  confirmation: string;
  invalidation: string;
  side?: "compra" | "venda";
};

export type DecisionBrief = {
  direction: "alta" | "baixa" | "lateral" | "indisponível";
  summary: string;
  evidence: string[];
  structure: string;
  levels: { support: number | null; resistance: number | null };
  agreements: string[];
  divergences: string[];
  limitations: string[];
  scenarios: DecisionBriefScenario[];
};

type DecisionBriefInput = {
  prices: number[];
  candles?: Array<{ close: number; volume?: number }>;
  dataState: string;
  timestampPrecision: string;
};

const percent = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;

export function buildDecisionBrief(input: DecisionBriefInput): DecisionBrief {
  const prices = input.prices.filter((price) => Number.isFinite(price) && price > 0);
  if (prices.length < 5) {
    return {
      direction: "indisponível",
      summary: "Ainda não há observações suficientes para descrever um cenário.",
      evidence: [],
      structure: "estrutura indisponível",
      levels: { support: null, resistance: null },
      agreements: [],
      divergences: [],
      limitations: ["são necessárias pelo menos cinco observações válidas"],
      scenarios: [],
    };
  }

  const first = prices[0];
  const last = prices[prices.length - 1];
  const change = (last / first - 1) * 100;
  const mean = prices.reduce((sum, price) => sum + price, 0) / prices.length;
  const deviation = Math.sqrt(prices.reduce((sum, price) => sum + (price - mean) ** 2, 0) / prices.length);
  const range = (Math.max(...prices) - Math.min(...prices)) / first * 100;
  const direction: DecisionBrief["direction"] = Math.abs(change) < 1 ? "lateral" : change > 0 ? "alta" : "baixa";
  const visibleWindow = prices.slice(-Math.min(20, prices.length));
  const support = Math.min(...visibleWindow);
  const resistance = Math.max(...visibleWindow);
  const volatility = mean > 0 ? (deviation / mean) * 100 : 0;
  const recentChange = visibleWindow.length > 1 ? (last / visibleWindow[0] - 1) * 100 : 0;
  const structure = Math.abs(recentChange) < 0.5
    ? "consolidação no recorte recente"
    : recentChange > 0
      ? "máximas e mínimas recentes inclinadas para cima"
      : "máximas e mínimas recentes inclinadas para baixo";
  const evidence = [`variação no recorte: ${percent(change)}`, `amplitude observada: ${range.toFixed(2)}%`, `volatilidade do recorte: ${volatility.toFixed(2)}%`, `último preço ${last >= mean ? "acima" : "abaixo"} da média do recorte`];
  const limitations: string[] = [];
  if (input.dataState !== "ready") limitations.push("a qualidade do recorte está limitada");
  if (input.timestampPrecision !== "intraday") limitations.push("o recorte não possui precisão intraday");
  const candles = input.candles ?? [];
  const volumes = candles.map((candle) => candle.volume).filter((volume): volume is number => typeof volume === "number" && Number.isFinite(volume) && volume > 0);
  if (volumes.length === 0) limitations.push("volume não disponível para confirmar o movimento");
  const agreements: string[] = [];
  const divergences: string[] = [];
  if ((direction === "alta" && last >= mean) || (direction === "baixa" && last <= mean)) agreements.push("direção e posição contra a média do recorte concordam");
  if (direction === "lateral") agreements.push("a variação ficou próxima de uma faixa lateral");
  if (volumes.length > 0) {
    const averageVolume = volumes.reduce((sum, volume) => sum + volume, 0) / volumes.length;
    const recentVolume = volumes[volumes.length - 1];
    if (recentVolume >= averageVolume) agreements.push("o último volume observado está acima da média disponível");
    else divergences.push("o último volume observado está abaixo da média disponível");
  } else {
    divergences.push("não é possível confirmar o movimento pelo volume");
  }
  if (direction !== "lateral" && Math.abs(recentChange) < 0.5) divergences.push("a estrutura recente está lateral apesar da direção do recorte total");

  const scenarios: DecisionBriefScenario[] = direction === "alta"
    ? [
      { name: "continuação de alta", side: "compra", summary: "o movimento recente favorece um estudo de continuidade", confirmation: "o preço sustenta máximas recentes com dados atualizados", invalidation: "perde a média do recorte e falha em recuperar" },
      { name: "recuo", side: "compra", summary: "um recuo pode ocorrer depois da expansão observada", confirmation: "o preço recua sem romper o último fundo relevante", invalidation: "rompe o fundo e amplia a perda de estrutura" },
    ]
    : direction === "baixa"
      ? [
        { name: "continuação de baixa", side: "venda", summary: "o movimento recente favorece um estudo de continuidade descendente", confirmation: "o preço sustenta mínimas recentes com dados atualizados", invalidation: "recupera a média do recorte e supera o último topo" },
        { name: "repique", side: "venda", summary: "um repique pode aparecer dentro do movimento de baixa", confirmation: "a recuperação perde força antes do último topo", invalidation: "rompe o topo e muda a estrutura observada" },
      ]
      : [{ name: "lateralização", summary: "o recorte não mostra direção dominante", confirmation: "o preço continua oscilando dentro da faixa observada", invalidation: "rompe a máxima ou a mínima da faixa com confirmação" }];

  return {
    direction,
    summary: `O preço está em ${direction} no recorte visível; isso descreve o histórico observado e não é uma ordem.`,
    evidence,
    structure,
    levels: { support, resistance },
    agreements,
    divergences,
    limitations,
    scenarios,
  };
}

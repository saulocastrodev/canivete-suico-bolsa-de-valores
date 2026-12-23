export const overlayStudyNames = new Set([
  "ATR Trailing Stops", "Bandas de Bollinger", "Bandas máx. min.", "Canal Donchian",
  "Canal Keltner", "Média Móvel", "Nuvens Ichimoku", "Pontos de Pivô", "SAR Parabólico",
  "VWAP", "ZigZag",
]);

export const candleStudyNames = new Set([
  "ADX/DMS", "ATR Trailing Stops", "Canal Keltner", "Bandas máx. min.", "Canal Donchian",
  "Gráfico de Volume", "On Balance Volume", "Oscilador Estocástico", "Oscilador de Volume",
  "Pontos de Pivô", "VWAP", "Nuvens Ichimoku", "Perfil de Volume", "SAR Parabólico",
]);

export function isOverlayStudyName(name: string): boolean {
  return overlayStudyNames.has(name);
}

export function nonOverlayStudyNames<T extends string>(selected: T[]): T[] {
  return selected.filter((name) => !isOverlayStudyName(name));
}

export function shouldRenderIntradayChart(kind: string, studies: string[]): boolean {
  const candleChartKinds = new Set(["candles", "heikin-ashi", "bars", "colored-bars", "hollow", "volume-candles"]);
  return candleChartKinds.has(kind) || studies.some((name) => candleStudyNames.has(name));
}

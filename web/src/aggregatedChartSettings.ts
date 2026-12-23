export type AggregatedChartKind = "kagi" | "renko" | "range" | "point-figure";

export type AggregatedChartSettings = {
  reversalPct: number;
  brickSize?: number;
  reversalBoxes: number;
};

const positive = (value: string | undefined): number | undefined => {
  const parsed = Number((value ?? "").replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

export function resolveAggregatedChartSettings(kind: AggregatedChartKind, sizeInput = "", reversalBoxesInput = ""): AggregatedChartSettings {
  const size = positive(sizeInput);
  const reversalBoxes = Math.max(1, Math.floor(positive(reversalBoxesInput) ?? 3));
  return {
    reversalPct: kind === "kagi" ? (size ? size / 100 : 0.01) : 0.01,
    brickSize: kind === "kagi" ? undefined : size,
    reversalBoxes,
  };
}


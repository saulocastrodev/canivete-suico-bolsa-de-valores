export type PaperPositionTrackerItem = {
  ticker: string;
  side?: "buy" | "sell";
  stop_price?: number | null;
  target_price?: number | null;
  quantity: number;
  average_price: number;
  current_price: number | null;
  market_value: number | null;
  unrealized_pnl: number | null;
  unrealized_pnl_pct?: number | null;
};

export function positionTone(pnl: number | null): "positive" | "negative" | "neutral" {
  if (pnl === null || pnl === undefined || pnl === 0) return "neutral";
  return pnl > 0 ? "positive" : "negative";
}

export function formatPositionMoney(value: number | null): string {
  return value === null || value === undefined ? "n/d" : `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPositionPct(value: number | null | undefined): string {
  return value === null || value === undefined ? "n/d" : `${value >= 0 ? "+" : ""}${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

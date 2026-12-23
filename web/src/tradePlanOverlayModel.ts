export type TradePlanOverlay = {
  ticker: string;
  side: string;
  entry_price: number;
  stop_price: number;
  target_price: number;
};

export type TradePlanLevel = { label: string; value: number; color: string };

export function buildTradePlanLevels(plan: TradePlanOverlay | null | undefined, ticker: string): TradePlanLevel[] {
  if (!plan || plan.ticker.toUpperCase() !== ticker.toUpperCase()) return [];
  const levels = [
    { label: "Entrada", value: plan.entry_price, color: "#2563eb" },
    { label: "Stop", value: plan.stop_price, color: "#dc2626" },
    { label: "Alvo", value: plan.target_price, color: "#16a34a" },
  ];
  return levels.filter((level) => Number.isFinite(level.value) && level.value > 0);
}

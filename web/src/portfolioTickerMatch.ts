type PortfolioTickerInput = { ticker?: string | null; quantity?: string | number | null };

function normalizeTicker(ticker: string): string {
  return ticker.trim().toUpperCase().replace(/\.SA$/, "");
}

function numericQuantity(quantity: PortfolioTickerInput["quantity"]): number {
  if (typeof quantity === "number") return quantity;
  if (typeof quantity !== "string") return 0;
  const parsed = Number(quantity.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isTickerInPortfolio(ticker: string, positions: PortfolioTickerInput[]): boolean {
  const normalized = normalizeTicker(ticker);
  if (!normalized) return false;
  return positions.some((position) => Boolean(position.ticker) && normalizeTicker(position.ticker ?? "") === normalized && numericQuantity(position.quantity) > 0);
}

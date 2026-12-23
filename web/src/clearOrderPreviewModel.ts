export type ClearOrderPreviewPayload = {
  provider: string;
  ticker: string;
  side: "buy" | "sell";
  quantity: number;
  reference_price: number;
  estimated_notional: number;
  mode: "paper_only";
  official_orders_blocked: boolean;
  can_submit: false;
  next_action: "use_paper_trading";
  block_reason: string;
};

export type ClearOrderPreviewView = ClearOrderPreviewPayload & {
  modeLabel: string;
  blockedLabel: string;
  nextActionLabel: string;
};

export function normalizeClearOrderPreview(payload: unknown): ClearOrderPreviewView | null {
  if (!payload || typeof payload !== "object") return null;
  const value = payload as Partial<ClearOrderPreviewPayload>;
  if (
    value.provider !== "clear" ||
    typeof value.ticker !== "string" ||
    (value.side !== "buy" && value.side !== "sell") ||
    typeof value.quantity !== "number" ||
    typeof value.reference_price !== "number" ||
    typeof value.estimated_notional !== "number" ||
    value.mode !== "paper_only" ||
    value.official_orders_blocked !== true ||
    value.can_submit !== false ||
    value.next_action !== "use_paper_trading" ||
    typeof value.block_reason !== "string"
  ) return null;
  return {
    ...(value as ClearOrderPreviewPayload),
    modeLabel: "somente paper trading",
    blockedLabel: "Envio oficial bloqueado",
    nextActionLabel: "Continue no paper trading",
  };
}

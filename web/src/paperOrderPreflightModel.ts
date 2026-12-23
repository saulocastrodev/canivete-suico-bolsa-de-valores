export type PaperOrderPreflightInput = {
  side: "buy" | "sell";
  quantity: number;
  price: number;
  cash: number;
  maxOrderValue: number;
  dailyLossRemaining: number;
  plannedMaxLoss?: number | null;
  positionQuantity?: number;
};

export function buildPaperOrderPreflight(input: PaperOrderPreflightInput) {
  const orderValue = Math.max(0, input.quantity * input.price);
  const checks = [
    { key: "order", label: "Limite por ordem", ok: orderValue <= input.maxOrderValue },
    { key: "cash", label: "Caixa disponível", ok: input.side === "sell" || orderValue <= input.cash },
    { key: "risk", label: "Limite de perda", ok: input.plannedMaxLoss == null || input.plannedMaxLoss <= input.dailyLossRemaining },
  ];
  if (input.positionQuantity !== undefined) checks.push({ key: "position", label: "Posição disponível", ok: input.side === "buy" || input.positionQuantity >= input.quantity });
  return {
    orderValue,
    checks,
    ready: checks.every((check) => check.ok),
    hasPlan: input.plannedMaxLoss != null,
  };
}

export type PaperPlanConsistencyInput = {
  orderSide: "buy" | "sell";
  orderQuantity: number;
  orderPrice: number;
  plannedSide?: string | null;
  plannedQuantity?: number | null;
  plannedEntryPrice?: number | null;
  plannedStopPrice?: number | null;
  plannedTargetPrice?: number | null;
  tickSize?: number | null;
};

function isTickAligned(value: number, tickSize: number) {
  return Math.abs(value / tickSize - Math.round(value / tickSize)) <= 1e-8;
}

export function buildPaperPlanConsistency(input: PaperPlanConsistencyInput) {
  const hasPlan = input.plannedSide != null && input.plannedQuantity != null && input.plannedEntryPrice != null;
  if (!hasPlan) {
    return { hasPlan: false, aligned: true, warnings: [] as string[] };
  }
  const expectedSide = input.plannedSide === "venda" || input.plannedSide === "sell" ? "sell" : "buy";
  const warnings: string[] = [];
  if (expectedSide !== input.orderSide) warnings.push("o lado da ordem foi alterado");
  const plannedQuantity = input.plannedQuantity as number;
  const plannedEntryPrice = input.plannedEntryPrice as number;
  if (Math.abs(plannedQuantity - input.orderQuantity) > 1e-9) warnings.push("a quantidade foi alterada");
  if (Math.abs(plannedEntryPrice - input.orderPrice) > Math.max(0.01, plannedEntryPrice * 0.005)) warnings.push("o preço está distante da entrada planejada");
  if (input.tickSize != null && input.tickSize > 0) {
    const levels: Array<[string, number | null | undefined]> = [["entrada", plannedEntryPrice], ["stop", input.plannedStopPrice], ["alvo", input.plannedTargetPrice]];
    for (const [label, value] of levels) {
      if (value != null && !isTickAligned(value, input.tickSize)) warnings.push(`${label} fora do tick mínimo`);
    }
    if (!isTickAligned(input.orderPrice, input.tickSize)) warnings.push("preço da ordem fora do tick mínimo");
  }
  return { hasPlan: true, aligned: warnings.length === 0, warnings };
}

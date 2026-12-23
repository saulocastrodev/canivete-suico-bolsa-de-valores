type Instrument = { name: string; kind: string; point_value_brl: number; tick_size: number } | null;

export type TradePlannerDraft = {
  side: "compra" | "venda";
  entry: string;
  stop: string;
  target: string;
  quantity: string;
  slippage: string;
  entryReason: string;
  invalidation: string;
};

export function buildTradePlannerDraftSignature(draft: TradePlannerDraft): string {
  return JSON.stringify(draft);
}

export function validateTradeLevels(side: "compra" | "venda", entry: number, stop: number, target: number): string | null {
  if (side === "compra" && !(stop < entry && entry < target)) return "Para compra, o stop deve ficar abaixo da entrada e o alvo acima.";
  if (side === "venda" && !(target < entry && entry < stop)) return "Para venda, o alvo deve ficar abaixo da entrada e o stop acima.";
  return null;
}

export function describeInstrument(instrument: Instrument): string {
  return instrument ? `${instrument.name}: confirme tick de ${instrument.tick_size} e valor do ponto de R$ ${instrument.point_value_brl.toFixed(2)}.` : "";
}

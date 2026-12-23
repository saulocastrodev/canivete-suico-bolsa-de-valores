export type PaperTradeChecklistInput = {
  dataReady: boolean;
  hasPlan: boolean;
  preflightReady: boolean;
  hasThesis?: boolean;
  planAligned?: boolean;
  acknowledged: boolean;
};

export function buildPaperTradeChecklist(input: PaperTradeChecklistInput) {
  const checks = [
    { key: "data", label: "Dados intraday recentes confirmados", ok: input.dataReady },
    { key: "plan", label: "Entrada, stop e alvo revisados", ok: input.hasPlan },
    { key: "risk", label: "Limites de risco respeitados", ok: input.preflightReady },
    { key: "thesis", label: "Motivo e invalidação da tese registrados", ok: input.hasThesis ?? false },
  ];
  return { checks, ready: checks.every((check) => check.ok) && input.acknowledged };
}

export function paperTradeBlockReason(input: PaperTradeChecklistInput): string | null {
  if (!input.dataReady) return "confirme dados intraday recentes";
  if (!input.hasPlan) return "prepare e revise entrada, stop e alvo";
  if (input.planAligned === false) return "a cotação mudou; revise o plano";
  if (!input.preflightReady) return "revise os limites de risco";
  if (!input.hasThesis) return "registre o motivo e a invalidação da tese";
  if (!input.acknowledged) return "confirme o checklist de simulação";
  return null;
}

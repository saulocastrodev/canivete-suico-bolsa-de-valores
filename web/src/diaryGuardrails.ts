export type DiaryGuardrailInput = {
  dailyLossRemaining: number | null;
  dailyLossLimit: number | null;
  tradesToday: number | null;
  maxTradesPerDay: number | null;
};

export type DiaryGuardrail = {
  key: "daily-loss" | "trade-count";
  tone: "warning" | "critical";
  title: string;
  detail: string;
};

export function buildDiaryGuardrails(input: DiaryGuardrailInput): DiaryGuardrail[] {
  const alerts: DiaryGuardrail[] = [];
  if (input.dailyLossRemaining !== null && input.dailyLossLimit !== null && input.dailyLossLimit > 0) {
    const remainingRatio = input.dailyLossRemaining / input.dailyLossLimit;
    if (input.dailyLossRemaining <= 0) {
      alerts.push({ key: "daily-loss", tone: "critical", title: "Limite de perda diária atingido", detail: "Pause a simulação e revise as operações antes de continuar." });
    } else if (remainingRatio <= 0.25) {
      alerts.push({ key: "daily-loss", tone: "warning", title: "Pouca perda diária restante", detail: `Restam ${input.dailyLossRemaining.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} do limite simulado.` });
    }
  }
  if (input.tradesToday !== null && input.maxTradesPerDay !== null && input.maxTradesPerDay > 0) {
    if (input.tradesToday >= input.maxTradesPerDay) {
      alerts.push({ key: "trade-count", tone: "critical", title: "Máximo de operações atingido", detail: `${input.tradesToday} de ${input.maxTradesPerDay} operações simuladas hoje.` });
    } else if (input.tradesToday / input.maxTradesPerDay >= 0.8) {
      alerts.push({ key: "trade-count", tone: "warning", title: "Você está perto do máximo diário", detail: `${input.tradesToday} de ${input.maxTradesPerDay} operações simuladas hoje.` });
    }
  }
  return alerts;
}

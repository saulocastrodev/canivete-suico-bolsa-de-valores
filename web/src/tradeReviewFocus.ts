export type TradeReviewSummary = {
  has_data: boolean;
  win_rate_pct: number | null;
  profit_factor: number | null;
  max_drawdown: number | null;
  average_loss: number | null;
  current_streak: number;
  streak_type: "win" | "loss" | null;
};

export type TradeReviewNotes = {
  annotated_count: number;
  by_setup: Record<string, { operations: number; net_pnl: number; win_rate_pct: number }>;
  by_emotion?: Record<string, { operations: number; net_pnl: number; win_rate_pct: number }>;
};

export type TradeReviewFocus = { title: string; detail: string; tone: "attention" | "practice" | "positive" };

export function buildTradeReviewFocus(summary: TradeReviewSummary, notes: TradeReviewNotes): TradeReviewFocus[] {
  if (!summary.has_data) return [{ title: "Crie uma amostra", detail: "Registre operações simuladas fechadas antes de tirar conclusões sobre sua estratégia.", tone: "practice" }];
  const focus: TradeReviewFocus[] = [];
  if (summary.streak_type === "loss" && summary.current_streak >= 2) {
    focus.push({ title: "Revise a sequência de perdas", detail: `A sequência atual chegou a ${summary.current_streak}. Releia as entradas e confirme se o limite diário foi respeitado.`, tone: "attention" });
  }
  if (summary.profit_factor !== null && summary.profit_factor < 1) {
    focus.push({ title: "Revise o fator de lucro", detail: "O fator de lucro ficou abaixo de 1. Estude tamanho do stop, alvo e custos antes de repetir o setup.", tone: "attention" });
  }
  if (summary.win_rate_pct !== null && summary.win_rate_pct < 45) {
    focus.push({ title: "Revise as confirmações", detail: `A taxa de acerto está em ${summary.win_rate_pct.toFixed(1)}%. Compare as operações com e sem confirmação de tendência e volume.`, tone: "practice" });
  }
  if (summary.max_drawdown !== null && summary.max_drawdown > 0) {
    focus.push({ title: "Estude o drawdown", detail: "Localize no gráfico do patrimônio onde a queda começou e verifique se houve concentração de risco.", tone: "practice" });
  }
  const emotions = Object.entries(notes.by_emotion ?? {}).filter(([, result]) => result.operations >= 2).sort(([, left], [, right]) => left.net_pnl - right.net_pnl);
  if (emotions.length > 0) {
    const [emotion, result] = emotions[0];
    focus.push({ title: `Compare o estado “${emotion}”`, detail: `${result.operations} operações anotadas · ${result.win_rate_pct.toFixed(0)}% de acerto. Estude a correlação com o resultado, sem tratá-la como causa.`, tone: result.net_pnl < 0 ? "attention" : "positive" });
  }
  const setups = Object.entries(notes.by_setup ?? {}).filter(([, result]) => result.operations >= 2).sort(([, left], [, right]) => right.net_pnl - left.net_pnl);
  if (setups.length > 0) {
    const [setup, result] = setups[0];
    focus.push({ title: `Compare o setup “${setup}”`, detail: `${result.operations} operações anotadas · ${result.win_rate_pct.toFixed(0)}% de acerto. Use esse grupo como hipótese de estudo, não como garantia.`, tone: result.net_pnl >= 0 ? "positive" : "attention" });
  } else if (notes.annotated_count === 0) {
    focus.push({ title: "Anote o contexto", detail: "Registre motivo da entrada, saída, setup e disciplina para descobrir padrões do seu próprio processo.", tone: "practice" });
  }
  return focus.slice(0, 3);
}

export type PlannedTrade = {
  id?: number;
  side?: string;
  price: number;
  realized_pnl: number;
  plan?: {
    side?: string;
    entry_price?: number;
    stop_price?: number;
    target_price?: number;
    max_loss?: number;
  } | null;
};

export type PlanAdherenceReview = {
  entryDeviationPct: number | null;
  exitDeviationPct: number | null;
  riskExceeded: boolean | null;
  label: "dentro do plano" | "entrada desviada" | "saída desviada" | "perda acima do risco" | "plano incompleto";
};

export type PlanAdherenceSummary = {
  total: number;
  withinPlan: number;
  outsidePlan: number;
  exitsDeviated: number;
  lossesBeyondRisk: number;
  incomplete: number;
  averageEntryDeviationPct: number | null;
  averageExitDeviationPct: number | null;
};

const finitePositive = (value: number | undefined): value is number => Number.isFinite(value) && (value ?? 0) > 0;

export function reviewPlanAdherence(trade: PlannedTrade): PlanAdherenceReview {
  const isExit = trade.side === "sell" && trade.plan?.target_price !== undefined;
  const entryDeviationPct = !isExit && finitePositive(trade.plan?.entry_price) && finitePositive(trade.price)
    ? ((trade.price - trade.plan!.entry_price) / trade.plan!.entry_price) * 100
    : null;
  const exitCandidates = isExit
    ? [trade.plan?.target_price, trade.plan?.stop_price].filter((value): value is number => finitePositive(value))
    : [];
  const exitDeviationPct = isExit && exitCandidates.length > 0 && finitePositive(trade.price)
    ? Math.min(...exitCandidates.map((value) => Math.abs(((trade.price - value) / value) * 100)))
    : null;
  const riskExceeded = Number.isFinite(trade.plan?.max_loss) && (trade.plan?.max_loss ?? 0) >= 0
    ? trade.realized_pnl < -(trade.plan?.max_loss ?? 0)
    : null;

  if (riskExceeded) return { entryDeviationPct, exitDeviationPct, riskExceeded, label: "perda acima do risco" };
  if (isExit && exitDeviationPct !== null && exitDeviationPct > 0.5) return { entryDeviationPct, exitDeviationPct, riskExceeded, label: "saída desviada" };
  if (entryDeviationPct !== null && Math.abs(entryDeviationPct) > 0.5) return { entryDeviationPct, exitDeviationPct, riskExceeded, label: "entrada desviada" };
  if (entryDeviationPct === null && exitDeviationPct === null && riskExceeded === null) return { entryDeviationPct, exitDeviationPct, riskExceeded, label: "plano incompleto" };
  return { entryDeviationPct, exitDeviationPct, riskExceeded, label: "dentro do plano" };
}

export function summarizePlanAdherence(trades: PlannedTrade[]): PlanAdherenceSummary {
  const planned = trades.filter((trade) => trade.plan);
  if (planned.length === 0) return { total: 0, withinPlan: 0, outsidePlan: 0, exitsDeviated: 0, lossesBeyondRisk: 0, incomplete: 0, averageEntryDeviationPct: null, averageExitDeviationPct: null };
  const reviews = planned.map((trade) => ({ trade, review: reviewPlanAdherence(trade) }));
  const entryDeviations = reviews.flatMap(({ trade, review }) => trade.side === "sell" || review.entryDeviationPct === null ? [] : [review.entryDeviationPct]);
  const exitDeviations = reviews.flatMap(({ review }) => review.exitDeviationPct === null ? [] : [review.exitDeviationPct]);
  const outside = reviews.filter(({ review }) => review.label !== "dentro do plano").length;
  return {
    total: planned.length,
    withinPlan: planned.length - outside,
    outsidePlan: outside,
    exitsDeviated: reviews.filter(({ review }) => review.label === "saída desviada").length,
    lossesBeyondRisk: reviews.filter(({ review }) => review.riskExceeded === true).length,
    incomplete: reviews.filter(({ review }) => review.label === "plano incompleto").length,
    averageEntryDeviationPct: entryDeviations.length > 0 ? entryDeviations.reduce((sum, value) => sum + Math.abs(value), 0) / entryDeviations.length : null,
    averageExitDeviationPct: exitDeviations.length > 0 ? exitDeviations.reduce((sum, value) => sum + value, 0) / exitDeviations.length : null,
  };
}

const REVIEW_PRIORITY: Record<PlanAdherenceReview["label"], number> = {
  "perda acima do risco": 4,
  "saída desviada": 3,
  "entrada desviada": 2,
  "plano incompleto": 1,
  "dentro do plano": 0,
};

export function prioritizePlanReviews<T extends PlannedTrade>(trades: T[]): T[] {
  return trades
    .map((trade, index) => ({ trade, index, priority: REVIEW_PRIORITY[reviewPlanAdherence(trade).label] }))
    .sort((left, right) => right.priority - left.priority || left.index - right.index)
    .map(({ trade }) => trade);
}

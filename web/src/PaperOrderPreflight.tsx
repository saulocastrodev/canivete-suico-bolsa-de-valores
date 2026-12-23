import { buildPaperOrderPreflight } from "./paperOrderPreflightModel";
import { buildPaperPlanConsistency } from "./paperOrderConsistencyModel";

type Props = {
  side: "buy" | "sell";
  quantity: number;
  price: number;
  cash?: number;
  maxOrderValue?: number;
  dailyLossRemaining?: number;
  plannedMaxLoss?: number | null;
  plannedSide?: string | null;
  plannedQuantity?: number | null;
  plannedEntryPrice?: number | null;
  plannedStopPrice?: number | null;
  plannedTargetPrice?: number | null;
  tickSize?: number | null;
  positionQuantity?: number;
};

export function PaperOrderPreflight({ side, quantity, price, cash = 0, maxOrderValue = 0, dailyLossRemaining = 0, plannedMaxLoss, plannedSide, plannedQuantity, plannedEntryPrice, plannedStopPrice, plannedTargetPrice, tickSize, positionQuantity }: Props) {
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price <= 0) return null;
  const view = buildPaperOrderPreflight({ side, quantity, price, cash, maxOrderValue, dailyLossRemaining, plannedMaxLoss, positionQuantity });
  const consistency = buildPaperPlanConsistency({ orderSide: side, orderQuantity: quantity, orderPrice: price, plannedSide: plannedSide ?? (plannedMaxLoss != null ? side : null), plannedQuantity: plannedQuantity ?? (plannedMaxLoss != null ? quantity : null), plannedEntryPrice: plannedEntryPrice ?? (plannedMaxLoss != null ? price : null), plannedStopPrice, plannedTargetPrice, tickSize });
  return <section className="paper-order-preflight" aria-label="Revisão de risco da ordem"><div><span className="eyebrow">revisão antes de confirmar</span><strong>Valor estimado {view.orderValue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong></div><div className="paper-order-preflight-checks">{view.checks.map((check) => <span className={check.ok ? "preflight-check ok" : "preflight-check warning"} key={check.key}><i aria-hidden="true">{check.ok ? "✓" : "!"}</i>{check.label}</span>)}<span className={consistency.aligned ? "preflight-check ok" : "preflight-check warning"}><i aria-hidden="true">{consistency.aligned ? "✓" : "!"}</i>{consistency.hasPlan ? (consistency.aligned ? "Plano preservado" : "Plano alterado") : "Sem plano vinculado"}</span></div>{!consistency.aligned && <small className="preflight-warning-text">{consistency.warnings.join("; ")}. Recalcule o risco antes de confirmar.</small>}{!consistency.hasPlan && <small>Nenhum stop/alvo foi preparado para esta ordem. Use o planejador para revisar a perda máxima.</small>}</section>;
}

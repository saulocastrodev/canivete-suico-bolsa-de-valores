import { useEffect, useRef, useState, type ReactElement } from "react";
import { buildTradePlannerDraftSignature, describeInstrument, validateTradeLevels } from "./tradePlannerModel";
import type { ScenarioPlanPrefill } from "./scenarioPlanPrefill.ts";

type Instrument = { name: string; kind: string; point_value_brl: number; tick_size: number } | null;
export type PreparedTradePlan = { ticker: string; side: string; quantity: number; entry_price: number; stop_price: number; target_price: number; risk_per_unit: number; max_loss: number; estimated_cost: number; reward_risk: number; daily_loss_limit: number; slippage_pct?: number; estimated_margin?: number | null; leverage?: number | null; entry_reason?: string; invalidation?: string; warnings: string[]; execution_model: string };

type Props = { ticker: string; lastPrice: number; atr: number | null; capital: number; riskPct: number; costPct: number; dailyLossPct: number; instrument: Instrument; prefill?: ScenarioPlanPrefill | null; onPlanConfirmed: (plan: PreparedTradePlan) => void; onDraftChanged?: () => void };

export function TradePlanner({ ticker, lastPrice, atr, capital, riskPct, costPct, dailyLossPct, instrument, prefill = null, onPlanConfirmed, onDraftChanged }: Props): ReactElement {
  const [side, setSide] = useState<"compra" | "venda">("compra");
  const [entry, setEntry] = useState(String(lastPrice));
  const [stop, setStop] = useState(String(atr ? lastPrice - atr * 2 : lastPrice * .98));
  const [target, setTarget] = useState(String(atr ? lastPrice + atr * 4 : lastPrice * 1.04));
  const [slippage, setSlippage] = useState("0.05");
  const [riskPctInput, setRiskPctInput] = useState(String(riskPct));
  const [marginPerUnit, setMarginPerUnit] = useState("");
  const [entryReason, setEntryReason] = useState("");
  const [invalidation, setInvalidation] = useState("");
  const [quantity, setQuantity] = useState("");
  const [plan, setPlan] = useState<PreparedTradePlan | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const requestRevision = useRef(0);
  const previousDraft = useRef<string | null>(null);
  const onDraftChangedRef = useRef(onDraftChanged);
  const numeric = (value: string) => Number(value.replace(",", "."));

  useEffect(() => {
    onDraftChangedRef.current = onDraftChanged;
  }, [onDraftChanged]);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.side) setSide(prefill.side);
    if (prefill.entryPrice !== null) setEntry(String(prefill.entryPrice));
    if (prefill.stopPrice !== null) setStop(String(prefill.stopPrice));
    if (prefill.targetPrice !== null) setTarget(String(prefill.targetPrice));
    setEntryReason(prefill.entryReason);
    setInvalidation(prefill.invalidation);
  }, [prefill]);

  useEffect(() => {
    const draftSignature = buildTradePlannerDraftSignature({ side, entry, stop, target, quantity, slippage, entryReason, invalidation });
    if (previousDraft.current !== null && previousDraft.current !== draftSignature) onDraftChangedRef.current?.();
    previousDraft.current = draftSignature;
    const entryValue = numeric(entry), stopValue = numeric(stop), targetValue = numeric(target);
    if (![entryValue, stopValue, targetValue].every((value) => Number.isFinite(value) && value > 0)) return setError("Informe entrada, stop e alvo positivos.");
    const validation = validateTradeLevels(side, entryValue, stopValue, targetValue);
    if (validation) return setError(validation);
    setError("");
    const revision = ++requestRevision.current;
    setPlan(null);
    const timer = window.setTimeout(() => {
      setLoading(true);
      void fetch("/api/daytrade/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticker, side, entry_price: entryValue, stop_price: stopValue, target_price: targetValue, quantity: quantity ? Number(quantity) : undefined, capital, risk_pct: numeric(riskPctInput), cost_pct: costPct, slippage_pct: Number(slippage.replace(",", ".")), margin_per_unit_brl: instrument && marginPerUnit ? numeric(marginPerUnit) : undefined, entry_reason: entryReason, invalidation, daily_loss_pct: dailyLossPct }) })
        .then(async (response) => { const body = await response.json() as { plan?: PreparedTradePlan; detail?: unknown }; if (!response.ok || !body.plan) throw new Error(typeof body.detail === "string" ? body.detail : "Não foi possível calcular o plano."); if (revision === requestRevision.current) setPlan(body.plan); })
        .catch((requestError) => { if (revision === requestRevision.current) setError(requestError instanceof Error ? requestError.message : "Não foi possível calcular o plano."); })
        .finally(() => { if (revision === requestRevision.current) setLoading(false); });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [capital, costPct, dailyLossPct, entry, entryReason, invalidation, marginPerUnit, quantity, riskPctInput, side, slippage, stop, target, ticker]);

  return <section className="trade-planner" aria-label="Planejador de operação simulada"><div className="trade-planner-heading"><div><span className="eyebrow">montar a operação</span><h3>Plano educativo sobre o gráfico</h3></div><span className="field-help">{prefill ? "Sugestão aplicada; revise antes de confirmar." : "nenhuma ordem é enviada"}</span></div><div className="trade-planner-fields"><label>Lado<select value={side} onChange={(event) => setSide(event.target.value as "compra" | "venda")}><option value="compra">Compra</option><option value="venda">Venda</option></select></label><label>Entrada<input inputMode="decimal" value={entry} onChange={(event) => setEntry(event.target.value)} /></label><label>Stop<input inputMode="decimal" value={stop} onChange={(event) => setStop(event.target.value)} /></label><label>Alvo<input inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} /></label><label>Risco (%)<input type="number" min="0.1" max="10" step="0.1" value={riskPctInput} onChange={(event) => setRiskPctInput(event.target.value)} /></label><label>Qtd. opcional<input min="1" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="pelo risco" /></label><label>Slippage %<input min="0" max="2" step="0.01" inputMode="decimal" value={slippage} onChange={(event) => setSlippage(event.target.value)} /></label>{instrument && <label>Margem/contrato<input min="0" step="0.01" inputMode="decimal" value={marginPerUnit} onChange={(event) => setMarginPerUnit(event.target.value)} placeholder="informada pela corretora" /></label>}<label className="trade-planner-wide">Motivo da entrada<textarea maxLength={500} value={entryReason} onChange={(event) => setEntryReason(event.target.value)} placeholder="Ex.: rompimento confirmado por volume" /></label><label className="trade-planner-wide">Invalidação da tese<textarea maxLength={500} value={invalidation} onChange={(event) => setInvalidation(event.target.value)} placeholder="Ex.: fechamento abaixo da VWAP" /></label></div>{instrument && <p className="trade-planner-instrument">{describeInstrument(instrument)} Este contrato exige confirmação manual de margem, custos e vencimento.</p>}<div className="trade-planner-feedback">{error && <p className="error-box" role="alert">{error}</p>}{loading && !error && <p className="field-help" role="status">Calculando risco…</p>}{plan && !error && <div className="trade-planner-result"><span>Quantidade <strong>{plan.quantity}</strong></span><span>Risco/unid. <strong>{plan.risk_per_unit.toFixed(2)}</strong></span><span>Perda máxima <strong>{plan.max_loss.toFixed(2)}</strong></span><span>Custo + slippage <strong>{plan.estimated_cost.toFixed(2)}</strong></span>{plan.estimated_margin !== null && plan.estimated_margin !== undefined && <span>Margem total <strong>{plan.estimated_margin.toFixed(2)}</strong></span>}{plan.leverage !== null && plan.leverage !== undefined && <span>Exposição/capital <strong>{plan.leverage.toFixed(2)}x</strong></span>}<span>R:R <strong>{plan.reward_risk.toFixed(2)}</strong></span><button type="button" className="secondary-button" onClick={() => onPlanConfirmed(plan)}>Preparar paper trade</button></div>}</div>{plan && !error && <p className="trade-planner-execution"><b>Modelo de execução simulado:</b> {plan.execution_model}</p>}{plan && plan.warnings.length > 0 && <ul className="field-help">{plan.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}</section>;
}

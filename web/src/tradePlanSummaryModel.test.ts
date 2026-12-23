import { buildTradePlanSummary } from "./tradePlanSummaryModel.ts";

const plan = {
  ticker: "PETR4",
  side: "compra",
  quantity: 10,
  entry_price: 40,
  stop_price: 38,
  target_price: 44,
  risk_per_unit: 2,
  max_loss: 20,
  estimated_cost: 1.2,
  reward_risk: 2,
  execution_model: "paper · preço de referência; sem fila ou liquidez real",
  entry_reason: "  rompimento  ",
  invalidation: " fechamento abaixo da VWAP ",
};

const summary = buildTradePlanSummary(plan, "petr4");
if (!summary || summary.sideLabel !== "Compra" || summary.quantity !== 10) throw new Error("resumo do plano não foi normalizado");
if (summary.entryReason !== "rompimento" || summary.invalidation !== "fechamento abaixo da VWAP") throw new Error("textos do plano não foram normalizados");
if (summary.executionModel !== "paper · preço de referência; sem fila ou liquidez real") throw new Error("modelo de execução não foi preservado no resumo");
if (buildTradePlanSummary(plan, "VALE3") !== null) throw new Error("plano de outro ativo não deveria aparecer");
if (buildTradePlanSummary({ ...plan, reward_risk: Number.NaN }, "PETR4") !== null) throw new Error("plano inválido deveria ser descartado");

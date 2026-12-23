import { buildScenarioPlanPrefill } from "./scenarioPlanPrefill.ts";

const prefill = buildScenarioPlanPrefill({
  name: "Tendência de alta",
  confirmation: "Fechamento acima da VWAP com volume confirmado.",
  invalidation: "Perda da VWAP e da média curta.",
});

if (!prefill || prefill.entryReason !== "Tendência de alta · Fechamento acima da VWAP com volume confirmado." || prefill.invalidation !== "Perda da VWAP e da média curta.") {
  throw new Error("scenario prefill did not preserve the educational context");
}
if (buildScenarioPlanPrefill(null) !== null) throw new Error("empty scenario should not create a prefill");

import { evaluatePriceAlert, isPriceAlertExpired, normalizePriceAlerts, recordPriceAlertTrigger, rearmPriceAlert, type PriceAlert } from "./cockpitPriceAlerts.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const above: PriceAlert = { id: "a1", ticker: "PETR4", condition: "above", target: 40, active: true, createdAt: "2026-12-05T10:00:00Z" };
const below: PriceAlert = { id: "a2", ticker: "PETR4", condition: "below", target: 38, active: true, createdAt: "2026-12-05T10:00:00Z" };

assert(evaluatePriceAlert(above, 40) === "triggered", "dispara ao atingir o alvo de alta");
assert(evaluatePriceAlert(below, 38) === "triggered", "dispara ao atingir o alvo de baixa");
const expiring: PriceAlert = { ...above, validUntil: "2026-12-05" };
assert(isPriceAlertExpired(expiring, new Date("2026-12-06T09:00:00Z")), "identifica alerta vencido");
assert(evaluatePriceAlert(expiring, 45, new Date("2026-12-06T09:00:00Z")) === "expired", "não dispara alerta depois da validade");
assert(!recordPriceAlertTrigger(expiring, { price: 45, timestamp: "2026-12-06T09:00:00Z" }), "não registra disparo vencido");
assert(evaluatePriceAlert({ ...above, active: false }, 45) === "inactive", "não dispara alerta inativo");
assert(evaluatePriceAlert(above, null) === "unavailable", "não infere alerta sem preço");
assert(normalizePriceAlerts([{ ...above, target: "41" }])[0].target === 41, "normaliza alertas persistidos");
assert(normalizePriceAlerts([{ ...above, validUntil: "2026-12-05" }])[0].validUntil === "2026-12-05", "preserva validade persistida");
assert(normalizePriceAlerts([{ ...above, target: 0 }]).length === 0, "descarta alvo inválido");
const recorded = recordPriceAlertTrigger(above, { price: 40.25, timestamp: "2026-12-05T13:30:00Z", source: "Yahoo Finance" });
assert(recorded?.active === false, "desativa o alerta depois do disparo");
assert(recorded?.observedPrice === 40.25 && recorded.observedSource === "Yahoo Finance", "registra a evidência do disparo");
assert(recorded?.triggerHistory?.length === 1 && recorded.triggerHistory[0].observedPrice === 40.25, "inicia histórico de disparos");
const secondTrigger = recordPriceAlertTrigger(rearmPriceAlert(recorded as PriceAlert), { price: 40.5, timestamp: "2026-12-05T13:35:00Z", source: "Yahoo Finance" });
assert(secondTrigger?.triggerHistory?.length === 2 && secondTrigger.triggerHistory[1].observedPrice === 40.5, "acumula disparos após rearmar");
const rearmed = rearmPriceAlert(recorded as PriceAlert);
assert(rearmed.active && rearmed.triggeredAt === recorded?.triggeredAt && rearmed.observedPrice === recorded?.observedPrice, "rearma sem apagar a evidência anterior");
console.log("cockpit price alerts tests passed");

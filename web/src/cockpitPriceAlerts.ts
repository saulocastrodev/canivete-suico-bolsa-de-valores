export type PriceAlertCondition = "above" | "below";
export type PriceAlertStatus = "waiting" | "triggered" | "inactive" | "unavailable" | "expired";

export type PriceAlertTrigger = {
  triggeredAt: string;
  observedPrice: number;
  observedTimestamp?: string;
  observedSource?: string;
};

export type PriceAlert = {
  id: string;
  ticker: string;
  condition: PriceAlertCondition;
  target: number;
  active: boolean;
  createdAt: string;
  validUntil?: string;
  triggeredAt?: string;
  observedPrice?: number;
  observedTimestamp?: string;
  observedSource?: string;
  triggerHistory?: PriceAlertTrigger[];
};

export type PriceAlertObservation = { price: number | null | undefined; timestamp?: string | null; source?: string | null };

export function isPriceAlertExpired(alert: PriceAlert, now = new Date()): boolean {
  if (!alert.validUntil) return false;
  const expiry = /^\d{4}-\d{2}-\d{2}$/.test(alert.validUntil)
    ? Date.parse(`${alert.validUntil}T23:59:59.999Z`)
    : Date.parse(alert.validUntil);
  return Number.isFinite(expiry) && now.getTime() > expiry;
}

export function evaluatePriceAlert(alert: PriceAlert, price: number | null | undefined, now = new Date()): PriceAlertStatus {
  if (!alert.active) return "inactive";
  if (isPriceAlertExpired(alert, now)) return "expired";
  if (price === null || price === undefined || !Number.isFinite(price)) return "unavailable";
  return alert.condition === "above"
    ? price >= alert.target ? "triggered" : "waiting"
    : price <= alert.target ? "triggered" : "waiting";
}

export function recordPriceAlertTrigger(alert: PriceAlert, observation: PriceAlertObservation): PriceAlert | null {
  const observedAt = observation.timestamp ? new Date(observation.timestamp) : new Date();
  const evaluationNow = Number.isNaN(observedAt.getTime()) ? new Date() : observedAt;
  if (evaluatePriceAlert(alert, observation.price, evaluationNow) !== "triggered" || observation.price === null || observation.price === undefined || !Number.isFinite(observation.price)) return null;
  const triggeredAt = new Date().toISOString();
  const trigger: PriceAlertTrigger = {
    triggeredAt,
    observedPrice: observation.price,
    ...(observation.timestamp ? { observedTimestamp: observation.timestamp } : {}),
    ...(observation.source ? { observedSource: observation.source } : {}),
  };
  return {
    ...alert,
    active: false,
    triggeredAt,
    observedPrice: observation.price,
    ...(observation.timestamp ? { observedTimestamp: observation.timestamp } : {}),
    ...(observation.source ? { observedSource: observation.source } : {}),
    triggerHistory: [...(alert.triggerHistory ?? []), trigger].slice(-20),
  };
}

export function rearmPriceAlert(alert: PriceAlert): PriceAlert {
  return { ...alert, active: true };
}

export function normalizePriceAlerts(value: unknown): PriceAlert[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const candidate = item as Partial<Omit<PriceAlert, "target">> & { target?: unknown };
    const target = typeof candidate.target === "string" && candidate.target.trim() !== "" ? Number(candidate.target.replace(",", ".")) : candidate.target;
    const ticker = typeof candidate.ticker === "string" ? candidate.ticker.trim().toUpperCase() : "";
    if (!candidate.id || !ticker || (candidate.condition !== "above" && candidate.condition !== "below") || typeof target !== "number" || !Number.isFinite(target) || target <= 0) return [];
    return [{
      id: String(candidate.id).slice(0, 80),
      ticker: ticker.slice(0, 30),
      condition: candidate.condition,
      target,
      active: candidate.active !== false,
      createdAt: typeof candidate.createdAt === "string" && candidate.createdAt ? candidate.createdAt : new Date(0).toISOString(),
      ...(typeof candidate.validUntil === "string" && /^\d{4}-\d{2}-\d{2}$/.test(candidate.validUntil) ? { validUntil: candidate.validUntil } : {}),
      ...(typeof candidate.triggeredAt === "string" && candidate.triggeredAt ? { triggeredAt: candidate.triggeredAt } : {}),
      ...(typeof candidate.observedPrice === "number" && Number.isFinite(candidate.observedPrice) ? { observedPrice: candidate.observedPrice } : {}),
      ...(typeof candidate.observedTimestamp === "string" && candidate.observedTimestamp ? { observedTimestamp: candidate.observedTimestamp } : {}),
      ...(typeof candidate.observedSource === "string" && candidate.observedSource ? { observedSource: candidate.observedSource } : {}),
      ...(Array.isArray(candidate.triggerHistory) ? { triggerHistory: candidate.triggerHistory.flatMap((entry) => {
        if (!entry || typeof entry !== "object") return [];
        const trigger = entry as Partial<PriceAlertTrigger>;
        if (typeof trigger.triggeredAt !== "string" || !trigger.triggeredAt || typeof trigger.observedPrice !== "number" || !Number.isFinite(trigger.observedPrice)) return [];
        return [{
          triggeredAt: trigger.triggeredAt,
          observedPrice: trigger.observedPrice,
          ...(typeof trigger.observedTimestamp === "string" && trigger.observedTimestamp ? { observedTimestamp: trigger.observedTimestamp } : {}),
          ...(typeof trigger.observedSource === "string" && trigger.observedSource ? { observedSource: trigger.observedSource } : {}),
        }];
      }).slice(-20) } : {}),
    }];
  });
}

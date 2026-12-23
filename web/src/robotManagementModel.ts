export type RobotStatus = "active" | "paused" | "revoked" | string;

export type RobotDraft = {
  name: string;
  account_type: "paper";
  scopes: string[];
  allowed_assets: string[];
  max_order_value: string;
  max_daily_loss: string;
  max_orders_per_day: string;
  max_orders_per_minute: string;
};

export function buildRobotDraft(): RobotDraft {
  return {
    name: "",
    account_type: "paper",
    scopes: [],
    allowed_assets: [],
    max_order_value: "2500",
    max_daily_loss: "330",
    max_orders_per_day: "10",
    max_orders_per_minute: "3",
  };
}

export function listGrantedScopes(input: { scopes?: unknown }): string[] {
  return Array.isArray(input.scopes)
    ? input.scopes.filter((scope): scope is string => typeof scope === "string" && scope.trim().length > 0).sort()
    : [];
}

export function getRobotStatusCopy(status: RobotStatus): { label: string; tone: "safe" | "warning" | "danger"; paperOnly: string } {
  if (status === "paused") return { label: "Pausado", tone: "warning", paperOnly: "Execução suspensa; o robô continua somente em paper trading." };
  if (status === "revoked") return { label: "Revogado", tone: "danger", paperOnly: "Credenciais revogadas; a primeira fase permite somente paper trading." };
  return { label: "Ativo", tone: "safe", paperOnly: "Esta primeira fase opera somente paper trading; ordens reais permanecem bloqueadas." };
}

export function formatRobotLimits(limit: Record<string, unknown>): string {
  const money = (value: unknown) => typeof value === "number" ? value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "não definido";
  const count = (value: unknown) => typeof value === "number" ? String(value) : "não definido";
  return `Ordem ${money(limit.max_order_value)} · perda diária ${money(limit.max_daily_loss)} · ${count(limit.max_orders_per_day)} ordens/dia · ${count(limit.max_orders_per_minute)} por minuto`;
}

export function oneTimeSecret(secret: string | null): { visible: boolean; value: string | null } {
  return secret ? { visible: Boolean(secret), value: secret } : { visible: false, value: null };
}

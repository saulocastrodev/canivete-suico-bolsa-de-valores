export type ExecutionOrderView = {
  order_id: string;
  status: string;
  events: Array<{ status: string; timestamp: string }>;
  confirmed_price?: number | null;
  confirmed_timestamp?: string | null;
  source?: string | null;
  execution_estimate?: { status: string; requested_quantity: number; estimated_quantity: number; estimated_price?: number | null; reasons: string[] } | null;
};

type PersistedTradeOrder = {
  order_id?: string | null;
  order_status?: string | null;
  order_events?: Array<{ status: string; timestamp: string }>;
  price?: number | null;
  market_context?: { last_timestamp?: string | null; source?: string | null } | null;
  execution_estimate?: ExecutionOrderView["execution_estimate"];
};

const STATUS_LABELS: Record<string, string> = {
  created: "Criada",
  accepted: "Aceita",
  executed: "Executada",
  already_accepted: "Já aceita",
  cancelled: "Cancelada",
  rejected: "Rejeitada",
};

function formatEventTimestamp(value: string) {
  return value ? value.replace("T", " ").replace("Z", "").slice(0, 19) : "horário indisponível";
}

export function executionStatusLabel(status?: string | null) {
  return status ? STATUS_LABELS[status] ?? status : "sem status";
}

export function executionOrderFromTrade(trade: PersistedTradeOrder): ExecutionOrderView | null {
  if (!trade.order_id) return null;
  return {
    order_id: trade.order_id,
    status: trade.order_status ?? "executed",
    events: trade.order_events ?? [],
    confirmed_price: trade.price ?? null,
    confirmed_timestamp: trade.market_context?.last_timestamp ?? null,
    source: trade.market_context?.source ?? null,
    execution_estimate: trade.execution_estimate ?? null,
  };
}

function formatMoney(value: number | null | undefined) {
  return value === null || value === undefined || !Number.isFinite(value) ? "preço indisponível" : `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function buildExecutionLifecycleViewModel(order: ExecutionOrderView) {
  return {
    orderId: order.order_id,
    statusLabel: executionStatusLabel(order.status),
    confirmedPrice: formatMoney(order.confirmed_price),
    confirmedTimestamp: order.confirmed_timestamp ? formatEventTimestamp(order.confirmed_timestamp) : "timestamp indisponível",
    source: order.source || "fonte não informada",
    events: order.events.map((event) => ({
      label: executionStatusLabel(event.status),
      timestamp: formatEventTimestamp(event.timestamp),
    })),
    executionEstimate: order.execution_estimate ?? null,
  };
}

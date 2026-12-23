import { buildExecutionLifecycleViewModel, executionOrderFromTrade } from "./executionLifecycleModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const view = buildExecutionLifecycleViewModel({
  order_id: "paper-order-2",
  status: "executed",
  confirmed_price: 100.25,
  confirmed_timestamp: "2026-12-05T10:00:00-03:00",
  source: "dataset intraday",
  events: [
    { status: "created", timestamp: "2026-12-05T10:00:00Z" },
    { status: "accepted", timestamp: "2026-12-05T10:00:00Z" },
    { status: "executed", timestamp: "2026-12-05T10:00:01Z" },
  ],
});

assert(view.orderId === "paper-order-2", "mostra o identificador da ordem");
assert(view.statusLabel === "Executada", "traduz o status da ordem");
assert(view.events[1].label === "Aceita", "traduz os eventos do ciclo");
assert(view.events[2].timestamp.includes("10:00:01"), "preserva o horário do evento");
assert(view.confirmedPrice === "R$ 100,25", "mostra o preço confirmado");
assert(view.confirmedTimestamp.includes("10:00:00"), "mostra o timestamp do dado confirmado");
assert(view.source === "dataset intraday", "mostra a fonte do dado confirmado");

console.log("execution lifecycle model tests passed");

const restored = executionOrderFromTrade({
  order_id: "paper-order-3",
  order_status: "executed",
  order_events: [{ status: "executed", timestamp: "2026-12-05T11:00:00Z" }],
});
assert(restored?.order_id === "paper-order-3", "recupera a ordem persistida");
assert(executionOrderFromTrade({ order_id: null }) === null, "ignora trade legado sem ordem");

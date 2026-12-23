import { normalizeClearOrderPreview, type ClearOrderPreviewPayload } from "./clearOrderPreviewModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const payload: ClearOrderPreviewPayload = {
  provider: "clear",
  ticker: "PETR4",
  side: "buy",
  quantity: 2,
  reference_price: 30.5,
  estimated_notional: 61,
  mode: "paper_only",
  official_orders_blocked: true,
  can_submit: false,
  next_action: "use_paper_trading",
  block_reason: "envio oficial permanece bloqueado até a etapa final do roadmap",
};

const view = normalizeClearOrderPreview(payload);
assert(view?.ticker === "PETR4", "preserva o ativo da prévia");
assert(view?.modeLabel === "somente paper trading", "explica o modo da prévia");
assert(view?.blockedLabel === "Envio oficial bloqueado", "explica o bloqueio oficial");
assert(view?.nextActionLabel === "Continue no paper trading", "orienta o próximo passo");
assert(normalizeClearOrderPreview({ ...payload, can_submit: true }) === null, "rejeita uma prévia que tenta liberar envio");
assert(normalizeClearOrderPreview(null) === null, "trata resposta ausente");

console.log("clear order preview model tests passed");

import { buildPaperTradeChecklist, paperTradeBlockReason } from "./paperTradeChecklistModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const incomplete = buildPaperTradeChecklist({ dataReady: true, hasPlan: false, preflightReady: true, hasThesis: true, acknowledged: true });
assert(!incomplete.ready && incomplete.checks.some((check) => check.key === "plan" && !check.ok), "não libera simulação sem plano");

const waiting = buildPaperTradeChecklist({ dataReady: true, hasPlan: true, preflightReady: true, hasThesis: true, acknowledged: false });
assert(!waiting.ready, "exige confirmação explícita do checklist");

const ready = buildPaperTradeChecklist({ dataReady: true, hasPlan: true, preflightReady: true, hasThesis: true, acknowledged: true });
assert(ready.ready && ready.checks.every((check) => check.ok), "libera apenas com todos os itens confirmados");

const missingThesis = buildPaperTradeChecklist({ dataReady: true, hasPlan: true, preflightReady: true, hasThesis: false, acknowledged: true });
assert(!missingThesis.ready && missingThesis.checks.some((check) => check.key === "thesis" && !check.ok), "exige motivo e invalidação da tese");

const completeThesis = buildPaperTradeChecklist({ dataReady: true, hasPlan: true, preflightReady: true, hasThesis: true, acknowledged: true });
assert(completeThesis.ready, "libera com tese registrada");

assert(paperTradeBlockReason({ dataReady: false, hasPlan: true, preflightReady: true, acknowledged: true }) === "confirme dados intraday recentes", "explica bloqueio por dados");
assert(paperTradeBlockReason({ dataReady: true, hasPlan: false, preflightReady: true, acknowledged: true }) === "prepare e revise entrada, stop e alvo", "explica bloqueio por plano");
assert(paperTradeBlockReason({ dataReady: true, hasPlan: true, preflightReady: true, hasThesis: true, acknowledged: false }) === "confirme o checklist de simulação", "explica bloqueio por confirmação");
assert(paperTradeBlockReason({ dataReady: true, hasPlan: true, preflightReady: true, hasThesis: false, acknowledged: true }) === "registre o motivo e a invalidação da tese", "explica bloqueio por tese");
assert(paperTradeBlockReason({ dataReady: true, hasPlan: true, preflightReady: false, planAligned: false, acknowledged: true }) === "a cotação mudou; revise o plano", "explica quando a atualização desalinhar o plano");
assert(paperTradeBlockReason({ dataReady: true, hasPlan: true, preflightReady: true, hasThesis: true, acknowledged: true }) === null, "não bloqueia checklist completo");

console.log("paper trade checklist tests passed");

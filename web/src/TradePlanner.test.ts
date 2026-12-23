import { validateTradeLevels, describeInstrument } from "./tradePlannerModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

assert(validateTradeLevels("compra", 100, 99, 102) === null, "aceita níveis de compra coerentes");
assert(validateTradeLevels("compra", 100, 101, 102)?.includes("stop") === true, "rejeita stop de compra acima da entrada");
assert(validateTradeLevels("venda", 100, 101, 98) === null, "aceita níveis de venda coerentes");
assert(validateTradeLevels("venda", 100, 99, 98)?.includes("stop") === true, "rejeita stop de venda abaixo da entrada");
assert(describeInstrument({ name: "Mini-índice (WIN)", kind: "futuro", point_value_brl: 0.2, tick_size: 5 }) .includes("tick"), "explica parâmetros do futuro");
assert(!describeInstrument(null).includes("ordem real"), "mantém o aviso no componente, não sugere envio");

console.log("trade planner tests passed");

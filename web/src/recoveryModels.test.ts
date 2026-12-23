import { isSafeRecord, safeRecordMap } from "./recoveryModels.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

assert(isSafeRecord({ ticker: "PETR4" }), "aceita mapa de estado");
assert(!isSafeRecord(null) && !isSafeRecord([]), "rejeita null e arrays como mapas");
assert(Object.keys(safeRecordMap({ ticker: "PETR4" })).length === 1, "preserva mapa válido");
assert(Object.keys(safeRecordMap(null)).length === 0, "normaliza null para mapa vazio");
assert(Object.keys(safeRecordMap(["inesperado"])).length === 0, "normaliza array para mapa vazio");

console.log("recovery models tests passed");

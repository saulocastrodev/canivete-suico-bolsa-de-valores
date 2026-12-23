import { clampReplayIndex, nextReplayIndex } from "./cockpitReplayModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

assert(clampReplayIndex(99, 10) === 10, "não ultrapassa o fim do replay");
assert(clampReplayIndex(-2, 10) === 2, "mantém o mínimo de observações");
assert(nextReplayIndex(8, 10).index === 9, "avança um candle");
assert(nextReplayIndex(9, 10).finished, "marca o fim ao alcançar a última observação");
assert(nextReplayIndex(8, 10, 3).index === 10, "aceita avanço por lote");

console.log("cockpit replay model tests passed");

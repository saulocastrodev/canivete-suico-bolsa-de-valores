import { gridDeltaFromPointer, resizeDeltaFromPointer } from "./cockpitInteractions.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

assert(gridDeltaFromPointer({ dx: 240, dy: 80, cellWidth: 120, cellHeight: 40 })[0] === 2, "converte movimento horizontal em colunas");
assert(gridDeltaFromPointer({ dx: -130, dy: 85, cellWidth: 120, cellHeight: 40 })[1] === 2, "arredonda movimento vertical para linhas");
assert(resizeDeltaFromPointer({ dx: 240, dy: -80, cellWidth: 120, cellHeight: 40 })[0] === 2, "converte redimensionamento horizontal");
assert(resizeDeltaFromPointer({ dx: 240, dy: -80, cellWidth: 120, cellHeight: 40 })[1] === -2, "converte redimensionamento vertical");

console.log("cockpit panel interaction tests passed");

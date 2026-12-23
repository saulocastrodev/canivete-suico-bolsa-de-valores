import { pointFromClient } from "./cockpitDrawingGeometry.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

assert(pointFromClient({ clientX: 50, clientY: 25 }, null) === null, "referência ausente deve ser ignorada");
assert(pointFromClient({ clientX: 50, clientY: 25 }, { left: 0, top: 0, width: 0, height: 100 }) === null, "dimensão zero deve ser ignorada");
const point = pointFromClient({ clientX: 50, clientY: 25 }, { left: 0, top: 0, width: 100, height: 100 });
assert(point?.x === 50 && point.y === 25, "ponto deve ser convertido para a escala do canvas");
const clamped = pointFromClient({ clientX: -10, clientY: 120 }, { left: 0, top: 0, width: 100, height: 100 });
assert(clamped?.x === 0 && clamped.y === 100, "ponto deve permanecer dentro do canvas");

console.log("cockpit drawing geometry tests passed");

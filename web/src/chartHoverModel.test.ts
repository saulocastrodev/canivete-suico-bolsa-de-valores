import { nearestPointIndex } from "./chartHoverModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
assert(nearestPointIndex(10, 520, 10, 10) === 0, "seleciona o primeiro ponto no limite esquerdo");
assert(nearestPointIndex(265, 520, 10, 10) === 5, "seleciona o ponto mais próximo no centro");
assert(nearestPointIndex(510, 520, 10, 10) === 9, "seleciona o último ponto no limite direito");
assert(nearestPointIndex(100, 520, 10, 0) === null, "não seleciona ponto sem série");
console.log("chart hover model tests passed");

import { buildDecisionBrief } from "./cockpitDecisionBrief.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const rising = buildDecisionBrief({ prices: [10, 10.2, 10.4, 10.8, 11], candles: [], dataState: "ready", timestampPrecision: "intraday" });
assert(rising.direction === "alta", "identifica movimento de alta");
assert(rising.scenarios.length === 2 && rising.evidence.length === 4, "oferece cenários e evidências");
assert(rising.levels.support === 10 && rising.levels.resistance === 11, "expõe suporte e resistência do recorte");
assert(rising.structure.includes("inclinadas para cima"), "descreve a estrutura recente");
assert(rising.limitations.includes("volume não disponível para confirmar o movimento"), "expõe ausência de volume");

const insufficient = buildDecisionBrief({ prices: [10, 10.1], dataState: "limited", timestampPrecision: "date" });
assert(insufficient.direction === "indisponível" && insufficient.scenarios.length === 0, "não inventa leitura com histórico curto");

console.log("cockpit decision brief tests passed");

import { cockpitRefreshLabel, normalizeCockpitRefreshSeconds } from "./cockpitRefresh.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

assert(normalizeCockpitRefreshSeconds("5") === 5, "aceita frequência persistida como texto");
assert(normalizeCockpitRefreshSeconds(30) === 30, "aceita frequência suportada");
assert(normalizeCockpitRefreshSeconds(7) === 15, "recua para a frequência padrão quando inválida");
assert(cockpitRefreshLabel(60) === "1 minuto", "formata um minuto de forma amigável");
assert(cockpitRefreshLabel(15) === "a cada 15s", "formata a frequência curta para o gráfico");

console.log("cockpit refresh tests passed");

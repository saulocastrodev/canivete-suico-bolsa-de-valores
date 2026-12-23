import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

assert(css.includes(':root[data-theme="dark"] .paper-chart-panel'), "gráfico paper precisa de fundo escuro explícito");
assert(css.includes(':root[data-theme="dark"] .intraday-chart'), "gráfico intraday precisa de fundo escuro explícito");
assert(css.includes(':root[data-theme="dark"] .ml-global-panel'), "painel de métricas precisa de fundo escuro explícito");
assert(css.includes(':root[data-theme="dark"] .decision-card'), "cartões de decisão precisam de fundo escuro explícito");
assert(css.includes(':root[data-theme="dark"] .cockpit-workspace-area'), "área de trabalho precisa de fundo escuro explícito");
assert(css.includes(':root[data-theme="dark"] .diary-plan-review-ok'), "status do diário não pode manter fundo claro");
assert(css.includes(':root[data-theme="dark"] .cockpit-chart-placeholder'), "estado vazio do gráfico precisa de fundo escuro explícito");
assert(css.includes(':root[data-theme="dark"] .small-print-readable'), "textos auxiliares precisam de tamanho mínimo legível");

console.log("dark mode contrast tests passed");

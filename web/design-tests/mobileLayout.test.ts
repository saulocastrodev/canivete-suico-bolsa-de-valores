import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

assert(css.includes("@media (max-width: 600px)"), "deve existir um breakpoint compacto para celulares estreitos");
assert(css.includes(".cockpit-ticket-form { min-width: 0; grid-template-columns: 1fr; }"), "ticket paper deve virar uma coluna no celular");
assert(css.includes(".robot-limit-grid { grid-template-columns: 1fr; }"), "limites de robôs devem virar uma coluna no celular");
assert(css.includes(".topbar { align-items: stretch; flex-direction: column; gap: 12px"), "cabeçalho deve empilhar ações no celular");
assert(css.includes(".mobile-touch-target"), "controles móveis devem ter alvo de toque maior");
assert(css.includes(".input-panel, .cockpit-paper-ticket { min-width: 0; }"), "painéis restritos devem poder encolher no celular");
assert(css.includes(".cockpit-ticket-form > * { min-width: 0; }"), "campos do ticket devem respeitar a largura disponível");
assert(css.includes(".cockpit-paper-ticket { grid-template-columns: minmax(0, 1fr); }"), "painel do ticket deve limitar a coluna no celular");
assert(css.includes(".clear-order-preview-grid { min-width: 0; grid-template-columns: 1fr; }"), "prévia da ordem deve caber no ticket no celular");
assert(css.includes(".workspace > * { min-width: 0; }"), "colunas da área restrita devem encolher no celular");

console.log("mobile layout tests passed");

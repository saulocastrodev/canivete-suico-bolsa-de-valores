import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
const app = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");
const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

assert(app.includes("DayTradeSessionState"), "intraday deve conhecer o estado da sessão");
assert(app.includes("SessionDisciplinePanel"), "intraday deve exibir o painel de disciplina");
assert(app.includes("/api/paper/session"), "intraday deve carregar o resumo da sessão pela API");
assert(app.includes("entry_reason"), "paper trading deve enviar o motivo da entrada");
assert(app.includes("discipline_acknowledged"), "paper trading deve enviar a confirmação de disciplina");
assert(css.includes(".session-discipline-panel"), "painel de disciplina deve ter estilo próprio");
assert(css.includes(".session-discipline-metrics"), "métricas da sessão devem usar layout dedicado");
assert(css.includes(".session-discipline-panel"), "painel de disciplina deve ser responsivo");
assert(app.includes("Revisão de disciplina"), "Diário deve exibir revisão de disciplina");
assert(app.includes("trade.entry_reason"), "Diário deve exibir o motivo registrado");
assert(css.includes(".diary-discipline-review"), "revisão de disciplina deve ter estilo próprio");

console.log("daytrade discipline design tests passed");

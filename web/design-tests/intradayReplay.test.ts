import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
const app = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");
const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

assert(app.includes("dayTradeReplayRunning"), "o estudo intraday deve manter o estado do replay");
assert(app.includes("replayIndex"), "o replay deve manter o candle atual");
assert(app.includes("Replay do dia"), "a barra superior deve oferecer o replay do dia");
assert(app.includes("replayCandles"), "o gráfico deve receber somente os candles até o ponto do replay");
assert(app.includes("Próximo candle"), "o replay deve permitir avançar um candle");
assert(app.includes("Encerrar replay"), "o replay deve permitir retornar ao modo ao vivo");
assert(app.includes("replayIndex + 1"), "o recorte do replay deve impedir a visualização de candles futuros");
assert(app.includes('type="datetime-local"'), "o replay deve permitir escolher data e hora inicial");
assert(app.includes("Velocidade"), "o replay deve permitir controlar a velocidade");
assert(app.includes("startAt"), "o replay deve respeitar o candle inicial escolhido");
assert(app.includes("intraday-replay-finished"), "o estado do botão deve ser encerrado quando o replay termina");
assert(app.includes("intraday-replay-entry-candidate"), "o replay deve emitir candidato de entrada paper");
assert(app.includes("Entrada paper identificada"), "o candidato deve ser apresentado para revisão");
assert(css.includes(".replay-toolbar"), "o replay deve ter uma barra de controles própria");
assert(css.includes(".replay-entry-candidate"), "o candidato deve ter destaque visual");

console.log("intraday replay design tests passed");

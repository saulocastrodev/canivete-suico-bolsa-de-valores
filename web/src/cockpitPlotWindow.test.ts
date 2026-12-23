import { normalizeIntradayWindow, nextIntradayWindow } from "./cockpitPlotWindow.ts";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(message);
};

assert(normalizeIntradayWindow("1mo") === "1mo", "preserva o período intraday selecionado");
assert(normalizeIntradayWindow("1y") === "5d", "usa janela segura para histórico diário");
assert(nextIntradayWindow("1d") === "5d", "expande de um dia para cinco dias");
assert(nextIntradayWindow("6mo") === null, "não expande além da janela suportada");
console.log("cockpit plot window tests passed");

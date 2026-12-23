import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const panel = readFileSync(resolve(process.cwd(), "web/src/CockpitPanel.tsx"), "utf8");
const app = readFileSync(resolve(process.cwd(), "web/src/App.tsx"), "utf8");

assert(panel.includes("onMoveEnd"), "o arraste deve ter uma etapa de confirmação separada");
assert(panel.includes("onPointerCancel"), "o arraste/redimensionamento deve tratar cancelamento do ponteiro");
assert(panel.includes("event.preventDefault()"), "o gesto deve impedir o comportamento nativo do botão");
assert(panel.includes("panelElement?.setPointerCapture"), "a captura deve ficar presa ao frame estável do card");
assert(panel.includes('window.addEventListener("pointermove"'), "o redimensionamento deve continuar recebendo movimento fora do handle");
assert(app.includes("resolveMove = true"), "o layout deve diferenciar movimento provisório de encaixe final");
assert(readFileSync(resolve(process.cwd(), "web/src/styles.css"), "utf8").includes(".cockpit-panel-resize-bottom"), "o handle inferior deve ter posição própria");
assert(readFileSync(resolve(process.cwd(), "web/src/styles.css"), "utf8").includes(".cockpit-panel-resize-top"), "o handle superior deve ter posição própria");

console.log("cockpit panel pointer design tests passed");

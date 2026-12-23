import { isAuxiliaryPanelEmpty, hideUnavailableAuxiliaryPanels } from "./cockpitPanelContent.ts";
import type { PanelLayout } from "./cockpitLayout.ts";

const available = { hasPrices: true, hasVolume: true, hasContext: true, hasRisk: true };
const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

assert(isAuxiliaryPanelEmpty("volume", { ...available, hasVolume: false }), "volume sem série deve ser compacto");
assert(isAuxiliaryPanelEmpty("indicator", { ...available, hasPrices: false }), "indicadores sem histórico devem ser compactos");
assert(isAuxiliaryPanelEmpty("context", { ...available, hasContext: false }), "contexto sem notícias deve ser compacto");
assert(isAuxiliaryPanelEmpty("risk", { ...available, hasRisk: false }), "risco sem conta paper deve ser compacto");
assert(!isAuxiliaryPanelEmpty("volume", available), "volume com dados não deve ser compacto");

const layout: PanelLayout[] = [
  { id: "volume", type: "volume", x: 0, y: 0, width: 4, height: 4, minimized: false, visible: true },
  { id: "chart", type: "chart", x: 4, y: 0, width: 8, height: 4, minimized: false, visible: true },
  { id: "risk", type: "risk", x: 0, y: 4, width: 4, height: 4, minimized: false, visible: false },
];
const hidden = hideUnavailableAuxiliaryPanels(layout, { ...available, hasVolume: false });
assert(hidden.find((panel) => panel.id === "volume")?.visible === false, "oculta painel auxiliar sem conteúdo");
assert(hidden.find((panel) => panel.id === "chart")?.visible === true, "preserva painel principal");
assert(hidden.find((panel) => panel.id === "risk")?.visible === false, "não reabre painel já oculto");

console.log("cockpit panel content tests passed");

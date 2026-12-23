import { experimentButtonDisabled, experimentButtonLabel, experimentMonitorCopy, experimentPanelCopy } from "./mlExperimentFlow.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
assert(experimentButtonDisabled(false) === false, "o laboratório pode iniciar sem ranking carregado");
assert(experimentButtonDisabled(true) === true, "o laboratório bloqueia apenas enquanto treina");
assert(experimentButtonLabel(false, false).includes("Preparar"), "explica que o ranking será preparado");
assert(experimentButtonLabel(true, true) === "Comparando…", "mostra o estado de comparação");
assert(experimentPanelCopy.title === "Compare formas de ler o mercado", "usa título orientado à decisão");
assert(experimentPanelCopy.description.includes("histórico"), "explica a base histórica da comparação");
assert(experimentPanelCopy.description.includes("não envia ordens"), "explica o limite operacional");
assert(experimentMonitorCopy.description(2).includes("2 leitura(s) histórica(s)"), "humaniza o contador de comparações");
assert(experimentMonitorCopy.returnLabel.includes("teste separado"), "explica o retorno sem a sigla OOS");
console.log("ml experiment flow tests passed");

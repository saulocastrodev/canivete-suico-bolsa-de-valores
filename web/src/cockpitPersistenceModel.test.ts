import { isCockpitLayoutStorage, readCockpitStorage, recoverCockpitLayout } from "./cockpitPersistenceModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const valid = readCockpitStorage('{"panels":[]}');
assert(valid.recoveredRaw === null && typeof valid.value === "object", "lê configuração válida normalmente");
assert(isCockpitLayoutStorage(valid.value) === false, "rejeita objeto incompatível com o contrato do layout");

const validLayout = readCockpitStorage('[{"id":"price","type":"chart"}]');
assert(isCockpitLayoutStorage(validLayout.value), "aceita layout persistido como lista");

const corrupt = readCockpitStorage('{"panels":');
assert(corrupt.value === null && corrupt.recoveredRaw === '{"panels":', "preserva conteúdo corrompido para recuperação");

const empty = readCockpitStorage(null);
assert(empty.value === null && empty.recoveredRaw === null, "trata ausência de configuração como primeiro uso");
assert(isCockpitLayoutStorage(empty.value) === false, "ausência não é confundida com layout válido");

const nullValue = readCockpitStorage("null");
assert(nullValue.value === null && !isCockpitLayoutStorage(nullValue.value), "identifica null persistido como incompatível");
assert(recoverCockpitLayout('[{"id":"price"}]')?.length === 1, "permite restaurar um backup de layout válido");
assert(recoverCockpitLayout('{"panels":[]}') === null, "não restaura backup incompatível");

console.log("cockpit persistence tests passed");

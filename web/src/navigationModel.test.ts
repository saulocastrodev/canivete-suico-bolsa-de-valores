import { isProtectedAppPage, publicPageAfterLogout } from "./navigationModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

assert(isProtectedAppPage("profile"), "perfil exige autenticação");
assert(isProtectedAppPage("diary"), "diário exige autenticação");
assert(isProtectedAppPage("robots"), "robôs exigem autenticação");
assert(isProtectedAppPage("cockpit"), "cockpit não fica na área pública");
assert(isProtectedAppPage("ranking"), "ranking não fica na área pública");
assert(isProtectedAppPage("intraday"), "intraday não fica na área pública");
assert(!isProtectedAppPage("analysis"), "análise continua pública");
assert(publicPageAfterLogout("robots") === "analysis", "logout sai da área protegida");
assert(publicPageAfterLogout("analysis") === "analysis", "a apresentação pública permanece acessível");

console.log("navigation model tests passed");

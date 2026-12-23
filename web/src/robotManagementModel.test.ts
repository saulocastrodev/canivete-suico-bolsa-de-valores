import { buildRobotDraft, formatRobotLimits, getRobotStatusCopy, listGrantedScopes, oneTimeSecret } from "./robotManagementModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const draft = buildRobotDraft();
assert(draft.account_type === "paper", "novo robô começa sempre em paper trading");
assert(draft.scopes.length === 0, "permissões começam negadas por padrão");
assert(draft.allowed_assets.length === 0, "ativos começam sem acesso por padrão");

assert(listGrantedScopes({ scopes: ["paper:trade", "market:read"] }).join(", ") === "market:read, paper:trade", "permissões são exibidas em ordem estável");
assert(getRobotStatusCopy("paused").label === "Pausado", "estado pausado é legível");
assert(getRobotStatusCopy("revoked").tone === "danger", "estado revogado recebe destaque de risco");
assert(getRobotStatusCopy("active").paperOnly.includes("somente paper trading"), "a tela informa o limite da primeira fase");
assert(formatRobotLimits({ max_order_value: 2500, max_daily_loss: 330, max_orders_per_day: 10, max_orders_per_minute: 3 }).includes("2.500,00"), "limites aparecem em linguagem humana");

const secret = oneTimeSecret("segredo-de-teste");
assert(secret.visible === true && secret.value === "segredo-de-teste", "segredo aparece apenas na criação");
const consumed = oneTimeSecret(null);
assert(consumed.visible === false && consumed.value === null, "segredo não reaparece depois de consumido");

console.log("robot management model tests passed");

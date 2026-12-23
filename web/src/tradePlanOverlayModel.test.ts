import { buildTradePlanLevels } from "./tradePlanOverlayModel.ts";

const plan = { ticker: "PETR4", side: "compra", entry_price: 38, stop_price: 37, target_price: 40 };
const levels = buildTradePlanLevels(plan, "PETR4");
if (levels.length !== 3 || levels[0].label !== "Entrada" || levels[1].color !== "#dc2626" || levels[2].value !== 40) {
  throw new Error("trade plan overlay levels were not built correctly");
}
if (buildTradePlanLevels(plan, "VALE3").length !== 0) throw new Error("overlay leaked to another ticker");
console.log("trade plan overlay model tests passed");

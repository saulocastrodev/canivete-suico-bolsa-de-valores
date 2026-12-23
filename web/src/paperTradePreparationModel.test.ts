import { buildPaperTradePreparation } from "./paperTradePreparationModel.ts";

const preparation = buildPaperTradePreparation("PETR4.SA", 3);
if (preparation.quantity !== "3") throw new Error("a preparação deve levar a quantidade calculada para o ticket");
if (!preparation.message.includes("PETR4.SA")) throw new Error("a preparação deve identificar o ativo preparado");

console.log("paper trade preparation model tests passed");

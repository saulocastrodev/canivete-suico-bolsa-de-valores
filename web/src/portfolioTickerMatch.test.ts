import { isTickerInPortfolio } from "./portfolioTickerMatch.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const positions = [
  { ticker: "PETR4.SA", quantity: "10" },
  { ticker: "VALE3", quantity: "0" },
  { ticker: "ITUB4", quantity: "não informado" },
];

assert(isTickerInPortfolio("petr4", positions), "reconhece ativo da carteira sem sufixo de bolsa");
assert(isTickerInPortfolio(" PETR4.SA ", positions), "normaliza espaços e sufixo .SA");
assert(!isTickerInPortfolio("VALE3.SA", positions), "ignora posição zerada");
assert(!isTickerInPortfolio("ITUB4.SA", positions), "ignora quantidade inválida");
assert(!isTickerInPortfolio("", positions), "não considera ticker vazio");

console.log("portfolio ticker match tests passed");

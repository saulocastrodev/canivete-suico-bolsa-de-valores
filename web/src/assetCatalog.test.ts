import { filterCatalogAssets, listCatalogMarkets, listCatalogTypes } from "./assetCatalog.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const assets = [
  { ticker: "PETR4.SA", name: "Petrobras", market: "Ações", asset_type: "equity" },
  { ticker: "HGLG11.SA", name: "HGLG", market: "Ações", asset_type: "fii" },
  { ticker: "BTCUSDT", name: "BTC", market: "Cripto", asset_type: "crypto" },
  { ticker: "MSFT", name: "Microsoft", market: "Exterior", asset_type: "equity" },
  { ticker: "UNKNOWN", name: "Unknown", market: "Outro", asset_type: "unknown" },
];

assert(JSON.stringify(listCatalogMarkets(assets)) === JSON.stringify(["Todos", "Ações", "Cripto", "Exterior", "Outro"]), "lista mercados dinamicamente e preserva ordem estável");
assert(JSON.stringify(listCatalogTypes(assets)) === JSON.stringify(["Todos", "crypto", "equity", "fii", "unknown"]), "lista tipos sem duplicar");
assert(filterCatalogAssets(assets, ["Ações"]).length === 2, "filtra por mercado");
assert(filterCatalogAssets(assets, ["Ações"], ["fii"]).map((asset) => asset.ticker).join() === "HGLG11.SA", "combina mercado e tipo");
assert(filterCatalogAssets(assets, []).length === assets.length, "lista vazia significa todos");

console.log("asset catalog tests passed");

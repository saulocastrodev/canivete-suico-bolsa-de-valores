import { addWatchlistAsset, reorderWatchlist } from "./cockpitWatchlist.ts";

const items = [{ ticker: "PETR4.SA", name: "Petrobras" }, { ticker: "VALE3.SA", name: "Vale" }, { ticker: "ITUB4.SA", name: "Itaú" }];
const assert = (condition: boolean, message: string) => { if (!condition) throw new Error(message); };

assert(reorderWatchlist(items, "ITUB4.SA", "PETR4.SA").map((item) => item.ticker).join(",") === "ITUB4.SA,PETR4.SA,VALE3.SA", "deve mover um item para cima");
assert(reorderWatchlist(items, "PETR4.SA", "ITUB4.SA").map((item) => item.ticker).join(",") === "VALE3.SA,ITUB4.SA,PETR4.SA", "deve mover um item para baixo");
assert(reorderWatchlist(items, "NAO_EXISTE", "ITUB4.SA") === items, "deve preservar a lista quando o ativo não existe");
assert(addWatchlistAsset(items, { ticker: "WEGE3.SA", name: "WEG" }).map((item) => item.ticker).join(",") === "PETR4.SA,VALE3.SA,ITUB4.SA,WEGE3.SA", "deve adicionar um ativo ao fim da lista");
assert(addWatchlistAsset(items, { ticker: "VALE3.SA", name: "Vale" }) === items, "não deve duplicar ativo acompanhado");

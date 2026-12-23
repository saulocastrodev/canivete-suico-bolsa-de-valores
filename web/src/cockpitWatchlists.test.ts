import { createWatchlist, deleteWatchlist, migrateWatchlists, renameWatchlist, selectWatchlist, updateWatchlistItems } from "./cockpitWatchlists.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const legacy = [{ ticker: "petr4.sa", name: "Petrobras" }, { ticker: "PETR4.SA", name: "Duplicada" }, { ticker: "VALE3.SA", name: "Vale" }];
const migrated = migrateWatchlists(legacy);
assert(migrated.lists.length === 1, "migra uma lista legada para uma lista nomeada");
assert(migrated.lists[0].name === "Minha lista", "usa o nome padrão da lista migrada");
assert(migrated.lists[0].items.length === 2, "remove ativos duplicados durante a migração");

const created = createWatchlist(migrated, "Cripto");
assert(created.lists.length === 2 && created.activeListId !== migrated.activeListId, "cria uma lista e a torna ativa");
const renamed = renameWatchlist(created, created.activeListId, "Crypto spot");
assert(renamed.lists[1].name === "Crypto spot", "renomeia a lista ativa");
const filled = updateWatchlistItems(renamed, renamed.activeListId, [{ ticker: "BTCUSDT", name: "BTC" }]);
assert(filled.lists[1].items[0].ticker === "BTCUSDT", "altera somente os ativos da lista ativa");
const selected = selectWatchlist(filled, filled.lists[0].id);
assert(selected.activeListId === filled.lists[0].id, "troca a lista ativa");
const deleted = deleteWatchlist(selected, selected.activeListId);
assert(deleted.lists.length === 1, "não exclui a última lista");

console.log("cockpit watchlists tests passed");

export type WatchlistItem = { ticker: string; name: string };
export type NamedWatchlist = { id: string; name: string; items: WatchlistItem[] };
export type WatchlistCollection = { lists: NamedWatchlist[]; activeListId: string };

export const MAX_WATCHLISTS = 20;
export const MAX_WATCHLIST_ITEMS = 30;
const DEFAULT_LIST_ID = "minha-lista";

function normalizeItems(items: unknown): WatchlistItem[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  return items.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({ ticker: String(item.ticker ?? "").trim().toUpperCase(), name: String(item.name ?? item.ticker ?? "").trim() }))
    .filter((item) => item.ticker && !seen.has(item.ticker) && (seen.add(item.ticker), true))
    .slice(0, MAX_WATCHLIST_ITEMS);
}

function normalizeName(value: unknown, fallback: string): string {
  const name = String(value ?? "").trim().slice(0, 60);
  return name || fallback;
}

export function migrateWatchlists(legacyItems: unknown): WatchlistCollection {
  return { lists: [{ id: DEFAULT_LIST_ID, name: "Minha lista", items: normalizeItems(legacyItems) }], activeListId: DEFAULT_LIST_ID };
}

export function normalizeWatchlists(value: unknown, legacyItems: unknown = []): WatchlistCollection {
  if (!value || typeof value !== "object" || !Array.isArray((value as { lists?: unknown }).lists)) return migrateWatchlists(legacyItems);
  const source = value as { lists: unknown[]; activeListId?: unknown };
  const lists = source.lists.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item, index) => ({ id: String(item.id ?? `lista-${index + 1}`).trim().slice(0, 80), name: normalizeName(item.name, `Lista ${index + 1}`), items: normalizeItems(item.items) }))
    .filter((item, index, all) => item.id && all.findIndex((candidate) => candidate.id === item.id) === index)
    .slice(0, MAX_WATCHLISTS);
  const safeLists = lists.length > 0 ? lists : migrateWatchlists(legacyItems).lists;
  const requested = String(source.activeListId ?? "");
  return { lists: safeLists, activeListId: safeLists.some((list) => list.id === requested) ? requested : safeLists[0].id };
}

export function getActiveWatchlist(collection: WatchlistCollection): NamedWatchlist {
  return collection.lists.find((list) => list.id === collection.activeListId) ?? collection.lists[0];
}

export function selectWatchlist(collection: WatchlistCollection, id: string): WatchlistCollection {
  return collection.lists.some((list) => list.id === id) ? { ...collection, activeListId: id } : collection;
}

export function createWatchlist(collection: WatchlistCollection, name: string): WatchlistCollection {
  if (collection.lists.length >= MAX_WATCHLISTS) return collection;
  const base = normalizeName(name, `Lista ${collection.lists.length + 1}`);
  const id = `${base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lista"}-${Date.now()}`;
  const list = { id, name: base, items: [] };
  return { lists: [...collection.lists, list], activeListId: id };
}

export function renameWatchlist(collection: WatchlistCollection, id: string, name: string): WatchlistCollection {
  return { ...collection, lists: collection.lists.map((list) => list.id === id ? { ...list, name: normalizeName(name, list.name) } : list) };
}

export function updateWatchlistItems(collection: WatchlistCollection, id: string, items: unknown): WatchlistCollection {
  return { ...collection, lists: collection.lists.map((list) => list.id === id ? { ...list, items: normalizeItems(items) } : list) };
}

export function deleteWatchlist(collection: WatchlistCollection, id: string): WatchlistCollection {
  if (collection.lists.length <= 1) return collection;
  const lists = collection.lists.filter((list) => list.id !== id);
  return { lists, activeListId: collection.activeListId === id ? lists[0].id : collection.activeListId };
}

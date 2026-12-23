export type WatchlistItem = { ticker: string; name: string };

export function addWatchlistAsset(items: WatchlistItem[], asset: WatchlistItem, maxItems = 30): WatchlistItem[] {
  const ticker = asset.ticker.trim().toUpperCase();
  if (!ticker || items.some((item) => item.ticker === ticker) || items.length >= maxItems) return items;
  return [...items, { ticker, name: asset.name.trim() || ticker }];
}

export function reorderWatchlist(items: WatchlistItem[], draggedTicker: string, targetTicker: string): WatchlistItem[] {
  const fromIndex = items.findIndex((item) => item.ticker === draggedTicker);
  const targetIndex = items.findIndex((item) => item.ticker === targetTicker);
  if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) return items;

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

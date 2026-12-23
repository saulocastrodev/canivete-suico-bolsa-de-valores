export type CatalogAsset = {
  ticker: string;
  name: string;
  market?: string;
  asset_type?: string;
  [key: string]: unknown;
};

const MARKET_ORDER = ["Ações", "Forex", "Cripto", "Futuros", "Exterior", "Commodities"];

export function listCatalogMarkets(assets: CatalogAsset[]): string[] {
  const available = new Set(assets.map((asset) => asset.market).filter((market): market is string => Boolean(market)));
  const ordered = MARKET_ORDER.filter((market) => available.has(market));
  const additional = [...available].filter((market) => !MARKET_ORDER.includes(market)).sort((left, right) => left.localeCompare(right, "pt-BR"));
  return ["Todos", ...ordered, ...additional];
}

export function listCatalogTypes(assets: CatalogAsset[]): string[] {
  return ["Todos", ...[...new Set(assets.map((asset) => asset.asset_type).filter((type): type is string => Boolean(type)))].sort((left, right) => left.localeCompare(right, "en"))];
}

export function filterCatalogAssets(assets: CatalogAsset[], markets: string[], types: string[] = []): CatalogAsset[] {
  return assets.filter((asset) => {
    const marketMatches = markets.length === 0 || markets.includes(asset.market ?? "");
    const typeMatches = types.length === 0 || types.includes(asset.asset_type ?? "");
    return marketMatches && typeMatches;
  });
}

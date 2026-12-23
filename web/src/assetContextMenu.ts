export type AssetContextMenuPosition = { x: number; y: number };

export function normalizeAssetTicker(ticker: string): string {
  return ticker.trim().toUpperCase();
}

export function clampAssetContextMenuPosition(
  position: AssetContextMenuPosition,
  viewport: { width: number; height: number },
  menu: { width?: number; height?: number } = {},
): AssetContextMenuPosition {
  const width = menu.width ?? 250;
  const height = menu.height ?? 120;
  return {
    x: Math.max(8, Math.min(position.x, viewport.width - width - 8)),
    y: Math.max(8, Math.min(position.y, viewport.height - height - 8)),
  };
}

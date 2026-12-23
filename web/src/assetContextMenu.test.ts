import { clampAssetContextMenuPosition, normalizeAssetTicker } from "./assetContextMenu.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

assert(normalizeAssetTicker(" petr4.sa ") === "PETR4.SA", "normaliza o ticker do ativo");
const position = clampAssetContextMenuPosition({ x: 990, y: 790 }, { width: 1000, height: 800 });
assert(position.x === 742 && position.y === 672, "mantém o menu dentro da viewport");
assert(clampAssetContextMenuPosition({ x: -10, y: -4 }, { width: 1000, height: 800 }).x === 8, "aplica margem mínima horizontal");
console.log("asset context menu tests passed");

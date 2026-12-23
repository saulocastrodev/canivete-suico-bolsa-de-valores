import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
const app = readFileSync(resolve(process.cwd(), "web/src/App.tsx"), "utf8");

assert(!app.includes("assetOptions.filter((asset) => !asset.analysis_only)"), "o catálogo completo deve estar disponível no cockpit");
assert(!app.includes("assetOptions.filter((asset) => !asset.analysis_only)") && !app.includes("assetOptions.filter((asset) => !asset.analysis_only)"), "o catálogo completo deve estar disponível no intraday e paper");
assert(app.includes("type AssetOption"), "o catálogo deve continuar tipado na interface");

console.log("asset catalog availability design tests passed");

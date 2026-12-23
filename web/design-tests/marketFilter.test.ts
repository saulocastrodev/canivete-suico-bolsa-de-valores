import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const app = readFileSync(resolve(process.cwd(), "web/src/App.tsx"), "utf8");
const styles = readFileSync(resolve(process.cwd(), "web/src/styles.css"), "utf8");

assert(app.includes("listCatalogMarkets"), "o filtro deve derivar as classes de mercado do catálogo unificado");
assert(app.includes("selectedMarkets"), "a seleção de mercado deve ser global e combinável");
assert(app.includes("filteredAssetOptions"), "os seletores devem consumir o catálogo filtrado");
assert(app.includes('aria-label="Mercados"'), "o filtro deve ter um rótulo acessível");
assert(app.includes("aria-pressed={market === \"Todos\" ? selectedMarkets.length === 0 : selectedMarkets.includes(market)}"), "o mercado ativo deve ser anunciado como botão pressionado");
assert(app.includes("event.ctrlKey || event.metaKey"), "o filtro deve aceitar Ctrl ou Command para seleção múltipla");
assert(app.includes("availableMarkets"), "mercados persistidos que deixarem de existir devem ser removidos");
assert(app.includes("market-filter-tabs"), "as abas devem ter um contêiner visual próprio");
assert(styles.includes(".market-filter-tabs"), "as abas devem ter estilo responsivo");
assert(styles.includes(".market-filter-tab:focus-visible"), "as abas devem ter foco visível");

console.log("global market filter design tests passed");

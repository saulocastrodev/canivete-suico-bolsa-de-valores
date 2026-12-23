import { drawingToolCategories, drawingTools, filterDrawingTools } from "./cockpitDrawingTools.ts";

for (const label of ["Canal", "Ciclo de tempo", "Arco Fibonacci", "Leque de Gann", "Regressão", "Ondas Elliott", "Perfil de volume", "Projeção Fibonacci"]) {
  if (!drawingTools.some((tool) => tool.label === label)) throw new Error(`Ferramenta ausente: ${label}`);
}
if (drawingToolCategories.length < 6) throw new Error("Categorias de desenho insuficientes");
if (!filterDrawingTools("fibonacci").every((tool) => tool.id === "none" || tool.category === "fibonacci")) throw new Error("Filtro Fibonacci inconsistente");
console.log("cockpit drawing tools tests passed");

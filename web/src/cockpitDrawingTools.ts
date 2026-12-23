export type DrawingTool =
  | "none" | "line" | "segment" | "check" | "channel" | "horizontal" | "vertical" | "crosshair"
  | "rectangle" | "arrow" | "freeform" | "fibonacci" | "measure" | "annotation" | "timecycle"
  | "fibarc" | "fibfan" | "fibtimezone" | "gannfan" | "gartley" | "average" | "regression"
  | "trendline" | "tirone" | "elliottwave" | "volumeprofile" | "fibprojection" | "retracement";

export type DrawingToolCategory = "all" | "text" | "statistics" | "technicals" | "fibonacci" | "markings" | "lines";

export type DrawingToolDefinition = { id: DrawingTool; label: string; icon: string; category: Exclude<DrawingToolCategory, "all"> | "all" };

export const drawingToolCategories: Array<{ id: DrawingToolCategory; label: string }> = [
  { id: "all", label: "Todas" },
  { id: "lines", label: "Linhas" },
  { id: "fibonacci", label: "Fibonacci" },
  { id: "statistics", label: "Estatística" },
  { id: "technicals", label: "Técnicas" },
  { id: "markings", label: "Marcações" },
  { id: "text", label: "Texto" },
];

export const drawingTools: DrawingToolDefinition[] = [
  { id: "none", label: "Sem ferramenta", icon: "↖", category: "all" },
  { id: "measure", label: "Medir movimento", icon: "↕", category: "statistics" },
  { id: "annotation", label: "Anotação", icon: "T", category: "text" },
  { id: "channel", label: "Canal", icon: "∥", category: "lines" },
  { id: "check", label: "Check", icon: "✓", category: "markings" },
  { id: "timecycle", label: "Ciclo de tempo", icon: "◫", category: "technicals" },
  { id: "freeform", label: "Desenho livre", icon: "〰", category: "lines" },
  { id: "fibarc", label: "Arco Fibonacci", icon: "◔", category: "fibonacci" },
  { id: "fibfan", label: "Leque Fibonacci", icon: "⌁", category: "fibonacci" },
  { id: "fibtimezone", label: "Fuso Fibonacci", icon: "▥", category: "fibonacci" },
  { id: "arrow", label: "Seta", icon: "➜", category: "markings" },
  { id: "gannfan", label: "Leque de Gann", icon: "◢", category: "technicals" },
  { id: "gartley", label: "Gartley", icon: "◇", category: "technicals" },
  { id: "horizontal", label: "Horizontal", icon: "━", category: "lines" },
  { id: "line", label: "Linha", icon: "╱", category: "lines" },
  { id: "crosshair", label: "Linha cruzada", icon: "┼", category: "lines" },
  { id: "average", label: "Linha média", icon: "═", category: "statistics" },
  { id: "regression", label: "Regressão", icon: "∿", category: "statistics" },
  { id: "trendline", label: "Linha de tendência", icon: "↗", category: "text" },
  { id: "tirone", label: "Níveis Tirone", icon: "☷", category: "statistics" },
  { id: "elliottwave", label: "Ondas Elliott", icon: "〽", category: "technicals" },
  { id: "volumeprofile", label: "Perfil de volume", icon: "▤", category: "statistics" },
  { id: "fibprojection", label: "Projeção Fibonacci", icon: "⌗", category: "fibonacci" },
  { id: "retracement", label: "Retração Fibonacci", icon: "%", category: "fibonacci" },
  { id: "rectangle", label: "Retângulo", icon: "□", category: "markings" },
  { id: "segment", label: "Segmento", icon: "╱", category: "lines" },
  { id: "vertical", label: "Vertical", icon: "┃", category: "lines" },
];

export const drawingToolNames = drawingTools.map((tool) => tool.label);

export function filterDrawingTools(category: DrawingToolCategory): DrawingToolDefinition[] {
  return category === "all" ? drawingTools : drawingTools.filter((tool) => tool.category === category || tool.id === "none");
}


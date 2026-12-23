import { isOverlayStudyName, nonOverlayStudyNames } from "./cockpitStudyModel.ts";

const selected = ["Bandas de Bollinger", "RSI", "Perfil de Volume", "SAR Parabólico"];
if (!isOverlayStudyName("Bandas de Bollinger")) throw new Error("Bandas de Bollinger deve permanecer sobre o gráfico");
if (isOverlayStudyName("RSI")) throw new Error("RSI deve ficar no painel inferior");
if (JSON.stringify(nonOverlayStudyNames(selected)) !== JSON.stringify(["RSI", "Perfil de Volume"])) {
  throw new Error("métricas inferiores não foram separadas corretamente");
}
console.log("cockpit studies tests passed");

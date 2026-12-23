import type { PanelType } from "./cockpitLayout.ts";
import type { PanelLayout } from "./cockpitLayout.ts";

export type AuxiliaryPanelAvailability = {
  hasPrices: boolean;
  hasVolume: boolean;
  hasContext: boolean;
  hasRisk: boolean;
};

export function isAuxiliaryPanelEmpty(type: PanelType, availability: AuxiliaryPanelAvailability): boolean {
  if (type === "volume") return !availability.hasVolume;
  if (type === "indicator") return !availability.hasPrices;
  if (type === "context") return !availability.hasContext;
  if (type === "risk") return !availability.hasRisk;
  return false;
}

export function hideUnavailableAuxiliaryPanels(layout: PanelLayout[], availability: AuxiliaryPanelAvailability): PanelLayout[] {
  return layout.map((panel) => isAuxiliaryPanelEmpty(panel.type, availability) && panel.visible
    ? { ...panel, visible: false }
    : panel);
}

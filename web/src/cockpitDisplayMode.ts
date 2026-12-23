import type { PanelLayout, PanelType } from './cockpitLayout.ts';

export type CockpitDisplayMode = 'essencial' | 'tecnico' | 'avancado';

export type DisplayMode = {
  id: CockpitDisplayMode;
  label: string;
  description: string;
  visibleTypes: readonly PanelType[];
};

export const displayModes: readonly DisplayMode[] = [
  {
    id: 'essencial',
    label: 'Essencial',
    description: 'Preço, acompanhamento e desempenho do dia.',
    visibleTypes: ['watchlist', 'market', 'chart', 'scanner'],
  },
  {
    id: 'tecnico',
    label: 'Técnico',
    description: 'Inclui volume, indicadores e controle de risco paper.',
    visibleTypes: ['watchlist', 'market', 'chart', 'scanner', 'volume', 'indicator', 'risk'],
  },
  {
    id: 'avancado',
    label: 'Avançado',
    description: 'Abre também contexto e todos os painéis disponíveis.',
    visibleTypes: ['watchlist', 'market', 'chart', 'scanner', 'volume', 'indicator', 'context', 'risk'],
  },
];

export function applyCockpitDisplayMode(layout: PanelLayout[], mode: CockpitDisplayMode): PanelLayout[] {
  const selected = displayModes.find((item) => item.id === mode) ?? displayModes[0];
  const visibleTypes = new Set(selected.visibleTypes);
  return layout.map((panel) => ({ ...panel, visible: visibleTypes.has(panel.type) }));
}

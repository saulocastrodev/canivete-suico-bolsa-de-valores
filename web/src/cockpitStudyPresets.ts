import type { StudyName } from './CockpitStudies.tsx';

export type StudyPresetId = 'limpa' | 'tendencia' | 'momentum' | 'fluxo';

export type StudyPreset = {
  id: StudyPresetId;
  label: string;
  description: string;
  studies: readonly StudyName[];
};

export const studyPresets: readonly StudyPreset[] = [
  {
    id: 'limpa',
    label: 'Leitura limpa',
    description: 'Remove métricas sobrepostas para focar no preço.',
    studies: [],
  },
  {
    id: 'tendencia',
    label: 'Tendência',
    description: 'Médias, bandas e contexto de direção.',
    studies: ['Média Móvel', 'Bandas de Bollinger', 'Nuvens Ichimoku'],
  },
  {
    id: 'momentum',
    label: 'Momentum',
    description: 'Força, ritmo e possíveis exaustões do movimento.',
    studies: ['RSI', 'MACD', 'Oscilador Estocástico'],
  },
  {
    id: 'fluxo',
    label: 'Fluxo',
    description: 'Preço médio, volume e participação negociada.',
    studies: ['VWAP', 'Gráfico de Volume', 'On Balance Volume', 'Perfil de Volume'],
  },
];

export function studiesForPreset(id: string, fallback: StudyName[]): StudyName[] {
  const preset = studyPresets.find((item) => item.id === id);
  return preset ? [...preset.studies] : [...fallback];
}

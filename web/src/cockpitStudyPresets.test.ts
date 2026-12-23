import { studyPresets, studiesForPreset } from './cockpitStudyPresets.ts';

if (studyPresets.length < 4) {
  throw new Error('devem existir pelo menos quatro presets de métricas');
}

const ids = studyPresets.map((preset) => preset.id);
if (new Set(ids).size !== ids.length) {
  throw new Error('os ids dos presets devem ser únicos');
}

if (studiesForPreset('limpa', ['RSI']).length !== 0) {
  throw new Error('o preset limpa deve remover as métricas selecionadas');
}

const momentum = studiesForPreset('momentum', []);
if (!momentum.includes('RSI') || !momentum.includes('MACD')) {
  throw new Error('o preset momentum deve incluir RSI e MACD');
}

const fallback = ['VWAP'] as const;
const unknown = studiesForPreset('nao-existe', [...fallback]);
if (unknown.join('|') !== fallback.join('|')) {
  throw new Error('preset desconhecido deve preservar a seleção atual');
}

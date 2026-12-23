import { applyCockpitDisplayMode, displayModes } from './cockpitDisplayMode.ts';

const layout = [
  { id: 'watchlist', type: 'watchlist' as const, x: 0, y: 0, width: 4, height: 4, minimized: false, visible: false },
  { id: 'price', type: 'chart' as const, x: 4, y: 0, width: 8, height: 6, minimized: false, visible: true },
  { id: 'scanner', type: 'scanner' as const, x: 0, y: 6, width: 4, height: 4, minimized: false, visible: true },
  { id: 'volume', type: 'volume' as const, x: 4, y: 6, width: 4, height: 4, minimized: false, visible: true },
  { id: 'context', type: 'context' as const, x: 8, y: 6, width: 4, height: 4, minimized: false, visible: true },
];

if (displayModes.length !== 3) throw new Error('devem existir os três modos de leitura');

const essential = applyCockpitDisplayMode(layout, 'essencial');
if (!essential.find((panel) => panel.type === 'watchlist')?.visible) throw new Error('acompanhamento deve permanecer no modo essencial');
if (essential.find((panel) => panel.type === 'volume')?.visible) throw new Error('volume não deve abrir no modo essencial');

const advanced = applyCockpitDisplayMode(layout, 'avancado');
if (!advanced.every((panel) => panel.visible)) throw new Error('modo avançado deve reabrir os painéis existentes');

if (layout[0].visible !== false) throw new Error('a aplicação do modo não deve mutar o layout original');

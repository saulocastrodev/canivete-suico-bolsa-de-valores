export function clampReplayIndex(index: number, observations: number, minimum = 2): number {
  const safeObservations = Math.max(0, Math.floor(observations));
  const safeMinimum = Math.min(safeObservations, Math.max(0, Math.floor(minimum)));
  return Math.max(safeMinimum, Math.min(safeObservations, Math.floor(index)));
}

export function nextReplayIndex(index: number, observations: number, step = 1): { index: number; finished: boolean } {
  const current = clampReplayIndex(index, observations);
  const next = clampReplayIndex(current + Math.max(1, Math.floor(step)), observations);
  return { index: next, finished: next >= Math.max(0, Math.floor(observations)) };
}

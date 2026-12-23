export function nearestPointIndex(localX: number, width: number, padding: number, count: number): number | null {
  if (count < 1 || !Number.isFinite(localX) || width <= padding * 2) return null;
  const clamped = Math.max(padding, Math.min(width - padding, localX));
  const ratio = (clamped - padding) / (width - padding * 2);
  return Math.max(0, Math.min(count - 1, Math.round(ratio * (count - 1))));
}

export type DrawingPoint = { x: number; y: number };
export type DrawingRect = { left: number; top: number; width: number; height: number };

export function pointFromClient(client: { clientX: number; clientY: number }, rect: DrawingRect | null): DrawingPoint | null {
  if (!rect || !rect.width || !rect.height) return null;
  return {
    x: Math.max(0, Math.min(100, (client.clientX - rect.left) / rect.width * 100)),
    y: Math.max(0, Math.min(100, (client.clientY - rect.top) / rect.height * 100)),
  };
}

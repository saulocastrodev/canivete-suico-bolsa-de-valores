import { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode, useEffect, useRef } from "react";
import { PanelLayout, movePanel } from "./cockpitLayout";
import { gridDeltaFromPointer, resizePanelBounds } from "./cockpitInteractions";
import type { ResizeEdge } from "./cockpitInteractions";
import { CockpitScanner } from "./CockpitScanner";

const resizeEdges = {
  left: { label: "esquerda", axis: "x", keys: ["ArrowLeft", "ArrowRight"] },
  right: { label: "direita", axis: "x", keys: ["ArrowLeft", "ArrowRight"] },
  top: { label: "superior", axis: "y", keys: ["ArrowUp", "ArrowDown"] },
  bottom: { label: "inferior", axis: "y", keys: ["ArrowUp", "ArrowDown"] },
} as const;

type CockpitPanelProps = {
  panel: PanelLayout;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  onMove: (id: string, x: number, y: number) => void;
  onMoveEnd?: (id: string, x: number, y: number) => void;
  onResize: (id: string, bounds: Pick<PanelLayout, "x" | "y" | "width" | "height">) => void;
  onToggleVisibility: (id: string) => void;
  onToggleMinimized: (id: string) => void;
  onAssetContextMenu?: (event: ReactMouseEvent<HTMLElement>, ticker: string) => void;
  onAssetSelect?: (ticker: string) => void;
  selectedTicker?: string;
  selectedMarkets?: string[];
};

function panelGridStyle(panel: PanelLayout): React.CSSProperties {
  const height = panel.minimized ? 1 : panel.height;
  return { gridColumn: `${panel.x + 1} / span ${panel.width}`, gridRow: `${panel.y + 1} / span ${height}` };
}

export function CockpitPanel({ panel, title, eyebrow, children, onMove, onMoveEnd, onResize, onToggleVisibility, onToggleMinimized, onAssetContextMenu, onAssetSelect, selectedTicker, selectedMarkets = [] }: CockpitPanelProps) {
  const dragStart = useRef<{ x: number; y: number; cellWidth: number; cellHeight: number; panel: PanelLayout } | null>(null);
  const resizeStart = useRef<{ position: number; step: number; panel: PanelLayout; side: ResizeEdge } | null>(null);
  const resizeCleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => {
    resizeCleanup.current?.();
    resizeCleanup.current = null;
  }, []);

  function cellMetrics(target: HTMLElement) {
    const host = target.closest<HTMLElement>(".cockpit-workspace-grid");
    const width = host?.getBoundingClientRect().width ?? 960;
    const style = host ? getComputedStyle(host) : null;
    const columnGap = parseFloat(style?.columnGap ?? "") || 0;
    const rowGap = parseFloat(style?.rowGap ?? "") || 0;
    const rowHeight = parseFloat(style?.gridAutoRows ?? "") || 64;
    return { cellWidth: (width + columnGap) / 12, cellHeight: rowHeight + rowGap };
  }

  function beginDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    const metrics = cellMetrics(event.currentTarget);
    dragStart.current = { x: event.clientX, y: event.clientY, ...metrics, panel };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveFrom(initial: PanelLayout, dx: number, dy: number) {
    const { x, y } = movePanel(initial, dx, dy);
    onMove(initial.id, x, y);
  }

  function moveDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = dragStart.current;
    if (!start) return;
    const [nextX, nextY] = gridDeltaFromPointer({ dx: event.clientX - start.x, dy: event.clientY - start.y, cellWidth: start.cellWidth, cellHeight: start.cellHeight });
    moveFrom(start.panel, nextX, nextY);
  }

  function dragDelta(event: ReactPointerEvent<HTMLButtonElement>): [number, number] | null {
    const start = dragStart.current;
    if (!start) return null;
    return gridDeltaFromPointer({ dx: event.clientX - start.x, dy: event.clientY - start.y, cellWidth: start.cellWidth, cellHeight: start.cellHeight });
  }

  function endDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const delta = dragDelta(event);
    if (delta && dragStart.current) {
      onMoveEnd?.(dragStart.current.panel.id, dragStart.current.panel.x + delta[0], dragStart.current.panel.y + delta[1]);
    }
    dragStart.current = null;
  }

  function beginResize(event: ReactPointerEvent<HTMLButtonElement>, side: ResizeEdge) {
    if (event.button !== 0) return;
    event.preventDefault();
    resizeCleanup.current?.();
    const metrics = cellMetrics(event.currentTarget);
    const vertical = resizeEdges[side].axis === "y";
    resizeStart.current = {
      position: vertical ? event.clientY : event.clientX,
      step: vertical ? metrics.cellHeight : metrics.cellWidth,
      panel,
      side,
    };
    const panelElement = event.currentTarget.closest<HTMLElement>(".cockpit-panel");
    panelElement?.setPointerCapture(event.pointerId);

    const pointerId = event.pointerId;
    const handleMove = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) return;
      pointerEvent.preventDefault();
      moveResize(pointerEvent);
    };
    const handleUp = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) return;
      endResize(pointerEvent);
    };
    const handleCancel = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) return;
      cancelResize();
    };
    window.addEventListener("pointermove", handleMove, { passive: false });
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    resizeCleanup.current = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
    };
  }

  function resizeEdge(initial: PanelLayout, side: ResizeEdge, delta: number) {
    onResize(initial.id, resizePanelBounds(initial, side, delta));
  }

  function moveResize(event: Pick<PointerEvent, "clientX" | "clientY">) {
    const start = resizeStart.current;
    if (!start) return;
    const position = resizeEdges[start.side].axis === "y" ? event.clientY : event.clientX;
    resizeEdge(start.panel, start.side, Math.round((position - start.position) / start.step));
  }

  function endResize(event: Pick<PointerEvent, "clientX" | "clientY">) {
    moveResize(event);
    resizeCleanup.current?.();
    resizeCleanup.current = null;
    resizeStart.current = null;
  }

  function cancelResize() {
    resizeCleanup.current?.();
    resizeCleanup.current = null;
    resizeStart.current = null;
  }

  const resizeHandles = (Object.keys(resizeEdges) as ResizeEdge[]).map((side) => (
    <button
      key={side}
      type="button"
      className={`cockpit-panel-resize cockpit-panel-resize-${side}`}
      aria-label={`Redimensionar ${title} pela borda ${resizeEdges[side].label}`}
      onPointerDown={(event) => beginResize(event, side)}
      onKeyDown={(event) => {
        const [decrease, increase] = resizeEdges[side].keys;
        if (event.key !== decrease && event.key !== increase) return;
        event.preventDefault();
        resizeEdge(panel, side, event.key === decrease ? -1 : 1);
      }}
    />
  ));
  return <article className={`cockpit-panel cockpit-panel-${panel.type}${panel.minimized ? " minimized" : ""}`} style={panelGridStyle(panel)}><header className="cockpit-panel-header"><button type="button" className="cockpit-panel-drag" aria-label={`Mover painel ${title}`} onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag} onKeyDown={(event) => { if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) event.preventDefault(); if (event.key === "ArrowLeft") moveFrom(panel, -1, 0); if (event.key === "ArrowRight") moveFrom(panel, 1, 0); if (event.key === "ArrowUp") moveFrom(panel, 0, -1); if (event.key === "ArrowDown") moveFrom(panel, 0, 1); }}><span>{eyebrow ?? "painel"}</span><strong>{title}</strong></button><div className="cockpit-panel-actions"><button type="button" aria-label={`${panel.minimized ? "Abrir" : "Minimizar"} painel ${title}`} onClick={() => onToggleMinimized(panel.id)}>{panel.minimized ? "Abrir" : "Min."}</button><button type="button" aria-label={`Fechar painel ${title}`} onClick={() => onToggleVisibility(panel.id)}>Fechar</button></div></header>{!panel.minimized && <div className="cockpit-panel-content">{panel.type === "scanner" ? <CockpitScanner onAssetContextMenu={onAssetContextMenu} onAssetSelect={onAssetSelect} selectedTicker={selectedTicker} /> : children}</div>}{!panel.minimized && resizeHandles}</article>;
}

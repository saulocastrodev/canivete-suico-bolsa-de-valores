import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { drawingToolCategories, filterDrawingTools, type DrawingTool, type DrawingToolCategory } from "./cockpitDrawingTools";
import { pointFromClient } from "./cockpitDrawingGeometry";

type Point = { x: number; y: number };
type Drawing = { id: string; tool: Exclude<DrawingTool, "none">; points: Point[] };

const readDrawings = (key: string): Drawing[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]") as Drawing[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
};

export function CockpitDrawingPalette({ preferenceKey, showIndicators, onToggleIndicators, clearRequest }: {
  preferenceKey: string;
  showIndicators: boolean;
  onToggleIndicators: () => void;
  clearRequest: number;
}) {
  const storageKey = `${preferenceKey}:drawings`;
  const [tool, setTool] = useState<DrawingTool>("none");
  const [drawings, setDrawings] = useState<Drawing[]>(() => readDrawings(storageKey));
  const [draft, setDraft] = useState<Point[] | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toolCategory, setToolCategory] = useState<DrawingToolCategory>("all");
  const paletteRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<SVGSVGElement>(null);
  const skipPersistAfterKeyChange = useRef(false);
  useEffect(() => {
    if (!paletteOpen) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      const palette = paletteRef.current;
      if (palette && !event.composedPath().includes(palette)) setPaletteOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePress, true);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress, true);
  }, [paletteOpen]);
  const undoStack = useRef<Drawing[][]>([]);
  const redoStack = useRef<Drawing[][]>([]);
  const [anchors, setAnchors] = useState<Point[]>([]);

  useEffect(() => {
    skipPersistAfterKeyChange.current = true;
    setDrawings(readDrawings(storageKey));
    setDraft(null);
    setAnchors([]);
    setTool("none");
    undoStack.current = [];
    redoStack.current = [];
  }, [storageKey]);
  useEffect(() => {
    if (skipPersistAfterKeyChange.current) {
      skipPersistAfterKeyChange.current = false;
      return;
    }
    localStorage.setItem(storageKey, JSON.stringify(drawings));
  }, [drawings, storageKey]);
  useEffect(() => {
    if (!clearRequest) return;
    undoStack.current = [];
    redoStack.current = [];
    setDraft(null);
    setAnchors([]);
    setTool("none");
    setDrawings([]);
  }, [clearRequest]);
  const remember = (next: Drawing[]) => {
    undoStack.current.push(drawings);
    redoStack.current = [];
    setDrawings(next);
  };
  const finish = () => {
    if (!draft || draft.length < 2 || tool === "none") return setDraft(null);
    remember([...drawings, { id: `${Date.now()}-${Math.random()}`, tool: tool as Exclude<DrawingTool, "none">, points: draft }]);
    setDraft(null);
    setTool("none");
  };
  const undo = useCallback(() => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(drawings);
    setDrawings(previous);
  }, [drawings]);
  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(drawings);
    setDrawings(next);
  }, [drawings]);

  useEffect(() => {
    const isEditingText = (target: EventTarget | null) => {
      const element = target instanceof HTMLElement ? target : null;
      return Boolean(element?.closest("input, textarea, select, [contenteditable='true']"));
    };

    const handleShortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || isEditingText(event.target)) return;

      const key = event.key.toLowerCase();
      const canUndo = undoStack.current.length > 0;
      const canRedo = redoStack.current.length > 0;

      if (key === "z" && event.shiftKey) {
        if (!canRedo) return;
        event.preventDefault();
        redo();
      } else if (key === "z") {
        if (!canUndo) return;
        event.preventDefault();
        undo();
      } else if (key === "y") {
        if (!canRedo) return;
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [redo, undo]);
  useEffect(() => {
    if (!paletteOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setPaletteOpen(false);
      setTool("none");
      setDraft(null);
      setAnchors([]);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [paletteOpen]);
  const renderDrawing = (drawing: Drawing) => {
    const [first, last] = [drawing.points[0], drawing.points[drawing.points.length - 1]];
    if (!first || !last) return null;
    const common = { stroke: "#4d9f35", strokeWidth: 0.55, fill: "none", vectorEffect: "non-scaling-stroke" as const };
    if (drawing.tool === "check") return <path key={drawing.id} d="M -1.5 0 L -.5 1.5 L 2 -2" transform={`translate(${first.x} ${first.y})`} {...common} strokeWidth={2} />;
    if (drawing.tool === "channel") {
      const [, second, third] = drawing.points;
      if (!second) return <circle key={drawing.id} cx={first.x} cy={first.y} r=".6" fill="#4d9f35" />;
      const offset = third && second.x !== first.x
        ? third.y - first.y - (third.x - first.x) * (second.y - first.y) / (second.x - first.x)
        : 0;
      return <g key={drawing.id}>
        <line x1={first.x} y1={first.y} x2={second.x} y2={second.y} {...common} />
        {third && <line x1={first.x} y1={first.y + offset} x2={second.x} y2={second.y + offset} {...common} />}
      </g>;
    }
    if (drawing.tool === "freeform") return <polyline key={drawing.id} points={drawing.points.map((point) => `${point.x},${point.y}`).join(" ")} {...common} />;
    if (drawing.tool === "horizontal") return <line key={drawing.id} x1="0" x2="100" y1={first.y} y2={first.y} {...common} strokeDasharray="2 1" />;
    if (drawing.tool === "vertical") return <line key={drawing.id} x1={first.x} x2={first.x} y1="0" y2="100" {...common} strokeDasharray="2 1" />;
    if (drawing.tool === "crosshair") return <g key={drawing.id}><line x1="0" x2="100" y1={first.y} y2={first.y} {...common} /><line x1={first.x} x2={first.x} y1="0" y2="100" {...common} /></g>;
    if (drawing.tool === "rectangle") return <rect key={drawing.id} x={Math.min(first.x, last.x)} y={Math.min(first.y, last.y)} width={Math.abs(last.x - first.x)} height={Math.abs(last.y - first.y)} {...common} fill="#4d9f3518" />;
    if (drawing.tool === "fibonacci" || drawing.tool === "retracement" || drawing.tool === "fibprojection") {
      const levels = [0, .236, .382, .5, .618, .786, 1];
      return <g key={drawing.id}>{levels.map((level) => { const y = first.y + (last.y - first.y) * level; return <g key={level}><line x1={Math.min(first.x, last.x)} x2={Math.max(first.x, last.x)} y1={y} y2={y} {...common} /><text x={Math.max(first.x, last.x) + 1} y={y + 1.5} fill="#6d28d9" fontSize="2.4">{Math.round(level * 100)}%</text></g>; })}</g>;
    }
    if (drawing.tool === "annotation") return <text key={drawing.id} x={first.x} y={first.y} fill="#6d28d9" fontSize="3">anotação</text>;
    if (drawing.tool === "average") return <line key={drawing.id} x1="0" x2="100" y1={(first.y + last.y) / 2} y2={(first.y + last.y) / 2} {...common} strokeDasharray="2 1" />;
    if (drawing.tool === "tirone") return <g key={drawing.id}>{[0, 1 / 3, 2 / 3, 1].map((level) => { const y = first.y + (last.y - first.y) * level; return <line key={level} x1={Math.min(first.x, last.x)} x2={Math.max(first.x, last.x)} y1={y} y2={y} {...common} strokeDasharray="2 1" />; })}</g>;
    if (drawing.tool === "timecycle" || drawing.tool === "fibtimezone") {
      const step = Math.max(3, Math.abs(last.x - first.x));
      return <g key={drawing.id}>{Array.from({ length: 12 }, (_, index) => first.x + index * step).filter((x) => x <= 100).map((x) => <line key={x} x1={x} x2={x} y1="0" y2="100" {...common} strokeDasharray="1 1" />)}</g>;
    }
    if (drawing.tool === "fibfan" || drawing.tool === "gannfan") {
      const slope = last.y - first.y;
      return <g key={drawing.id}>{[0, .382, .5, .618, 1].map((factor) => { const y = first.y + slope * factor; return <line key={factor} x1={first.x} y1={first.y} x2="100" y2={y + (100 - last.x) * slope / Math.max(1, last.x - first.x)} {...common} />; })}</g>;
    }
    if (drawing.tool === "fibarc") {
      const radius = Math.max(2, Math.hypot(last.x - first.x, last.y - first.y));
      return <path key={drawing.id} d={`M ${first.x} ${first.y} A ${radius} ${radius} 0 0 0 ${last.x} ${last.y}`} {...common} />;
    }
    if (drawing.tool === "volumeprofile") return <g key={drawing.id}>{Array.from({ length: 8 }, (_, index) => { const y = first.y + (last.y - first.y) * index / 7; const width = 4 + (index % 3) * 5; return <rect key={index} x={Math.min(first.x, last.x)} y={y - 1} width={width} height="1.5" fill="#4d9f3555" />; })}</g>;
    if (drawing.tool === "elliottwave" || drawing.tool === "gartley") return <polyline key={drawing.id} points={`${first.x},${first.y} ${(first.x + last.x) / 2},${last.y} ${last.x},${first.y} ${last.x},${last.y}`} {...common} />;
    if (drawing.tool === "measure") return <g key={drawing.id}><line x1={first.x} y1={first.y} x2={last.x} y2={last.y} {...common} strokeDasharray="1.5 1" /><text x={(first.x + last.x) / 2} y={(first.y + last.y) / 2 - 2} fill="#6d28d9" fontSize="2.8">{Math.abs(last.y - first.y).toFixed(1)}%</text></g>;
    return <line key={drawing.id} x1={first.x} y1={first.y} x2={last.x} y2={last.y} {...common} markerEnd={drawing.tool === "arrow" ? "url(#drawing-arrow)" : undefined} />;
  };
  const visibleDraft = draft && draft.length > 0 ? renderDrawing({ id: "draft", tool: tool as Exclude<DrawingTool, "none">, points: draft }) : null;
  return <div className="cockpit-drawing-layer" onPointerDown={(event) => event.stopPropagation()} onContextMenu={(event) => event.stopPropagation()}>
    <div ref={paletteRef} className={`cockpit-drawing-palette${paletteOpen ? " is-open" : ""}`}>
      <button type="button" className="drawing-palette-toggle" onClick={() => setPaletteOpen((open) => !open)} aria-expanded={paletteOpen} title={paletteOpen ? "Minimizar ferramentas" : "Abrir ferramentas"}>{paletteOpen ? "‹" : "✎"}</button>
      {paletteOpen && <div className="drawing-palette-tools" role="toolbar" aria-label="Ferramentas de desenho">
        <div className="drawing-palette-categories" role="group" aria-label="Categorias de ferramentas">{drawingToolCategories.map((category) => <button type="button" key={category.id} className={toolCategory === category.id ? "active" : ""} aria-pressed={toolCategory === category.id} onClick={() => setToolCategory(category.id)}>{category.label}</button>)}</div>
        <div className="drawing-palette-tool-list">{filterDrawingTools(toolCategory).map((item) => <button type="button" key={item.id} className={tool === item.id ? "active" : ""} aria-pressed={tool === item.id} onClick={() => { setDraft(null); setAnchors([]); setTool(item.id); }} title={item.label} aria-label={item.label}>{item.icon}<span>{item.label}</span></button>)}</div>
        {tool === "channel" && <small role="status">{["Marque o início do canal", "Marque o fim da linha em outro ponto horizontal", "Clique para definir a largura"][anchors.length]}</small>}
        <span className="drawing-palette-separator" />
        <button type="button" className={showIndicators ? "active" : ""} aria-pressed={showIndicators} onClick={onToggleIndicators} title="Mostrar indicadores do gráfico">◉<span>Indicadores</span></button>
        <button type="button" onClick={undo} title="Desfazer desenho (Ctrl/Cmd+Z)">↶<span>Desfazer</span></button>
        <button type="button" onClick={redo} disabled={!redoStack.current.length} title="Refazer desenho (Ctrl/Cmd+Y ou Ctrl/Cmd+Shift+Z)">↷<span>Refazer</span></button>
        <button type="button" onClick={() => { if (drawings.length) remember([]); }} title="Limpar desenhos">⌫<span>Limpar</span></button>
      </div>}
    </div>
    <svg ref={canvasRef} className={`cockpit-drawing-canvas${tool !== "none" ? " is-active" : ""}`} viewBox="0 0 100 100" preserveAspectRatio="none"
      onContextMenu={(event) => { if (tool !== "none") { event.preventDefault(); event.stopPropagation(); } }}
      onPointerDown={(event) => {
        if (tool === "none" || event.button !== 0 || !event.isPrimary) return;
        const rect = canvasRef.current?.getBoundingClientRect() ?? null;
        const point = pointFromClient(event, rect);
        if (!point) return;
        if (tool === "check" || tool === "channel") {
          if (tool === "channel" && anchors.length === 1 && Math.abs(point.x - anchors[0].x) < 0.5) return;
          const points = [...anchors, point];
          if (tool === "channel" && points.length < 3) {
            setAnchors(points);
            return;
          }
          remember([...drawings, { id: crypto.randomUUID(), tool, points }]);
          setAnchors([]);
          setTool("none");
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setDraft([point]);
      }}
      onPointerMove={(event) => { if (draft && tool !== "none") { const rect = canvasRef.current?.getBoundingClientRect() ?? null; const point = pointFromClient(event, rect); if (point) setDraft((points) => [...(points ?? []), point]); } }}
      onPointerUp={finish} onPointerCancel={() => setDraft(null)}>
      <defs><marker id="drawing-arrow" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 z" fill="#4d9f35" /></marker></defs>
      {drawings.map(renderDrawing)}{visibleDraft}
      {tool === "channel" && anchors.length > 0 && renderDrawing({ id: "channel-preview", tool, points: anchors })}
    </svg>
  </div>;
}

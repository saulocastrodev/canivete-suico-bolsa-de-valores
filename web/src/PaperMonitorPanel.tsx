import { useEffect, useState } from "react";

type PaperMonitor = { id: number; ticker: string; status: string; position: { side?: string; entry_price?: number; stop_price?: number; target_price?: number }; created_at: string };
type MonitorHistory = { alerts: Array<{ id: number; action: string; created_at: string }>; evaluations: Array<{ id: number; state: string; action: string; created_at: string }> };

export function PaperMonitorPanel() {
  const [monitors, setMonitors] = useState<PaperMonitor[]>([]);
  const [histories, setHistories] = useState<Record<number, MonitorHistory>>({});
  const [expanded, setExpanded] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadMonitors() {
    const response = await fetch("/api/paper/monitors", { credentials: "include" });
    if (!response.ok) throw new Error("monitoramento indisponível");
    const payload = await response.json() as { monitors: PaperMonitor[] };
    setMonitors(payload.monitors ?? []);
  }

  useEffect(() => {
    let active = true;
    void loadMonitors().catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "monitoramento indisponível"); });
    return () => { active = false; };
  }, []);

  async function toggleHistory(monitorId: number) {
    if (expanded === monitorId) { setExpanded(null); return; }
    if (!histories[monitorId]) {
      const response = await fetch(`/api/paper/monitors/${monitorId}/history`, { credentials: "include" });
      if (!response.ok) { setMessage("Não foi possível carregar o histórico."); return; }
      const payload = await response.json() as MonitorHistory;
      setHistories((current) => ({ ...current, [monitorId]: payload }));
    }
    setExpanded(monitorId);
  }

  async function closeMonitor(monitorId: number) {
    const response = await fetch(`/api/paper/monitors/${monitorId}/close`, { method: "POST", credentials: "include" });
    if (!response.ok) { setMessage("Não foi possível encerrar o monitoramento."); return; }
    setMessage("Monitoramento encerrado. A simulação continua registrada no histórico.");
    await loadMonitors();
  }

  return <section className="paper-monitor-panel" aria-label="Monitoramento de operações paper"><div className="cockpit-section-heading"><div><span className="eyebrow">acompanhamento automático</span><h3>Operações monitoradas</h3></div><span>Somente simulações</span></div>{error && <p className="field-help">{error}</p>}{!error && monitors.length === 0 && <p className="field-help">Depois de registrar uma operação simulada, ela aparecerá aqui e será reavaliada periodicamente.</p>}{monitors.map((monitor) => <div className="paper-monitor-row" key={monitor.id}><div><strong>{monitor.ticker}</strong><span>{monitor.position.side === "buy" ? "compra" : "venda"} · entrada {monitor.position.entry_price ?? "n/d"}</span></div><span>stop {monitor.position.stop_price ?? "n/d"} · alvo {monitor.position.target_price ?? "n/d"}</span><div className="paper-monitor-actions"><button type="button" className="text-button" onClick={() => void toggleHistory(monitor.id)}>{expanded === monitor.id ? "Ocultar histórico" : "Ver histórico"}</button><button type="button" className="text-button" onClick={() => void closeMonitor(monitor.id)}>Encerrar monitor</button></div><small>Alertas educativos por WhatsApp/e-mail respeitam as preferências da conta.</small>{expanded === monitor.id && histories[monitor.id] && <div className="paper-monitor-history"><strong>{histories[monitor.id].alerts.length} alerta(s) · {histories[monitor.id].evaluations.length} avaliação(ões)</strong>{histories[monitor.id].alerts.slice(0, 5).map((alert) => <span key={alert.id}>{alert.action} · {new Date(alert.created_at).toLocaleString("pt-BR")}</span>)}{histories[monitor.id].alerts.length === 0 && <span>Nenhum alerta emitido ainda.</span>}</div>}</div>)}{message && <p className="field-help" role="status" aria-live="polite">{message}</p>}</section>;
}

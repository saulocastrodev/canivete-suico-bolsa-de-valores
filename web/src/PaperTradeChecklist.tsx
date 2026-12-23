import { buildPaperTradeChecklist } from "./paperTradeChecklistModel";

type Props = {
  dataReady: boolean;
  replayMode?: boolean;
  hasPlan: boolean;
  hasThesis: boolean;
  preflightReady: boolean;
  acknowledged: boolean;
  onAcknowledgeChange: (value: boolean) => void;
};

export function PaperTradeChecklist({ dataReady, replayMode = false, hasPlan, hasThesis, preflightReady, acknowledged, onAcknowledgeChange }: Props) {
  const view = buildPaperTradeChecklist({ dataReady, hasPlan, hasThesis, preflightReady, acknowledged });
  const checks = view.checks.map((check) => check.key === "data" && replayMode ? { ...check, label: "Candles do replay histórico confirmados" } : check);
  return <section className="paper-trade-checklist" aria-label="Checklist antes da simulação"><div><span className="eyebrow">disciplina antes do clique</span><strong>Checklist operacional</strong></div><div className="paper-trade-checklist-items">{checks.map((check) => <span className={check.ok ? "preflight-check ok" : "preflight-check warning"} key={check.key}><i aria-hidden="true">{check.ok ? "✓" : "!"}</i>{check.label}</span>)}</div><label className="paper-trade-checklist-confirm"><input type="checkbox" checked={acknowledged} disabled={!checks.every((check) => check.ok)} onChange={(event) => onAcknowledgeChange(event.target.checked)} /><span>Confirmei os dados e vou registrar apenas uma simulação educativa.</span></label>{!checks.every((check) => check.ok) && <small>Corrija os itens acima antes de confirmar a simulação.</small>}</section>;
}

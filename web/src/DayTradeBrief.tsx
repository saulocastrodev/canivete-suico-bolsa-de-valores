import type { ReactElement } from "react";
import { buildDayTradeBriefViewModel, buildTradeReadinessView, type DataTrustView, type TradeScenarioView } from "./dayTradeBriefModel";

type Props = {
  dataTrust: DataTrustView;
  scenarios: TradeScenarioView[];
  explanation: string[];
  setup: string;
  signal: string;
  structure?: string;
  support?: number | null;
  resistance?: number | null;
  onScenarioSelected?: (scenario: TradeScenarioView) => void;
};

const formatLevel = (value: number | null | undefined) => value === null || value === undefined ? "n/d" : value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

export function DayTradeBrief({ dataTrust, scenarios, explanation, setup, signal, structure, support, resistance, onScenarioSelected }: Props): ReactElement {
  const view = buildDayTradeBriefViewModel(dataTrust, scenarios, explanation, setup, signal);
  const readiness = buildTradeReadinessView(dataTrust, scenarios, signal);
  return <section className={`daytrade-brief daytrade-brief-${dataTrust.quality}`} aria-label="Confiança e leitura educativa">
    <div className="daytrade-brief-trust">
      <span className="eyebrow">confiança dos dados</span>
      <strong>{view.trustLabel}</strong>
      <small>{view.metadata}</small>
      {!dataTrust.executable_quote && <small className="daytrade-brief-warning">Cotação de contexto; não é preço executável.</small>}
    </div>
    <div className={`daytrade-readiness daytrade-readiness-${readiness.tone}`} aria-label="Prontidão para montar o plano">
      <span className="eyebrow">próximo passo</span>
      <strong>{readiness.label}</strong>
      <div className="daytrade-readiness-steps">{readiness.steps.map((step) => <span className={`daytrade-readiness-step ${step.status}`} key={step.key}><b>{step.status === "ok" ? "✓" : step.status === "attention" ? "!" : "×"}</b><span><strong>{step.label}</strong><small>{step.detail}</small></span></span>)}</div>
      <p>{readiness.nextAction}</p>
    </div>
    <div className="daytrade-brief-reading">
      <span className="eyebrow">leitura do cenário</span>
      <strong>{signal} · {setup}</strong>
      {(structure || support !== undefined || resistance !== undefined) && <div className="daytrade-brief-levels"><span>Estrutura<strong>{structure ?? "não calculada"}</strong></span><span>Suporte observado<strong>{formatLevel(support)}</strong></span><span>Resistência observada<strong>{formatLevel(resistance)}</strong></span></div>}
      {scenarios.length > 0 ? scenarios.map((scenario) => <article key={scenario.name}>
        <h4>{scenario.name}</h4>
        <p>{scenario.summary}</p>
        {onScenarioSelected && <button type="button" className="secondary-button daytrade-scenario-action" onClick={() => onScenarioSelected(scenario)}>Usar no plano educativo</button>}
        <details><summary>Evidências e condições</summary><ul>{scenario.evidence.map((item) => <li key={item}>{item}</li>)}</ul><p><b>Confirmação:</b> {scenario.confirmation}</p><p><b>Invalidação:</b> {scenario.invalidation}</p></details>
      </article>) : <p>Não há cenário educativo claro com os dados disponíveis.</p>}
    </div>
    <div className="daytrade-brief-invalidations">
      <span className="eyebrow">o que invalida</span>
      {view.limitations.length > 0 ? <ul>{view.limitations.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Sem limitações adicionais informadas pela fonte.</p>}
      <details><summary>Indicadores observados</summary><ul>{explanation.map((item) => <li key={item}>{item}</li>)}</ul></details>
    </div>
  </section>;
}

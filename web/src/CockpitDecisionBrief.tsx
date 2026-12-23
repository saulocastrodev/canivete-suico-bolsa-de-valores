import { buildDecisionBrief, type DecisionBriefScenario } from "./cockpitDecisionBrief";

const money = (value: number) => `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type Props = {
  prices: number[];
  candles: Array<{ close?: unknown; volume?: unknown }>;
  dataState: string;
  timestampPrecision: string;
  onScenarioSelected?: (scenario: DecisionBriefScenario) => void;
};

export function CockpitDecisionBrief({ prices, candles, dataState, timestampPrecision, onScenarioSelected }: Props) {
  const normalizedCandles = candles.flatMap((candle) => {
    const close = typeof candle.close === "number" ? candle.close : Number(candle.close);
    if (!Number.isFinite(close)) return [];
    const volume = typeof candle.volume === "number" && Number.isFinite(candle.volume) ? candle.volume : undefined;
    return [{ close, volume }];
  });
  const brief = buildDecisionBrief({ prices, candles: normalizedCandles, dataState, timestampPrecision });
  return <section className="cockpit-decision-brief" aria-label="Brief de decisão educativa">
    <div className="cockpit-decision-heading"><div><span className="eyebrow">leitura guiada</span><h4>Brief de decisão</h4></div><span className={`cockpit-decision-direction ${brief.direction}`}>{brief.direction}</span></div>
    <p>{brief.summary}</p>
    {brief.evidence.length > 0 && <div className="cockpit-decision-evidence">{brief.evidence.map((item) => <span key={item}>{item}</span>)}</div>}
    {brief.levels.support !== null && brief.levels.resistance !== null && <div className="cockpit-decision-levels"><span>Estrutura<strong>{brief.structure}</strong></span><span>Suporte observado<strong>{money(brief.levels.support)}</strong></span><span>Resistência observada<strong>{money(brief.levels.resistance)}</strong></span></div>}
    {(brief.agreements.length > 0 || brief.divergences.length > 0) && <div className="cockpit-decision-confluence"><span><b>Concordâncias:</b> {brief.agreements.length > 0 ? brief.agreements.join(" · ") : "nenhuma confirmada"}</span><span><b>Divergências:</b> {brief.divergences.length > 0 ? brief.divergences.join(" · ") : "nenhuma observada"}</span></div>}
    {brief.scenarios.length > 0 && <div className="cockpit-decision-scenarios">{brief.scenarios.map((scenario) => <article key={scenario.name}><strong>{scenario.name}</strong><span>{scenario.summary}</span><small><b>Confirmação:</b> {scenario.confirmation}</small><small><b>Invalidação:</b> {scenario.invalidation}</small>{onScenarioSelected && <button type="button" className="text-button" onClick={() => onScenarioSelected(scenario)}>Levar ao plano</button>}</article>)}</div>}
    {brief.limitations.length > 0 && <p className="cockpit-decision-limitations"><b>Limitações:</b> {brief.limitations.join(" · ")}</p>}
  </section>;
}

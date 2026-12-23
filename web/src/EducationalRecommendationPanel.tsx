export type EducationalRecommendation = {
  status: "indicated" | "abstain";
  asset: { ticker: string; score: number; technical_score: number } | null;
  asset_action: string;
  horizon: string;
  confidence: string;
  operation: { action: string; status: "paper_ready" | "study_only" | "not_ready"; paper_only: boolean };
  evidence: string[];
  risks: string[];
  invalidation: string[];
  missing_data: string[];
  explanation: string;
  paper_only: boolean;
};

export function EducationalRecommendationPanel({ recommendation }: { recommendation: EducationalRecommendation }) {
  const indicated = recommendation.status === "indicated" && recommendation.asset;
  return <section className={`educational-recommendation ${indicated ? "is-indicated" : "is-abstain"}`} aria-label="Indicação educativa">
    <div className="educational-recommendation-heading"><div><span className="eyebrow">decisão educativa assistida por dados</span><h2>{indicated ? `Estudar ${recommendation.asset!.ticker}` : "Aguardar mais evidências"}</h2><p>{recommendation.explanation}</p></div><div className="educational-recommendation-meta"><strong>{recommendation.asset_action}</strong><span>Horizonte: {recommendation.horizon} · confiança {recommendation.confidence}</span><span>Somente paper trading</span></div></div>
    <div className="educational-recommendation-grid"><div><span className="eyebrow">por que esta indicação</span><ul>{recommendation.evidence.map((item) => <li key={item}>{item}</li>)}</ul></div><div><span className="eyebrow">movimento/operação</span><strong className="educational-operation-action">{recommendation.operation.action}</strong><p>{recommendation.operation.status === "paper_ready" ? "Há dados intraday suficientes para montar uma simulação com risco definido." : "A operação permanece bloqueada para simulação até validar dados intraday e risco."}</p></div><div><span className="eyebrow">riscos e invalidação</span><ul>{[...recommendation.risks, ...recommendation.invalidation].map((item) => <li key={item}>{item}</li>)}</ul></div></div>
    {recommendation.missing_data.length > 0 && <p className="educational-recommendation-missing"><strong>Dados que faltam:</strong> {recommendation.missing_data.join(" · ")}</p>}
    <small>Esta indicação organiza uma hipótese de estudo e um cenário simulado; não envia ordens, não promete retorno e deve ser revisada quando os dados mudarem.</small>
  </section>;
}

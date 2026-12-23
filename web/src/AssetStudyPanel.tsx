type AssetStudyContext = {
  classification: { market?: string; asset_type?: string; subtype?: string };
  study: { title: string; status: "available" | "limited"; reasons: string[] };
  operation: { title: string; status: "available" | "study_only"; reasons: string[]; paper_only: boolean };
  data: { source?: string; last_date?: string | null; observations: number; warnings: string[] };
};

export function AssetStudyPanel({ context }: { context: AssetStudyContext }) {
  const operationAvailable = context.operation.status === "available";
  return <section className="asset-study-panel" aria-label="Contexto educativo do ativo">
    <div className="asset-study-heading"><div><span className="eyebrow">como usar esta leitura</span><strong>{context.classification.market ?? "Mercado não informado"} · {context.classification.asset_type ?? "tipo não informado"}</strong></div><small>{context.data.observations} observações · {context.data.source ?? "fonte não informada"}</small></div>
    <div className="asset-study-columns">
      <div className="asset-study-block asset-study-title"><span className="eyebrow">título para estudar</span><strong>{context.study.title}</strong><p>{context.study.reasons[0]}</p>{context.study.reasons.slice(1).map((reason) => <small key={reason}>{reason}</small>)}</div>
      <div className={`asset-study-block ${operationAvailable ? "asset-study-operation-ready" : "asset-study-operation-limited"}`}><span className="eyebrow">operação simulada agora</span><strong>{operationAvailable ? "Dados intraday confirmados" : "Somente estudo"}</strong><p>{context.operation.reasons[0]}</p>{context.operation.reasons.slice(1).map((reason) => <small key={reason}>{reason}</small>)}<small>Paper trading apenas; nenhuma ordem real é enviada.</small></div>
    </div>
    {context.data.warnings.length > 0 && <p className="asset-study-warning">Limitações: {context.data.warnings.join(" · ")}</p>}
  </section>;
}

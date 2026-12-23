import { buildExecutionLifecycleViewModel, type ExecutionOrderView } from "./executionLifecycleModel";

type ExecutionLifecycleProps = {
  order?: ExecutionOrderView | null;
  onOpenDiary?: () => void;
};

export function ExecutionLifecycle({ order, onOpenDiary }: ExecutionLifecycleProps) {
  if (!order) return null;

  const view = buildExecutionLifecycleViewModel(order);

  return (
    <section className="execution-lifecycle" aria-label="Ciclo da ordem simulada">
      <div className="execution-lifecycle-heading">
        <div>
          <span className="eyebrow">acompanhamento da ordem</span>
          <strong>{view.orderId}</strong>
        </div>
        <span className="execution-lifecycle-status">{view.statusLabel}</span>
      </div>
      <p className="execution-lifecycle-context">Preço confirmado: <strong>{view.confirmedPrice}</strong> · dado: {view.confirmedTimestamp} · fonte: {view.source}</p>
      {view.executionEstimate && <p className="execution-lifecycle-estimate"><strong>Preenchimento educativo: {view.executionEstimate.status === "filled" ? "integral estimado" : view.executionEstimate.status === "partial" ? "parcial estimado" : "bloqueado"}</strong> · {view.executionEstimate.estimated_quantity}/{view.executionEstimate.requested_quantity} unidade(s){view.executionEstimate.reasons.length > 0 && ` · ${view.executionEstimate.reasons.join(" · ")}`}</p>}
      <ol>
        {view.events.map((event, index) => (
          <li key={`${event.label}-${index}`}>
            <span>{event.label}</span>
            <small>{event.timestamp}</small>
          </li>
        ))}
      </ol>
      {onOpenDiary && <div className="execution-lifecycle-next"><span>Próximo passo: registre o que aconteceu e revise a aderência ao plano.</span><button type="button" className="text-button" onClick={onOpenDiary}>Abrir revisão no Diário →</button></div>}
    </section>
  );
}

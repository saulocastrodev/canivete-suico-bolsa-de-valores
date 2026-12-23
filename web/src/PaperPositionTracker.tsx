import { formatPositionMoney, formatPositionPct, positionTone, type PaperPositionTrackerItem } from "./paperPositionTrackerModel";

type Props = {
  positions: PaperPositionTrackerItem[];
  label?: string;
  onClose?: (position: PaperPositionTrackerItem) => void;
};

export function PaperPositionTracker({ positions, label = "Acompanhador de posições simuladas", onClose }: Props) {
  if (positions.length === 0) return null;
  return <section className="paper-position-tracker" aria-label={label}>
    <div className="paper-position-tracker-heading">
      <div><span className="eyebrow">paper trading</span><h3>Posições abertas</h3></div>
      <span className="field-help">Atualizado junto com a cotação</span>
    </div>
    <div className="paper-position-list">
      {positions.map((position) => {
        const tone = positionTone(position.unrealized_pnl);
        return <details className="paper-position-details" key={position.ticker}>
          <summary className="paper-position-row">
            <div className="paper-position-identity"><strong>{position.ticker}</strong><span>{position.side === "sell" ? "Venda" : "Compra"} · {position.quantity} unidade(s) · médio {formatPositionMoney(position.average_price)}</span></div>
            <div><span>Preço atual</span><strong>{formatPositionMoney(position.current_price)}</strong></div>
            <div><span>Valor na entrada</span><strong>{formatPositionMoney(position.quantity * position.average_price)}</strong></div>
            <div><span>Valor atual</span><strong>{formatPositionMoney(position.market_value)}</strong></div>
            <div className={`paper-position-pnl ${tone}`}><span>P/L aberto</span><strong>{formatPositionMoney(position.unrealized_pnl)}</strong><small>{formatPositionPct(position.unrealized_pnl_pct)}</small></div>
          </summary>
          <div className="paper-position-expanded">
            <div><span>Quantidade</span><strong>{position.quantity}</strong></div>
            <div><span>Lado</span><strong>{position.side === "sell" ? "Venda" : "Compra"}</strong></div>
            <div><span>Preço médio</span><strong>{formatPositionMoney(position.average_price)}</strong></div>
            <div><span>Valor no momento da entrada</span><strong>{formatPositionMoney(position.quantity * position.average_price)}</strong></div>
            <div><span>Stop</span><strong>{formatPositionMoney(position.stop_price ?? null)}</strong></div>
            <div><span>Alvo</span><strong>{formatPositionMoney(position.target_price ?? null)}</strong></div>
            <div><span>Preço atual</span><strong>{formatPositionMoney(position.current_price)}</strong></div>
            <div><span>Resultado percentual</span><strong className={tone}>{formatPositionPct(position.unrealized_pnl_pct)}</strong></div>
            <button type="button" className="paper-close-position-button" onClick={() => onClose?.(position)} disabled={!onClose || position.current_price === null}>
              Encerrar posição simulada
            </button>
          </div>
        </details>;
      })}
    </div>
  </section>;
}

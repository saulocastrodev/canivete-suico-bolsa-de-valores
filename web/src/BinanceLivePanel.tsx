import { useCallback, useEffect, useState, type FormEvent } from "react";

type LiveStatus = {
  enabled: boolean;
  configured: boolean;
  ready: boolean;
  authorized_for_current_user: boolean;
  manual_confirmation_required: boolean;
  automatic_orders_enabled: false;
  withdrawals_enabled: false;
  max_order_notional_in_quote_currency: number;
  max_slippage_bps: number | null;
};
type Balance = { asset: string; free: string; locked: string };
type LiveOrder = {
  client_order_id: string;
  symbol: string;
  side: "BUY" | "SELL";
  status: string;
  created_at: string;
  payload: { requested_quantity?: string; limit_price?: string; exchange_order?: { orderId?: number; executedQty?: string; status?: string }; error?: string; reconciliation_error?: string };
};
type LivePosition = {
  symbol: string;
  base_asset: string;
  quote_asset: string;
  quantity: string;
  average_entry_price: string;
  current_price: string | null;
  market_value: string | null;
  unrealized_pnl: string | null;
  realized_pnl: string;
  cost_basis_complete: boolean;
  third_asset_fees_excluded_from_pnl: boolean;
};
type PreparedOrder = { symbol: string; side: "BUY" | "SELL"; quantity: string; referencePrice: number };
type WhatsAppApproval = { symbol: string; side: "BUY" | "SELL"; quantity: string; reference_price: string; limit_price: string; notional: string; estimated_max_loss: string; base_asset: string; quote_asset: string; max_slippage_bps: number; client_order_id: string; expires_at: string; opportunity?: { score?: number; target_price?: number; stop_price?: number; evidence?: string[] } };
type ApprovalDelivery = { symbol: string; side: string; approval_status: string; delivery_status: string | null; error: string | null; updated_at: string | null };

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = await response.json().catch(() => ({})) as { detail?: unknown } & T;
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : `Falha na Binance (HTTP ${response.status}).`);
  return body;
}

function formatValue(value: string | number | null | undefined, digits = 8) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "n/d";
  return Number(value).toLocaleString("pt-BR", { maximumFractionDigits: digits });
}

export function BinanceLivePanel() {
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [orders, setOrders] = useState<LiveOrder[]>([]);
  const [positions, setPositions] = useState<LivePosition[]>([]);
  const [symbol, setSymbol] = useState("LTCBRL");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [quantity, setQuantity] = useState("");
  const [activeClientOrderId, setActiveClientOrderId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [referencePrice, setReferencePrice] = useState<number | null>(null);
  const [preparedOrder, setPreparedOrder] = useState<PreparedOrder | null>(null);
  const [approvalToken, setApprovalToken] = useState(() => new URLSearchParams(window.location.search).get("binance_approval") ?? "");
  const [whatsAppApproval, setWhatsAppApproval] = useState<WhatsAppApproval | null>(null);
  const [approvalDelivery, setApprovalDelivery] = useState<ApprovalDelivery | null>(null);
  const [approvalBusy, setApprovalBusy] = useState(false);

  const refresh = useCallback(async () => {
    setError("");
    try {
      const current = await requestJson<LiveStatus>("/api/broker/binance/spot/live/status");
      setStatus(current);
      if (current.authorized_for_current_user) {
        const deliveryResponse = await requestJson<{ latest: ApprovalDelivery | null }>("/api/broker/binance/spot/live/approval-delivery");
        setApprovalDelivery(deliveryResponse.latest);
        if (current.ready) {
          const [account, orderHistory, positionView] = await Promise.all([
            requestJson<{ account: { balances?: Balance[] } }>("/api/broker/binance/spot/live/account"),
            requestJson<{ orders: LiveOrder[] }>("/api/broker/binance/spot/live/orders"),
            requestJson<{ positions: LivePosition[] }>("/api/broker/binance/spot/live/positions"),
          ]);
          setBalances(account.account.balances ?? []);
          setOrders(orderHistory.orders);
          setPositions(positionView.positions);
          const unresolved = orderHistory.orders.find((order) => ["unknown", "submitting", "not_found"].includes(order.status));
          setActiveClientOrderId(unresolved?.client_order_id ?? "");
        } else { setBalances([]); setOrders([]); setPositions([]); }
      } else {
        setBalances([]); setOrders([]); setPositions([]); setApprovalDelivery(null);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível consultar a conta Binance Spot."); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!approvalToken || !status?.authorized_for_current_user) return;
    let active = true;
    void requestJson<{ approval: WhatsAppApproval }>(`/api/broker/binance/spot/live/approvals/${encodeURIComponent(approvalToken)}`)
      .then((result) => { if (active) setWhatsAppApproval(result.approval); })
      .catch((reason) => { if (active) { setWhatsAppApproval(null); setError(reason instanceof Error ? reason.message : "Não foi possível abrir a proposta enviada pelo WhatsApp."); } });
    return () => { active = false; };
  }, [approvalToken, status?.authorized_for_current_user]);

  useEffect(() => {
    const timer = window.setInterval(() => { void refresh(); }, 15_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (!status?.authorized_for_current_user || !/^[A-Za-z0-9]{5,30}$/.test(symbol)) {
      setReferencePrice(null);
      return;
    }
    let active = true;
    const refreshQuote = () => {
      void requestJson<{ price: string }>(`/api/broker/binance/spot/live/price/${symbol.trim().toUpperCase()}`)
        .then((result) => { if (active) setReferencePrice(Number(result.price)); })
        .catch(() => { if (active) setReferencePrice(null); });
    };
    refreshQuote();
    const timer = window.setInterval(refreshQuote, 15_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [status?.authorized_for_current_user, symbol]);

  async function reconcileOrder(clientOrderId: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await requestJson<{ order: LiveOrder }>(`/api/broker/binance/spot/live/orders/${encodeURIComponent(clientOrderId)}`);
      const { order } = result;
      if (["unknown", "submitting"].includes(order.status)) {
        setActiveClientOrderId(order.client_order_id);
        setError(`A Binance ainda não confirmou o resultado. Não reenvie. Referência: ${order.client_order_id}.`);
      } else if (order.status === "not_found") {
        setActiveClientOrderId(order.client_order_id);
        setError(`A Binance ainda não localizou essa ordem. Ela pode ter sido aceita apesar da resposta incerta; novos envios permanecem bloqueados. Tente reconciliar novamente. Referência: ${order.client_order_id}.`);
      } else {
        setActiveClientOrderId("");
        setMessage(`Ordem reconciliada: ${order.symbol} · ${order.status} · ID ${order.payload.exchange_order?.orderId ?? order.client_order_id}.`);
      }
      await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível reconciliar a ordem."); }
    finally { setBusy(false); }
  }

  function prepareOrder(event: FormEvent) {
    event.preventDefault();
    if (activeClientOrderId) {
      setError("Reconcile a tentativa anterior antes de iniciar outra ordem.");
      return;
    }
    if (referencePrice === null || !quantity || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
      setError("Informe um par, uma quantidade válida e aguarde a cotação antes de preparar.");
      return;
    }
    setError(""); setMessage("");
    setPreparedOrder({ symbol: symbol.trim().toUpperCase(), side, quantity: quantity.replace(",", "."), referencePrice });
    setMessage("Ordem preparada nesta tela. Nenhuma solicitação de negociação foi enviada à Binance.");
  }

  async function approveAndExecuteOrder() {
    if (!preparedOrder || activeClientOrderId) return;
    setBusy(true); setError(""); setMessage("");
    const clientOrderId = `app_${window.crypto.randomUUID().replace(/-/g, "")}`;
    setActiveClientOrderId(clientOrderId);
    try {
      const result = await requestJson<{ order: LiveOrder; outcome_unknown?: boolean; real_order_sent?: boolean }>("/api/broker/binance/spot/live/orders", {
        method: "POST",
        body: JSON.stringify({ symbol: preparedOrder.symbol, side: preparedOrder.side, quantity: preparedOrder.quantity, client_order_id: clientOrderId, confirmation: "CONFIRMAR ORDEM REAL" }),
      });
      if (result.outcome_unknown || ["unknown", "submitting"].includes(result.order.status)) {
        setError(`Resultado do envio incerto. Não reenvie; use “Reconciliar” no histórico. Referência: ${clientOrderId}.`);
      } else if (result.order.status === "not_found") {
        setActiveClientOrderId(clientOrderId);
        setError(`A Binance ainda não localizou essa ordem. Novos envios permanecem bloqueados até a reconciliação confirmar o resultado. Referência: ${clientOrderId}.`);
      } else {
        setActiveClientOrderId("");
        const order = result.order.payload.exchange_order;
        setMessage(`Ordem LIMIT IOC registrada · ${result.order.symbol} · ${result.order.status} · executado ${order?.executedQty ?? "0"} · ID ${order?.orderId ?? clientOrderId}.`);
        setPreparedOrder(null);
      }
      await refresh();
    } catch (reason) {
      setError(`${reason instanceof Error ? reason.message : "Falha no envio."} Referência ${clientOrderId}; reconcilie antes de qualquer nova tentativa.`);
    } finally { setBusy(false); }
  }

  async function decideWhatsAppApproval(approve: boolean) {
    if (!approvalToken || !whatsAppApproval || (approve && !status?.ready)) return;
    setApprovalBusy(true); setError(""); setMessage("");
    try {
      const result = await requestJson<{ order?: LiveOrder; status?: string }>(`/api/broker/binance/spot/live/approvals/${encodeURIComponent(approvalToken)}/${approve ? "approve" : "reject"}`, { method: "POST" });
      if (approve && result.order) {
        const order = result.order;
        if (["unknown", "submitting", "not_found"].includes(order.status)) setActiveClientOrderId(order.client_order_id);
        setMessage(`Aprovação recebida. Ordem ${order.symbol} · ${order.status}; ID ${order.payload.exchange_order?.orderId ?? order.client_order_id}.`);
      } else {
        setMessage("Proposta recusada. Nenhuma ordem foi enviada à Binance.");
      }
      setWhatsAppApproval(null); setApprovalToken("");
      window.history.replaceState({}, document.title, window.location.pathname);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível processar a aprovação da proposta.");
    } finally { setApprovalBusy(false); }
  }

  const nonzeroBalances = balances.filter((balance) => Number(balance.free) || Number(balance.locked));
  const estimatedValue = referencePrice === null || !quantity || !Number.isFinite(Number(quantity)) ? null : referencePrice * Number(quantity);

  return <section className="binance-live-panel" aria-labelledby="binance-live-title">
    <div className="cockpit-section-heading"><div><span className="eyebrow">execução manual</span><h3 id="binance-live-title">Binance Spot · produção</h3></div><button type="button" className="secondary-button" onClick={() => void refresh()} disabled={busy}>Atualizar</button></div>
      <div className="binance-live-warning"><strong>Dinheiro real · execução somente após sua autorização</strong><span>Preparar mantém os dados da ordem nesta tela, sem enviar à Binance. A corretora só recebe a ordem após você revisar os dados, digitar a confirmação e clicar em “Autorizar e executar”. O monitor automático não envia ordens.</span></div>
    <div className="binance-testnet-status" role="status">{!status ? "Consultando configuração…" : !status.authorized_for_current_user ? "Seu usuário não está na lista permitida para produção" : status.ready ? `Produção liberada · limite ${status.max_order_notional_in_quote_currency} na moeda de cotação · slippage máximo ${status.max_slippage_bps} bps` : status.enabled && status.configured && status.max_slippage_bps === null ? "Preparação disponível; execução bloqueada. Configure BINANCE_SPOT_LIVE_MAX_SLIPPAGE_BPS com valor entre 1 e 1000." : "Produção bloqueada no backend · confira as duas flags, o limite por ordem e os demais itens de configuração."}</div>
    {approvalDelivery && <p className={`field-help${approvalDelivery.delivery_status === "failed" ? " negative-value" : ""}`} role="status">Último aviso de aprovação {approvalDelivery.symbol}: {approvalDelivery.delivery_status === "sent" ? "o gateway WhatsApp aceitou a mensagem" : approvalDelivery.delivery_status === "failed" ? `falha no envio pelo gateway — ${approvalDelivery.error ?? "sem detalhe"}` : approvalDelivery.delivery_status === "queued" ? "envio pendente" : "o resultado do envio ainda não foi registrado"} · proposta {approvalDelivery.approval_status}.</p>}
    {status?.authorized_for_current_user && <>
      {whatsAppApproval && <section className="binance-live-prepared" aria-label="Proposta de ordem recebida pelo WhatsApp"><h4>Oportunidade enviada pelo WhatsApp</h4><dl><div><dt>Par</dt><dd>{whatsAppApproval.symbol}</dd></div><div><dt>Operação</dt><dd>{whatsAppApproval.side === "BUY" ? "Compra" : "Venda"}</dd></div><div><dt>Quantidade</dt><dd>{whatsAppApproval.quantity} {whatsAppApproval.base_asset}</dd></div><div><dt>Preço de referência</dt><dd>{formatValue(whatsAppApproval.reference_price)} {whatsAppApproval.quote_asset}</dd></div><div><dt>Preço limite estimado</dt><dd>{formatValue(whatsAppApproval.limit_price)} {whatsAppApproval.quote_asset}</dd></div><div><dt>Notional estimado</dt><dd>{formatValue(whatsAppApproval.notional)} {whatsAppApproval.quote_asset}</dd></div><div><dt>Perda estimada até o stop</dt><dd>{formatValue(whatsAppApproval.estimated_max_loss)} {whatsAppApproval.quote_asset}</dd></div><div><dt>Score do estudo</dt><dd>{whatsAppApproval.opportunity?.score ?? "n/d"}</dd></div><div><dt>Alvo / stop estudados</dt><dd>{formatValue(whatsAppApproval.opportunity?.target_price)} / {formatValue(whatsAppApproval.opportunity?.stop_price)}</dd></div></dl><p>Proposta expira em {new Date(whatsAppApproval.expires_at).toLocaleString("pt-BR")}. Nenhuma ordem foi enviada até agora. A execução é LIMIT IOC, pode preencher parcialmente ou expirar. O stop é apenas um nível de estudo, não será enviado à Binance.</p>{!status.ready && <p className="negative-value">Produção bloqueada no backend; esta proposta não pode ser executada enquanto a configuração estiver incompleta.</p>}<div className="binance-live-prepared-actions"><button type="button" className="primary-small-button" disabled={!status.ready || approvalBusy || busy || !!activeClientOrderId} onClick={() => void decideWhatsAppApproval(true)}>{approvalBusy ? "Processando…" : "Confirmar e executar ordem real"}</button><button type="button" className="secondary-button" disabled={approvalBusy || busy} onClick={() => void decideWhatsAppApproval(false)}>Recusar proposta</button></div></section>}
      {status.ready && <details className="binance-live-balances"><summary>Ver saldos da conta ({nonzeroBalances.length} ativos)</summary><div className="binance-testnet-balance-list">{nonzeroBalances.map((balance) => <div key={balance.asset}><strong>{balance.asset}</strong><span>{formatValue(balance.free)} disponível</span><span>{formatValue(balance.locked)} em ordens</span></div>)}</div></details>}
      <div className="binance-live-estimate" aria-live="polite"><span>Preço de referência<strong>{referencePrice === null ? "consultando…" : formatValue(referencePrice)}</strong></span><span>Notional de referência<strong>{estimatedValue === null ? "n/d" : formatValue(estimatedValue)} (moeda de cotação)</strong></span><small>Preço limite definido pelo teto de slippage; a ordem IOC só executa imediatamente nesse limite ou melhor. O notional usa o preço limite enviado; vendas podem executar a preço melhor e o preenchimento pode ser parcial.</small></div>
      <form className="binance-testnet-form" onSubmit={prepareOrder}>
        <label>Par Spot<input value={symbol} disabled={!!preparedOrder} onChange={(event) => { setReferencePrice(null); setSymbol(event.target.value.toUpperCase()); }} pattern="[A-Za-z0-9]{5,30}" required /></label>
        <label>Operação<select value={side} disabled={!!preparedOrder} onChange={(event) => setSide(event.target.value as "BUY" | "SELL")}><option value="BUY">Compra</option><option value="SELL">Venda</option></select></label>
        <label>Quantidade<input type="number" min="0.00000001" step="any" value={quantity} disabled={!!preparedOrder} onChange={(event) => setQuantity(event.target.value)} required /></label>
        <button type="submit" className="primary-small-button" disabled={busy || !!activeClientOrderId || !!preparedOrder || referencePrice === null || !quantity || !Number.isFinite(Number(quantity))}>{preparedOrder ? "Ordem preparada" : "Preparar ordem"}</button>
      </form>
      {preparedOrder && <section className="binance-live-prepared" aria-label="Revisão e autorização da ordem"><h4>Revise antes de confirmar</h4><dl><div><dt>Par</dt><dd>{preparedOrder.symbol}</dd></div><div><dt>Operação</dt><dd>{preparedOrder.side === "BUY" ? "Compra" : "Venda"}</dd></div><div><dt>Quantidade</dt><dd>{preparedOrder.quantity}</dd></div><div><dt>Preço de referência ao preparar</dt><dd>{formatValue(preparedOrder.referencePrice)}</dd></div><div><dt>Notional estimado</dt><dd>{formatValue(preparedOrder.referencePrice * Number(preparedOrder.quantity))} (moeda de cotação)</dd></div><div><dt>Tipo de ordem</dt><dd>LIMIT IOC · slippage máximo {status.max_slippage_bps ?? "a configurar"} bps</dd></div></dl><p>A cotação pode mudar. Ao confirmar, o backend recalcula o preço limite e valida saldo e regras atuais do par. A execução pode ser parcial ou expirar.</p>{!status.ready && <p className="negative-value">A ordem está apenas preparada. Execução bloqueada até corrigir a configuração do backend.</p>}<div className="binance-live-prepared-actions"><button type="button" className="primary-small-button" onClick={() => void approveAndExecuteOrder()} disabled={!status.ready || busy || !!activeClientOrderId}>{busy ? "Enviando à Binance…" : "Confirmar e executar ordem real"}</button><button type="button" className="secondary-button" onClick={() => { setPreparedOrder(null); setMessage("Preparação cancelada. Nenhuma ordem foi enviada."); }} disabled={busy || !!activeClientOrderId}>Cancelar preparação</button></div></section>}
      {activeClientOrderId && <button type="button" className="secondary-button" onClick={() => void reconcileOrder(activeClientOrderId)} disabled={busy}>Reconciliar tentativa {activeClientOrderId}</button>}
      {status.ready && <>
      <section className="binance-live-positions" aria-label="Posições reais acompanhadas pelo app"><h4>Posições abertas · ordens deste app</h4><small>Atualização automática a cada 15 segundos.</small>{positions.length ? <div className="binance-live-position-list">{positions.map((position) => <article key={position.symbol}><strong>{position.symbol}</strong><span>Quantidade <b>{formatValue(position.quantity)}</b></span><span>Preço médio <b>{formatValue(position.average_entry_price)} {position.quote_asset}</b></span><span>Preço atual <b>{formatValue(position.current_price)} {position.quote_asset}</b></span><span>Não realizado <b className={Number(position.unrealized_pnl) >= 0 ? "positive-value" : "negative-value"}>{formatValue(position.unrealized_pnl)} {position.quote_asset}</b></span><span>Realizado <b className={Number(position.realized_pnl) >= 0 ? "positive-value" : "negative-value"}>{formatValue(position.realized_pnl)} {position.quote_asset}</b></span>{!position.cost_basis_complete && <small>O preço médio está incompleto; houve venda acima do saldo de compras registradas pelo app.</small>}{position.third_asset_fees_excluded_from_pnl && <small>Taxas cobradas em ativos diferentes de {position.base_asset}/{position.quote_asset} são listadas no histórico e ficam fora deste P/L.</small>}</article>)}</div> : <p>Nenhuma posição acompanhada a partir das ordens deste app.</p>}</section>
      <section className="binance-live-orders" aria-label="Histórico de ordens reais"><h4>Ordens enviadas pelo app</h4>{orders.length ? <div className="binance-live-order-list">{orders.slice(0, 20).map((order) => <article key={order.client_order_id}><div><strong>{order.symbol} · {order.side === "BUY" ? "Compra" : "Venda"}</strong><span>{order.status} · {new Date(order.created_at).toLocaleString("pt-BR")}</span></div><span>Qtd. {order.payload.requested_quantity ?? "n/d"} · ID {order.payload.exchange_order?.orderId ?? order.client_order_id}</span>{["unknown", "submitting", "not_found"].includes(order.status) && <button type="button" className="secondary-button" disabled={busy} onClick={() => void reconcileOrder(order.client_order_id)}>Reconciliar</button>}{order.payload.error && <small>{order.payload.error}</small>}</article>)}</div> : <p>O histórico aparecerá após a primeira ordem.</p>}</section>
      <p className="field-help">O acompanhamento considera apenas execuções enviadas pelo app. Operações feitas diretamente na Binance não entram no preço médio nem no P/L daqui.</p>
      </>}
    </>}
    {error && <p className="field-help negative-value" role="alert">{error}</p>}{message && <p className="field-help" role="status">{message}</p>}
  </section>;
}

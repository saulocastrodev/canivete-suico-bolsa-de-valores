import { useCallback, useEffect, useState, type FormEvent } from "react";

type TestnetStatus = {
  provider: string;
  enabled: boolean;
  configured: boolean;
  environment: string;
  production_orders_enabled: false;
  withdrawals_enabled: false;
  max_order_notional_in_quote_currency: number;
};

type BinanceAccount = { balances?: Array<{ asset: string; free: string; locked: string }> };

const quoteAssets = ["FDUSD", "USDT", "USDC", "TUSD", "BUSD", "USDP", "BTC", "ETH", "BNB", "BRL", "EUR", "TRY", "GBP", "AUD", "JPY", "DAI"];

function assetsForPair(symbol: string): string[] {
  const normalized = symbol.trim().toUpperCase();
  const quote = quoteAssets.find((asset) => normalized.endsWith(asset));
  if (!quote || normalized.length <= quote.length) return [];
  return [normalized.slice(0, -quote.length), quote];
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = await response.json().catch(() => ({})) as { detail?: unknown } & T;
  if (!response.ok) {
    const detail = typeof body.detail === "string" ? body.detail : `Falha na Binance Testnet (HTTP ${response.status}).`;
    throw new Error(detail);
  }
  return body;
}

export function BinanceTestnetPanel() {
  const [status, setStatus] = useState<TestnetStatus | null>(null);
  const [account, setAccount] = useState<BinanceAccount | null>(null);
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [quantity, setQuantity] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [orderId, setOrderId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const nonzeroBalances = (account?.balances ?? [])
    .filter((balance) => Number(balance.free) || Number(balance.locked))
    .sort((left, right) => left.asset.localeCompare(right.asset));
  const pairAssets = assetsForPair(symbol);
  const pairBalances = pairAssets
    .map((asset) => nonzeroBalances.find((balance) => balance.asset === asset) ?? { asset, free: "0", locked: "0" });

  const refresh = useCallback(async () => {
    setError("");
    try {
      const nextStatus = await api<TestnetStatus>("/api/broker/binance/testnet/status");
      setStatus(nextStatus);
      if (nextStatus.enabled && nextStatus.configured) {
        setAccount(await api<{ account: BinanceAccount }>("/api/broker/binance/testnet/account").then((data) => data.account));
      } else setAccount(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível consultar a Binance Testnet.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await api<{ order: { orderId?: number; status?: string } }>("/api/broker/binance/testnet/orders", {
        method: "POST", body: JSON.stringify({ symbol: symbol.trim().toUpperCase(), side, quantity: Number(quantity.replace(",", ".")), confirmation }),
      });
      if (result.order.orderId) setOrderId(String(result.order.orderId));
      setMessage(`Ordem de teste enviada. ID ${result.order.orderId ?? "indisponível"} · ${result.order.status ?? "status não informado"}.`);
      setConfirmation("");
      await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível enviar a ordem."); }
    finally { setBusy(false); }
  }

  async function cancelOrder(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await api<{ order: { status?: string } }>("/api/broker/binance/testnet/orders", {
        method: "DELETE", body: JSON.stringify({ symbol: symbol.trim().toUpperCase(), order_id: Number(orderId) }),
      });
      setMessage(`Solicitação de cancelamento enviada · ${result.order.status ?? "status não informado"}.`);
      await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível cancelar a ordem."); }
    finally { setBusy(false); }
  }

  return <section className="binance-testnet-panel" aria-labelledby="binance-testnet-title">
    <div className="cockpit-section-heading"><div><span className="eyebrow">ordens manuais de teste</span><h3 id="binance-testnet-title">Binance Spot Testnet</h3></div><button type="button" className="secondary-button" onClick={() => void refresh()} disabled={busy}>Atualizar</button></div>
    <p className="field-help">Ambiente virtual da Binance. Este painel não envia ordens reais e não altera as posições simuladas do monitor.</p>
    <div className="binance-testnet-status" role="status"><span className={`status-dot ${status?.enabled && status.configured ? "online" : ""}`} />{!status ? "Consultando configuração…" : !status.enabled ? "Desativada no backend" : !status.configured ? "Chaves da Testnet não configuradas" : `Conectada à Testnet · limite ${status.max_order_notional_in_quote_currency} na moeda de cotação`}</div>
    {status?.enabled && status.configured && <>
      <section className="binance-testnet-balances" aria-label="Saldo da conta Testnet">
        <div className="binance-testnet-balance-heading"><strong>Saldo do par {pairAssets.length ? `${pairAssets[0]} / ${pairAssets[1]}` : symbol.toUpperCase()}</strong><span>{nonzeroBalances.length} ativos com saldo</span></div>
        {pairAssets.length ? <div className="binance-testnet-pair-balances">{pairBalances.map((balance) => <div className="binance-testnet-balance-card" key={balance.asset}><strong>{balance.asset}</strong><span>Disponível <b>{Number(balance.free).toLocaleString("pt-BR", { maximumFractionDigits: 8 })}</b></span><span>Em ordens <b>{Number(balance.locked).toLocaleString("pt-BR", { maximumFractionDigits: 8 })}</b></span></div>)}</div> : <p>Não consegui separar as moedas desse par. Confira o símbolo informado.</p>}
        <details className="binance-testnet-all-balances"><summary>Ver todos os saldos ({nonzeroBalances.length})</summary><div className="binance-testnet-balance-list">{nonzeroBalances.map((balance) => <div key={balance.asset}><strong>{balance.asset}</strong><span>{Number(balance.free).toLocaleString("pt-BR", { maximumFractionDigits: 8 })} disponível</span><span>{Number(balance.locked).toLocaleString("pt-BR", { maximumFractionDigits: 8 })} em ordens</span></div>)}</div></details>
      </section>
      <form className="binance-testnet-form" onSubmit={submitOrder}>
        <label>Par Spot<input value={symbol} onChange={(event) => setSymbol(event.target.value.toUpperCase())} pattern="[A-Za-z0-9]{5,30}" required /></label>
        <label>Lado<select value={side} onChange={(event) => setSide(event.target.value as "BUY" | "SELL")}><option value="BUY">Compra</option><option value="SELL">Venda</option></select></label>
        <label>Quantidade<input type="number" min="0.00000001" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></label>
        <label>Confirmação<input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="CONFIRMAR TESTNET" required /></label>
        <button type="submit" className="primary-small-button" disabled={busy || confirmation !== "CONFIRMAR TESTNET"}>{busy ? "Processando…" : "Enviar ordem de teste"}</button>
      </form>
      <form className="binance-testnet-cancel" onSubmit={cancelOrder}><label>ID da ordem em aberto<input type="number" min="1" step="1" value={orderId} onChange={(event) => setOrderId(event.target.value)} required /></label><button type="submit" className="secondary-button" disabled={busy}>Cancelar ordem</button></form>
    </>}
    {error && <p className="field-help negative-value" role="alert">{error}</p>}{message && <p className="field-help" role="status">{message}</p>}
  </section>;
}

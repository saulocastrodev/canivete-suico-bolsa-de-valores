import { useEffect, useState } from "react";
import { normalizeClearOrderPreview, type ClearOrderPreviewView } from "./clearOrderPreviewModel";

type Props = {
  ticker: string;
  side: "buy" | "sell";
  quantity: number;
  price: number;
};

export function ClearOrderPreview({ ticker, side, quantity, price }: Props) {
  const [preview, setPreview] = useState<ClearOrderPreviewView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ticker || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price <= 0) {
      setPreview(null);
      setError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch("/api/broker/clear/order-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker, side, quantity, price }),
      signal: controller.signal,
    }).then(async (response) => {
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as unknown : null;
      if (!response.ok) throw new Error(data && typeof data === "object" && "detail" in data ? String(data.detail) : "Não foi possível preparar a prévia.");
      const normalized = normalizeClearOrderPreview(data);
      if (!normalized) throw new Error("Resposta de prévia incompatível com o modo seguro.");
      setPreview(normalized);
    }).catch((requestError) => {
      if (requestError instanceof DOMException && requestError.name === "AbortError") return;
      setPreview(null);
      setError(requestError instanceof Error ? requestError.message : "Não foi possível preparar a prévia.");
    }).finally(() => setLoading(false));
    return () => controller.abort();
  }, [price, quantity, side, ticker]);

  return <section className="clear-order-preview" aria-label="Prévia segura da intenção de ordem">
    <div><span className="eyebrow">ponte de corretora</span><strong>Prévia segura</strong></div>
    {loading && <span className="field-help">Validando intenção…</span>}
    {error && <span className="field-help">{error}</span>}
    {preview && <div className="clear-order-preview-grid">
      <span>Modo<strong>{preview.modeLabel}</strong></span>
      <span>Valor nocional<strong>R$ {preview.estimated_notional.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span>
      <span>Status<strong>{preview.blockedLabel}</strong></span>
      <small>{preview.nextActionLabel}. {preview.block_reason}.</small>
    </div>}
  </section>;
}

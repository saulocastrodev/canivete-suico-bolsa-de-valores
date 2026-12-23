import { useEffect, useState } from "react";

type Delivery = { channel: "email" | "whatsapp"; horizon: string; status: string; created_at: string; last_error?: string | null };

export function AccountNotificationHistory() {
  const [items, setItems] = useState<Delivery[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/alerts/deliveries", { credentials: "include" });
      if (!response.ok) throw new Error("não foi possível consultar as entregas");
      const payload = await response.json() as { items?: Delivery[] };
      setItems((payload.items ?? []).slice(0, 8));
      setMessage("");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "histórico de entregas indisponível");
    }
  }

  useEffect(() => { void load(); }, []);

  return <section className="profile-panel account-notification-history" aria-label="Histórico de alertas"><div className="profile-heading"><div><span className="eyebrow">transparência dos avisos</span><h2>Entregas recentes</h2><p className="universe-intro">Confira se os alertas educativos foram enviados ou se precisam de atenção.</p></div><button type="button" className="secondary-button" onClick={() => void load()}>Atualizar</button></div>{items.length === 0 && !message && <p className="field-help">Nenhuma entrega registrada ainda.</p>}{message && <p className="field-help" role="status">{message}</p>}{items.length > 0 && <div className="delivery-list">{items.map((item, index) => <div className="delivery-row" key={`${item.channel}-${item.created_at}-${index}`}><strong>{item.channel === "email" ? "E-mail" : "WhatsApp"}</strong><span>{item.horizon === "teste" ? "Teste" : item.horizon}</span><span className={`delivery-status delivery-${item.status}`}>{item.status}</span><time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString("pt-BR")}</time>{item.last_error && <small>{item.last_error}</small>}</div>)}</div>}</section>;
}

import { useCallback, useEffect, useState } from "react";

type SessionPayload = {
  configured?: boolean;
  session?: string | null;
  status?: string;
  connected?: boolean;
  phoneNumber?: string;
  instance?: { status?: string; connected?: boolean; phoneNumber?: string; hasQrCode?: boolean };
  detail?: unknown;
};

function sessionState(payload: SessionPayload) {
  return payload.instance?.status ?? payload.status ?? (payload.instance?.connected || payload.connected ? "connected" : "not_connected");
}

export function WhatsAppConnectionSettings() {
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadSession = useCallback(async () => {
    try {
      const response = await fetch("/api/alerts/whatsapp/session", { credentials: "include" });
      const body = await response.json() as SessionPayload;
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Não foi possível consultar a sessão.");
      setSession(body);
      if (sessionState(body) === "connected") {
        setQrCode("");
      } else if (body.instance?.hasQrCode) {
        const qrResponse = await fetch("/api/alerts/whatsapp/session/qrcode", { credentials: "include" });
        const qrBody = await qrResponse.json() as SessionPayload & { qrcode?: string };
        if (qrResponse.ok && qrBody.qrcode) setQrCode(qrBody.qrcode);
      }
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Não foi possível consultar a sessão do WhatsApp.");
    }
  }, []);

  useEffect(() => {
    void loadSession();
    const timer = window.setInterval(() => void loadSession(), 5000);
    return () => window.clearInterval(timer);
  }, [loadSession]);

  async function loadQrCode() {
    let latestStatus = "aguardando geração";
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await fetch("/api/alerts/whatsapp/session/qrcode", { credentials: "include" });
      const body = await response.json() as SessionPayload & { qrcode?: string };
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Não foi possível carregar o QR Code.");
      if (body.qrcode) {
        setQrCode(body.qrcode);
        return;
      }
      latestStatus = body.status ?? "aguardando geração";
      if (attempt < 9) await new Promise((resolve) => window.setTimeout(resolve, 1000));
    }
    throw new Error(`A sessão está ${latestStatus}, mas ainda não forneceu o QR Code. Tente carregar novamente em alguns segundos.`);
  }

  async function loadCurrentQrCode() {
    setBusy(true);
    setMessage("");
    try {
      await loadQrCode();
      setMessage("QR Code pronto. No celular do novo número, abra WhatsApp → Aparelhos conectados → Conectar aparelho e escaneie o código.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Não foi possível carregar o QR Code.");
    } finally {
      setBusy(false);
    }
  }

  async function replaceSession() {
    if (session?.session && !window.confirm("A sessão Baileys atual será desconectada. Depois, escaneie o QR Code com o WhatsApp do novo número. Continuar?")) return;
    setBusy(true);
    setMessage("");
    setQrCode("");
    try {
      const response = await fetch("/api/alerts/whatsapp/session/replace", { method: "POST", credentials: "include" });
      const body = await response.json() as SessionPayload;
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Não foi possível iniciar o pareamento.");
      setSession(body);
      await loadQrCode();
      setMessage("QR Code pronto. No celular do novo número, abra WhatsApp → Aparelhos conectados → Conectar aparelho e escaneie o código.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Não foi possível iniciar o pareamento do WhatsApp.");
      void loadSession();
    } finally {
      setBusy(false);
    }
  }

  async function disconnectSession() {
    if (!window.confirm("Desconectar o WhatsApp pareado? Os alertas deixarão de ser enviados por essa sessão.")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/alerts/whatsapp/session/disconnect", { method: "POST", credentials: "include" });
      const body = await response.json() as SessionPayload;
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Não foi possível desconectar o WhatsApp.");
      setQrCode("");
      setMessage("Sessão desconectada.");
      await loadSession();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Não foi possível desconectar o WhatsApp.");
    } finally {
      setBusy(false);
    }
  }

  const state = session ? sessionState(session) : "loading";
  const connectedNumber = session?.instance?.phoneNumber ?? session?.phoneNumber;
  const connected = state === "connected";
  const hasSession = Boolean(session?.session);
  const connectAction = connected || !hasSession ? replaceSession : loadCurrentQrCode;

  return <section className="profile-panel whatsapp-connection-settings" aria-label="WhatsApp conectado">
    <div className="profile-heading"><div><span className="eyebrow">integração de mensagens</span><h2>WhatsApp conectado</h2><p className="universe-intro">Gerencie a conta pareada ao Baileys, usada para enviar os avisos.</p></div><span className={`delivery-status ${connected ? "delivery-sent" : "delivery-failed"}`}>{state === "loading" ? "consultando" : connected ? "conectado" : state === "unavailable" ? "indisponível" : "desconectado"}</span></div>
    {connected && connectedNumber && <p className="whatsapp-connected-number">Número pareado: <strong>{connectedNumber}</strong></p>}
    <p className="field-help">O número pareado envia as mensagens. O destinatário dos alertas é configurado separadamente nas preferências de notificação.</p>
    <div className="whatsapp-connection-actions">
      <button type="button" className="primary-small-button" disabled={busy || !session?.configured} onClick={() => void connectAction()}>{busy ? "Aguarde…" : connected ? "Trocar número conectado" : hasSession ? "Carregar QR Code" : "Conectar WhatsApp"}</button>
      {session?.session && <button type="button" className="secondary-button" disabled={busy || !connected} onClick={() => void disconnectSession()}>Desconectar</button>}
    </div>
    {!session?.configured && <p className="field-help" role="status">O gateway Baileys não está configurado no servidor.</p>}
    {qrCode && <div className="whatsapp-pairing-qr"><img src={qrCode} alt="QR Code para parear o novo número do WhatsApp" /><span>O QR Code expira. Se isso acontecer, use “Trocar número conectado” para gerar outro.</span></div>}
    {message && <p className="field-help" role="status" aria-live="polite">{message}</p>}
  </section>;
}

import { useEffect, useState } from "react";

type Preferences = {
  risk_warning_pct: number;
  risk_critical_pct: number;
  close_warning_minutes: number;
  close_urgent_minutes: number;
  email_enabled: boolean;
  whatsapp_enabled: boolean;
  whatsapp_phone: string;
};
type Channels = { email_configured: boolean; whatsapp_configured: boolean; whatsapp_missing: string[] };

export function PaperMonitorPreferences() {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [channels, setChannels] = useState<Channels | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [testMessage, setTestMessage] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/paper/monitor-preferences", { credentials: "include" }).then(async (response) => {
      if (!response.ok) throw new Error("não foi possível carregar as preferências");
      const payload = await response.json() as { preferences: Preferences; channels?: Channels };
      if (active) { setPreferences(payload.preferences); setChannels(payload.channels ?? null); }
    }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "preferências indisponíveis"); });
    return () => { active = false; };
  }, []);

  async function savePreferences() {
    if (!preferences) return;
    setMessage("");
    try {
      const response = await fetch("/api/paper/monitor-preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(preferences) });
      const body = await response.json() as { preferences?: Preferences; detail?: unknown };
      if (!response.ok || !body.preferences) { setMessage(typeof body.detail === "string" ? body.detail : "não foi possível salvar as preferências"); return; }
      setPreferences(body.preferences);
      setMessage("Preferências do monitor salvas.");
    } catch {
      setMessage("Não foi possível salvar agora. Tente novamente.");
    }
  }

  async function testChannel(channel: "email" | "whatsapp") {
    setTestMessage("");
    try {
      const response = await fetch("/api/alerts/test", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ channel }) });
      const body = await response.json() as { message?: string; detail?: unknown };
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "não foi possível enfileirar o teste");
      setTestMessage(body.message ?? `Teste de ${channel === "email" ? "e-mail" : "WhatsApp"} enfileirado.`);
    } catch (reason) {
      setTestMessage(reason instanceof Error ? reason.message : "não foi possível testar o canal");
    }
  }

  return <section className="paper-monitor-preferences profile-monitor-preferences" aria-label="Preferências do monitor paper">
    <div className="cockpit-section-heading"><div><span className="eyebrow">proteção da conta simulada</span><h3>Alertas e proteção do paper trade</h3></div><span>Somente avisos</span></div>
    <p className="field-help">Os alertas apenas avisam e explicam o cenário. Nenhuma ordem real é enviada.</p>
    <div className="monitor-rule-summary" aria-label="Regras dos alertas"><span><strong>50%</strong> aviso de risco por e-mail/WhatsApp</span><span><strong>70%</strong> alerta crítico e estudo de zeragem</span><span><strong>30 min</strong> aviso de fechamento</span><span><strong>15 min</strong> aviso urgente</span></div>
    {error && <p className="field-help" role="alert">{error}</p>}
    {preferences && <>
      <div className="profile-form">
        <label>Aviso de risco %<input type="number" min="1" max="99" value={preferences.risk_warning_pct} onChange={(event) => setPreferences({ ...preferences, risk_warning_pct: Number(event.target.value) })} /></label>
        <label>Alerta crítico %<input type="number" min="1" max="100" value={preferences.risk_critical_pct} onChange={(event) => setPreferences({ ...preferences, risk_critical_pct: Number(event.target.value) })} /></label>
        <label>Aviso fechamento (min.)<input type="number" min="1" max="240" value={preferences.close_warning_minutes} onChange={(event) => setPreferences({ ...preferences, close_warning_minutes: Number(event.target.value) })} /></label>
        <label>Aviso urgente (min.)<input type="number" min="1" max="239" value={preferences.close_urgent_minutes} onChange={(event) => setPreferences({ ...preferences, close_urgent_minutes: Number(event.target.value) })} /></label>
      </div>
      <div className="profile-form">
        <div className="check-row"><label><input type="checkbox" checked={preferences.email_enabled} disabled={Boolean(channels && !channels.email_configured && !preferences.email_enabled)} onChange={(event) => setPreferences({ ...preferences, email_enabled: event.target.checked })} /><span>E-mail {channels?.email_configured ? "· configurado" : "· indisponível"}</span></label>{preferences.email_enabled && channels?.email_configured && <button type="button" className="text-button" onClick={() => void testChannel("email")}>Testar e-mail</button>}</div>
        <div className="check-row"><label><input type="checkbox" checked={preferences.whatsapp_enabled} disabled={Boolean(channels && !channels.whatsapp_configured && !preferences.whatsapp_enabled)} onChange={(event) => setPreferences({ ...preferences, whatsapp_enabled: event.target.checked })} /><span>WhatsApp {channels?.whatsapp_configured ? "· configurado" : "· indisponível"}</span></label>{preferences.whatsapp_enabled && channels?.whatsapp_configured && <button type="button" className="text-button" onClick={() => void testChannel("whatsapp")}>Testar WhatsApp</button>}</div>
        {preferences.whatsapp_enabled && <label>WhatsApp com DDI<input value={preferences.whatsapp_phone} onChange={(event) => setPreferences({ ...preferences, whatsapp_phone: event.target.value })} placeholder="5511999999999" /></label>}
      </div>
      {channels && !channels.email_configured && <p className="field-help">E-mail indisponível no servidor neste momento.</p>}
      {channels && !channels.whatsapp_configured && channels.whatsapp_missing.length > 0 && <p className="field-help">WhatsApp requer: {channels.whatsapp_missing.join(", ")}.</p>}
      <button type="button" className="secondary-button" onClick={() => void savePreferences()}>Salvar preferências</button>{message && <small role="status" aria-live="polite">{message}</small>}{testMessage && <small role="status" aria-live="polite">{testMessage}</small>}
    </>}
  </section>;
}

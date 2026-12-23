import { useEffect, useMemo, useState } from "react";

type PredictiveEntry = {
  rank: number;
  ticker: string;
  horizon: string;
  model: string;
  predictive_score: number;
  confidence_pct: number;
  expected_return_pct: number;
  hit_rate_pct: number;
  max_drawdown_pct: number;
  directional_probability_pct: number | null;
  probability_interval_pct: [number, number] | null;
  observations: number;
  signal: string;
  abstain: boolean;
  evidence: string[];
  risks: string[];
};

type PredictivePayload = {
  horizon: string;
  label: string;
  entries: PredictiveEntry[];
  note: string;
  thresholds: { min_observations: number; min_confidence_pct: number };
  calibration_buckets?: Array<{ lower_pct: number; upper_pct: number; observations: number; predicted_pct: number; observed_hit_rate_pct: number; gap_pct_points: number }>;
  calibration_quality?: { status: string; interpretable: boolean; observations: number; largest_gap_points: number; reason: string };
  quarantine?: { active: boolean; reason: string };
};

type ValidationStatus = { status: string; should_retrain: boolean; reasons: string[]; thresholds?: { score_drop: number; confidence_drop: number; probability_drop: number }; persistence?: { persistent: boolean; consecutive_cycles: number; required_cycles: number; status: string }; recovery?: { recovered: boolean; status: string } };
type ValidationHistory = { latest: { id: number; created_at: string; model_version: string } | null; history_count: number; history?: Array<{ id: number; created_at: string; status: string; quarantine?: { active?: boolean }; persistence?: { reintegration_eligible?: boolean }; approval_at?: string | null }>; comparison: ValidationStatus; persistence?: { persistent: boolean; quarantined: boolean; reintegration_eligible?: boolean; consecutive_cycles: number; stable_cycles?: number; required_cycles: number; status: string }; recovery?: { recovered: boolean; status: string }; approval?: { approved_at: string | null; required: boolean } };
type ValidationThresholds = { score_drop: number; confidence_drop: number; probability_drop: number };
type DeliveryItem = { channel: "email" | "whatsapp"; horizon: string; status: string; created_at: string; snapshot_id: number | null; test_id?: number; last_error?: string | null };
type AlertHealth = { smtp: { configured: boolean; host?: string; port?: number; security?: string }; whatsapp: { provider: string; configured: boolean; missing?: string[] }; queue: { last_failure: { channel: string; horizon: string } | null }; real_orders_blocked: boolean };
type OperationalHealth = { current: { id: number; generated_at: string; overall_status: string; real_orders_blocked: boolean; components: Record<string, { status: string; detail?: string }>; metrics: { delivery_failures: number; pending_deliveries: number; news_sources: number; dataset_age_seconds: number | null; predictive_age_seconds: number | null; data_quality?: { assets: number; ready: number; blocked: number; blocked_tickers: string[]; last_updated_at: string | null }; broker_observation?: { provider: string; assets: number; total: number; successes: number; failures: number; success_rate_pct: number; average_latency_ms: number | null; last_status: string | null; last_ticker: string | null } } }; history: Array<{ id: number; created_at: string; payload: { overall_status: string } }>; observation?: { status: string; recommendation: string; sample_count: number; minimum_samples: number; ready_for_review: boolean; window_start: string | null; window_end: string | null; status_counts: Record<string, number>; degraded_rate_pct: number } };
type ShadowSummary = { observations: number; settled_observations: number; coverage_pct: number; accuracy_pct: number | null; net_return_pct: number; max_drawdown_pct: number; abstentions: number };
type ShadowObservation = { id: number; ticker: string; horizon: string; predicted_direction: string; entry_price: number; observed_price: number | null; outcome: string | null; return_pct: number | null };
type ShadowGate = { status: string; reasons: string[]; criteria: { min_observations: number; min_coverage_pct: number; min_accuracy_pct: number; max_drawdown_pct: number }; real_orders_blocked: boolean };

type Props = { tickers: string[] };

const horizons = [
  { id: "curto", label: "Curto prazo" },
  { id: "medio", label: "Médio prazo" },
  { id: "longo", label: "Longo prazo" },
];

const number = (value: number | null | undefined, suffix = "") => `${value !== null && value !== undefined && Number.isFinite(value) ? value.toFixed(1) : "n/d"}${suffix}`;

type StudyOrder = "compra" | "venda";

function studyOrderFor(entry: PredictiveEntry): StudyOrder | null {
  if (entry.abstain) return null;
  if (entry.signal.includes("favorável") && (entry.expected_return_pct ?? 0) > 0) return "compra";
  if (entry.signal.includes("atenção") && (entry.expected_return_pct ?? 0) < 0) return "venda";
  return null;
}

export function PredictiveRankingPanel({ tickers }: Props) {
  const [horizon, setHorizon] = useState("curto");
  const [payload, setPayload] = useState<PredictivePayload | null>(null);
  const [horizonComparison, setHorizonComparison] = useState<Record<string, PredictivePayload> | null>(null);
  const [validation, setValidation] = useState<ValidationStatus | null>(null);
  const [validationHistory, setValidationHistory] = useState<ValidationHistory | null>(null);
  const [validationThresholds, setValidationThresholds] = useState<ValidationThresholds>({ score_drop: 15, confidence_drop: 15, probability_drop: 10 });
  const [browserAlertEnabled, setBrowserAlertEnabled] = useState(() => localStorage.getItem("predictive-ranking-browser-alerts") === "1");
  const [emailAlertEnabled, setEmailAlertEnabled] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [emailAlertMessage, setEmailAlertMessage] = useState("");
  const [whatsappAlertEnabled, setWhatsappAlertEnabled] = useState(false);
  const [whatsappConfigured, setWhatsappConfigured] = useState<boolean | null>(null);
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [whatsappQrCode, setWhatsappQrCode] = useState("");
  const [whatsappSessionStatus, setWhatsappSessionStatus] = useState("not_connected");
  const [deliveries, setDeliveries] = useState<DeliveryItem[]>([]);
  const [health, setHealth] = useState<AlertHealth | null>(null);
  const [operationalHealth, setOperationalHealth] = useState<OperationalHealth | null>(null);
  const [snapshotIds, setSnapshotIds] = useState<Record<string, number>>({});
  const [shadowEntryPrices, setShadowEntryPrices] = useState<Record<string, string>>({});
  const [shadowExitPrices, setShadowExitPrices] = useState<Record<number, string>>({});
  const [shadowObservations, setShadowObservations] = useState<ShadowObservation[]>([]);
  const [shadowGate, setShadowGate] = useState<ShadowGate | null>(null);
  const [shadowSummary, setShadowSummary] = useState<ShadowSummary | null>(null);
  const [shadowMessage, setShadowMessage] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [observationReviewMessage, setObservationReviewMessage] = useState("");
  const selectedTickers = useMemo(() => tickers.filter(Boolean).slice(0, 10), [tickers]);
  const topOrders = useMemo(() => {
    const entries = payload?.entries ?? [];
    return {
      compra: entries.filter((entry) => studyOrderFor(entry) === "compra").sort((a, b) => b.predictive_score - a.predictive_score).slice(0, 10),
      venda: entries.filter((entry) => studyOrderFor(entry) === "venda").sort((a, b) => a.predictive_score - b.predictive_score).slice(0, 10),
      waiting: entries.filter((entry) => !studyOrderFor(entry)).length,
    };
  }, [payload]);

  function notifyValidation(targetHorizon: string, currentValidation: ValidationStatus | undefined, snapshotId: number | undefined) {
    if (!browserAlertEnabled || !currentValidation?.should_retrain || !currentValidation.persistence?.persistent || !snapshotId || !("Notification" in window) || Notification.permission !== "granted") return;
    const notificationKey = `predictive-ranking-notified:${targetHorizon}:${snapshotId}`;
    if (localStorage.getItem(notificationKey) === "1") return;
    new Notification("Ações com clareza · reavaliar", { body: `${targetHorizon}: ${currentValidation.reasons.join(" · ")}` });
    localStorage.setItem(notificationKey, "1");
  }

  useEffect(() => {
    void loadValidationThresholds();
  }, []);

  useEffect(() => {
    void loadValidationHistory(horizon);
    void loadShadowReport();
  }, [horizon]);


  async function loadAlertHealth() {
    try {
      const response = await fetch("/api/alerts/health", { credentials: "include" });
      if (response.ok) setHealth(await response.json() as AlertHealth);
    } catch {
      setHealth(null);
    }
  }

  async function loadOperationalHealth() {
    try {
      const response = await fetch("/api/operational-health", { credentials: "include" });
      if (response.ok) setOperationalHealth(await response.json() as OperationalHealth);
    } catch {
      setOperationalHealth(null);
    }
  }

  async function reviewOperationalObservation() {
    setObservationReviewMessage("");
    try {
      const response = await fetch("/api/operational-health/review", { credentials: "include" });
      if (!response.ok) throw new Error("Não foi possível revisar a observação.");
      const data = await response.json() as { observation: NonNullable<OperationalHealth["observation"]>; readiness?: { ready: boolean; reasons: string[] } };
      setOperationalHealth((current) => current ? { ...current, observation: data.observation } : current);
      setObservationReviewMessage(data.readiness?.ready ? "Observação aprovada para a próxima fase; ordens reais continuam bloqueadas." : data.readiness?.reasons.join(" · ") ?? (data.observation.recommendation === "review_stability" ? "Observação pronta para revisão de estabilidade." : data.observation.recommendation === "investigate_degradation" ? "Há degradação para investigar antes da revisão." : "Ainda são necessárias mais leituras."));
    } catch (reviewError) {
      setObservationReviewMessage(reviewError instanceof Error ? reviewError.message : "Não foi possível revisar a observação.");
    }
  }

  async function loadValidationHistory(targetHorizon: string) {
    try {
      const response = await fetch(`/api/predictive/validation?horizon=${encodeURIComponent(targetHorizon)}`, { credentials: "include" });
      if (!response.ok) return;
      const data = await response.json() as { horizons?: Record<string, ValidationHistory> };
      setValidationHistory(data.horizons?.[targetHorizon] ?? null);
    } catch {
      setValidationHistory(null);
    }
  }

  async function loadValidationThresholds() {
    try {
      const response = await fetch("/api/predictive/thresholds", { credentials: "include" });
      if (!response.ok) return;
      const data = await response.json() as { thresholds?: ValidationThresholds };
      if (data.thresholds) setValidationThresholds(data.thresholds);
    } catch {
      // Os padrões seguros permanecem ativos quando a preferência não está disponível.
    }
  }

  async function saveValidationThresholds() {
    try {
      const response = await fetch("/api/predictive/thresholds", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(validationThresholds) });
      const data = await response.json() as { thresholds?: ValidationThresholds; detail?: unknown };
      if (!response.ok || !data.thresholds) throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível salvar os limiares.");
      setValidationThresholds(data.thresholds);
      setEmailAlertMessage("Limiar de degradação salvo para este usuário.");
      void loadValidationHistory(horizon);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível salvar os limiares.");
    }
  }

  async function approveReintegration() {
    try {
      const response = await fetch(`/api/predictive/reintegration/${encodeURIComponent(horizon)}`, { method: "POST", credentials: "include" });
      const data = await response.json() as { status?: string; detail?: unknown };
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível aprovar a reintegração.");
      setEmailAlertMessage(data.status ?? "Reintegração aprovada.");
      void loadValidationHistory(horizon);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível aprovar a reintegração.");
    }
  }

  async function exportPredictiveAudit(format: "json" | "csv") {
    try {
      const response = await fetch(`/api/predictive/audit?format=${format}&horizon=${encodeURIComponent(horizon)}`, { credentials: "include" });
      if (!response.ok) throw new Error("Não foi possível exportar a auditoria.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `auditoria-preditiva-${horizon}.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível exportar a auditoria.");
    }
  }

  async function loadWhatsAppSession() {
    try {
      const response = await fetch("/api/alerts/whatsapp/session", { credentials: "include" });
      if (!response.ok) return;
      const data = await response.json() as { status?: string };
      if (typeof data.status === "string") setWhatsappSessionStatus(data.status);
    } catch {
      // O próximo ciclo de atualização tenta novamente sem interromper a tela.
    }
  }

  async function toggleWhatsAppAlerts() {
    setEmailAlertMessage("");
    try {
      const response = await fetch("/api/alerts/whatsapp", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ enabled: !whatsappAlertEnabled, phone: whatsappPhone }) });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { enabled?: boolean; phone?: string; configured?: boolean; detail?: unknown } : {};
      if (!response.ok || typeof data.enabled !== "boolean") throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível atualizar os alertas do WhatsApp.");
      setWhatsappAlertEnabled(data.enabled);
      if (data.phone) setWhatsappPhone(data.phone);
      if (typeof data.configured === "boolean") setWhatsappConfigured(data.configured);
      setEmailAlertMessage(data.enabled ? "Alertas por WhatsApp ativados." : "Alertas por WhatsApp desativados.");
    } catch (requestError) {
      void loadAlertHealth();
      setEmailAlertMessage(requestError instanceof Error ? requestError.message : "Não foi possível atualizar os alertas do WhatsApp.");
    }
  }

  async function toggleEmailAlerts() {
    setEmailAlertMessage("");
    try {
      const response = await fetch("/api/alerts/email", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ enabled: !emailAlertEnabled }) });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { enabled?: boolean; configured?: boolean; detail?: unknown } : {};
      if (!response.ok || typeof data.enabled !== "boolean") throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível atualizar os alertas por e-mail.");
      setEmailAlertEnabled(data.enabled);
      if (typeof data.configured === "boolean") setEmailConfigured(data.configured);
      setEmailAlertMessage(data.enabled ? "Alertas por e-mail ativados." : "Alertas por e-mail desativados.");
    } catch (requestError) {
      setEmailAlertMessage(requestError instanceof Error ? requestError.message : "Não foi possível atualizar os alertas por e-mail.");
    }
  }

  async function loadWhatsAppQrCode() {
    setEmailAlertMessage("");
    try {
      const response = await fetch("/api/alerts/whatsapp/session/qrcode", { credentials: "include" });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { qrcode?: string; status?: string; detail?: unknown } : {};
      if (!response.ok || typeof data.qrcode !== "string" || !data.qrcode) throw new Error(typeof data.detail === "string" ? data.detail : "QR Code ainda não está disponível.");
      setWhatsappQrCode(data.qrcode);
      setEmailAlertMessage(`QR Code carregado. Status da sessão: ${data.status ?? "aguardando leitura"}.`);
    } catch (requestError) {
      setWhatsappQrCode("");
      setEmailAlertMessage(requestError instanceof Error ? requestError.message : "Não foi possível carregar o QR Code do WhatsApp.");
    }
  }

  async function connectWhatsAppSession() {
    setEmailAlertMessage("");
    try {
      const response = await fetch("/api/alerts/whatsapp/session", { method: "POST", credentials: "include" });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { status?: string; detail?: unknown } : {};
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível criar a sessão do WhatsApp.");
      setWhatsappSessionStatus(data.status ?? "connecting");
      await loadWhatsAppQrCode();
    } catch (requestError) {
      setEmailAlertMessage(requestError instanceof Error ? requestError.message : "Não foi possível conectar o WhatsApp.");
    }
  }

  async function disconnectWhatsAppSession() {
    setEmailAlertMessage("");
    try {
      const response = await fetch("/api/alerts/whatsapp/session/disconnect", { method: "POST", credentials: "include" });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { status?: string; detail?: unknown } : {};
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível desconectar o WhatsApp.");
      setWhatsappQrCode("");
      setWhatsappSessionStatus(data.status ?? "disconnected");
      setEmailAlertMessage("Sessão do WhatsApp desconectada.");
    } catch (requestError) {
      setEmailAlertMessage(requestError instanceof Error ? requestError.message : "Não foi possível desconectar o WhatsApp.");
    }
  }

  async function testAlert(channel: "email" | "whatsapp") {
    setEmailAlertMessage("");
    try {
      const response = await fetch("/api/alerts/test", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ channel }) });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { message?: string; detail?: unknown; test_delivery_id?: number } : {};
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível enfileirar o teste.");
      setEmailAlertMessage(data.message ?? "Teste enfileirado.");
      void watchTestDelivery(data.test_delivery_id, channel);
    } catch (requestError) {
      setEmailAlertMessage(requestError instanceof Error ? requestError.message : "Não foi possível testar o alerta.");
    }
  }

  async function watchTestDelivery(testDeliveryId: number | undefined, channel: "email" | "whatsapp") {
    if (!testDeliveryId) return;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      await loadDeliveries();
      try {
        const response = await fetch("/api/alerts/deliveries", { credentials: "include" });
        if (!response.ok) continue;
        const data = await response.json() as { items?: DeliveryItem[] };
        const delivery = data.items?.find((item) => item.test_id === testDeliveryId);
        if (!delivery || delivery.status === "sending") continue;
        if (delivery.status === "sent") {
          setEmailAlertMessage(`${channel === "email" ? "E-mail" : "WhatsApp"}: teste entregue pelo provedor.`);
        } else {
          setEmailAlertMessage(`${channel === "email" ? "E-mail" : "WhatsApp"}: falha no envio${delivery.last_error ? ` — ${delivery.last_error}` : "."}`);
        }
        await loadAlertHealth();
        return;
      } catch {
        // A próxima tentativa mantém o usuário informado quando a API oscila.
      }
    }
    setEmailAlertMessage(`${channel === "email" ? "E-mail" : "WhatsApp"}: ainda processando. Consulte Entregas recentes.`);
  }

  async function loadDeliveries() {
    try {
      const response = await fetch("/api/alerts/deliveries", { credentials: "include" });
      if (!response.ok) return;
      const data = await response.json() as { items?: DeliveryItem[] };
      setDeliveries(Array.isArray(data.items) ? data.items.slice(0, 6) : []);
    } catch {
      setDeliveries([]);
    }
  }

  async function loadShadowReport() {
    try {
      const response = await fetch(`/api/predictive/shadow/report?horizon=${encodeURIComponent(horizon)}`, { credentials: "include" });
      if (!response.ok) return;
      const data = await response.json() as { summary?: ShadowSummary; gate?: ShadowGate; observations?: ShadowObservation[] };
      setShadowSummary(data.summary ?? null);
      setShadowGate(data.gate ?? null);
      setShadowObservations(data.observations ?? []);
    } catch {
      setShadowSummary(null);
    }
  }

  async function recordShadow(entry: PredictiveEntry) {
    const entryPrice = Number(shadowEntryPrices[entry.ticker]);
    if (!Number.isFinite(entryPrice) || entryPrice <= 0) {
      setShadowMessage(`Informe um preço de entrada válido para ${entry.ticker}.`);
      return;
    }
    const predictedDirection = entry.signal.includes("favorável") ? "alta" : entry.signal.includes("atenção") ? "baixa" : "neutro";
    try {
      const response = await fetch("/api/predictive/shadow", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ snapshot_id: snapshotIds[horizon], horizon, ticker: entry.ticker, predicted_direction: predictedDirection, entry_price: entryPrice, confidence_pct: entry.confidence_pct }) });
      const body = await response.json() as { detail?: unknown };
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Não foi possível registrar a observação.");
      setShadowMessage(`${entry.ticker} registrado no modo sombra (${predictedDirection}).`);
      void loadShadowReport();
    } catch (requestError) {
      setShadowMessage(requestError instanceof Error ? requestError.message : "Não foi possível registrar a observação.");
    }
  }

  async function settleShadow(observation: ShadowObservation) {
    const observedPrice = Number(shadowExitPrices[observation.id]);
    if (!Number.isFinite(observedPrice) || observedPrice <= 0) {
      setShadowMessage(`Informe o preço observado de ${observation.ticker}.`);
      return;
    }
    try {
      const response = await fetch(`/api/predictive/shadow/${observation.id}/settle`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ observed_price: observedPrice }) });
      const body = await response.json() as { detail?: unknown };
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Não foi possível liquidar a observação.");
      setShadowMessage(`${observation.ticker} liquidado no modo sombra.`);
      void loadShadowReport();
    } catch (requestError) {
      setShadowMessage(requestError instanceof Error ? requestError.message : "Não foi possível liquidar a observação.");
    }
  }

  async function loadRanking() {
    if (selectedTickers.length === 0) {
      setError("Calcule o ranking histórico primeiro para selecionar os ativos.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/predictive/ranking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickers: selectedTickers, horizons: [horizon], max_assets: 10, max_windows: 8, neural_epochs: 60 }),
      });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { horizons?: Record<string, PredictivePayload>; validation?: Record<string, ValidationStatus>; snapshot_ids?: Record<string, number>; email_alerts?: Record<string, string>; whatsapp_alerts?: Record<string, string>; detail?: unknown } : {};
      if (!response.ok || !data.horizons?.[horizon]) throw new Error(response.status === 404 ? "A rota preditiva não está disponível no backend atual. Reinicie o serviço para carregar a versão mais recente." : typeof data.detail === "string" ? data.detail : `Falha no ranking preditivo (HTTP ${response.status}).`);
      setPayload(data.horizons[horizon]);
      setSnapshotIds(data.snapshot_ids ?? {});
      setValidation(data.validation?.[horizon] ?? null);
      void loadValidationHistory(horizon);
      void loadDeliveries();
      void loadAlertHealth();
      void loadShadowReport();
      const channelStatuses = [...Object.entries(data.email_alerts ?? {}).map(([channel, status]) => `E-mail: ${status}`), ...Object.entries(data.whatsapp_alerts ?? {}).map(([channel, status]) => `WhatsApp: ${status}`)];
      if (channelStatuses.length > 0) setEmailAlertMessage(channelStatuses.join(" · "));
      const currentValidation = data.validation?.[horizon];
      const snapshotId = data.snapshot_ids?.[horizon];
      notifyValidation(horizon, currentValidation, snapshotId);
    } catch (requestError) {
      setError(requestError instanceof TypeError ? "Não foi possível conectar à API." : requestError instanceof Error ? requestError.message : "Falha no ranking preditivo.");
    } finally {
      setLoading(false);
    }
  }

  async function compareHorizons() {
    if (selectedTickers.length === 0) {
      setError("Calcule o ranking histórico primeiro para selecionar os ativos.");
      return;
    }
    setLoading(true);
    setError("");
    try {
    const response = await fetch("/api/predictive/ranking", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ tickers: selectedTickers, horizons: horizons.map((item) => item.id), max_assets: 10, max_windows: 8, neural_epochs: 60 }) });
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { horizons?: Record<string, PredictivePayload>; validation?: Record<string, ValidationStatus>; snapshot_ids?: Record<string, number>; detail?: unknown } : {};
      if (!response.ok || !data.horizons) throw new Error(response.status === 404 ? "A rota preditiva não está disponível no backend atual. Reinicie o serviço para carregar a versão mais recente." : typeof data.detail === "string" ? data.detail : `Falha ao comparar horizontes (HTTP ${response.status}).`);
      setHorizonComparison(data.horizons);
      setPayload(data.horizons[horizon] ?? null);
      setSnapshotIds(data.snapshot_ids ?? {});
      void loadValidationHistory(horizon);
      horizons.filter((item) => item.id !== horizon).forEach((item) => { void loadValidationHistory(item.id); });
      horizons.forEach((item) => notifyValidation(item.id, data.validation?.[item.id], data.snapshot_ids?.[item.id]));
      void loadDeliveries();
      void loadAlertHealth();
      void loadShadowReport();
    } catch (requestError) {
      setError(requestError instanceof TypeError ? "Não foi possível conectar à API." : requestError instanceof Error ? requestError.message : "Falha ao comparar horizontes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!autoRefresh || selectedTickers.length === 0) return undefined;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "hidden" || ("onLine" in navigator && !navigator.onLine)) return;
      void loadRanking();
    }, 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [autoRefresh, horizon, selectedTickers, browserAlertEnabled]);

  async function enableBrowserAlerts() {
    if (!("Notification" in window)) {
      setError("Este navegador não oferece notificações locais.");
      return;
    }
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    const enabled = permission === "granted";
    setBrowserAlertEnabled(enabled);
    localStorage.setItem("predictive-ranking-browser-alerts", enabled ? "1" : "0");
    if (!enabled) setError("Permissão de notificações não concedida.");
  }

  return <section className="predictive-ranking-panel" aria-label="Ranking preditivo por horizonte">
    <div className="predictive-ranking-heading">
      <div><span className="eyebrow">laboratório preditivo</span><h3>Ranking por horizonte</h3><p className="field-help">Validação fora da amostra para estudar quais ativos merecem investigação em cada horizonte.</p></div>
    <div className="predictive-ranking-actions"><label>Horizonte<select value={horizon} onChange={(event) => { setHorizon(event.target.value); setPayload(horizonComparison?.[event.target.value] ?? null); }} disabled={loading}>{horizons.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label className="predictive-auto-refresh"><input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)} /> Atualizar a cada 15 min</label><button type="button" className="secondary-button" onClick={() => void compareHorizons()} disabled={loading || selectedTickers.length === 0}>Comparar horizontes</button><button type="button" className="primary-small-button" onClick={() => void loadRanking()} disabled={loading || selectedTickers.length === 0}>{loading ? "Validando…" : "Calcular ranking preditivo"}</button></div>
    </div>
    {selectedTickers.length > 0 && <p className="field-help">Ativos avaliados: {selectedTickers.join(" · ")}</p>}
    {error && <div className="error-box" role="alert">{error}</div>}
    {validationHistory && <details className="predictive-monitoring-history"><summary>Histórico de validação · {validationHistory.history_count} execução(ões)</summary><div><span>Estado atual: <strong>{validationHistory.comparison.status}</strong></span>{validationHistory.persistence?.persistent && <span className="predictive-persistent-warning">⚠ Degradação persistente por {validationHistory.persistence.consecutive_cycles} ciclos</span>}{validationHistory.persistence?.reintegration_eligible && <span className="predictive-recovery-status">✓ Reintegração elegível após {validationHistory.persistence.stable_cycles} ciclos estáveis</span>}{validationHistory.recovery?.recovered && <span className="predictive-recovery-status">✓ Modelo recuperado após reavaliação</span>}{validationHistory.approval?.approved_at && <span className="predictive-recovery-status">✓ Aprovado em {new Date(validationHistory.approval.approved_at).toLocaleString("pt-BR")}</span>}{validationHistory.latest && <span>Último snapshot: #{validationHistory.latest.id} · {new Date(validationHistory.latest.created_at).toLocaleString("pt-BR")}</span>}<span>Modelo: {validationHistory.latest?.model_version ?? "ainda não executado"}</span></div>{validationHistory.approval?.required && <button type="button" className="primary-small-button" onClick={() => void approveReintegration()}>Aprovar reintegração</button>}<div className="predictive-audit-actions"><button type="button" className="secondary-button" onClick={() => void exportPredictiveAudit("json")}>Auditoria JSON</button><button type="button" className="secondary-button" onClick={() => void exportPredictiveAudit("csv")}>Auditoria CSV</button></div><form onSubmit={(event) => { event.preventDefault(); void saveValidationThresholds(); }}><label>Queda de score<input type="number" min="0.1" max="100" step="0.1" value={validationThresholds.score_drop} onChange={(event) => setValidationThresholds({ ...validationThresholds, score_drop: Number(event.target.value) })} /></label><label>Queda de confiança<input type="number" min="0.1" max="100" step="0.1" value={validationThresholds.confidence_drop} onChange={(event) => setValidationThresholds({ ...validationThresholds, confidence_drop: Number(event.target.value) })} /></label><label>Queda de probabilidade<input type="number" min="0.1" max="100" step="0.1" value={validationThresholds.probability_drop} onChange={(event) => setValidationThresholds({ ...validationThresholds, probability_drop: Number(event.target.value) })} /></label><button type="submit" className="secondary-button">Salvar limiares</button></form>{validationHistory.history && validationHistory.history.length > 0 && <ol>{validationHistory.history.slice(0, 5).map((item) => <li key={item.id}><span>#{item.id} · {new Date(item.created_at).toLocaleDateString("pt-BR")} · <strong>{item.status}</strong></span>{item.quarantine?.active && <em className="audit-badge audit-badge-danger">quarentena</em>}{item.persistence?.reintegration_eligible && <em className="audit-badge audit-badge-warning">elegível</em>}{item.approval_at && <em className="audit-badge audit-badge-ok">aprovado</em>}</li>)}</ol>}</details>}
    {horizonComparison && <section className="predictive-horizon-comparison" aria-label="Comparação entre horizontes"><span className="eyebrow">comparação educativa</span><strong>O que muda por horizonte?</strong><div>{horizons.map((item) => { const result = horizonComparison[item.id]; const top = result?.entries?.slice(0, 3) ?? []; return <article key={item.id}><b>{item.label}</b>{top.length > 0 ? top.map((entry) => <span key={entry.ticker}>{entry.ticker} · {entry.abstain ? "abster-se" : `${number(entry.predictive_score)} pontos`}</span>) : <span>Sem evidência suficiente</span>}</article>; })}</div><small>Comparação experimental fora da amostra; não é recomendação nem previsão de lucro.</small></section>}
    {payload && <section className="predictive-order-indicator" aria-label="Dez melhores ativos por tipo de ordem"><div className="predictive-order-indicator-heading"><div><span className="eyebrow">priorização do estudo</span><strong>Top 10 por ordem · {payload.label}</strong><p>Organiza os sinais direcionais do horizonte selecionado para facilitar a investigação. “Compra” e “venda” são ordens simuladas de estudo, nunca uma recomendação automática.</p></div><span className="predictive-order-waiting">{topOrders.waiting} aguardando ou abstendo-se</span></div><div className="predictive-order-columns">{(["compra", "venda"] as StudyOrder[]).map((order) => { const entries = topOrders[order]; return <article className={`predictive-order-column predictive-order-column-${order}`} key={order}><header><span className={`predictive-order-badge predictive-order-${order}`}>{order === "compra" ? "C" : "V"}</span><div><strong>{order === "compra" ? "Top 10 para compra" : "Top 10 para venda"}</strong><small>{entries.length > 0 ? `${entries.length} ativo(s) elegível(eis)` : "Sem sinal direcional elegível"}</small></div></header>{entries.length > 0 ? <ol>{entries.map((entry, index) => <li key={`${order}-${entry.ticker}`}><span className="predictive-order-position">{index + 1}</span><strong>{entry.ticker}</strong><span>Score {number(entry.predictive_score)}</span><span>Conf. {number(entry.confidence_pct, "%")}</span><span>OOS {number(entry.expected_return_pct, "%")}</span></li>)}</ol> : <p>Nenhum ativo passou pelos filtros de evidência, confiança e direção neste horizonte.</p>}</article>; })}</div><small className="predictive-order-disclaimer">Critério: sinal direcional não abstido, retorno fora da amostra coerente com a direção e maior prioridade pelo score preditivo. Não representa probabilidade de lucro.</small></section>}
    {payload && <section className="predictive-shadow-panel" aria-label="Modo sombra"><div><span className="eyebrow">validação sem execução</span><strong>Modo sombra · {horizon}</strong><p className="field-help">Registre o preço observado agora e liquide depois para medir o sinal. Nenhuma ordem é criada.</p></div><div className="predictive-shadow-list">{payload.entries.slice(0, 5).map((entry) => <div key={`shadow-${entry.ticker}`}><strong>{entry.ticker}</strong><span>{entry.signal}</span><input type="number" min="0.01" step="0.01" placeholder="Preço de entrada" aria-label={`Preço de entrada de ${entry.ticker}`} value={shadowEntryPrices[entry.ticker] ?? ""} onChange={(event) => setShadowEntryPrices((current) => ({ ...current, [entry.ticker]: event.target.value }))} /><button type="button" className="secondary-button" onClick={() => void recordShadow(entry)}>Registrar</button></div>)}</div>{shadowMessage && <p className="field-help" role="status">{shadowMessage}</p>}{shadowSummary && <div className="predictive-shadow-summary"><span>Observações<strong>{shadowSummary.observations}</strong></span><span>Cobertura<strong>{shadowSummary.coverage_pct.toFixed(1)}%</strong></span><span>Acerto<strong>{shadowSummary.accuracy_pct === null ? "n/d" : `${shadowSummary.accuracy_pct.toFixed(1)}%`}</strong></span><span>Retorno líquido<strong>{shadowSummary.net_return_pct.toFixed(2)}%</strong></span><span>Drawdown<strong>{shadowSummary.max_drawdown_pct.toFixed(2)}%</strong></span></div>}{shadowGate && <div className={`predictive-shadow-gate predictive-shadow-gate-${shadowGate.status}`}><strong>Gate: {shadowGate.status === "aprovado_para_sandbox" ? "aprovado para próxima avaliação" : shadowGate.status === "amostra_insuficiente" ? "amostra insuficiente" : "reprovado"}</strong><span>{shadowGate.reasons.join(" · ")}</span><small>Ordens reais continuam bloqueadas.</small></div>}{shadowObservations.filter((item) => item.observed_price === null).length > 0 && <div className="predictive-shadow-pending"><strong>Observações pendentes</strong>{shadowObservations.filter((item) => item.observed_price === null).slice(0, 6).map((observation) => <div key={observation.id}><span>{observation.ticker} · entrada {number(observation.entry_price)}</span><input type="number" min="0.01" step="0.01" placeholder="Preço observado" aria-label={`Preço observado de ${observation.ticker}`} value={shadowExitPrices[observation.id] ?? ""} onChange={(event) => setShadowExitPrices((current) => ({ ...current, [observation.id]: event.target.value }))} /><button type="button" className="secondary-button" onClick={() => void settleShadow(observation)}>Liquidar</button></div>)}</div>}</section>}
    {payload?.calibration_buckets && payload.calibration_buckets.length > 0 && <details className={`predictive-calibration-panel predictive-calibration-${payload.calibration_quality?.status ?? "sem-referencia"}`}><summary>Calibração histórica por faixa · {payload.calibration_quality?.status ?? "sem referência"}</summary><p className="field-help">Compara a probabilidade direcional estimada com o acerto histórico observado, ponderado pela amostra. Não representa probabilidade de lucro.</p>{payload.calibration_quality && <p className="predictive-calibration-warning" role="status">{payload.calibration_quality.interpretable ? "Interpretação liberada para estudo." : "Interpretação bloqueada: " + payload.calibration_quality.reason + "."}</p>}<div>{payload.calibration_buckets.map((bucket) => <span key={`${bucket.lower_pct}-${bucket.upper_pct}`}><strong>{bucket.lower_pct}–{bucket.upper_pct}%</strong> · estimado {number(bucket.predicted_pct, "%")} · observado {number(bucket.observed_hit_rate_pct, "%")} · diferença {number(bucket.gap_pct_points, " p.p.")} · {bucket.observations} obs.</span>)}</div></details>}
    {payload && <><div className={`predictive-validation-status predictive-validation-${validation?.status ?? "sem-referencia"}`}><strong>Monitoramento: {validation?.status ?? "sem referência"}</strong><span>{validation?.reasons?.join(" · ") ?? "Esta é a primeira execução deste horizonte."}</span></div>{payload.quarantine?.active && <div className="predictive-quarantine-warning" role="alert"><strong>Horizonte em quarentena</strong><span>{payload.quarantine.reason}. Os dados permanecem visíveis para auditoria, mas não devem ser priorizados.</span></div>}<div className="predictive-ranking-list">{payload.entries.map((entry) => <article className={`predictive-ranking-card ${entry.abstain ? "is-abstain" : ""}`} key={`${payload.horizon}-${entry.ticker}`}><div className="predictive-ranking-card-top"><strong>#{entry.rank} {entry.ticker}</strong><span className={`classification ${entry.abstain ? "neutro" : entry.signal.includes("favorável") ? "favorável" : entry.signal.includes("atenção") ? "atenção" : "neutro"}`}>{entry.signal}</span></div><div className="predictive-ranking-metrics"><span>Score<strong>{number(entry.predictive_score)}</strong></span><span>Confiança<strong>{number(entry.confidence_pct, "%")}</strong></span><span>Acerto calibrado<strong>{number(entry.directional_probability_pct, "%")}</strong></span><span>Retorno OOS<strong>{number(entry.expected_return_pct, "%")}</strong></span><span>Drawdown<strong>{number(entry.max_drawdown_pct, "%")}</strong></span></div><small>Modelo {entry.model} · {entry.observations} observações</small><p>{entry.evidence.join(" · ")}{entry.probability_interval_pct && ` · intervalo de acerto: ${number(entry.probability_interval_pct[0], "%")}–${number(entry.probability_interval_pct[1], "%")}`}</p>{entry.risks.length > 0 && <small className="predictive-ranking-risk">Riscos: {entry.risks.join(" · ")}</small>}</article>)}</div><p className="field-help">{payload.note} A calibração é direcional e histórica; não representa probabilidade de lucro.</p></>}
    {!payload && !error && <p className="field-help">O resultado não altera o ranking histórico e pode se abster quando a evidência for insuficiente.</p>}
  </section>;
}

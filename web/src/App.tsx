import { ChangeEvent, FormEvent, lazy, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, Suspense, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import netinvestLogo from "./netinvest-logo2.png";
import { findFirstFreePanelPosition, layoutHasOverlap, loadCockpitLayout, movePanelToFreeSpace, normalizeCockpitLayout, PanelLayout, restorePanel } from "./cockpitLayout";
import { calculateIndicators } from "./cockpitChartData";
import { CockpitStudies, CockpitStudyPicker, requiresStudyCandles, StudyOverlay, studySeries, type StudyName } from "./CockpitStudies";
import { heikinAshi, kagi, pointAndFigure, rangeBars, renko, threeLineBreak } from "./aggregatedCharts";
import { CockpitPanel } from "./CockpitPanel";
import { AUXILIARY_PANEL_TYPES, AuxiliaryPanelType, nextCockpitPanelId, panelTypeLabel } from "./cockpitPanelCatalog";
import { CockpitIndicatorsPanel, CockpitVolumePanel } from "./cockpitCharts";
import { hideUnavailableAuxiliaryPanels, isAuxiliaryPanelEmpty } from "./cockpitPanelContent";
import { clampReplayIndex, nextReplayIndex } from "./cockpitReplayModel";
import { CockpitDrawingPalette } from "./CockpitDrawingPalette";
import { CockpitDecisionBrief } from "./CockpitDecisionBrief";
import { clampAssetContextMenuPosition, normalizeAssetTicker } from "./assetContextMenu";
import { DayTradeBrief } from "./DayTradeBrief";
import { TradePlanner, type PreparedTradePlan } from "./TradePlanner";
import { buildPaperTradePreparation } from "./paperTradePreparationModel";
import { buildScenarioPlanPrefill, type ScenarioPlanPrefill } from "./scenarioPlanPrefill.ts";
import { buildTradePlanLevels } from "./tradePlanOverlayModel";
import { buildTradePlanSummary } from "./tradePlanSummaryModel";
import { experimentButtonDisabled, experimentButtonLabel, experimentMonitorCopy, experimentPanelCopy } from "./mlExperimentFlow";
import { nextIntradayWindow, normalizeIntradayWindow, type IntradayWindow } from "./cockpitPlotWindow";
import { addWatchlistAsset, reorderWatchlist } from "./cockpitWatchlist";
import { createWatchlist, deleteWatchlist, getActiveWatchlist, migrateWatchlists, normalizeWatchlists, renameWatchlist, selectWatchlist, updateWatchlistItems, type WatchlistCollection } from "./cockpitWatchlists";
import { ExecutionLifecycle } from "./ExecutionLifecycle";
import { executionOrderFromTrade, executionStatusLabel, type ExecutionOrderView } from "./executionLifecycleModel";
import { PaperOrderPreflight } from "./PaperOrderPreflight";
import { PaperTradeChecklist } from "./PaperTradeChecklist";
import { paperTradeBlockReason } from "./paperTradeChecklistModel";
import { buildPaperOrderPreflight } from "./paperOrderPreflightModel";
import { buildPaperExecutionGuard } from "./paperExecutionGuardModel";
import { buildPaperPlanConsistency } from "./paperOrderConsistencyModel";
import { buildPaperMarketContext, canOpenPaperOrder, confirmPaperSessionContext, paperOrderAvailabilityReason, type PaperMarketContext } from "./cockpitPaperContext";
import { buildIntradayReadout } from "./intradayReadoutModel";
import { nearestPointIndex } from "./chartHoverModel";
import { buildTradeReviewFocus } from "./tradeReviewFocus";
import { prioritizePlanReviews, reviewPlanAdherence, summarizePlanAdherence, type PlannedTrade } from "./planAdherenceModel";
import { isCockpitLayoutStorage, readCockpitStorage, recoverCockpitLayout } from "./cockpitPersistenceModel";
import { formatChartTimestamp } from "./chartTimestamp";
import { shouldRenderIntradayChart } from "./cockpitStudyModel";
import { resolveAggregatedChartSettings, type AggregatedChartKind } from "./aggregatedChartSettings";
import { selectVisibleStudySeries } from "./cockpitVisibleSeries";
import { selectCockpitTicker as selectCockpitTickerContext, type CockpitStudyContext } from "./cockpitStudyContext";
import { buildCockpitMobileActions } from "./cockpitMobileActions";
import { applyCockpitDisplayMode, displayModes, type CockpitDisplayMode } from "./cockpitDisplayMode";
import { buildDiaryGuardrails } from "./diaryGuardrails";
import { cockpitRefreshLabel, normalizeCockpitRefreshSeconds, type CockpitRefreshSeconds } from "./cockpitRefresh";
import { createPollingController } from "./cockpitRefreshController";
import { isPriceAlertExpired, normalizePriceAlerts, recordPriceAlertTrigger, rearmPriceAlert, type PriceAlert, type PriceAlertCondition } from "./cockpitPriceAlerts";
import { ClearOrderPreview } from "./ClearOrderPreview";
import { BinanceTestnetPanel } from "./BinanceTestnetPanel";
import { BinanceLivePanel } from "./BinanceLivePanel";
import { PaperPositionTracker } from "./PaperPositionTracker";
import type { PaperPositionTrackerItem } from "./paperPositionTrackerModel";
import { isSafeRecord, safeRecordMap } from "./recoveryModels";
import { isTickerInPortfolio } from "./portfolioTickerMatch";
import { buildMarketTrustSummary } from "./marketTrustSummary";
import { isProtectedAppPage } from "./navigationModel";
import { buildRobotDraft, formatRobotLimits, getRobotStatusCopy, listGrantedScopes, oneTimeSecret, type RobotDraft } from "./robotManagementModel";
import { type EducationalRecommendation } from "./EducationalRecommendationPanel";
import { type Account as AccountDetails } from "./AccountDetailsPanel";
import { filterCatalogAssets, listCatalogMarkets, type CatalogAsset } from "./assetCatalog";

const PredictiveRankingPanel = lazy(() => import("./PredictiveRankingPanel").then(({ PredictiveRankingPanel }) => ({ default: PredictiveRankingPanel })));
const MarketRecommendationRankingPanel = lazy(() => import("./MarketRecommendationRankingPanel").then(({ MarketRecommendationRankingPanel }) => ({ default: MarketRecommendationRankingPanel })));
const AssetStudyPanel = lazy(() => import("./AssetStudyPanel").then(({ AssetStudyPanel }) => ({ default: AssetStudyPanel })));
const EducationalRecommendationPanel = lazy(() => import("./EducationalRecommendationPanel").then(({ EducationalRecommendationPanel }) => ({ default: EducationalRecommendationPanel })));
const PaperMonitorPanel = lazy(() => import("./PaperMonitorPanel").then(({ PaperMonitorPanel }) => ({ default: PaperMonitorPanel })));
const PaperMonitorPreferences = lazy(() => import("./PaperMonitorPreferences").then(({ PaperMonitorPreferences }) => ({ default: PaperMonitorPreferences })));
const AccountDetailsPanel = lazy(() => import("./AccountDetailsPanel").then(({ AccountDetailsPanel }) => ({ default: AccountDetailsPanel })));
const AccountNotificationHistory = lazy(() => import("./AccountNotificationHistory").then(({ AccountNotificationHistory }) => ({ default: AccountNotificationHistory })));
const WhatsAppConnectionSettings = lazy(() => import("./WhatsAppConnectionSettings").then(({ WhatsAppConnectionSettings }) => ({ default: WhatsAppConnectionSettings })));

function LazyPanelBoundary({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="panel-loading" role="status">Carregando painel…</p>}>{children}</Suspense>;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type AssetOption = CatalogAsset & { aliases?: string[]; analysis_only?: boolean; classification_confidence?: string; subtype?: string; region?: string; currency?: string; source?: string };
type MarketFilter = string;
type PositionInput = { ticker: string; quantity: string; averagePrice: string };
type MovementInput = { ticker: string; operation: "buy" | "sell"; quantity: string; price: string };
type UniverseAsset = { ticker: string; name: string; subtype: string; market?: MarketFilter; sector: string | null; close: number | null; change_pct: number | null; volume: number | null; market_cap: number | null };
type UniverseSort = "volume_desc" | "price_desc" | "price_asc" | "change_desc" | "change_asc";
type HistoricalSort = "rank" | "price_desc" | "price_asc" | "score_desc";
type DecisionGuidance = { operation: string; confidence: string; evidence: string[]; risks: string[]; missing_data: string[]; next_steps?: string[] };
type IntegratedAssessment = { score: number; stance: string; confidence: string; evidence: string[]; conflicts: string[]; data_coverage_pct: number; data_quality: string[]; note: string };
type AiExplanation = { ticker: string; text: string; model: string; sources?: Array<{ title: string; source: string; link: string }> };
type AiHistoryItem = { id: string; ticker: string; question: string; text: string; scope: string; created_at: string };
type CompanyEducation = { summary: string; what_it_means: string[]; strengths: string[]; attention_points: string[]; missing_data: string[]; note: string };

type Result = {
  ticker: string;
  last_date: string | null;
  guidance: string[];
  metrics: {
    return_pct: number;
    volatility_pct: number;
    max_drawdown_pct: number;
  };
  score: { total: number; classification: string };
  observations: number;
  source: string;
  data_warnings: string[];
  chart_prices?: number[];
  fundamentals?: {
    trailing_pe: number | null;
    price_to_book: number | null;
    dividend_yield_pct: number | null;
    debt_to_equity: number | null;
    source?: string;
    warnings?: string[];
    company_name?: string | null;
    sector?: string | null;
    industry?: string | null;
    financial_data?: Record<string, number | null> | null;
    financial_history?: Array<{ period: string | null; revenue?: number | null; net_income?: number | null }> | null;
  } | null;
  decision_guidance?: { long_term?: DecisionGuidance | null; intraday?: DecisionGuidance | null } | null;
  company_education?: CompanyEducation | null;
};

type RankingEntry = {
  rank: number;
  ticker: string;
  score: number;
  classification: string;
  market?: MarketFilter;
  volatility_pct?: number;
  max_drawdown_pct?: number;
  last_price?: number;
  long_term_operation?: string;
  long_term_confidence?: string;
};
type EducationalAssetContext = { classification: { market?: string; asset_type?: string; subtype?: string }; study: { title: string; status: "available" | "limited"; reasons: string[] }; operation: { title: string; status: "available" | "study_only"; reasons: string[]; paper_only: boolean }; data: { source?: string; last_date?: string | null; observations: number; warnings: string[] } };
type HistoricalRankingPayload = { dataset: { id: number; period: string; source: string; assets: number; errors: number; warning: string; market?: string }; ranking: { entries: RankingEntry[]; note: string }; educational_recommendation?: EducationalRecommendation };
type MLExperimentPayload = { dataset: { id: number; period: string; source: string; assets: number }; snapshot_id?: number; report: { model_version?: string; results: Record<string, Record<string, { observations: number; cumulative_return_pct: number; hit_rate_pct: number; max_drawdown_pct: number; sharpe_ratio: number | null; turnover_pct: number; total_cost_pct: number }>>; champions: Record<string, string>; confidence: Record<string, Record<string, number | string>>; errors: Record<string, string>; experimental_blended_ranking?: Array<{ ticker: string; base_score: number | string; blended_score: number | string; ml_component: number | string; model: string; confidence: number | string; weight: number | string; signal: string; abstain: boolean; evidence: string[]; risks: string[]; reason: string }>; global?: { model_version?: string; assets: number; champion: string | null; observations_per_asset: number; confidence: Record<string, number | string>; aggregate: Record<string, { cumulative_return_pct: number; hit_rate_pct: number; max_drawdown_pct: number }> } | null } };
type MLExperimentJobPayload = { job_id: string; status: "queued" | "running" | "completed" | "failed"; result?: MLExperimentPayload; error?: string };
type MLMonitorPayload = { status: string; should_retrain: boolean; reasons: string[]; latest: { champion: string; return_pct: number; hit_rate_pct: number; drawdown_pct: number; confidence: number; assets: number } | null; previous: { champion: string; return_pct: number; hit_rate_pct: number; drawdown_pct: number; confidence: number; assets: number } | null; deltas: Record<string, number>; count: number };
type MLFeedbackOutcome = "confirmado" | "não confirmado" | "não acompanhado";
type PaperTradePayload = { id: number; ticker: string; side: string; quantity: number; price: number; fee: number; realized_pnl: number; created_at: string; strategy?: string; plan?: PlannedTrade["plan"]; plan_id?: string | null; entry_reason?: string | null; client_order_id?: string | null; order_id?: string | null; order_status?: string | null; order_events?: Array<{ status: string; timestamp: string }>; execution_estimate?: ExecutionOrderView["execution_estimate"]; market_context?: { data_state: string; quality: string; executable_quote: boolean; candle_count: number; timestamp_precision: string; freshness?: string | null; last_timestamp?: string | null; source?: string | null; session_status?: string | null; flow_classification?: string | null } | null };
type PaperAccountPayload = { initial_capital: number; cash: number; positions: Record<string, { ticker: string; quantity: number; average_price: number }>; trades: PaperTradePayload[]; realized_pnl: number; total_fees: number };
type PaperValuationPayload = { cash: number; market_value: number; equity: number; realized_pnl: number; unrealized_pnl: number; total_pnl: number; daily_loss_remaining: number; daily_loss_limit: number; max_order_value: number; trades_today?: number; max_trades_per_day?: number; statistics: { total_orders: number; buy_orders: number; sell_orders: number; closed_trades: number; winning_trades: number; losing_trades: number; win_rate_pct: number; average_win: number; average_loss: number; profit_factor: number | null; max_drawdown: number; equity_curve: Array<{ trade_id: number; timestamp: string; equity: number; drawdown: number }> }; positions: Array<{ ticker: string; quantity: number; average_price: number; current_price: number | null; market_value: number | null; unrealized_pnl: number | null; unrealized_pnl_pct?: number | null; side?: "buy" | "sell"; stop_price?: number | null; target_price?: number | null }>; errors: Record<string, string> };
type DayTradeSessionState = { trades_today: number; max_trades_per_day: number; daily_loss: number; daily_loss_limit: number; trades_remaining: number; loss_remaining: number; streak_count: number; streak_type: "win" | "loss" | null; status: "ready" | "attention" | "blocked" | "data_blocked"; alerts: string[]; can_paper_trade: boolean };
type PaperResponse = { account?: PaperAccountPayload | null; valuation?: PaperValuationPayload | null; execution?: { mode: string; status: string } | null; execution_estimate?: ExecutionOrderView["execution_estimate"]; trade?: PaperTradePayload | null; order?: ExecutionOrderView | null; approval_required?: boolean; approval_channels?: string[]; approval_expires_at?: string; message?: string; detail?: unknown };
type TraderGoals = { initial_capital: number; daily_loss_limit_pct: number; target_return_pct: number; max_trades_per_day: number; risk_policy: "protected" | "warn_only" };
type TraderDiarySummary = { closed_trades: number; net_pnl: number; gross_profit: number; gross_loss: number; winning_trades: number; losing_trades: number; win_rate_pct: number | null; average_win: number | null; average_loss: number | null; profit_factor: number | null; max_drawdown: number | null; current_streak: number; streak_type: "win" | "loss" | null; equity_curve: Array<{ trade_id: number; timestamp: string | null; equity: number; drawdown: number }>; wins: number; losses: number; has_data: boolean; by_day: Record<string, { closed_trades: number; net_pnl: number; winning_trades: number; losing_trades: number; win_rate_pct: number }> };
type PlanAdherencePayload = { total: number; within_plan: number; outside_plan: number; exits_deviated: number; losses_beyond_risk: number; incomplete: number; average_entry_deviation_pct: number | null; average_exit_deviation_pct: number | null };
type TraderDiaryTrade = PaperTradePayload & { plan?: PlannedTrade["plan"] };
type TraderDiaryPosition = { ticker: string; quantity: number; average_price: number; archived_at?: string };
type BehavioralCoachPayload = { alerts: Array<{ key: string; severity: "warning" | "critical"; title: string; detail: string; evidence_count: number }>; sample_size: number; educational_only: boolean; note: string };
type TraderDiaryPayload = { mode: string; summary: TraderDiarySummary; plan_adherence?: PlanAdherencePayload; behavioral_coach?: BehavioralCoachPayload; filters: { from_date: string | null; to_date: string | null; ticker: string | null; strategy: string | null }; goals: TraderGoals; exposure: TraderDiaryPosition[]; archived_exposure: TraderDiaryPosition[]; trades?: TraderDiaryTrade[]; filtered_trades?: TraderDiaryTrade[] };
type TradeNote = { trade_id: number; entry_reason: string | null; exit_reason: string | null; setup: string | null; discipline: number | null; emotion: string | null; observation: string | null; tags: string[]; updated_at: string };
type TradeNoteGroup = { operations: number; net_pnl: number; win_rate_pct: number; sample_quality?: "pequena" | "inicial" | "ampla" };
type TradeNoteSummary = { annotated_count: number; closed_trades?: number; unreviewed_count?: number; review_rate_pct?: number | null; by_setup: Record<string, TradeNoteGroup>; by_discipline: Record<string, TradeNoteGroup>; by_asset: Record<string, TradeNoteGroup>; by_hour: Record<string, TradeNoteGroup>; by_emotion: Record<string, TradeNoteGroup>; note: string };
type TradeNoteDraft = { entry_reason: string; exit_reason: string; setup: string; discipline: string; emotion: string; observation: string; tags: string };
type AuthUser = { id: number; email: string; display_name?: string; phone?: string; profile?: unknown };
type SavedInvestorProfile = { name: string; score: number; equity_compatibility: string; reasons: string[]; warning: string };
type AppPage = "analysis" | "cockpit" | "ranking" | "profile" | "intraday" | "diary" | "robots" | "binance" | "binance-live";
type RobotView = { id: number; name: string; account_type: "paper" | "broker"; account_id: string; status: string; permission?: { scopes: string[]; allowed_assets: string[] }; limits?: { max_order_value: number; max_exposure: number; daily_loss_limit: number; max_orders_per_day: number; max_orders_per_minute: number }; tokens?: Array<{ id: number; name: string; scopes: string[]; expires_at: string; revoked_at: string | null }> };
type RobotWebhookView = { id: number; robot_id: number; url: string; event_types: string[]; status: string; delivered_events: number };
type RobotSecret = { robotId: number; access_token: string; refresh_token: string; token_name: string };
type CockpitWatchlistItem = { ticker: string; name: string };
type CockpitFlowProxy = { mode: "candle_proxy"; classification: "comprador" | "vendedor" | "neutro"; timestamp: string; last_price: number; body_pct_range: number; range_pct_price: number; volume: number; average_volume: number | null; volume_ratio: number | null; signed_pressure: number; observations: number; executable: false; warning: string };
type CockpitSourceComparison = { ticker: string; period: string; sources: Array<{ role: string; provider: string; status: "ok" | "error"; source: string | null; last_price: number | null; last_timestamp: string | null; observations: number; quality: string; error: string | null }>; source_count: number; comparable: boolean; price_delta_pct: number | null; consistency_gate?: { status: string; selected_source: string | null; reasons: string[]; transition?: string; updated_at?: string }; educational_only: true; warning: string };
type CockpitMarketView = { ticker: string; resolved_ticker?: string; proxy_used?: boolean; period: string; effective_period?: string; interval: string; last_price: number | null; bid: number | null; ask: number | null; spread: number | null; prices: number[]; volumes?: number[]; timestamps?: string[]; candles: Array<Record<string, unknown>>; last_timestamp: string | null; source: string; freshness: string; quality: string; data_state: string; timestamp_precision: string; session_status: string; observation_count: number; warnings: string[]; capabilities: Record<string, boolean>; quality_gate?: { status: string; usable_for_ranking: boolean; usable_for_alerts: boolean; reasons: string[]; metrics?: { candle_count: number; gap_count: number; rejected_count: number; duplicate_count: number } }; quality_gate_transition?: { transition: string; updated_at: string }; flow_proxy?: CockpitFlowProxy | null; instrument?: { symbol?: string; name: string; kind: string; point_value_brl: number; tick_size: number; proxy_symbol?: string | null } | null };
type ProfileForm = { capital_brl: string; horizon_years: string; loss_tolerance: string; experience: string; liquidity_need: string; emergency_fund: boolean; high_debt: boolean; limit: string };
type RecommendationPayload = { profile: { name: string; score: number; equity_compatibility: string; reasons: string[]; warning: string }; dataset: { id: number; period: string; source: string; assets: number }; ranking: { entries: RankingEntry[]; note: string } };
type CurrentRecommendationPayload = { recommendation: { status: "indicated" | "abstain"; action: string; asset: { ticker: string; score: number; price: number; signal_strength: string; volume_ratio: number; trend: string; market: string; evidence: string[]; risks: string[]; historical_directional_probability_pct?: number | null; historical_expected_return_pct?: number | null; historical_horizon?: string | null } | null; candidates: Array<{ ticker: string; score: number; price: number; market: string }>; examples: Array<{ ticker: string; market: string; price: number | null; signal: string; signal_strength: string; volume_ratio: number | null; positionable: boolean; position: { side: string; entry: number; stop: number; target: number } | null }>; explanation: string; interval: string }; evaluated: number; errors: Record<string, string>; markets: string[] };
type NewsPayload = { items: Array<{ title: string; link: string; published: string | null; source: string; image_url?: string | null; classification: { impact: string; tickers: string[] } }>; summary: Record<string, { positive_count: number; negative_count: number; uncertain_count: number; net_context: string; headlines: string[] }>; alerts: Array<{ ticker: string; previous_context: string; current_context: string; severity: string }>; errors: Record<string, string>; snapshot_id: number; collected_at?: string | null; cached?: boolean };
type MonitoringAlert = { ticker: string; message: string; severity: "atenção" | "informativo" };
type SourceStatus = { api: string; market_data: string; dataset: { id: number; period: string; source: string } | null; ai?: { enabled: boolean; model: string | null; cache_seconds?: number; rate_limit?: number }; news: { mode: string; sources: string[]; health: Array<{ source: string; status: string; error: string | null }>; last_collected_at: string | null } };
type DailyHealth = { day: string; status: string; sample_count: number; findings: string[]; intraday: { assets_observed: number; assets_ready: number; assets_blocked: number; coverage_pct: number }; clear_source: { samples: number; success_rate_pct: number; average_latency_ms: number | null; last_status: string | null }; notifications: { email: string; whatsapp: string; delivery_failures: number; pending: number } };
type MarketCalendar = { year: number; session: { status: string; label: string; date: string; open: string; close: string }; events: Array<{ date: string; status: string; label: string }> };
type ClearStatus = { provider: string; environment?: "simulator" | "production"; configured: boolean; integration_ready: boolean; library_available: boolean; simulation_only: boolean; official_orders_blocked: boolean; operating_mode: string; manual_live_orders_enabled?: boolean; automatic_orders_enabled?: boolean; capabilities: { quotes: boolean; account: boolean; custody: boolean; paper_orders: boolean; official_orders: boolean }; block_reason: string | null; next_step: string };
type ClearHealth = { provider: string; status: "ok" | "error" | "not_supported"; checked: boolean; environment?: string; credentials_exposed: boolean };
type ClearQuote = { ticker: string; last_price: number; timestamp: string | null; age_seconds?: number | null; freshness?: "fresh" | "delayed" | "stale" | "unknown"; source: string };
type DayTradePayload = { ticker: string; period: string; interval: string; instrument?: { name: string; kind: string; point_value_brl: number; tick_size: number } | null; data_trust: { source: string; last_timestamp: string | null; candle_count: number; quality: string; freshness: "fresh" | "delayed" | "stale" | "unknown"; volume_available: boolean; executable_quote: boolean; session_status?: string | null; limitations: string[] }; brief: { structure?: string; support?: number | null; resistance?: number | null; scenarios: Array<{ name: string; summary: string; evidence: string[]; confirmation: string; invalidation: string }> }; snapshot: { last_timestamp: string; last_price: number; vwap: number | null; ema_fast: number | null; ema_slow: number | null; rsi: number | null; atr: number | null; volume_ratio: number | null; signal: string; signal_strength: string; trend: string; volume_confirmed: boolean | null; setup: string; explanation: string[]; candles: Array<{ timestamp: string; open: number; high: number; low: number; close: number; volume: number }> }; risk_plan: { side: string; quantity: number; entry_price: number; stop_price: number; target_price: number; max_loss: number; estimated_cost: number; slippage_pct?: number; daily_loss_limit: number; suggested_trade_limit: number; reward_risk: number } | null; decision_guidance?: { long_term?: DecisionGuidance | null; intraday?: DecisionGuidance | null } | null; warning: string };
type DayTradeHistoryItem = { id: string; ticker: string; signal: string; trend: string; strength: string; price: number; interval: string; created_at: string };
type AssetContextMenu = { ticker: string; x: number; y: number };
const DAYTRADE_FALLBACK_ASSETS: AssetOption[] = [{ ticker: "WIN=F", name: "Mini-índice", market: "Futuros", aliases: ["mini indice", "ibovespa futuro", "indice futuro", "win"] }, { ticker: "WDO=F", name: "Minidólar", market: "Futuros", aliases: ["mini dolar", "dólar futuro", "dolar futuro", "wdo"] }, { ticker: "PETR4.SA", name: "Petrobras", market: "Ações", aliases: ["petro", "petróleo brasileiro"] }, { ticker: "VALE3.SA", name: "Vale", market: "Ações", aliases: ["mineração"] }, { ticker: "ITUB4.SA", name: "Itaú Unibanco", market: "Ações", aliases: ["itau", "banco itaú"] }, { ticker: "BBDC4.SA", name: "Banco Bradesco", market: "Ações", aliases: ["bradesco"] }, { ticker: "ABEV3.SA", name: "Ambev", market: "Ações", aliases: ["bebidas"] }, { ticker: "WEGE3.SA", name: "WEG", market: "Ações", aliases: ["weg motores"] }, { ticker: "NU", name: "Nubank", market: "Ações", aliases: ["nu holdings", "roxinho"] }, { ticker: "MSFT", name: "Microsoft", market: "Exterior", aliases: ["microsoft corporation"] }, { ticker: "META", name: "Meta Platforms", market: "Exterior", aliases: ["facebook"] }, { ticker: "BTC-USD", name: "Bitcoin", market: "Cripto", aliases: ["bitcoin", "btc"] }, { ticker: "ETH-USD", name: "Ethereum", market: "Cripto", aliases: ["ethereum", "eth"] }, { ticker: "SOL-USD", name: "Solana", market: "Cripto", aliases: ["solana", "sol"] }];

function normalizeAssetSearch(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();
}

function assetMatchesQuery(asset: AssetOption, query: string) {
  const normalized = normalizeAssetSearch(query);
  if (!normalized) return true;
  const searchable = normalizeAssetSearch([asset.ticker, asset.name, asset.market ?? "", asset.asset_type ?? "", asset.subtype ?? "", ...(asset.aliases ?? [])].join(" "));
  return searchable.includes(normalized) || searchable.replace(/\s/g, "").includes(normalized.replace(/\s/g, ""));
}

function groupAssetSuggestions(assets: AssetOption[]) {
  return Array.from(assets.reduce((groups, asset) => {
    const market = asset.market ?? "Outros";
    const group = groups.get(market) ?? [];
    group.push(asset);
    groups.set(market, group);
    return groups;
  }, new Map<string, AssetOption[]>()).entries());
}
type UiPreferences = { activePage: AppPage; mode: "analysis" | "portfolio"; tickers: string; period: string; fundamentals: boolean; historicalLimit: string; historicalGuidanceFilter: string; historicalConfidenceFilter: string; universeQuery: string; newsImpactFilter: string; newsSourceFilter: string; dayTradeTicker: string; dayTradePeriod: string; dayTradeInterval: string; dayTradeCapital: string; dayTradeRiskPct: string; dayTradeStopAtr: string; dayTradeTargetRatio: string; dayTradeCostPct: string; dayTradeSlippagePct: string; dayTradeDailyLossPct: string; dayTradeAutoRefresh: boolean; dayTradeRefreshSeconds: string; diaryFrom: string; diaryTo: string; diaryTicker: string; diaryStrategy: string; selectedMarkets: MarketFilter[]; selectedMarket?: MarketFilter; scrollY: number };

function normalizePaperAccount(value: PaperAccountPayload | null | undefined): PaperAccountPayload | null {
  if (!value) return null;
  return { ...value, positions: safeRecordMap(value.positions), trades: Array.isArray(value.trades) ? value.trades : [] };
}

function normalizePaperValuation(value: PaperValuationPayload | null | undefined): PaperValuationPayload | null {
  if (!value) return null;
  return { ...value, errors: safeRecordMap(value.errors), positions: Array.isArray(value.positions) ? value.positions : [], statistics: isSafeRecord(value.statistics) ? value.statistics as PaperValuationPayload["statistics"] : { total_orders: 0, buy_orders: 0, sell_orders: 0, closed_trades: 0, winning_trades: 0, losing_trades: 0, win_rate_pct: 0, average_win: 0, average_loss: 0, profit_factor: null, max_drawdown: 0, equity_curve: [] } };
}

function normalizeTradeNoteSummary(value: TradeNoteSummary | null | undefined): TradeNoteSummary | null {
  if (!value) return null;
  return { ...value, by_setup: safeRecordMap(value.by_setup), by_discipline: safeRecordMap(value.by_discipline), by_asset: safeRecordMap(value.by_asset), by_hour: safeRecordMap(value.by_hour), by_emotion: safeRecordMap(value.by_emotion) };
}
const UI_PREFERENCES_KEY = "acoes-com-clareza-ui-preferences";
const COCKPIT_WATCHLIST_KEY = "acoes-com-clareza-cockpit-watchlist-v1";
const COCKPIT_LAYOUT_KEY = "acoes-com-clareza-cockpit-layout-v2";
const COCKPIT_WORKSPACES_KEY = "acoes-com-clareza-cockpit-workspaces";
const DEFAULT_WORKSPACE = "default";
type CockpitWorkspaceOption = { id: string; name: string };

function readCockpitPreference<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch { return fallback; }
}

function writeCockpitPreference(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* armazenamento local indisponível */ }
}
const isRecord = isSafeRecord;
const THEME_KEY = "acoes-com-clareza-theme";

type Payload = {
  analysis: { results: Result[]; errors: Record<string, string> };
  educational_context?: Record<string, EducationalAssetContext>;
  educational_recommendation?: EducationalRecommendation;
  asset_comparison?: { note: string; warning?: string | null; mixed_categories: boolean };
  ranking?: { entries: RankingEntry[] };
  combined?: { entries: Result[]; note: string };
  portfolio?: { total_value: number; holdings: Array<{ ticker: string; quantity: number; average_price: number; current_price: number; current_value: number; return_pct: number; allocation_pct: number; concentration_warning: boolean }>; errors?: Record<string, string> };
  portfolio_review?: { points: Array<{ ticker: string; severity: string; reasons: string[] }>; note: string };
  peer_comparison?: Record<string, { sector: string | null; peers: string[]; peer_average_score: number | null; score?: number; return_pct?: number; volatility_pct?: number; note: string }>;
  integrated?: Record<string, IntegratedAssessment>;
  context?: Record<string, Array<Record<string, unknown>>>;
};

function normalizePayload(value: Payload | null | undefined): Payload | null {
  if (!value) return null;
  return {
    ...value,
    analysis: { ...value.analysis, results: Array.isArray(value.analysis?.results) ? value.analysis.results : [], errors: safeRecordMap(value.analysis?.errors) },
    portfolio: value.portfolio ? { ...value.portfolio, holdings: Array.isArray(value.portfolio.holdings) ? value.portfolio.holdings : [], errors: safeRecordMap(value.portfolio.errors) } : undefined,
  };
}

function normalizeNewsPayload(value: NewsPayload | null | undefined): NewsPayload | null {
  if (!value) return null;
  return { ...value, items: Array.isArray(value.items) ? value.items : [], summary: safeRecordMap(value.summary), alerts: Array.isArray(value.alerts) ? value.alerts : [], errors: safeRecordMap(value.errors) };
}

const formatNumber = (value: number | null | undefined, suffix = "") =>
  value === null || value === undefined ? "n/d" : `${value.toFixed(1)}${suffix}`;

const formatMlNumber = (value: number | string | null | undefined, suffix = "") => {
  if (value === null || value === undefined || value === "") return "n/d";
  const numeric = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numeric) ? `${numeric.toFixed(1)}${suffix}` : String(value);
};

const formatDate = (value: string | null | undefined) => {
  if (!value) return "data não informada";
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("pt-BR");
};

const formatIntradayDate = (value: string) => {
  return formatChartTimestamp(value);
};

const formatIntradayTimestamp = (value: string | undefined) => {
  return value ? formatChartTimestamp(value) : "horário não informado";
};

const marketFreshnessLabel = (freshness: string | null | undefined) => {
  switch (freshness) {
    case "fresh":
      return "dado fresco";
    case "delayed":
      return "dado atrasado";
    case "stale":
      return "dado obsoleto";
    case "unknown":
      return "horário sem confirmação";
    default:
      return "frescor não informado";
  }
};

let latestDayTradeFreshness: string | null = null;

// Compatibilidade com a marcação legada: o aviso agora usa o estado calculado
// pelo backend, que já considera o intervalo do candle.
const isIntradayStale = (_value: string) => latestDayTradeFreshness === "delayed" || latestDayTradeFreshness === "stale";

const formatMoney = (value: number | null | undefined) => value === null || value === undefined ? "n/d" : `R$ ${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`;
const formatCompact = (value: number | null | undefined) => value === null || value === undefined ? "n/d" : value.toLocaleString("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

function TradeReviewFocusPanel({ summary, notes }: { summary: TraderDiarySummary; notes: TradeNoteSummary | null }) {
  const focus = buildTradeReviewFocus(summary, notes ?? { annotated_count: 0, closed_trades: 0, unreviewed_count: 0, review_rate_pct: null, by_setup: {}, by_discipline: {}, by_asset: {}, by_hour: {}, by_emotion: {}, note: "" });
  return <section className="trade-review-focus" aria-label="Foco da revisão"><div><span className="eyebrow">próximo estudo</span><h3>Foco da revisão</h3><p className="field-help">Pontos calculados a partir do seu histórico simulado. Eles orientam o estudo e não geram ordens automáticas.</p></div><div className="trade-review-focus-list">{focus.map((item) => <article className={`trade-review-focus-item ${item.tone}`} key={item.title}><strong>{item.title}</strong><span>{item.detail}</span></article>)}</div></section>;
}

function BehavioralCoachPanel({ coach }: { coach?: BehavioralCoachPayload }) {
  if (!coach || coach.alerts.length === 0) return null;
  return <section className="trade-review-focus" aria-label="Coach comportamental educativo"><div><span className="eyebrow">comportamento no paper trade</span><h3>Padrões para investigar</h3><p className="field-help">São hipóteses baseadas no ritmo das simulações. Não são diagnóstico psicológico nem recomendação.</p></div><div className="trade-review-focus-list">{coach.alerts.map((alert) => <article className={`trade-review-focus-item ${alert.severity === "critical" ? "attention" : "practice"}`} key={alert.key}><strong>{alert.title}</strong><span>{alert.detail} Evidências: {alert.evidence_count}.</span></article>)}</div></section>;
}

function DiaryPositionArchivePanel({ exposure, archivedExposure, actionTicker, onArchive, onRestore }: { exposure: TraderDiaryPosition[]; archivedExposure: TraderDiaryPosition[]; actionTicker: string | null; onArchive: (position: TraderDiaryPosition) => void; onRestore: (position: TraderDiaryPosition) => void }) {
  if (exposure.length === 0 && archivedExposure.length === 0) return null;
  return <section className="diary-position-archive-panel" aria-label="Organização das posições abertas"><span className="eyebrow">organização da tela</span><h3>Posições abertas</h3><p className="field-help">Arquivar só organiza esta tela: a posição continua na conta paper, no saldo e nos limites de risco.</p>{exposure.length > 0 ? <div className="diary-exposure-list">{exposure.map((position) => <span key={position.ticker}><strong>{position.ticker}</strong> · {position.quantity} unidade(s) · médio {formatMoney(position.average_price)}<button type="button" className="text-button diary-exposure-actions" aria-label={`Arquivar posição ${position.ticker}`} onClick={() => onArchive(position)} disabled={actionTicker === position.ticker}>{actionTicker === position.ticker ? "Arquivando…" : "Arquivar"}</button></span>)}</div> : <p className="field-help">Nenhuma posição ativa para exibir.</p>}{archivedExposure.length > 0 && <div className="diary-archived-exposure"><span className="eyebrow">arquivadas</span><h4>Posições arquivadas</h4><div>{archivedExposure.map((position) => <span key={position.ticker}><strong>{position.ticker}</strong> · {position.quantity} unidade(s) · médio {formatMoney(position.average_price)}<button type="button" className="text-button diary-exposure-actions" aria-label={`Restaurar posição ${position.ticker}`} onClick={() => onRestore(position)} disabled={actionTicker === position.ticker}>{actionTicker === position.ticker ? "Restaurando…" : "Restaurar"}</button></span>)}</div><p className="field-help">Estas posições continuam abertas na conta paper; restaurar apenas as devolve à lista principal.</p></div>}</section>;
}

function TradeNoteBreakdownPanel({ summary }: { summary: TradeNoteSummary | null }) {
  if (!summary) return null;
  const groups = {
    by_asset: summary.by_asset ?? {},
    by_hour: summary.by_hour ?? {},
    by_setup: summary.by_setup ?? {},
    by_discipline: summary.by_discipline ?? {},
    by_emotion: summary.by_emotion ?? {},
  };
  if (Object.keys(groups.by_asset).length === 0 && Object.keys(groups.by_hour).length === 0 && Object.keys(groups.by_setup).length === 0 && Object.keys(groups.by_discipline).length === 0 && Object.keys(groups.by_emotion).length === 0) return null;
  const renderGroups = (items: Record<string, TradeNoteGroup>) => Object.entries(items).map(([label, result]) => <span key={label}><strong>{label}</strong> · {result.operations} op. · {formatMoney(result.net_pnl)} · {result.win_rate_pct.toFixed(0)}% acerto <small className={`trade-note-sample trade-note-sample-${result.sample_quality ?? "pequena"}`}>amostra {result.sample_quality ?? "pequena"}</small></span>);
  return <section className="trade-notes-breakdown" aria-label="Recortes do diário">{Object.keys(groups.by_setup).length > 0 && <div><span className="eyebrow">por setup</span>{renderGroups(groups.by_setup)}</div>}{Object.keys(groups.by_discipline).length > 0 && <div><span className="eyebrow">por disciplina</span>{renderGroups(groups.by_discipline)}</div>}{Object.keys(groups.by_asset).length > 0 && <div><span className="eyebrow">por ativo</span>{renderGroups(groups.by_asset)}</div>}{Object.keys(groups.by_hour).length > 0 && <div><span className="eyebrow">por horário</span>{renderGroups(groups.by_hour)}</div>}{Object.keys(groups.by_emotion).length > 0 && <div><span className="eyebrow">por estado</span>{renderGroups(groups.by_emotion)}</div>}</section>;
}

function TradeReviewCoverage({ summary }: { summary: TradeNoteSummary | null }) {
  if (!summary || summary.closed_trades === undefined) return null;
  const rate = summary.review_rate_pct === null || summary.review_rate_pct === undefined ? "n/d" : `${summary.review_rate_pct.toFixed(0)}%`;
  return <section className="trade-review-coverage" aria-label="Cobertura da revisão pós-trade"><span><span className="eyebrow">revisão pós-trade</span><strong>{summary.annotated_count} de {summary.closed_trades} operação(ões) revisadas</strong></span><span>{rate} de cobertura</span><span>{summary.unreviewed_count ?? 0} pendente(s)</span></section>;
}

function DiaryGuardrailsPanel({ valuation }: { valuation: PaperValuationPayload }) {
  const alerts = buildDiaryGuardrails({ dailyLossRemaining: valuation.daily_loss_remaining, dailyLossLimit: valuation.daily_loss_limit, tradesToday: valuation.trades_today ?? null, maxTradesPerDay: valuation.max_trades_per_day ?? null });
  if (alerts.length === 0) return null;
  return <section className="diary-guardrails" aria-label="Alertas de disciplina"><div><span className="eyebrow">proteção da simulação</span><h3>Limites para revisar agora</h3><p className="field-help">São alertas educativos baseados nas metas da conta paper. Eles não enviam ordens nem substituem sua decisão.</p></div><div className="diary-guardrail-list">{alerts.map((alert) => <article className={`diary-guardrail ${alert.tone}`} key={alert.key}><strong>{alert.title}</strong><span>{alert.detail}</span></article>)}</div></section>;
}

function DiarySessionSummary({ sessions }: { sessions: TraderDiarySummary["by_day"] }) {
  const rows = Object.entries(sessions ?? {}).sort(([left], [right]) => right.localeCompare(left)).slice(0, 10);
  if (rows.length === 0) return null;
  return <section className="diary-session-panel" aria-label="Resumo por sessão"><div><span className="eyebrow">ritmo por pregão</span><h3>Como cada sessão terminou</h3><p className="field-help">Compare dias recentes para encontrar concentração de perdas e consistência. O recorte é descritivo, não uma previsão.</p></div><div className="diary-session-list">{rows.map(([day, result]) => <div className="diary-session-row" key={day}><strong>{day}</strong><span>{result.closed_trades} operação(ões) · {result.winning_trades} ganho(s) · {result.losing_trades} perda(s)</span><span>{result.win_rate_pct.toFixed(0)}% acerto</span><b className={result.net_pnl >= 0 ? "positive-value" : "negative-value"}>{formatMoney(result.net_pnl)}</b></div>)}</div></section>;
}

function PlanAdherencePanel({ trades, backendSummary }: { trades: TraderDiaryTrade[]; backendSummary?: PlanAdherencePayload }) {
  const localSummary = summarizePlanAdherence(trades);
  const summary = backendSummary ? {
    total: backendSummary.total,
    withinPlan: backendSummary.within_plan,
    outsidePlan: backendSummary.outside_plan,
    exitsDeviated: backendSummary.exits_deviated,
    lossesBeyondRisk: backendSummary.losses_beyond_risk,
    incomplete: backendSummary.incomplete,
    averageEntryDeviationPct: backendSummary.average_entry_deviation_pct,
    averageExitDeviationPct: backendSummary.average_exit_deviation_pct,
  } : localSummary;
  if (summary.total === 0) return null;
  return <section className="diary-plan-adherence" aria-label="Aderência ao plano"><div><span className="eyebrow">aprendizado da execução</span><h3>Você seguiu o plano?</h3><p className="field-help">Compara entrada, saída, stop, alvo e perda máxima planejados. É uma métrica de disciplina, não um sinal de compra ou venda.</p></div><div className="diary-plan-adherence-metrics"><span><strong>{summary.withinPlan}/{summary.total}</strong> dentro do plano</span><span><strong>{summary.outsidePlan}</strong> fora do plano</span><span><strong>{summary.exitsDeviated}</strong> saída(s) fora do alvo/stop</span><span><strong>{summary.lossesBeyondRisk}</strong> perda(s) acima do limite</span><span><strong>{summary.incomplete}</strong> plano(s) incompleto(s)</span><span><strong>{summary.averageEntryDeviationPct === null ? "n/d" : `${summary.averageEntryDeviationPct.toFixed(2)}%`}</strong> desvio médio da entrada</span><span><strong>{summary.averageExitDeviationPct === null ? "n/d" : `${summary.averageExitDeviationPct.toFixed(2)}%`}</strong> desvio médio da saída</span></div></section>;
}

function ExecutionComparisonPanel({ trades }: { trades: TraderDiaryTrade[] }) {
  const measured = trades.filter((trade) => trade.execution_estimate);
  if (measured.length === 0) return null;
  const partial = measured.filter((trade) => trade.execution_estimate?.status === "partial").length;
  const blocked = measured.filter((trade) => trade.execution_estimate?.status === "blocked").length;
  const fillRatios = measured.flatMap((trade) => {
    const estimate = trade.execution_estimate;
    return estimate && estimate.requested_quantity > 0 ? [estimate.estimated_quantity / estimate.requested_quantity] : [];
  });
  const averageFill = fillRatios.length > 0 ? fillRatios.reduce((sum, value) => sum + value, 0) / fillRatios.length : null;
  return <section className="diary-plan-adherence" aria-label="Comparação da execução simulada"><div><span className="eyebrow">qualidade do preenchimento</span><h3>O que foi planejado versus o que seria preenchido</h3><p className="field-help">A estimativa é educativa: não conhece a fila real, o spread ou a latência da corretora.</p></div><div className="diary-plan-adherence-metrics"><span><strong>{measured.length}</strong> operação(ões) avaliadas</span><span><strong>{averageFill === null ? "n/d" : `${(averageFill * 100).toFixed(0)}%`}</strong> preenchimento médio estimado</span><span><strong>{partial}</strong> preenchimento(s) parcial(is)</span><span><strong>{blocked}</strong> bloqueio(s) por dados</span></div></section>;
}

const movingAverage = (values: number[], window: number): Array<number | null> => {
  const result: Array<number | null> = Array(values.length).fill(null);
  if (values.length < window) return result;
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) {
    sum += values[index];
    if (index >= window) sum -= values[index - window];
    if (index + 1 >= window) result[index] = sum / window;
  }
  return result;
};

type PricePlotKind = "line" | "area" | "columns" | "markers" | "step" | "baseline" | "scatter";
type CandleStyle = "candles" | "bars" | "colored-bars" | "hollow" | "volume-candles";
const PRICE_PLOT_KINDS: PricePlotKind[] = ["line", "area", "columns", "markers", "step", "baseline", "scatter"];

function PriceChart({ prices, timestamps = [], levels = [], kind = "area", showPeriod = true, studies = [] }: { prices: number[]; timestamps?: string[]; levels?: Array<{ label: string; value: number; color: string }>; kind?: PricePlotKind; showPeriod?: boolean; studies?: StudyName[] }) {
  const [chartWindow, setChartWindow] = useState<"1m" | "3m" | "6m" | "1a" | "max">("1a");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showMovingAverages, setShowMovingAverages] = useState(true);
  const gradientId = useId().replace(/:/g, "");
  const width = 520;
  const height = 210;
  const padding = 10;
  const windowSize = { "1m": 21, "3m": 63, "6m": 126, "1a": 252, max: prices.length }[chartWindow];
  const visiblePrices = useMemo(() => showPeriod ? prices.slice(-windowSize) : prices, [prices, showPeriod, windowSize]);
  const visibleTimestamps = useMemo(() => showPeriod ? timestamps.slice(-windowSize) : timestamps, [showPeriod, timestamps, windowSize]);
  const sma20 = useMemo(() => movingAverage(visiblePrices, 20), [visiblePrices]);
  const sma50 = useMemo(() => movingAverage(visiblePrices, 50), [visiblePrices]);
  const plotData = useMemo(() => {
    const min = Math.min(...visiblePrices, ...levels.map((level) => level.value));
    const max = Math.max(...visiblePrices, ...levels.map((level) => level.value));
    const range = max - min || 1;
    const pointData = visiblePrices.map((price, index) => {
      const x = padding + (index / (visiblePrices.length - 1)) * (width - padding * 2);
      const y = height - padding - ((price - min) / range) * (height - padding * 2);
      return { x, y, price, timestamp: visibleTimestamps[index], sma20: sma20[index], sma50: sma50[index] };
    });
    const points = pointData.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`);
    const line = (kind === "step" ? points.flatMap((point, index) => index === 0 ? [point] : [`${pointData[index].x},${pointData[index - 1].y}`, point]) : points).join(" ");
    return { min, max, range, pointData, line, area: `${padding},${height - padding} ${line} ${width - padding},${height - padding}`, rising: visiblePrices[visiblePrices.length - 1] >= visiblePrices[0] };
  }, [kind, levels, sma20, sma50, visiblePrices, visibleTimestamps]);
  const { min, max, range, pointData, line, area, rising } = plotData;
  const hovered = hoveredIndex === null ? null : pointData[hoveredIndex];
  const hoveredStudies = useMemo(() => {
    if (hoveredIndex === null || studies.length === 0) return [];
    return studies.flatMap((name) => studySeries(name, visiblePrices, [])
      .map((line) => ({ name, label: line.label, value: line.values[hoveredIndex] }))
      .filter((item): item is { name: StudyName; label: string; value: number } => item.value !== null && item.value !== undefined && Number.isFinite(item.value)))
      .slice(0, 8);
  }, [hoveredIndex, studies, visiblePrices]);
  if (prices.length < 2) return null;
  const updateHoverFromPointer = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const index = nearestPointIndex(((event.clientX - rect.left) / rect.width) * width, width, padding, visiblePrices.length);
    setHoveredIndex(index);
  };
  const averageLine = (window: number, color: string) => pointData.filter((point) => (window === 20 ? point.sma20 : point.sma50) !== null).map((point) => `${point.x.toFixed(1)},${(height - padding - (((window === 20 ? point.sma20 : point.sma50) as number - min) / range) * (height - padding * 2)).toFixed(1)}`).join(" ");
  return <div className="price-chart" aria-label="Trajetória histórica do preço"><div className="chart-toolbar" role="group" aria-label="Período e camadas do gráfico">{showPeriod && ([['1m', "1 mês"], ['3m', "3 meses"], ['6m', "6 meses"], ['1a', "1 ano"], ['max', "Máx."]] as const).map(([value, label]) => <button type="button" key={value} className={chartWindow === value ? "active" : ""} aria-pressed={chartWindow === value} onClick={() => { setChartWindow(value); setHoveredIndex(null); }}>{label}</button>)}<button type="button" className={showMovingAverages ? "active" : ""} aria-pressed={showMovingAverages} onClick={() => setShowMovingAverages((visible) => !visible)}>Médias</button></div><div className="chart-canvas" onMouseMove={updateHoverFromPointer} onMouseLeave={() => setHoveredIndex(null)}><svg viewBox={`0 0 ${width} ${height}`} role="img"><defs><linearGradient id={`chart-fill-${gradientId}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={rising ? "#7c3aed" : "#d97706"} stopOpacity=".28" /><stop offset="100%" stopColor={rising ? "#7c3aed" : "#d97706"} stopOpacity="0" /></linearGradient></defs>{levels.map((level) => { const y = height - padding - ((level.value - min) / range) * (height - padding * 2); return <g key={level.label}><line x1={padding} x2={width - padding} y1={y} y2={y} stroke={level.color} strokeDasharray="5 4" strokeWidth="1.5" /><text x={width - padding} y={y - 4} textAnchor="end" fill={level.color} fontSize="10">{level.label} {level.value.toFixed(2)}</text></g>; })}{kind === "baseline" && <line x1={padding} x2={width - padding} y1={pointData[0].y} y2={pointData[0].y} stroke="currentColor" strokeDasharray="4 4" />}{kind === "area" && <path d={`M ${area}`} fill={`url(#chart-fill-${gradientId})`} />}{kind === "columns" ? pointData.map(({ x, y }, index) => <line key={index} x1={x} x2={x} y1={y} y2={height - padding} stroke="#6d28d9" strokeWidth={Math.min(12, width / pointData.length / 2)} />) : kind !== "scatter" && <polyline points={line} fill="none" stroke={rising ? "#6d28d9" : "#b45309"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}{showMovingAverages && <><polyline points={averageLine(20, "#0891b2")} fill="none" stroke="#0891b2" strokeWidth="1.8" strokeDasharray="5 3" /><polyline points={averageLine(50, "#16a34a")} fill="none" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="2 3" /></>}{studies.length > 0 && <StudyOverlay selected={studies} prices={visiblePrices} candles={[]} width={width} height={height} min={min} max={max} padding={padding} />}{hovered && <><line x1={hovered.x} x2={hovered.x} y1={padding} y2={height - padding} stroke="#6d28d9" strokeDasharray="3 4" opacity=".55" /><circle cx={hovered.x} cy={hovered.y} r="5" fill="#fff" stroke="#6d28d9" strokeWidth="3" /></>}{(kind === "markers" || kind === "scatter") && pointData.map(({ x, y }, index) => <circle key={index} cx={x} cy={y} r={Math.min(3, 200 / pointData.length)} fill="#6d28d9" />)}{pointData.map((point, index) => <circle key={`${index}-${point.price}`} cx={point.x} cy={point.y} r="7" fill="transparent" tabIndex={0} onFocus={() => setHoveredIndex(index)} onBlur={() => setHoveredIndex(null)} aria-label={`Observação ${index + 1}: ${formatMoney(point.price)}${point.timestamp ? ` · ${formatChartTimestamp(point.timestamp)}` : ""}`}><title>{point.timestamp ? `${point.timestamp.length <= 10 ? formatDate(point.timestamp) : formatIntradayTimestamp(point.timestamp)} · ${formatMoney(point.price)}` : formatMoney(point.price)}</title></circle>)}</svg>{hovered && <div className="chart-tooltip" style={{ left: `${(hovered.x / width) * 100}%`, top: `${(hovered.y / height) * 100}%` }}><strong>{formatMoney(hovered.price)}</strong>{hovered.timestamp && <span>{formatChartTimestamp(hovered.timestamp)}</span>}{showMovingAverages && <span>MM20 {formatMoney(hovered.sma20)} · MM50 {formatMoney(hovered.sma50)}</span>}{hoveredStudies.length > 0 && <span>Métricas: {hoveredStudies.map((item) => `${item.name} ${item.value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`).join(" · ")}</span>}<span>observação {((prices.length - visiblePrices.length) + (hoveredIndex ?? 0) + 1)} de {prices.length}</span></div>}</div>{showMovingAverages && <div className="chart-legend"><span><i className="legend-price" />preço</span><span><i className="legend-mm20" />MM20</span><span><i className="legend-mm50" />MM50</span></div>}<div className="chart-caption"><span>mín. {formatMoney(min)}</span><strong>{rising ? "trajetória de alta" : "trajetória de queda"}</strong><span>máx. {formatMoney(max)}</span></div></div>;
}

type QuickOrderTarget = { ticker: string; side: "buy" | "sell"; price: number | null; source?: "cockpit" | "intraday"; marketContext?: PaperMarketContext; clientOrderId?: string };
type OpenQuickOrder = (target: QuickOrderTarget) => void;

function CockpitTradePlanSummary({ plan, ticker }: { plan: PreparedTradePlan | null | undefined; ticker: string }) {
  const summary = buildTradePlanSummary(plan, ticker);
  if (!summary) return null;
  return <section className="cockpit-trade-plan-summary" aria-label="Plano educativo no gráfico">
    <div className="cockpit-trade-plan-heading"><div><span className="eyebrow">plano educativo</span><strong>{summary.sideLabel} · {summary.ticker}</strong></div><span className="cockpit-trade-plan-ratio">R:R {summary.rewardRisk.toFixed(2)}</span></div>
    <div className="cockpit-trade-plan-levels"><span><b>Entrada</b>{formatMoney(summary.entryPrice)}</span><span><b>Stop</b>{formatMoney(summary.stopPrice)}</span><span><b>Alvo</b>{formatMoney(summary.targetPrice)}</span></div>
    <div className="cockpit-trade-plan-risk"><span>{summary.quantity} unid.</span><span>Risco/unid. {formatMoney(summary.riskPerUnit)}</span><span>Perda máx. {formatMoney(summary.maxLoss)}</span><span>Custo {formatMoney(summary.estimatedCost)}</span></div>
    <p className="cockpit-trade-plan-execution"><b>Modelo:</b> {summary.executionModel}</p>
    {(summary.entryReason || summary.invalidation) && <p>{summary.entryReason && <>Motivo: {summary.entryReason}</>}{summary.entryReason && summary.invalidation && " · "}{summary.invalidation && <>Invalidação: {summary.invalidation}</>}</p>}
  </section>;
}

function CockpitFlowProxy({ snapshot }: { snapshot: CockpitFlowProxy }) {
  const classificationLabel = snapshot.classification === "comprador" ? "pressão compradora" : snapshot.classification === "vendedor" ? "pressão vendedora" : "pressão neutra";
  return <section className={`cockpit-flow-proxy cockpit-flow-${snapshot.classification}`} aria-label="Fluxo observado por candles">
    <div className="cockpit-flow-heading"><div><span className="eyebrow">fluxo observado</span><strong>{classificationLabel}</strong></div><span className="cockpit-flow-badge">proxy de candles</span></div>
    <div className="cockpit-flow-metrics"><span>Volume atual<strong>{snapshot.volume.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}</strong></span><span>vs. média<strong>{snapshot.volume_ratio === null ? "n/d" : `${snapshot.volume_ratio.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}x`}</strong></span><span>Corpo / amplitude<strong>{snapshot.body_pct_range.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</strong></span><span>Amplitude<strong>{snapshot.range_pct_price.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%</strong></span></div>
    <p>{snapshot.warning}</p>
  </section>;
}

function CockpitSourceComparison({ comparison }: { comparison: CockpitSourceComparison }) {
  const gate = comparison.consistency_gate;
  return <section className="cockpit-source-comparison" aria-label="Comparação das fontes de mercado"><div className="cockpit-flow-heading"><div><span className="eyebrow">confiança da fonte</span><strong>{gate?.status === "ready" ? `fonte selecionada: ${gate.selected_source ?? "principal"}` : gate?.status === "blocked" ? "consistência bloqueada" : comparison.comparable && comparison.price_delta_pct !== null ? `diferença de ${comparison.price_delta_pct.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}%` : "fontes não comparáveis"}</strong></div><span className="cockpit-flow-badge">somente leitura</span></div><div className="cockpit-source-list">{comparison.sources.map((source) => <div className="cockpit-source-row" key={`${source.role}-${source.provider}`}><strong>{source.role === "principal" ? "Principal" : "Fallback"}</strong><span>{source.source ?? source.provider}</span>{source.status === "ok" ? <><span>{source.last_price === null ? "n/d" : formatMoney(source.last_price)}</span><small>{source.observations} obs. · {source.last_timestamp ?? "horário n/d"}</small></> : <small className="negative-value">indisponível: {source.error ?? "erro não informado"}</small>}</div>)}</div>{gate?.reasons && <p className={gate.status === "blocked" ? "negative-value" : undefined}>{gate.reasons.join(" · ")}</p>}<p>{comparison.warning}</p></section>;
}

function CockpitPricePlot({ prices, timestamps = [], ticker, period, interval = "5m", lastPrice = null, onQuickOrder, preferenceKey, tradePlan = null, marketContext }: { prices: number[]; timestamps?: string[]; ticker: string; period?: string; interval?: string; lastPrice?: number | null; onQuickOrder: OpenQuickOrder; preferenceKey: string; tradePlan?: PreparedTradePlan | null; marketContext?: PaperMarketContext }) {
  const plotPreferenceKey = `${preferenceKey}:v2`;
  const [savedPlot] = useState(() => readCockpitPreference<{
    kind?: PricePlotKind | CandleStyle | "heikin-ashi" | "line-break" | "kagi" | "renko" | "range" | "point-figure"; showIndicators?: boolean; plotSize?: string; zoom?: number; studies?: StudyName[]; aggregateSize?: string; aggregateReversalBoxes?: string;
  } | null>(plotPreferenceKey, null));
  const [kind, setKind] = useState<PricePlotKind | CandleStyle | "heikin-ashi" | "line-break" | "kagi" | "renko" | "range" | "point-figure">(savedPlot?.kind ?? "candles");
  const [showIndicators, setShowIndicators] = useState(savedPlot?.showIndicators ?? false);
  const [plotSize, setPlotSize] = useState(savedPlot?.plotSize ?? "normal");
  const [zoom, setZoom] = useState(savedPlot?.zoom ?? 1);
  const [windowEnd, setWindowEnd] = useState<number | null>(null);
  const [studies, setStudies] = useState<StudyName[]>(savedPlot?.studies ?? []);
  const [aggregateSize, setAggregateSize] = useState(savedPlot?.aggregateSize ?? "");
  const [aggregateReversalBoxes, setAggregateReversalBoxes] = useState(savedPlot?.aggregateReversalBoxes ?? "3");
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [clearDrawingsRequest, setClearDrawingsRequest] = useState(0);
  const [intradayPeriod, setIntradayPeriod] = useState<IntradayWindow>(() => normalizeIntradayWindow(period));
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [replayRunning, setReplayRunning] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const expansionRequest = useRef<{ observations: number; end: number } | null>(null);
  const paperOrderAvailable = canOpenPaperOrder(marketContext);
  const paperOrderBlockReason = paperOrderAvailabilityReason(marketContext);
  const quickActions = buildCockpitMobileActions({ dataReady: paperOrderAvailable, planReady: Boolean(tradePlan), preflightReady: true, orderStatus: null });
  useEffect(() => {
    setIntradayPeriod(normalizeIntradayWindow(period));
    setWindowEnd(null);
    setReplayIndex(null);
    setReplayRunning(false);
  }, [period, ticker]);
  useEffect(() => {
    writeCockpitPreference(plotPreferenceKey, { kind, showIndicators, plotSize, zoom, studies, aggregateSize, aggregateReversalBoxes });
  }, [plotPreferenceKey, kind, showIndicators, plotSize, zoom, studies, aggregateSize, aggregateReversalBoxes]);
  const [intraday, setIntraday] = useState<DayTradePayload | null>(null);
  const [candleError, setCandleError] = useState("");
  const plot = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; end: number; width: number; count: number; pointerId: number } | null>(null);
  const panFrame = useRef<number | null>(null);
  const pendingPanEnd = useRef<number | null>(null);
  const isIntradayPricePlot = PRICE_PLOT_KINDS.includes(kind as PricePlotKind);
  const isAggregated = kind === "line-break" || kind === "kagi" || kind === "renko" || kind === "range" || kind === "point-figure";
  const aggregatedKind = kind === "kagi" || kind === "renko" || kind === "range" || kind === "point-figure" ? kind as AggregatedChartKind : null;
  const aggregateSettings = useMemo(() => aggregatedKind ? resolveAggregatedChartSettings(aggregatedKind, aggregateSize, aggregateReversalBoxes) : null, [aggregateReversalBoxes, aggregateSize, aggregatedKind]);
  const needsIntraday = shouldRenderIntradayChart(kind, studies) || (interval !== "1d" && isIntradayPricePlot);
  const usesIntraday = needsIntraday;
  const rawCandles = intraday?.snapshot.candles;
  const candles = useMemo(() => {
    if (kind === "heikin-ashi") return heikinAshi(rawCandles ?? []);
    if (kind === "line-break") return threeLineBreak(prices, timestamps);
    const source = rawCandles?.length ? rawCandles.map((candle) => candle.close) : prices;
    const sourceTimestamps = rawCandles?.length ? rawCandles.map((candle) => candle.timestamp ?? "") : timestamps;
    if (kind === "kagi") return kagi(source, aggregateSettings?.reversalPct ?? 0.01, sourceTimestamps);
    if (kind === "renko") return renko(source, aggregateSettings?.brickSize, sourceTimestamps);
    if (kind === "range") return rangeBars(source, aggregateSettings?.brickSize, sourceTimestamps);
    if (kind === "point-figure") return pointAndFigure(source, aggregateSettings?.brickSize, aggregateSettings?.reversalBoxes ?? 3, sourceTimestamps);
    return rawCandles ?? [];
  }, [aggregateSettings, kind, rawCandles, prices, timestamps]);
  const tradePlanLevels = useMemo(() => buildTradePlanLevels(tradePlan, ticker), [ticker, tradePlan]);
  const observations = needsIntraday || isAggregated ? candles.length : prices.length;

  useEffect(() => {
    if (!needsIntraday) return;
    const controller = new AbortController();
    setIntraday(null);
    setCandleError("");
    fetch("/api/daytrade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker, period: intradayPeriod, interval, capital: 10000 }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json() as DayTradePayload & { detail?: unknown };
        if (!response.ok) throw new Error(readableDetail(data.detail) || "Falha ao carregar candles intraday.");
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const request = expansionRequest.current;
        if (request) {
          const addedObservations = Math.max(0, data.snapshot.candles.length - request.observations);
          setWindowEnd(Math.min(data.snapshot.candles.length, Math.max(2, request.end + addedObservations)));
          expansionRequest.current = null;
        }
        setIntraday(data);
      })
      .catch((error: Error) => { if (!controller.signal.aborted) setCandleError(error.message); });
    return () => controller.abort();
  }, [needsIntraday, ticker, interval, intradayPeriod]);

  useEffect(() => {
    const element = plot.current;
    if (!element) return;
    function zoomChart(event: WheelEvent) {
      if (!event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      const limit = Math.max(1, observations / 2);
      setZoom((current) => Math.max(1, Math.min(limit, current * (event.deltaY < 0 ? 1.25 : 0.8))));
    }
    element.addEventListener("wheel", zoomChart, { passive: false });
    return () => element.removeEventListener("wheel", zoomChart);
  }, [observations]);

  const count = Math.max(2, Math.round(observations / zoom));
  const baseEnd = Math.min(observations, Math.max(count, windowEnd ?? observations));
  const end = replayIndex === null ? baseEnd : clampReplayIndex(replayIndex, observations, count);
  const start = Math.max(0, end - count);
  const visibleMetricCandles = useMemo(() => needsIntraday ? (rawCandles ?? []).slice(start, end) : [], [end, needsIntraday, rawCandles, start]);
  const visibleMetricPrices = useMemo(() => needsIntraday ? visibleMetricCandles.map((candle) => candle.close) : (isAggregated ? candles.slice(start, end).map((candle) => candle.close) : prices.slice(start, end)), [candles, end, isAggregated, needsIntraday, prices, start, visibleMetricCandles]);
  const visibleMetricVolume = useMemo(() => needsIntraday ? visibleMetricCandles.map((candle) => candle.volume) : undefined, [needsIntraday, visibleMetricCandles]);
  const indicators = useMemo(() => calculateIndicators(visibleMetricPrices, visibleMetricVolume), [visibleMetricPrices, visibleMetricVolume]);
  const visibleStudySeries = useMemo(() => selectVisibleStudySeries({
    mode: needsIntraday ? "intraday" : isAggregated ? "aggregated" : "historical",
    prices,
    candles: needsIntraday ? (rawCandles ?? []) : candles,
    start,
    end,
  }), [candles, end, isAggregated, needsIntraday, prices, rawCandles, start]);
  const historicalTimeTicks = useMemo(() => {
    if (needsIntraday || timestamps.length === 0) return [];
    const visible = timestamps.slice(start, end).filter(Boolean);
    if (visible.length === 0) return [];
    const indexes = Array.from(new Set([0, Math.floor((visible.length - 1) / 2), visible.length - 1]));
    return indexes.map((index) => {
      const timestamp = visible[index];
      return timestamp.length <= 10 ? formatDate(timestamp) : formatIntradayTimestamp(timestamp);
    });
  }, [end, start, timestamps, usesIntraday]);
  useEffect(() => {
    setWindowEnd((current) => current === null ? null : Math.min(observations, Math.max(count, current)));
  }, [observations, count]);
  useEffect(() => {
    if (!contextMenu) return;
    const closeContextMenu = () => setContextMenu(null);
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setContextMenu(null); };
    document.addEventListener("pointerdown", closeContextMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("pointerdown", closeContextMenu); document.removeEventListener("keydown", closeOnEscape); };
  }, [contextMenu]);
  useEffect(() => {
    if (!replayRunning) return;
    const timer = window.setInterval(() => {
      setReplayIndex((current) => {
        const next = nextReplayIndex(current ?? Math.max(count, 2), observations);
        setWindowEnd(next.index);
        if (next.finished) setReplayRunning(false);
        return next.index;
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [count, observations, replayRunning]);
  useEffect(() => {
    if (replayIndex !== null && observations > 0 && replayIndex > observations) setReplayIndex(observations);
  }, [observations, replayIndex]);
  const startReplay = () => {
    const initial = clampReplayIndex(Math.min(baseEnd, Math.max(count, 2)), observations, count);
    setReplayIndex(initial >= observations ? count : initial);
    setWindowEnd(initial >= observations ? count : initial);
    setReplayRunning(true);
  };
  const resetReplay = () => {
    setReplayRunning(false);
    setReplayIndex(null);
    setWindowEnd(null);
  };
  const flushPan = () => {
    panFrame.current = null;
    const nextEnd = pendingPanEnd.current;
    pendingPanEnd.current = null;
    if (nextEnd !== null) setWindowEnd((current) => current === nextEnd ? current : nextEnd);
  };
  const beginPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || observations <= count || event.target instanceof HTMLButtonElement || event.target instanceof HTMLSelectElement) return;
    const width = event.currentTarget.clientWidth || 1;
    drag.current = { x: event.clientX, end, width, count, pointerId: event.pointerId };
    setIsPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const movePan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || !plot.current) return;
    event.preventDefault();
    const items = Math.round((event.clientX - drag.current.x) / drag.current.width * drag.current.count);
    // Dragging right reveals older candles; dragging left advances the timeline.
    const nextEnd = Math.min(observations, Math.max(count, drag.current.end - items));
    const nextWindow = nextIntradayWindow(intradayPeriod);
    if (needsIntraday && start === 0 && nextEnd <= count && nextWindow && !expansionRequest.current) {
      expansionRequest.current = { observations, end: nextEnd };
      setIntradayPeriod(nextWindow);
    }
    pendingPanEnd.current = nextEnd;
    if (panFrame.current === null) panFrame.current = window.requestAnimationFrame(flushPan);
  };
  const finishPan = (event?: ReactPointerEvent<HTMLDivElement>) => {
    if (event && drag.current?.pointerId === event.pointerId && event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (panFrame.current !== null) window.cancelAnimationFrame(panFrame.current);
    panFrame.current = null;
    flushPan();
    drag.current = null;
    setIsPanning(false);
  };
  return <div>
    <div className="cockpit-chart-filters">
      <label>Tipo de gráfico<select value={kind} onChange={(event) => { setKind(event.target.value as typeof kind); setZoom(1); }}>
        <option value="line">Linhas</option>
        <option value="markers">Linhas de Vértice</option>
        <option value="step">Etapas</option>
        <option value="area">Área</option>
        <option value="columns">Colunas de fechamento</option>
        <option value="baseline">Linha Base</option>
        <option value="scatter">Diagrama Dispersão</option>
        <option value="candles">Candles</option>
        <option value="bars">Barras</option>
        <option value="colored-bars">Barras Coloridas</option>
        <option value="hollow">Hollow Candles</option>
        <option value="volume-candles">Volume Candles</option>
        <optgroup label="Gráficos agregados">
          <option value="heikin-ashi">Heikin Ashi</option>
          <option value="line-break">Quebra de Linha</option>
          <option value="kagi">Kagi</option>
          <option value="renko">Renko</option>
          <option value="range">Range</option>
          <option value="point-figure">Ponto e Figura</option>
        </optgroup>
      </select></label>
      <label>Altura do gráfico<select value={plotSize} onChange={(event) => setPlotSize(event.target.value)}>
        <option value="compact">Compacta</option>
        <option value="normal">Normal</option>
        <option value="large">Ampliada</option>
      </select></label>
      <CockpitStudyPicker selected={studies} onChange={setStudies} compact />
      <button type="button" className="text-button" onClick={() => setZoom(1)}>Restaurar zoom</button>
      <div className="cockpit-replay-controls" role="group" aria-label="Replay educativo">
        <span>Replay</span>
        {!replayRunning ? <button type="button" onClick={startReplay} disabled={observations < 2}>{replayIndex === null ? "Iniciar" : "Continuar"}</button> : <button type="button" onClick={() => setReplayRunning(false)}>Pausar</button>}
        <button type="button" onClick={resetReplay} disabled={replayIndex === null}>Reiniciar</button>
      </div>
      {aggregatedKind && <div className="cockpit-aggregate-settings" role="group" aria-label="Parâmetros do gráfico agregado">
        <label>{aggregatedKind === "kagi" ? "Reversão %" : "Tamanho do bloco"}<input type="number" min="0" step="any" value={aggregateSize} onChange={(event) => { setAggregateSize(event.target.value); setZoom(1); }} placeholder="Auto" /></label>
        {aggregatedKind === "point-figure" && <label>Caixas para reversão<input type="number" min="1" step="1" value={aggregateReversalBoxes} onChange={(event) => { setAggregateReversalBoxes(event.target.value); setZoom(1); }} /></label>}
      </div>}
    </div>
    {showIndicators && <dl className="cockpit-plot-indicators">
      <div><dt>MM20</dt><dd>{formatMoney(indicators.sma20)}</dd></div>
      <div><dt>EMA9</dt><dd>{formatMoney(indicators.ema9)}</dd></div>
      <div><dt>RSI14</dt><dd>{formatNumber(indicators.rsi)}</dd></div>
      {usesIntraday ? <>
        <div><dt>VWAP visível</dt><dd>{formatMoney(indicators.vwap)}</dd></div>
        <div><dt>ATR visível</dt><dd>{formatMoney(indicators.atr)}</dd></div>
      </> : <div><dt>Linha MACD (12, 26)</dt><dd>{formatNumber(indicators.macd)}</dd></div>}
    </dl>}
    {(isIntradayPricePlot || !needsIntraday) && <div className="chart-quick-actions" role="group" aria-label="Ações rápidas do gráfico"><span className="chart-quick-actions-label">Paper</span><button type="button" className="chart-quick-buy" aria-label="Comprar no paper trading" title={quickActions.buy.disabled ? "Prepare o plano e confirme os dados antes de simular" : "Abrir compra simulada"} disabled={quickActions.buy.disabled} onClick={() => onQuickOrder({ ticker, side: "buy", price: lastPrice ?? prices[prices.length - 1] ?? null, source: "cockpit", marketContext })}>C</button><button type="button" className="chart-quick-sell" aria-label="Vender no paper trading" title={quickActions.sell.disabled ? "Prepare o plano e confirme os dados antes de simular" : "Abrir venda simulada"} disabled={quickActions.sell.disabled} onClick={() => onQuickOrder({ ticker, side: "sell", price: lastPrice ?? prices[prices.length - 1] ?? null, source: "cockpit", marketContext })}>V</button></div>}
    <div ref={plot} className={`cockpit-plot${isPanning ? " is-panning" : ""}`} data-size={plotSize} onPointerDown={beginPan} onPointerMove={movePan} onPointerUp={finishPan} onPointerCancel={finishPan} onLostPointerCapture={() => finishPan()} onContextMenu={(event) => {
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      const menuWidth = Math.min(240, Math.max(190, window.innerWidth - 24));
      const menuHeight = 150;
      setContextMenu({
        x: Math.max(8, Math.min(rect.width - menuWidth - 8, event.clientX - rect.left)),
        y: Math.max(8, Math.min(rect.height - menuHeight - 8, event.clientY - rect.top)),
      });
    }}>
      <CockpitTradePlanSummary plan={tradePlan} ticker={ticker} />
      {isAggregated ? (
        candles.length >= 2 ? <ChartWithStudies candles={candles.slice(start, end)} studies={studies} levels={tradePlanLevels} chartLabel={`${kind === "line-break" ? "Quebra de Linha" : kind === "point-figure" ? "Ponto e Figura" : kind[0].toUpperCase() + kind.slice(1)} · série agregada`} />
          : <p className="cockpit-empty">Histórico insuficiente para formar blocos agregados.</p>
      ) : needsIntraday ? (
        candleError ? <div className="cockpit-candle-fallback">
          <p className="cockpit-empty" role="alert"><strong>Intraday indisponível para {ticker}</strong><span>{candleError}</span><small>O gráfico abaixo usa somente o histórico disponível; ele não representa cotação executável.</small></p>
          {prices.length >= 2 && <PriceChart prices={prices.slice(start, end)} timestamps={timestamps.slice(start, end)} kind="line" showPeriod={false} studies={[]} levels={tradePlanLevels} />}
        </div>
          : intraday ? <>
            <p className="field-help">{intraday.ticker} · janela {intraday.period}{intraday.period !== intradayPeriod ? ` · solicitada ${intradayPeriod}` : ""} · {intraday.interval} · Último candle: {formatIntradayDate(intraday.snapshot.last_timestamp)}</p>
            {kind === "volume-candles" && !rawCandles?.some((candle) => Number.isFinite(candle.volume) && candle.volume > 0)
              ? <p>Volume indisponível para o intervalo.</p>
            : candles.length >= 2 ? isIntradayPricePlot
              ? <PriceChart prices={candles.slice(start, end).map((candle) => candle.close)} timestamps={candles.slice(start, end).map((candle) => candle.timestamp ?? "")} kind={kind as PricePlotKind} showPeriod={false} studies={studies} levels={tradePlanLevels} />
              : <ChartWithStudies candles={candles.slice(start, end)} studies={studies} levels={tradePlanLevels} style={kind === "heikin-ashi" ? "candles" : kind as CandleStyle} chartLabel={kind === "heikin-ashi" ? "Heikin Ashi · preços calculados" : undefined} ticker={ticker} lastPrice={intraday.snapshot.last_price} marketContext={{ data_state: "ready", quality: intraday.data_trust.quality, executable_quote: intraday.data_trust.executable_quote, candle_count: intraday.data_trust.candle_count, timestamp_precision: "intraday", freshness: intraday.data_trust.freshness, last_timestamp: intraday.data_trust.last_timestamp, source: intraday.data_trust.source, session_status: intraday.data_trust.session_status }} quickOrderSource="cockpit" onQuickOrder={onQuickOrder} />
              : <p>Histórico intraday insuficiente.</p>}
          </> : <p role="status">Carregando candles de {ticker}…</p>
      ) : prices.length >= 2 ? (
        <><PriceChart prices={prices.slice(start, end)} timestamps={timestamps.slice(start, end)} kind={kind as PricePlotKind} showPeriod={false} studies={studies} levels={tradePlanLevels} />{historicalTimeTicks.length > 0 && <div className="cockpit-time-axis" aria-label="Datas visíveis no gráfico">{historicalTimeTicks.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>}</>
      ) : <p className="cockpit-empty">Histórico insuficiente para este tipo de gráfico.</p>}
      <CockpitStudies selected={studies} onChange={setStudies}
        prices={visibleStudySeries.prices}
        candles={visibleStudySeries.candles}
        error={candleError} />
      <CockpitDrawingPalette preferenceKey={preferenceKey} showIndicators={showIndicators} onToggleIndicators={() => setShowIndicators((visible) => !visible)} clearRequest={clearDrawingsRequest} />
      {contextMenu && <div className="cockpit-chart-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} role="menu" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" className="quick-order-buy" role="menuitem" disabled={!paperOrderAvailable} title={paperOrderAvailable ? "Abrir compra simulada" : `Simulação indisponível: ${paperOrderBlockReason ?? "contexto de mercado não validado"}`} onClick={() => { setContextMenu(null); onQuickOrder({ ticker, side: "buy", price: lastPrice ?? prices[prices.length - 1] ?? null, source: "cockpit", marketContext }); }}>{paperOrderAvailable ? "Comprar" : `Compra indisponível · ${paperOrderBlockReason ?? "dados não validados"}`}</button>
        <button type="button" className="quick-order-sell" role="menuitem" disabled={!paperOrderAvailable} title={paperOrderAvailable ? "Abrir venda simulada" : `Simulação indisponível: ${paperOrderBlockReason ?? "contexto de mercado não validado"}`} onClick={() => { setContextMenu(null); onQuickOrder({ ticker, side: "sell", price: lastPrice ?? prices[prices.length - 1] ?? null, source: "cockpit", marketContext }); }}>{paperOrderAvailable ? "Vender" : `Venda indisponível · ${paperOrderBlockReason ?? "dados não validados"}`}</button>
        <span className="drawing-palette-separator" />
        <button type="button" role="menuitem" onClick={() => { setClearDrawingsRequest((value) => value + 1); setContextMenu(null); }}>Limpar todos os desenhos</button>
        <button type="button" role="menuitem" onClick={() => { setStudies([]); setShowIndicators(false); setContextMenu(null); }}>Limpar todas as métricas</button>
      </div>}
    </div>
  </div>;
}

function ChartWithStudies({ candles, studies, levels = [], style, chartLabel, ticker, lastPrice, marketContext, onQuickOrder, quickOrderSource = "intraday" }: { candles: Array<{ timestamp?: string; open: number; high: number; low: number; close: number; volume?: number }>; studies: StudyName[]; levels?: Array<{ label: string; value: number; color: string }>; style?: CandleStyle; chartLabel?: string; ticker?: string; lastPrice?: number | null; marketContext?: PaperMarketContext; onQuickOrder?: OpenQuickOrder; quickOrderSource?: "cockpit" | "intraday" }) {
  const width = 720;
  const height = 300;
  const padding = 18;
  const { min, max } = useMemo(() => ({ min: Math.min(...candles.map((candle) => candle.low), ...levels.map((level) => level.value)), max: Math.max(...candles.map((candle) => candle.high), ...levels.map((level) => level.value)) }), [candles, levels]);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const paperOrderAvailable = Boolean(onQuickOrder && ticker && canOpenPaperOrder(marketContext));
  const paperOrderBlockReason = paperOrderAvailabilityReason(marketContext);
  useEffect(() => {
    const closeMenu = (event: PointerEvent) => { if (!(event.target instanceof Element) || !event.target.closest(".intraday-chart-context-menu")) setContextMenu(null); };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setContextMenu(null); };
    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("pointerdown", closeMenu); document.removeEventListener("keydown", closeOnEscape); };
  }, []);
  return <div className="chart-with-studies">
    <div className="chart-quick-actions" aria-label="Ações rápidas do gráfico">
      <span className="chart-quick-actions-label">Paper</span>
      <button type="button" className="chart-quick-buy" aria-label="Comprar no paper trading" title={paperOrderAvailable ? "Abrir compra simulada" : `Compra indisponível · ${paperOrderBlockReason ?? "dados não validados"}`} disabled={!paperOrderAvailable} onClick={() => onQuickOrder?.({ ticker: ticker!, side: "buy", price: lastPrice ?? candles[candles.length - 1]?.close ?? null, source: quickOrderSource, marketContext })}>C</button>
      <button type="button" className="chart-quick-sell" aria-label="Vender no paper trading" title={paperOrderAvailable ? "Abrir venda simulada" : `Venda indisponível · ${paperOrderBlockReason ?? "dados não validados"}`} disabled={!paperOrderAvailable} onClick={() => onQuickOrder?.({ ticker: ticker!, side: "sell", price: lastPrice ?? candles[candles.length - 1]?.close ?? null, source: quickOrderSource, marketContext })}>V</button>
    </div>
    <div className="intraday-chart-context-target" onContextMenu={(event) => {
      if (!onQuickOrder || !ticker) return;
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      const menuWidth = Math.min(240, Math.max(190, window.innerWidth - 24));
      const menuHeight = 110;
      setContextMenu({ x: Math.max(8, Math.min(rect.width - menuWidth - 8, event.clientX - rect.left)), y: Math.max(8, Math.min(rect.height - menuHeight - 8, event.clientY - rect.top)) });
    }}>
    <IntradayChart candles={candles} levels={levels} style={style} chartLabel={chartLabel} studies={studies} showQuickActions={false} />
      {contextMenu && <div className="cockpit-chart-context-menu intraday-chart-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} role="menu" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" className="quick-order-buy" role="menuitem" disabled={!paperOrderAvailable} onClick={() => { setContextMenu(null); onQuickOrder?.({ ticker: ticker!, side: "buy", price: lastPrice ?? candles[candles.length - 1]?.close ?? null, source: quickOrderSource, marketContext }); }}>{paperOrderAvailable ? "Comprar" : `Compra indisponível · ${paperOrderBlockReason ?? "dados não validados"}`}</button>
        <button type="button" className="quick-order-sell" role="menuitem" disabled={!paperOrderAvailable} onClick={() => { setContextMenu(null); onQuickOrder?.({ ticker: ticker!, side: "sell", price: lastPrice ?? candles[candles.length - 1]?.close ?? null, source: quickOrderSource, marketContext }); }}>{paperOrderAvailable ? "Vender" : `Venda indisponível · ${paperOrderBlockReason ?? "dados não validados"}`}</button>
      </div>}
    </div>
    {studies.length > 0 && <svg className="study-overlay" viewBox={`0 0 ${width} ${height}`} aria-hidden="true"><StudyOverlay selected={studies} prices={[]} candles={candles.map((candle) => ({ ...candle, volume: candle.volume ?? 0 }))} width={width} height={height - 55} min={min} max={max} padding={padding} /></svg>}
  </div>;
}

function PinnedMarketCard({ ticker, period, interval, refreshSeconds, onQuickOrder, preferenceKey, onRemove, onOpenAnalysis }: { ticker: string; period: string; interval: string; refreshSeconds: CockpitRefreshSeconds; onQuickOrder: OpenQuickOrder; preferenceKey: string; onRemove?: () => void; onOpenAnalysis?: () => void }) {
  const [market, setMarket] = useState<CockpitMarketView | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const refresh = createPollingController<CockpitMarketView>({
      intervalMs: refreshSeconds * 1000,
      load: async () => {
        const params = new URLSearchParams({ ticker, period, interval });
        const response = await fetch(`/api/cockpit/market?${params}`);
        const payload = await response.json().catch(() => ({})) as { detail?: unknown } & Partial<CockpitMarketView>;
        if (!response.ok) throw new Error(readableDetail(payload.detail) || `Falha ao carregar ${ticker} (HTTP ${response.status}).`);
        return payload as CockpitMarketView;
      },
      onData: (data) => { setMarket(data); setError(""); },
      onError: (reason) => setError(reason instanceof Error ? reason.message : `Falha ao atualizar ${ticker}.`),
    });
    refresh.start();
    return () => refresh.stop();
  }, [interval, period, refreshSeconds, ticker]);

  if (error) return <section className="cockpit-pinned-error" role="alert"><strong>Dados indisponíveis para {ticker}</strong><p>{error}</p><small>Esse ativo pode não estar no histórico local, fora da sessão ou sem candles negociáveis na fonte atual.</small><div>{onOpenAnalysis && <button type="button" className="secondary-button" onClick={onOpenAnalysis}>Abrir análise histórica</button>}{onRemove && <button type="button" className="text-button" onClick={onRemove}>Remover este card</button>}</div></section>;
  if (!market) return <p role="status">Carregando histórico de {ticker}…</p>;
  const trust = buildMarketTrustSummary(market);
  return <>
      <div className={`cockpit-data-trust cockpit-data-trust-${market.data_state} cockpit-data-trust-freshness-${market.freshness}`} role="status"><strong>{trust.label}</strong><span>{trust.detail}</span></div>
      <p className="field-help">Fonte: {market.source} · Último dado: {market.last_timestamp ?? "sem data"}</p>
    <CockpitPricePlot ticker={ticker} period={period} interval={interval} prices={market.prices} timestamps={market.timestamps} lastPrice={market.last_price} onQuickOrder={onQuickOrder} preferenceKey={preferenceKey} marketContext={buildPaperMarketContext(market)} />
  </>;
}

function CockpitChartWorkspace({ market, period, interval, refreshSeconds, onPeriodChange, onIntervalChange, onRefreshSecondsChange, onQuickOrder, preferenceKey, tradePlan, capital = 10000, onPlanConfirmed, onPlanDraftChanged, clearReadOnlyReady = false }: { market: CockpitMarketView; period: string; interval: string; refreshSeconds: CockpitRefreshSeconds; onPeriodChange: (value: string) => void; onIntervalChange: (value: string) => void; onRefreshSecondsChange: (value: CockpitRefreshSeconds) => void; onQuickOrder: OpenQuickOrder; preferenceKey: string; tradePlan?: PreparedTradePlan | null; capital?: number; onPlanConfirmed?: (plan: PreparedTradePlan) => void; onPlanDraftChanged?: () => void; clearReadOnlyReady?: boolean }) {
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [localPlan, setLocalPlan] = useState<PreparedTradePlan | null>(null);
  const [clearQuote, setClearQuote] = useState<ClearQuote | null>(null);
  const [clearQuoteError, setClearQuoteError] = useState("");
  const [sourceComparison, setSourceComparison] = useState<CockpitSourceComparison | null>(null);
  const [sourceComparisonLoading, setSourceComparisonLoading] = useState(false);
  const [sourceComparisonError, setSourceComparisonError] = useState("");
  const [cockpitBrief, setCockpitBrief] = useState<DayTradePayload | null>(null);
  const [cockpitBriefLoading, setCockpitBriefLoading] = useState(false);
  const [cockpitBriefError, setCockpitBriefError] = useState("");
  const [scenarioPrefill, setScenarioPrefill] = useState<ScenarioPlanPrefill | null>(null);
  const [scenarioConfirmOpen, setScenarioConfirmOpen] = useState(false);
  const [pendingScenarioPrefill, setPendingScenarioPrefill] = useState<ScenarioPlanPrefill | null>(null);
  const visibleAtr = calculateIndicators(market.prices).atr;
  const activePlan = tradePlan ?? localPlan;
  const alertPreferenceKey = `${preferenceKey}:alerts:${market.ticker}`;
  const [hydratedAlertKey, setHydratedAlertKey] = useState("");
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [alertCondition, setAlertCondition] = useState<PriceAlertCondition>("above");
  const [alertTarget, setAlertTarget] = useState("");
  const [alertValidUntil, setAlertValidUntil] = useState("");
  const [alertNotice, setAlertNotice] = useState("");
  const [priceBrowserAlerts, setPriceBrowserAlerts] = useState(() => typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted");
  const clearFreshnessLabel = marketFreshnessLabel(clearQuote?.freshness).replace("dado ", "");
  useEffect(() => {
    setPriceAlerts(normalizePriceAlerts(readCockpitPreference(alertPreferenceKey, [])));
    setHydratedAlertKey(alertPreferenceKey);
  }, [alertPreferenceKey]);
  useEffect(() => {
    if (hydratedAlertKey === alertPreferenceKey) writeCockpitPreference(alertPreferenceKey, priceAlerts);
  }, [alertPreferenceKey, hydratedAlertKey, priceAlerts]);
  useEffect(() => {
    if (market.last_price === null || market.last_price === undefined) return;
    setPriceAlerts((current) => current.map((alert) => {
      const triggered = recordPriceAlertTrigger(alert, { price: market.last_price, timestamp: market.last_timestamp, source: market.source });
      if (!triggered) return alert;
      if (!alert.triggeredAt) {
        const message = `Alerta educativo disparado: ${alert.ticker} ${alert.condition === "above" ? "acima de" : "abaixo de"} ${formatMoney(alert.target)}.`;
        setAlertNotice(message);
        if (priceBrowserAlerts && "Notification" in window && Notification.permission === "granted") {
          new Notification(`Ações com clareza · ${alert.ticker}`, { body: `${message} Preço observado: ${formatMoney(market.last_price)}.` });
        }
      }
      return triggered;
    }));
  }, [market.last_price, market.last_timestamp, market.source, priceBrowserAlerts]);
  async function enablePriceBrowserAlerts() {
    if (!("Notification" in window)) {
      setAlertNotice("Este navegador não oferece notificações locais.");
      return;
    }
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    setPriceBrowserAlerts(permission === "granted");
    setAlertNotice(permission === "granted" ? "Notificações de preço ativadas neste navegador." : "Permissão de notificações não concedida; o alerta visual continua ativo.");
  }
  function addPriceAlert(event: FormEvent) {
    event.preventDefault();
    const target = Number(alertTarget.replace(",", "."));
    if (!Number.isFinite(target) || target <= 0) {
      setAlertNotice("Informe um preço-alvo válido para o alerta.");
      return;
    }
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}`;
    setPriceAlerts((current) => [...current, { id, ticker: market.ticker, condition: alertCondition, target, active: true, createdAt: new Date().toISOString(), ...(alertValidUntil ? { validUntil: alertValidUntil } : {}) }]);
    setAlertTarget("");
    setAlertValidUntil("");
    setAlertNotice(`Alerta educativo criado para ${market.ticker}.`);
  }
  useEffect(() => {
    if (!clearReadOnlyReady) {
      setClearQuote(null);
      setClearQuoteError("");
      return;
    }
    const refresh = createPollingController<ClearQuote>({
      intervalMs: refreshSeconds * 1000,
      load: async () => {
        const response = await fetch(`/api/broker/clear/quote?ticker=${encodeURIComponent(market.ticker)}`);
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : "cotação Clear indisponível");
        return payload as ClearQuote;
      },
      onData: (quote) => { setClearQuote(quote); setClearQuoteError(""); },
      onError: (reason) => { setClearQuote(null); setClearQuoteError(reason instanceof Error ? reason.message : "cotação Clear indisponível"); },
    });
    refresh.start();
    return () => refresh.stop();
  }, [clearReadOnlyReady, market.ticker, refreshSeconds]);
  useEffect(() => {
    if (!market.capabilities.intraday) {
      setCockpitBrief(null);
      setCockpitBriefError("");
      setCockpitBriefLoading(false);
      return;
    }
    const controller = new AbortController();
    setCockpitBriefLoading(true);
    setCockpitBriefError("");
    setCockpitBrief(null);
    fetch("/api/daytrade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker: market.ticker, period: period === "1d" ? "1d" : "5d", interval, capital }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({})) as DayTradePayload & { detail?: unknown };
        if (!response.ok) throw new Error(readableDetail(payload.detail) || `Leitura intraday indisponível (HTTP ${response.status}).`);
        return payload;
      })
      .then((payload) => { if (!controller.signal.aborted) setCockpitBrief(payload); })
      .catch((reason: Error) => { if (!controller.signal.aborted) setCockpitBriefError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setCockpitBriefLoading(false); });
    return () => controller.abort();
  }, [capital, interval, market.capabilities.intraday, market.ticker, period]);
  return (
    <section className="cockpit-chart-workspace" aria-label={`Gráfico de ${market.ticker}`}>
      <div className="cockpit-chart-toolbar">
        <div><span className="eyebrow">workspace central</span><h3>{market.ticker} · leitura técnica</h3></div>
        <div className="cockpit-chart-filters">
          <label>Período<select value={period} onChange={(event) => onPeriodChange(event.target.value)}><option value="1d">1 dia</option><option value="5d">5 dias</option><option value="1mo">1 mês</option><option value="3mo">3 meses</option><option value="6mo">6 meses</option><option value="1y">1 ano</option><option value="5y">5 anos</option></select></label>
          <label>Intervalo<select value={interval} onChange={(event) => onIntervalChange(event.target.value)}><option value="1m">1 min</option><option value="5m">5 min</option><option value="15m">15 min</option><option value="30m">30 min</option><option value="1h">1 hora</option></select></label>
          <label>Atualização<select value={refreshSeconds} onChange={(event) => onRefreshSecondsChange(normalizeCockpitRefreshSeconds(event.target.value))}><option value={5}>5 s</option><option value={15}>15 s</option><option value={30}>30 s</option><option value={60}>1 min</option></select></label>
          <button type="button" className={`text-button${alertsOpen ? " active" : ""}`} onClick={() => setAlertsOpen((current) => !current)}>Alertas {priceAlerts.filter((alert) => alert.active).length}</button>
        </div>
      </div>
      {alertsOpen && <section className="cockpit-price-alerts" aria-label="Alertas educativos de preço"><form onSubmit={addPriceAlert}><label>Condição<select value={alertCondition} onChange={(event) => setAlertCondition(event.target.value as PriceAlertCondition)}><option value="above">Acima de</option><option value="below">Abaixo de</option></select></label><label>Preço-alvo<input inputMode="decimal" value={alertTarget} onChange={(event) => setAlertTarget(event.target.value)} placeholder={market.last_price === null ? "ex.: 40,00" : formatMoney(market.last_price)} /></label><label>Válido até<input type="date" value={alertValidUntil} onChange={(event) => setAlertValidUntil(event.target.value)} /></label><button type="submit" className="secondary-button">Criar alerta</button></form><div className="cockpit-price-alert-notifications"><span>{priceBrowserAlerts ? "Notificações do navegador ativas" : "Notificações externas desativadas"}</span><button type="button" className="text-button" onClick={() => void enablePriceBrowserAlerts()}>{priceBrowserAlerts ? "Permissão ativa" : "Ativar notificações"}</button></div>{priceAlerts.length > 0 && <div className="cockpit-price-alert-list">{priceAlerts.map((alert) => { const expired = isPriceAlertExpired(alert); return <div className={`cockpit-price-alert-row${alert.triggeredAt ? " triggered" : ""}${expired ? " expired" : ""}`} key={alert.id}><span><strong>{alert.ticker}</strong> {alert.condition === "above" ? "acima de" : "abaixo de"} {formatMoney(alert.target)}{alert.validUntil ? ` · até ${alert.validUntil}` : ""}</span><small>{expired ? "vencido" : alert.triggeredAt ? `${alert.active ? "Rearmado · último disparo" : "Disparado"} a ${formatMoney(alert.observedPrice)} · ${alert.observedTimestamp ? formatIntradayTimestamp(alert.observedTimestamp) : "horário não informado"} · ${alert.observedSource ?? "fonte não informada"}` : alert.active ? "aguardando" : "inativo"}</small>{(alert.triggerHistory?.length ?? 0) > 0 && <details className="cockpit-price-alert-history"><summary>{alert.triggerHistory?.length} disparo(s)</summary><ol>{alert.triggerHistory?.map((trigger) => <li key={`${trigger.triggeredAt}-${trigger.observedPrice}`}>{formatMoney(trigger.observedPrice)} · {trigger.observedTimestamp ? formatIntradayTimestamp(trigger.observedTimestamp) : "horário não informado"} · {trigger.observedSource ?? "fonte não informada"}</li>)}</ol></details>}<span className="cockpit-price-alert-actions">{alert.triggeredAt && !alert.active && !expired && <button type="button" className="text-button" onClick={() => setPriceAlerts((current) => current.map((item) => item.id === alert.id ? rearmPriceAlert(item) : item))}>Rearmar</button>}<button type="button" className="text-button" onClick={() => setPriceAlerts((current) => current.filter((item) => item.id !== alert.id))}>Remover</button></span></div>; })}</div>}<div className="cockpit-price-alert-footer">{priceAlerts.some((alert) => !alert.active || isPriceAlertExpired(alert)) && <button type="button" className="text-button" onClick={() => setPriceAlerts((current) => current.filter((alert) => alert.active && !isPriceAlertExpired(alert)))}>Limpar vencidos/inativos</button>}<p className="field-help">Alertas educativos locais: acompanham o preço recebido neste card; com permissão, também notificam o navegador. Não enviam ordens.</p></div></section>}
      {alertNotice && <p className="cockpit-alert-notice" role="status" aria-live="polite">{alertNotice}</p>}
      <div className={`cockpit-data-trust cockpit-data-trust-${market.data_state} cockpit-data-trust-freshness-${market.freshness}`} role="status"><strong>{market.data_state === "ready" ? "Dados prontos" : market.data_state === "limited" ? "Dados limitados" : "Dados indisponíveis"}</strong><span>{market.observation_count} observações · janela {market.effective_period ?? market.period}{market.effective_period && market.effective_period !== market.period ? ` (solicitada: ${market.period})` : ""} · precisão {market.timestamp_precision === "intraday" ? "intraday" : market.timestamp_precision === "date" ? "diária" : "não informada"} · frescor {market.freshness === "fresh" ? "fresco" : market.freshness === "delayed" ? "atrasado" : market.freshness === "stale" ? "obsoleto" : market.freshness === "dated" ? "histórico datado" : "não informado"} · sessão {formatSessionStatus(market.session_status)}</span></div>
      {market.warnings.length > 0 && <div className="cockpit-data-warnings" role="status"><strong>Qualidade limitada</strong>{market.warnings.map((warning, index) => <span key={`${warning}-${index}`}>{warning}</span>)}</div>}
      {market.quality_gate_transition?.transition === "recovered" && <div className="cockpit-data-recovered" role="status"><strong>Dados recuperados</strong><span>O ativo voltou a atender os critérios de qualidade; ranking e alertas podem ser reavaliados.</span></div>}
      {market.quality_gate?.status === "blocked" && <div className="cockpit-data-warnings" role="alert"><strong>Gate intraday bloqueado</strong>{market.quality_gate.reasons.map((reason, index) => <span key={`${reason}-${index}`}>{reason}</span>)}</div>}
      <CockpitDecisionBrief prices={market.prices} candles={market.candles} dataState={market.data_state} timestampPrecision={market.timestamp_precision} onScenarioSelected={(scenario) => { const next = buildScenarioPlanPrefill(scenario); if (plannerOpen) { setPendingScenarioPrefill(next); setScenarioConfirmOpen(true); } else { setScenarioPrefill(next); setPlannerOpen(true); } }} />
      {scenarioConfirmOpen && <div className="auth-modal-backdrop" role="presentation"><section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="cockpit-scenario-confirm-title"><div className="auth-modal-heading"><div><span className="eyebrow">revisar sugestão</span><h2 id="cockpit-scenario-confirm-title">Substituir a sugestão atual?</h2></div><button type="button" className="modal-close" aria-label="Fechar" onClick={() => setScenarioConfirmOpen(false)}>×</button></div><p className="field-help">Suas edições manuais não serão preservadas se você aplicar o novo cenário.</p><div className="auth-actions"><button type="button" className="secondary-button" onClick={() => setScenarioConfirmOpen(false)}>Cancelar</button><button type="button" className="primary-small-button" onClick={() => { if (pendingScenarioPrefill) setScenarioPrefill(pendingScenarioPrefill); setPendingScenarioPrefill(null); setScenarioConfirmOpen(false); setPlannerOpen(true); }}>Aplicar cenário</button></div></section></div>}
      <div className="cockpit-quote-strip" aria-label="Resumo da cotação"><span>Último histórico <strong>{formatMoney(market.last_price)}</strong></span><span>Bid <strong>{formatMoney(market.bid)}</strong></span><span>Ask <strong>{formatMoney(market.ask)}</strong></span><span>Spread <strong>{formatMoney(market.spread)}</strong></span>{clearQuote && <span className={`cockpit-quote-readonly cockpit-quote-${clearQuote.freshness ?? "unknown"}`}>Clear · leitura <strong>{formatMoney(clearQuote.last_price)}</strong><small>{clearFreshnessLabel}{clearQuote.age_seconds !== null && clearQuote.age_seconds !== undefined ? ` · ${clearQuote.age_seconds}s` : ""}{clearQuote.timestamp ? ` · ${formatIntradayTimestamp(clearQuote.timestamp)}` : ""}</small></span>}{clearQuote?.freshness === "stale" && <small role="alert">A cotação Clear está obsoleta; não use este valor para decisão intraday.</small>}{clearReadOnlyReady && !clearQuote && <small>{clearQuoteError ? `Clear: ${clearQuoteError}.` : "Consultando cotação Clear somente leitura…"}</small>}{!market.capabilities.quote && <small>Bid/Ask não fornecidos pela fonte; não há cotação executável.</small>}</div>
      {market.flow_proxy && <CockpitFlowProxy snapshot={market.flow_proxy} />}
      <div className="cockpit-source-comparison-launch"><button type="button" className="text-button" onClick={() => { setSourceComparisonLoading(true); setSourceComparisonError(""); fetch(`/api/cockpit/market/sources?ticker=${encodeURIComponent(market.ticker)}&period=${encodeURIComponent(period)}`).then(async (response) => { const body = await response.json() as CockpitSourceComparison & { detail?: unknown }; if (!response.ok) throw new Error(readableDetail(body.detail) || `Falha ao comparar fontes (HTTP ${response.status}).`); return body; }).then(setSourceComparison).catch((error: unknown) => setSourceComparisonError(error instanceof Error ? error.message : "Não foi possível comparar as fontes.")).finally(() => setSourceComparisonLoading(false)); }}>{sourceComparison ? "Atualizar comparação de fontes" : "Comparar fontes"}</button>{sourceComparisonLoading && <span>Consultando principal e fallback…</span>}{sourceComparisonError && <span className="negative-value">{sourceComparisonError}</span>}</div>
      {sourceComparison && <CockpitSourceComparison comparison={sourceComparison} />}
      {activePlan && activePlan.ticker.toUpperCase() === market.ticker.toUpperCase() && <p className="cockpit-plan-status" role="status">Plano visível: {activePlan.side === "compra" ? "compra" : "venda"} · entrada {formatMoney(activePlan.entry_price)} · stop {formatMoney(activePlan.stop_price)} · alvo {formatMoney(activePlan.target_price)}</p>}
      <CockpitPricePlot key={market.ticker} ticker={market.ticker} period={period} prices={market.prices} timestamps={market.timestamps} interval={interval} lastPrice={market.last_price} onQuickOrder={onQuickOrder} preferenceKey={preferenceKey} tradePlan={activePlan} marketContext={buildPaperMarketContext(market)} />
      {cockpitBriefLoading && <p className="cockpit-status" role="status">Montando leitura intraday do cenário…</p>}
      {cockpitBriefError && <p className="field-help cockpit-brief-error">Leitura intraday indisponível: {cockpitBriefError}</p>}
      {cockpitBrief && <DayTradeBrief dataTrust={cockpitBrief.data_trust} scenarios={cockpitBrief.brief.scenarios} structure={cockpitBrief.brief.structure} support={cockpitBrief.brief.support} resistance={cockpitBrief.brief.resistance} explanation={cockpitBrief.snapshot.explanation} setup={cockpitBrief.snapshot.setup} signal={cockpitBrief.snapshot.signal} onScenarioSelected={(scenario) => { setScenarioPrefill(buildScenarioPlanPrefill(scenario)); setPlannerOpen(true); }} />}
      <div className="cockpit-plan-launch"><button type="button" className="secondary-button" onClick={() => setPlannerOpen((open) => !open)}>{plannerOpen ? "Fechar planejador" : "Montar plano no gráfico"}</button><span>Entrada, stop e alvo ficam visíveis no gráfico e não enviam ordens.</span></div>
      {plannerOpen && <TradePlanner ticker={market.ticker} lastPrice={market.last_price ?? 0} atr={visibleAtr} capital={capital} riskPct={1} costPct={0.1} dailyLossPct={2} instrument={market.instrument ?? null} prefill={scenarioPrefill} onDraftChanged={() => { setLocalPlan(null); onPlanDraftChanged?.(); window.dispatchEvent(new Event("cockpit-plan-draft-changed")); }} onPlanConfirmed={(plan) => { setLocalPlan(plan); onPlanConfirmed?.(plan); window.dispatchEvent(new CustomEvent<PreparedTradePlan>("cockpit-plan-prepared", { detail: plan })); setPlannerOpen(false); }} />}
      <div className="cockpit-chart-footnote"><span>Fonte: {market.source}</span><span>Qualidade: {market.quality}</span><span>Último dado: {market.last_timestamp ?? "não informado"}</span><span>{market.data_state === "ready" && market.capabilities.intraday ? `Atualização automática ${cockpitRefreshLabel(refreshSeconds)} · ${market.capabilities.streaming ? "streaming real" : "polling HTTP"}` : "Histórico da fonte; sem atualização intraday"}</span></div>
    </section>
  );
}

type ReplayEntryCandidate = { side: "compra" | "venda"; price: number; timestamp: string; reason: string };
type IntradayChartProps = { candles: Array<{ timestamp?: string; open: number; high: number; low: number; close: number; volume?: number }>; chartLabel?: string; style?: CandleStyle; levels?: Array<{ label: string; value: number; color: string }>; studies?: StudyName[]; showQuickActions?: boolean; onReplayEntryCandidate?: (candidate: ReplayEntryCandidate) => void };

function IntradayChart(props: IntradayChartProps) {
  const surface = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [replayStartIndex, setReplayStartIndex] = useState(0);
  const [replayRunning, setReplayRunning] = useState(false);
  const [replayStartAt, setReplayStartAt] = useState("");
  const [replayInputError, setReplayInputError] = useState("");
  const [replaySpeed, setReplaySpeed] = useState("1");
  const replayCandidateAt = useRef<string | null>(null);
  const replayCandles = replayIndex === null ? props.candles : props.candles.slice(replayStartIndex, replayIndex + 1);
  const toDateTimeLocal = (timestamp: string | null | undefined) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };
  const findReplayIndex = (value: string) => {
    const requested = Date.parse(value);
    if (!Number.isFinite(requested)) return -1;
    const index = props.candles.findIndex((candle) => Number.isFinite(Date.parse(candle.timestamp ?? "")) && Date.parse(candle.timestamp ?? "") >= requested);
    return index;
  };
  useEffect(() => {
    if (replayIndex === null || !replayStartAt) return;
    const nextIndex = findReplayIndex(replayStartAt);
    if (nextIndex >= 0 && nextIndex !== replayStartIndex) setReplayStartIndex(nextIndex);
  }, [replayIndex, replayStartAt, replayStartIndex, props.candles]);
  useEffect(() => {
    const startReplay = (event: Event) => {
      if (props.candles.length < 2) return;
      const requested = (event as CustomEvent<{ startAt?: string }>).detail?.startAt;
      const requestedIndex = requested ? findReplayIndex(requested) : -1;
      if (requested && requestedIndex < 0) {
        setReplayInputError("O horário solicitado não está na janela intraday carregada.");
        return;
      }
      const startIndex = requestedIndex >= 0 ? requestedIndex : 0;
      const initialCursor = Math.min(props.candles.length - 1, startIndex + 1);
      replayCandidateAt.current = null;
      setReplayInputError("");
      setReplayStartIndex(startIndex);
      setReplayStartAt(toDateTimeLocal(props.candles[startIndex]?.timestamp));
      setReplayIndex(initialCursor);
      setReplayRunning(true);
    };
    window.addEventListener("intraday-replay-start", startReplay);
    return () => window.removeEventListener("intraday-replay-start", startReplay);
  }, [props.candles, props.candles.length]);
  useEffect(() => {
    if (!replayRunning) return;
    const timer = window.setInterval(() => {
      setReplayIndex((current) => {
        const next = Math.min(props.candles.length - 1, (current ?? 1) + 1);
        const visible = props.candles.slice(0, next + 1);
        const prices = visible.map((candle) => candle.close);
        const volumes = visible.map((candle) => candle.volume ?? 0);
        const currentIndicators = calculateIndicators(prices, volumes);
        const previousVisible = visible.slice(0, -1);
        const previousIndicators = calculateIndicators(previousVisible.map((candle) => candle.close), previousVisible.map((candle) => candle.volume ?? 0));
        const currentCandle = visible[visible.length - 1];
        const previousCandle = previousVisible[previousVisible.length - 1];
        const bullish = currentIndicators.ema9 !== null && currentIndicators.vwap !== null && previousIndicators.ema9 !== null && previousCandle && currentCandle.close > currentIndicators.ema9 && currentCandle.close > currentIndicators.vwap && previousCandle.close <= previousIndicators.ema9;
        const bearish = currentIndicators.ema9 !== null && currentIndicators.vwap !== null && previousIndicators.ema9 !== null && previousCandle && currentCandle.close < currentIndicators.ema9 && currentCandle.close < currentIndicators.vwap && previousCandle.close >= previousIndicators.ema9;
        const candidateSide = bullish ? "compra" : bearish ? "venda" : null;
        const candidateTimestamp = currentCandle.timestamp ?? "";
        if (candidateSide && candidateTimestamp && candidateTimestamp !== replayCandidateAt.current) {
          replayCandidateAt.current = candidateTimestamp;
          setReplayRunning(false);
          const candidate = { side: candidateSide, price: currentCandle.close, timestamp: candidateTimestamp, reason: `${candidateSide === "compra" ? "Cruzamento de alta" : "Cruzamento de baixa"} da EMA 9 com confirmação de VWAP no replay.` } as ReplayEntryCandidate;
          props.onReplayEntryCandidate?.(candidate);
          window.dispatchEvent(new CustomEvent<ReplayEntryCandidate>("intraday-replay-entry-candidate", { detail: candidate }));
        }
        if (next >= props.candles.length - 1) {
          setReplayRunning(false);
          window.dispatchEvent(new Event("intraday-replay-finished"));
        }
        return next;
      });
    }, ({ "0.5": 1800, "1": 900, "2": 450, "5": 180 } as Record<string, number>)[replaySpeed] ?? 900);
    return () => window.clearInterval(timer);
  }, [props.candles, props.candles.length, props.onReplayEntryCandidate, replayRunning, replaySpeed]);
  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") closeMenu(); };
    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("pointerdown", closeMenu); document.removeEventListener("keydown", closeOnEscape); };
  }, []);
  return <div className="intraday-chart-context-surface" ref={surface}>
    {replayIndex !== null && <div className="replay-toolbar" role="group" aria-label="Controles do replay do dia"><strong>Replay · candle {replayIndex + 1}/{props.candles.length}</strong><label>Data/hora inicial<input type="datetime-local" value={replayStartAt} onChange={(event) => { const requested = event.target.value; const nextIndex = findReplayIndex(requested); setReplayStartAt(requested); setReplayRunning(false); if (nextIndex >= 0) { setReplayInputError(""); setReplayStartIndex(nextIndex); setReplayIndex(Math.min(props.candles.length - 1, nextIndex + 1)); } else { setReplayInputError("O horário solicitado não está na janela intraday carregada. Carregue uma janela maior, como 5 dias, para simular esse pregão."); } }} /></label><button type="button" onClick={() => { const openingIndex = 0; setReplayStartIndex(openingIndex); setReplayStartAt(toDateTimeLocal(props.candles[openingIndex]?.timestamp)); setReplayIndex(Math.min(props.candles.length - 1, 1)); setReplayRunning(false); setReplayInputError(""); }}>Início do pregão</button><label>Velocidade<select value={replaySpeed} onChange={(event) => setReplaySpeed(event.target.value)}><option value="0.5">0,5x</option><option value="1">1x</option><option value="2">2x</option><option value="5">5x</option></select></label><button type="button" onClick={() => setReplayIndex((current) => current === null ? 1 : Math.min(props.candles.length - 1, current + 1))} disabled={replayIndex >= props.candles.length - 1}>Próximo candle</button>{replayRunning ? <button type="button" onClick={() => setReplayRunning(false)}>Pausar</button> : <button type="button" onClick={() => setReplayRunning(true)}>Reproduzir</button>}<button type="button" onClick={() => { setReplayIndex(null); setReplayRunning(false); setReplayInputError(""); window.dispatchEvent(new Event("intraday-replay-finished")); }}>Encerrar replay</button>{replayInputError && <small className="replay-input-error" role="alert">{replayInputError}</small>}</div>}
    {props.showQuickActions !== false && <div className="chart-quick-actions" aria-label="Ações rápidas do gráfico">
      <span className="chart-quick-actions-label">Paper</span>
      <button type="button" className="chart-quick-buy" aria-label="Comprar no paper trading" title="Abrir compra simulada" onClick={() => (window as Window & { __openIntradayQuickOrder?: (side: "buy" | "sell", price: number | null) => void }).__openIntradayQuickOrder?.("buy", props.candles[props.candles.length - 1]?.close ?? null)}>C</button>
      <button type="button" className="chart-quick-sell" aria-label="Vender no paper trading" title="Abrir venda simulada" onClick={() => (window as Window & { __openIntradayQuickOrder?: (side: "buy" | "sell", price: number | null) => void }).__openIntradayQuickOrder?.("sell", props.candles[props.candles.length - 1]?.close ?? null)}>V</button>
    </div>}
    <div onContextMenu={(event) => {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = Math.min(240, Math.max(190, window.innerWidth - 24));
    setContextMenu({ x: Math.max(8, Math.min(rect.width - menuWidth - 8, event.clientX - rect.left)), y: Math.max(8, Math.min(rect.height - 110, event.clientY - rect.top)) });
    }}><IntradayChartCanvas {...props} candles={replayCandles} chartLabel={replayIndex === null ? props.chartLabel : "Replay educativo · sem candles futuros"} />{contextMenu && <div className="cockpit-chart-context-menu intraday-chart-context-menu intraday-local-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} role="menu" onPointerDown={(event) => event.stopPropagation()}>
    <button type="button" className="quick-order-buy" role="menuitem" onClick={() => { setContextMenu(null); (window as Window & { __openIntradayQuickOrder?: (side: "buy" | "sell", price: number | null) => void }).__openIntradayQuickOrder?.("buy", props.candles[props.candles.length - 1]?.close ?? null); }}>Comprar</button>
    <button type="button" className="quick-order-sell" role="menuitem" onClick={() => { setContextMenu(null); (window as Window & { __openIntradayQuickOrder?: (side: "buy" | "sell", price: number | null) => void }).__openIntradayQuickOrder?.("sell", props.candles[props.candles.length - 1]?.close ?? null); }}>Vender</button>
  </div>}</div></div>;
}

function IntradayChartCanvas({ candles, levels = [], chartLabel, style = "candles", studies = [] }: IntradayChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const width = 720;
  const padding = 18;
  const xStep = (width - padding * 2) / Math.max(candles.length, 1);
  const candleCloses = useMemo(() => candles.map((candle) => candle.close), [candles]);
  const candleVolumes = useMemo(() => candles.map((candle) => candle.volume ?? 0), [candles]);
  const updateHoverFromPointer = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const localX = ((event.clientX - rect.left) / rect.width) * width;
    const index = Math.max(0, Math.min(candles.length - 1, Math.round((localX - padding - xStep / 2) / xStep)));
    setHoveredIndex(index);
  };
  const height = 300;
  const { min, max, volumeMax } = useMemo(() => ({ min: Math.min(...candles.map((candle) => candle.low), ...levels.map((level) => level.value)), max: Math.max(...candles.map((candle) => candle.high), ...levels.map((level) => level.value)), volumeMax: Math.max(...candleVolumes, 1) }), [candles, candleVolumes, levels]);
  const range = max - min || 1;
  const priceBottom = height - 55;
  const y = (value: number) => priceBottom - ((value - min) / range) * (priceBottom - padding);
  const hovered = hoveredIndex === null ? null : candles[hoveredIndex];
  const hoveredIndicators = hoveredIndex === null ? null : calculateIndicators(
    candleCloses.slice(0, hoveredIndex + 1),
    candleVolumes.slice(0, hoveredIndex + 1),
  );
  const studyCandles = useMemo(() => candles.map((candle) => ({ ...candle, volume: candle.volume ?? 0 })), [candles]);
  const hoveredStudies = useMemo(() => {
    if (hoveredIndex === null || studies.length === 0) return [];
    return studies.flatMap((name) => studySeries(name, candleCloses, studyCandles)
      .map((line) => ({ name, label: line.label, value: line.values[hoveredIndex] }))
      .filter((item): item is { name: StudyName; label: string; value: number } => item.value !== null && item.value !== undefined && Number.isFinite(item.value)))
      .slice(0, 8);
  }, [candleCloses, hoveredIndex, studies, studyCandles]);
  if (candles.length < 2) return null;
  const tickIndexes = Array.from(new Set([0, ...Array.from({ length: Math.min(6, candles.length - 2) }, (_, index) => Math.round(((index + 1) / (Math.min(6, candles.length - 1))) * (candles.length - 1))), candles.length - 1]));
  const readout = buildIntradayReadout(hovered, hoveredIndex ?? 0, candles.length);
  return <div className="intraday-chart" aria-label={chartLabel ?? "Gráfico de candles intraday"} onMouseMove={updateHoverFromPointer} onMouseLeave={() => setHoveredIndex(null)}><div className="intraday-hover-readout" aria-live="polite">{readout.active && readout.values ? <><strong>{formatIntradayTimestamp(readout.values.timestamp ?? undefined)}</strong><span>O {formatMoney(readout.values.open)} · H {formatMoney(readout.values.high)} · L {formatMoney(readout.values.low)} · C {formatMoney(readout.values.close)}</span>{readout.values.volume !== null && <span>Vol. {formatCompact(readout.values.volume)}</span>}{hoveredIndicators && <span>VWAP {formatMoney(hoveredIndicators.vwap)} · EMA9 {formatMoney(hoveredIndicators.ema9)} · RSI {formatNumber(hoveredIndicators.rsi)} · ATR {formatMoney(hoveredIndicators.atr)}</span>}{hoveredStudies.length > 0 && <span>Métricas: {hoveredStudies.map((item) => `${item.name} ${item.value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`).join(" · ")}</span>}<small>Candle {readout.index}/{readout.total}</small></> : <span>Passe o mouse sobre o gráfico para ler os valores.</span>}</div><div className="chart-canvas"><svg viewBox={`0 0 ${width} ${height}`} role="img"><line x1={padding} x2={width - padding} y1={height - 45} y2={height - 45} stroke="#d8d0c4" />{levels.map((level) => <g key={level.label}><line x1={padding} x2={width - padding} y1={y(level.value)} y2={y(level.value)} stroke={level.color} strokeDasharray="5 4" /><text x={width - padding} y={y(level.value) - 4} textAnchor="end" fill={level.color} fontSize="10">{level.label} {level.value.toFixed(2)}</text></g>)}{candles.map((candle, index) => { const x = padding + index * xStep + xStep / 2; const rising = candle.close >= candle.open; const color = style === "bars" ? "var(--ink)" : rising ? "#16a34a" : "#dc2626"; const half = Math.max(1, xStep * (style === "volume-candles" ? .45 * (candle.volume || 0) / volumeMax : .28)); const bodyTop = y(Math.max(candle.open, candle.close)); const bodyHeight = Math.max(2, Math.abs(y(candle.open) - y(candle.close))); const volumeHeight = ((candle.volume || 0) / volumeMax) * 34; return <g key={`${index}-${candle.close}`} onFocus={() => setHoveredIndex(index)} onBlur={() => setHoveredIndex(null)} tabIndex={0} aria-label={`Candle ${index + 1}: ${formatIntradayTimestamp(candle.timestamp)} · fechamento ${formatMoney(candle.close)}`}><rect x={x - Math.max(2, xStep * .28)} y={height - padding - volumeHeight} width={Math.max(3, xStep * .56)} height={volumeHeight} fill={rising ? "#16a34a" : "#dc2626"} opacity=".28" /><line x1={x} x2={x} y1={y(candle.high)} y2={y(candle.low)} stroke={color} strokeWidth="1.2" />{style === "bars" || style === "colored-bars" ? <path d={`M ${x-half},${y(candle.open)} H ${x} M ${x},${y(candle.close)} H ${x+half}`} stroke={color} fill="none" /> : <rect x={x-half} y={bodyTop} width={2*half} height={bodyHeight} fill={style === "hollow" && rising ? "var(--surface)" : color} stroke={color} rx="1" />}</g>; })}{tickIndexes.map((index) => { const x = padding + index * xStep + xStep / 2; return <g key={`time-${index}`} className="intraday-time-tick"><line x1={x} x2={x} y1={height - 45} y2={height - 39} stroke="#8b7cae" /><text x={x} y={height - 28} textAnchor="middle">{formatIntradayDate(candles[index].timestamp ?? "")}</text></g>; })}{hovered && <line x1={padding + (hoveredIndex ?? 0) * xStep + xStep / 2} x2={padding + (hoveredIndex ?? 0) * xStep + xStep / 2} y1={padding} y2={height - padding} stroke="#6d28d9" strokeDasharray="3 4" opacity=".55" />}</svg>{hovered && <div className="chart-tooltip" style={{ left: `${((padding + (hoveredIndex ?? 0) * xStep + xStep / 2) / width) * 100}%`, top: `${(y(hovered.close) / height) * 100}%` }}><strong>{formatIntradayTimestamp(hovered.timestamp)}</strong><span>Fech. {formatMoney(hovered.close)} · Abertura {formatMoney(hovered.open)}</span><span>Máx. {formatMoney(hovered.high)} · Mín. {formatMoney(hovered.low)}</span>{hovered.volume !== undefined && <span>Volume {formatCompact(hovered.volume)}</span>}{hoveredIndicators && <span>VWAP {formatMoney(hoveredIndicators.vwap)} · EMA9 {formatMoney(hoveredIndicators.ema9)} · RSI {formatNumber(hoveredIndicators.rsi)} · ATR {formatMoney(hoveredIndicators.atr)}</span>}{hoveredStudies.length > 0 && <span>Métricas: {hoveredStudies.map((item) => `${item.name} ${item.value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`).join(" · ")}</span>}</div>}</div><div className="chart-caption"><span>mín. {formatMoney(min)}</span><strong>{chartLabel ?? "candles + volume"}</strong><span>máx. {formatMoney(max)}</span></div></div>;
}

function DecisionCard({ title, guidance }: { title: string; guidance?: DecisionGuidance | null }) {
  if (!guidance) return <div className="decision-card decision-card-muted"><strong>{title}</strong><span>Dados insuficientes para esta leitura.</span></div>;
  return <div className={`decision-card decision-${guidance.operation.split(" ").join("-")}`}><div className="decision-card-heading"><strong>{title}</strong><span className="classification neutro">{guidance.operation}</span></div><small>Confiança educativa: {guidance.confidence}</small>{guidance.evidence.length > 0 && <p><strong>Evidências:</strong> {guidance.evidence.join(" · ")}</p>}{guidance.risks.length > 0 && <p><strong>Riscos:</strong> {guidance.risks.join(" · ")}</p>}{guidance.missing_data.length > 0 && <p><strong>Faltam:</strong> {guidance.missing_data.join(" · ")}</p>}{(guidance.next_steps ?? []).length > 0 && <p><strong>Verifique:</strong> {(guidance.next_steps ?? []).join(" · ")}</p>}</div>;
}

function AllocationChart({ holdings }: { holdings: Array<{ ticker: string; allocation_pct: number }> }) {
  const colors = ["#6d28d9", "#0891b2", "#d97706", "#16a34a", "#db2777", "#475569"];
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return <div className="allocation-chart"><svg viewBox="0 0 120 120" role="img" aria-label="Distribuição da carteira por ativo"><circle cx="60" cy="60" r={radius} fill="none" stroke="#eee8df" strokeWidth="16" />{holdings.map((holding, index) => { const length = circumference * Math.max(0, holding.allocation_pct) / 100; const segment = <circle key={holding.ticker} cx="60" cy="60" r={radius} fill="none" stroke={colors[index % colors.length]} strokeWidth="16" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} transform="rotate(-90 60 60)" />; offset += length; return segment; })}<text x="60" y="57" textAnchor="middle" className="donut-total">{holdings.length}</text><text x="60" y="70" textAnchor="middle" className="donut-label">ativos</text></svg><div className="allocation-legend">{holdings.map((holding, index) => <span key={holding.ticker}><i style={{ background: colors[index % colors.length] }} />{holding.ticker} {holding.allocation_pct.toFixed(1)}%</span>)}</div></div>;
}

function PaperEquityChart({ curve }: { curve: Array<{ trade_id: number; timestamp: string | null; equity: number; drawdown: number }> }) {
  if (curve.length < 2) return <p className="field-help">Faça ao menos uma operação fechada para visualizar a curva.</p>;
  const width = 720;
  const height = 190;
  const values = curve.map((point) => point.equity);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = curve.map((point, index) => `${(index / (curve.length - 1)) * (width - 20) + 10},${height - 28 - ((point.equity - min) / range) * (height - 48)}`).join(" ");
  return <div className="paper-chart-wrap"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Curva do patrimônio simulado"><polyline points={points} fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><line x1="10" x2={width - 10} y1={height - 28} y2={height - 28} stroke="#d1d5db" /><text x="10" y="16" className="chart-label">máx. R$ {max.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</text><text x="10" y={height - 7} className="chart-label">mín. R$ {min.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</text></svg><div className="chart-caption"><span>início R$ {curve[0].equity.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span><strong>patrimônio realizado</strong><span>atual R$ {curve[curve.length - 1].equity.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span></div></div>;
}

function DiaryEquityChart({ curve }: { curve: TraderDiarySummary["equity_curve"] }) {
  if (curve.length < 2) return <p className="field-help">Faça ao menos uma operação fechada para visualizar a evolução.</p>;
  const width = 720;
  const height = 190;
  const values = curve.map((point) => point.equity);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = curve.map((point, index) => `${(index / (curve.length - 1)) * (width - 20) + 10},${height - 28 - ((point.equity - min) / range) * (height - 48)}`).join(" ");
  return <div className="paper-chart-wrap"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Curva de evolução do diário"><polyline points={points} fill="none" stroke="#6d28d9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><line x1="10" x2={width - 10} y1={height - 28} y2={height - 28} stroke="#d1d5db" /><text x="10" y="16" className="chart-label">máx. {formatMoney(max)}</text><text x="10" y={height - 7} className="chart-label">mín. {formatMoney(min)}</text></svg><div className="chart-caption"><span>início {formatMoney(curve[0].equity)}</span><strong>patrimônio realizado</strong><span>atual {formatMoney(curve[curve.length - 1].equity)}</span></div></div>;
}

function DiaryDistribution({ summary }: { summary: TraderDiarySummary }) {
  const total = Math.max(1, summary.wins + summary.losses);
  return <div className="diary-distribution"><div className="diary-distribution-bar"><span className="diary-win-bar" style={{ width: `${(summary.wins / total) * 100}%` }} /><span className="diary-loss-bar" style={{ width: `${(summary.losses / total) * 100}%` }} /></div><div className="diary-distribution-legend"><span><i className="diary-win-dot" />{summary.wins} ganho(s)</span><span><i className="diary-loss-dot" />{summary.losses} perda(s)</span></div></div>;
}

function readableDetail(detail: unknown): string {
  if (detail === undefined || detail === null) return "";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (item && typeof item === "object" && "msg" in item) return String(item.msg);
        return typeof item === "string" ? item : JSON.stringify(item);
      })
      .join("; ");
  }
  if (detail && typeof detail === "object") return JSON.stringify(detail);
  return "A API não conseguiu concluir a análise.";
}

function formatSessionStatus(status: string | null | undefined): string {
  const labels: Record<string, string> = { open: "aberta", aberta: "aberta", closed: "fechada", fechada: "fechada", pre_abertura: "pré-abertura", pos_fechamento: "pós-fechamento", not_provided: "não informada", unknown: "não verificada" };
  return labels[status ?? "unknown"] ?? status ?? "não verificada";
}

function createClientOrderId(prefix: string) {
  const suffix = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${suffix}`;
}

function CockpitContextCard({ news, loading, error, ticker, onOpenAnalysis, onRefresh }: { news: NewsPayload | null; loading: boolean; error: string; ticker: string; onOpenAnalysis: () => void; onRefresh: () => void }) {
  const summary = ticker ? news?.summary[ticker] : undefined;
  const items = (news?.items ?? []).filter((item) => item.classification.tickers.includes(ticker)).slice(0, 5);
  return <div className="cockpit-context-card"><div className="cockpit-context-card-summary">{summary ? <><strong>{ticker}</strong><span className={`classification ${summary.net_context}`}>{summary.net_context}</span><small>{summary.positive_count} positivas · {summary.negative_count} negativas · {summary.uncertain_count} incertas</small></> : <strong>{ticker ? "Sem resumo de contexto" : "Selecione um ativo"}</strong>}{news?.collected_at && <small className="cockpit-context-freshness">Snapshot {new Date(news.collected_at).toLocaleString("pt-BR")} · {news.cached ? "cache" : "coleta recente"}</small>}</div>{loading && <p className="cockpit-status">Consultando fontes relacionadas…</p>}{error && <p className="field-help">{error}</p>}{!loading && !error && items.length === 0 && <p className="cockpit-empty">Nenhuma manchete com vínculo seguro foi encontrada para este ativo.</p>}{items.length > 0 && <div className="cockpit-context-headlines">{items.map((item) => <a className="cockpit-news-row" href={item.link} target="_blank" rel="noreferrer" key={`${item.source}-${item.link}`}><strong>{item.title}</strong><span>{item.source} · {item.classification.impact}{item.published ? ` · ${item.published}` : ""}</span></a>)}</div>}<div className="cockpit-context-actions"><button type="button" className="secondary-button" onClick={onRefresh} disabled={loading}>{loading ? "Atualizando…" : "Atualizar contexto"}</button><button type="button" className="text-button" onClick={onOpenAnalysis}>Abrir análise completa →</button></div></div>;
}

function SessionDisciplinePanel({ session, dataReady }: { session: DayTradeSessionState; dataReady: boolean }) {
  const blockedByData = !dataReady;
  const status = blockedByData ? "data_blocked" : session.status;
  const statusLabel = status === "blocked" ? "Simulação bloqueada" : status === "data_blocked" ? "Confirme os dados" : status === "attention" ? "Revisar antes de simular" : "Sessão sob controle";
  const alerts = blockedByData ? ["Confirme os dados intraday recentes antes de registrar a simulação.", ...session.alerts] : session.alerts;
  return <section className={`session-discipline-panel session-discipline-${status}`} aria-label="Estado da disciplina da sessão">
    <div className="session-discipline-heading"><div><span className="eyebrow">disciplina intraday</span><h3>Estado da sessão</h3></div><strong className="session-discipline-status">{statusLabel}</strong></div>
    <div className="session-discipline-metrics"><span>Operações<strong>{session.trades_today}/{session.max_trades_per_day}</strong><small>{session.trades_remaining} restante(s)</small></span><span>Perda diária<strong>{formatMoney(session.daily_loss)}</strong><small>{formatMoney(session.loss_remaining)} restante</small></span><span>Sequência<strong>{session.streak_count ? `${session.streak_count} ${session.streak_type === "loss" ? "perda(s)" : "ganho(s)"}` : "nenhuma"}</strong><small>revise o plano se necessário</small></span></div>
    {alerts.length > 0 && <ul className="session-discipline-alerts">{alerts.slice(0, 3).map((alert) => <li key={alert}>{alert}</li>)}</ul>}
  </section>;
}

function App() {
  const [uiPreferencesReady, setUiPreferencesReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [sourceStatus, setSourceStatus] = useState<SourceStatus | null>(null);
  const [clearStatus, setClearStatusState] = useState<ClearStatus | null>(null);
  const [clearEnvironmentLoading, setClearEnvironmentLoading] = useState(false);
  const [clearEnvironmentMessage, setClearEnvironmentMessage] = useState("");
  const [clearEnvironmentConfirmOpen, setClearEnvironmentConfirmOpen] = useState(false);
  const [confirmationDialog, setConfirmationDialog] = useState<{ title: string; message: string; confirmLabel: string } | null>(null);
  const confirmationResolverRef = useRef<((confirmed: boolean) => void) | null>(null);
  const [clearHealth, setClearHealth] = useState<ClearHealth | null>(null);
  const [dayTradeTicker, setDayTradeTicker] = useState("PETR4.SA");
  const [dayTradeSuggestionOpen, setDayTradeSuggestionOpen] = useState(false);
  const [dayTradePeriod, setDayTradePeriod] = useState("1d");
  const [dayTradeCapital, setDayTradeCapital] = useState("10000");
  const [dayTradeInterval, setDayTradeInterval] = useState("5m");
  const [dayTradeRiskPct, setDayTradeRiskPct] = useState("1");
  const [dayTradeStopAtr, setDayTradeStopAtr] = useState("2");
  const [dayTradeTargetRatio, setDayTradeTargetRatio] = useState("2");
  const [dayTradeCostPct, setDayTradeCostPct] = useState("0.1");
  const [dayTradeSlippagePct, setDayTradeSlippagePct] = useState("0.1");
  const [dayTradeDailyLossPct, setDayTradeDailyLossPct] = useState("2");
  const [dayTradeAutoRefresh, setDayTradeAutoRefresh] = useState(false);
  const [dayTradeRefreshSeconds, setDayTradeRefreshSeconds] = useState("15");
  const [dayTradeNextRefresh, setDayTradeNextRefresh] = useState<number | null>(null);
  const [dayTrade, setDayTrade] = useState<DayTradePayload | null>(null);
  const [dailyHealth, setDailyHealth] = useState<DailyHealth | null>(null);
  const [marketCalendar, setMarketCalendar] = useState<MarketCalendar | null>(null);
  const [dayTradeReplayRunning, setDayTradeReplayRunning] = useState(false);
  const [replayEntryCandidate, setReplayEntryCandidate] = useState<ReplayEntryCandidate | null>(null);
  const [dayTradeLoading, setDayTradeLoading] = useState(false);
  const [dayTradeError, setDayTradeError] = useState("");
  const [dayTradeHistory, setDayTradeHistory] = useState<DayTradeHistoryItem[]>([]);
  const [preparedTradePlan, setPreparedTradePlan] = useState<PreparedTradePlan | null>(null);
  const [dayTradeScenarioPrefill, setDayTradeScenarioPrefill] = useState<ScenarioPlanPrefill | null>(null);
  const [dayTradeScenarioConfirmOpen, setDayTradeScenarioConfirmOpen] = useState(false);
  const [pendingDayTradeScenario, setPendingDayTradeScenario] = useState<ScenarioPlanPrefill | null>(null);
  const [paperAccount, setPaperAccountState] = useState<PaperAccountPayload | null>(null);
  const [paperValuation, setPaperValuationState] = useState<PaperValuationPayload | null>(null);
  const [paperSession, setPaperSession] = useState<DayTradeSessionState | null>(null);
  const [paperCapital, setPaperCapital] = useState("10000");
  const [paperDailyLossPct, setPaperDailyLossPct] = useState("2");
  const [paperMaxOrderPct, setPaperMaxOrderPct] = useState("25");
  const [paperHistoryFrom, setPaperHistoryFrom] = useState("");
  const [paperHistoryTo, setPaperHistoryTo] = useState("");
  const [paperQuantity, setPaperQuantity] = useState("1");
  const [paperMessage, setPaperMessage] = useState("");
  const [paperLoading, setPaperLoading] = useState(false);
  const [paperChecklistAccepted, setPaperChecklistAccepted] = useState(false);
  const [paperRiskOverride, setPaperRiskOverride] = useState(false);
  const [paperRiskWarning, setPaperRiskWarning] = useState<{ side: "buy" | "sell"; message: string } | null>(null);
  const [paperEntryReason, setPaperEntryReason] = useState("");
  const [lastPaperOrder, setLastPaperOrder] = useState<ExecutionOrderView | null>(null);
  const [diary, setDiary] = useState<TraderDiaryPayload | null>(null);
  const [diaryLoading, setDiaryLoading] = useState(false);
  const [diaryError, setDiaryError] = useState("");
  const [diaryPositionActionTicker, setDiaryPositionActionTicker] = useState<string | null>(null);
  const diaryRequestIdRef = useRef(0);
  const [diaryFrom, setDiaryFrom] = useState("");
  const [diaryTo, setDiaryTo] = useState("");
  const [diaryTicker, setDiaryTicker] = useState("");
  const [diaryStrategy, setDiaryStrategy] = useState("");
  const [diaryGoals, setDiaryGoals] = useState<TraderGoals>({ initial_capital: 10000, daily_loss_limit_pct: 2, target_return_pct: 5, max_trades_per_day: 5, risk_policy: "protected" });
  const [diaryGoalsMessage, setDiaryGoalsMessage] = useState("");
  const [tradeNotes, setTradeNotes] = useState<TradeNote[]>([]);
  const [tradeNoteSummary, setTradeNoteSummaryState] = useState<TradeNoteSummary | null>(null);
  const [tradeNotesLoading, setTradeNotesLoading] = useState(false);
  const [tradeNotesError, setTradeNotesError] = useState("");
  const [editingTradeNoteId, setEditingTradeNoteId] = useState<number | null>(null);
  const [tradeNoteDraft, setTradeNoteDraft] = useState<TradeNoteDraft>({ entry_reason: "", exit_reason: "", setup: "", discipline: "", emotion: "", observation: "", tags: "" });
  const [scrollTarget, setScrollTarget] = useState<"results" | "recommendation" | "universe" | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const recommendationRef = useRef<HTMLElement | null>(null);
  const universeRef = useRef<HTMLElement | null>(null);
  const paperPanelRef = useRef<HTMLElement | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register" | "recovery" | "reset">("login");
  const [authOpen, setAuthOpen] = useState(false);
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [savedProfile, setSavedProfile] = useState<SavedInvestorProfile | null>(null);
  const [activePage, setActivePage] = useState<AppPage>(() => new URLSearchParams(window.location.search).has("binance_approval") ? "binance-live" : "analysis");
  const [robots, setRobots] = useState<RobotView[]>([]);
  const [robotDraft, setRobotDraft] = useState<RobotDraft>(() => buildRobotDraft());
  const [robotLoading, setRobotLoading] = useState(false);
  const [robotError, setRobotError] = useState("");
  const [robotSecret, setRobotSecret] = useState<RobotSecret | null>(null);
  const [robotMessage, setRobotMessage] = useState("");
  const [robotAudits, setRobotAudits] = useState<Record<number, Array<{ action: string; outcome: string; created_at: string }>>>({});
  const [robotEdit, setRobotEdit] = useState<{ robotId: number; scopes: string[]; allowed_assets: string[]; max_order_value: string; max_exposure: string; daily_loss_limit: string; max_orders_per_day: string; max_orders_per_minute: string } | null>(null);
  const [robotWebhooks, setRobotWebhooks] = useState<Record<number, RobotWebhookView[]>>({});
  const [webhookDraft, setWebhookDraft] = useState({ robotId: 0, url: "", event_types: ["order.filled"] });
  const [webhookSecret, setWebhookSecret] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const storedTheme = localStorage.getItem(THEME_KEY);
      return storedTheme === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });
  const [watchlistCollection, setWatchlistCollection] = useState<WatchlistCollection>(() => migrateWatchlists([]));
  const cockpitWatchlist = getActiveWatchlist(watchlistCollection).items;
  const setCockpitWatchlist = (updater: CockpitWatchlistItem[] | ((current: CockpitWatchlistItem[]) => CockpitWatchlistItem[])) => {
    setWatchlistCollection((current) => updateWatchlistItems(current, current.activeListId, typeof updater === "function" ? updater(getActiveWatchlist(current).items) : updater));
  };
  const [draggedWatchlistTicker, setDraggedWatchlistTicker] = useState<string | null>(null);
  const [cockpitStudyContext, setCockpitStudyContext] = useState<CockpitStudyContext>({ ticker: "", revision: 0, planState: "empty", invalidationReason: null });
  const cockpitSelectedTicker = cockpitStudyContext.ticker;
  const [cockpitQuery, setCockpitQuery] = useState("");
  const [cockpitMarket, setCockpitMarket] = useState<CockpitMarketView | null>(null);
  const [cockpitLoading, setCockpitLoading] = useState(false);
  const [cockpitError, setCockpitError] = useState("");
  const [cockpitStorageReady, setCockpitStorageReady] = useState(false);
  const [cockpitAccountReady, setCockpitAccountReady] = useState(false);
  const [cockpitSyncState, setCockpitSyncState] = useState<"local" | "loading" | "saving" | "synced" | "error">("local");
  const [cockpitPeriod, setCockpitPeriod] = useState("1d");
  const [cockpitInterval, setCockpitInterval] = useState("5m");
  const [cockpitRefreshSeconds, setCockpitRefreshSeconds] = useState<CockpitRefreshSeconds>(15);
  const [cockpitOrderSide, setCockpitOrderSide] = useState<"buy" | "sell">("buy");
  const [cockpitOrderQuantity, setCockpitOrderQuantity] = useState("1");
  const [cockpitOrderReason, setCockpitOrderReason] = useState("");
  const [cockpitOrderMessage, setCockpitOrderMessage] = useState("");
  const [quickOrder, setQuickOrder] = useState<QuickOrderTarget | null>(null);
  const setPaperAccount = (value: PaperAccountPayload | null | undefined) => setPaperAccountState(normalizePaperAccount(value));
  const setPaperValuation = (value: PaperValuationPayload | null | undefined) => setPaperValuationState(normalizePaperValuation(value));
  const setTradeNoteSummary = (value: TradeNoteSummary | null | undefined) => setTradeNoteSummaryState(normalizeTradeNoteSummary(value));
  const setClearStatus = (value: ClearStatus | null | undefined) => setClearStatusState(value ? { ...value, capabilities: value.capabilities ?? { quotes: false, account: false, custody: false, paper_orders: false, official_orders: false } } : null);
  const quickOrderDialog = useRef<HTMLDialogElement>(null);
  const intradayQuickOrderDialog = useRef<HTMLDialogElement>(null);
  const cockpitOrderQuantityRef = useRef<HTMLInputElement>(null);
  const intradayOrderQuantityRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    (window as Window & { __openIntradayQuickOrder?: (side: "buy" | "sell", price: number | null) => void }).__openIntradayQuickOrder = (side, price) => {
      if (!dayTrade) return;
      openQuickOrder({ ticker: dayTrade.ticker, side, price, source: "intraday", marketContext: intradayMenuMarketContext });
    };
    return () => { delete (window as Window & { __openIntradayQuickOrder?: unknown }).__openIntradayQuickOrder; };
  }, [dayTrade]);
  useEffect(() => {
    if (!quickOrder) return;
    const dialog = quickOrder.source === "intraday" ? intradayQuickOrderDialog.current : quickOrderDialog.current;
    if (dialog && !dialog.open) dialog.showModal();
    requestAnimationFrame(() => (quickOrder.source === "intraday" ? intradayOrderQuantityRef : cockpitOrderQuantityRef).current?.focus());
  }, [quickOrder]);
  const [cockpitNews, setCockpitNews] = useState<NewsPayload | null>(null);
  const [cockpitContextLoading, setCockpitContextLoading] = useState(false);
  const [cockpitContextError, setCockpitContextError] = useState("");
  const [cockpitLayout, setCockpitLayout] = useState<PanelLayout[]>(() => loadCockpitLayout(null));
  const [cockpitLayoutReady, setCockpitLayoutReady] = useState(false);
  const [cockpitRecoveryMessage, setCockpitRecoveryMessage] = useState("");
  const [workspaces, setWorkspaces] = useState<CockpitWorkspaceOption[]>(() => {
    const stored = readCockpitPreference<unknown>(COCKPIT_WORKSPACES_KEY, null);
    if (!Array.isArray(stored)) return [{ id: DEFAULT_WORKSPACE, name: "Principal" }];
    const normalized = stored
      .filter((workspace): workspace is { id: unknown; name: unknown } => Boolean(workspace) && typeof workspace === "object" && "id" in workspace && "name" in workspace)
      .map((workspace) => ({ id: String(workspace.id).trim().slice(0, 80), name: String(workspace.name).trim().slice(0, 60) }))
      .filter((workspace, index, list) => workspace.id && list.findIndex((candidate) => candidate.id === workspace.id) === index)
      .slice(0, 20);
    return normalized.length > 0 ? normalized : [{ id: DEFAULT_WORKSPACE, name: "Principal" }];
  });
  const [workspaceId, setWorkspaceId] = useState(() => {
    const saved = readCockpitPreference(`${COCKPIT_WORKSPACES_KEY}:active`, DEFAULT_WORKSPACE);
    return workspaces.some((workspace) => workspace.id === saved) ? saved : DEFAULT_WORKSPACE;
  });
  const [loadedWorkspace, setLoadedWorkspace] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const workspaceSuffix = workspaceId === DEFAULT_WORKSPACE ? "" : `:${workspaceId}`;
  const cockpitPanelAvailability = {
    hasPrices: Boolean(cockpitMarket && cockpitMarket.prices.length >= 2),
    hasVolume: Boolean(cockpitMarket?.volumes?.some((value) => Number.isFinite(value) && value > 0)),
    hasContext: Boolean(cockpitNews && cockpitSelectedTicker && (cockpitNews.summary[cockpitSelectedTicker] !== undefined || cockpitNews.items.some((item) => item.classification.tickers.includes(cockpitSelectedTicker)))),
    hasRisk: Boolean(paperValuation),
  };
  useEffect(() => {
    if (loadedWorkspace !== workspaceId) return;
    setCockpitLayout((current) => {
      const next = hideUnavailableAuxiliaryPanels(current, cockpitPanelAvailability);
      return next.some((panel, index) => panel.visible !== current[index]?.visible) ? next : current;
    });
  }, [cockpitMarket, cockpitNews, cockpitSelectedTicker, loadedWorkspace, paperValuation, workspaceId]);
  const cockpitSettingsKey = `${COCKPIT_LAYOUT_KEY}${workspaceSuffix}:settings`;
  const restoreCockpitRecovery = () => {
    const storageKey = COCKPIT_LAYOUT_KEY + workspaceSuffix;
    const recoveryKey = `${storageKey}:recovery`;
    const rawRecovery = localStorage.getItem(recoveryKey);
    const recoveredLayout = recoverCockpitLayout(rawRecovery);
    if (!recoveredLayout) {
      setCockpitRecoveryMessage("Não foi possível restaurar o backup deste workspace; o layout atual foi mantido.");
      return;
    }
    localStorage.setItem(storageKey, rawRecovery as string);
    localStorage.removeItem(recoveryKey);
    setCockpitLayout(loadCockpitLayout(recoveredLayout));
    setCockpitRecoveryMessage("Backup do workspace restaurado.");
  };
  const [hasLocalDefaultSettings] = useState(() => Boolean(readCockpitPreference(`${COCKPIT_LAYOUT_KEY}:settings`, null)));
  const [cockpitDisplayMode, setCockpitDisplayMode] = useState<CockpitDisplayMode>(() => {
    const saved = readCockpitPreference<{ display_mode?: string } | null>(`${COCKPIT_LAYOUT_KEY}:settings`, null)?.display_mode;
    return displayModes.some((mode) => mode.id === saved) ? saved as CockpitDisplayMode : "essencial";
  });

  useEffect(() => {
    writeCockpitPreference(COCKPIT_WORKSPACES_KEY, workspaces);
    writeCockpitPreference(`${COCKPIT_WORKSPACES_KEY}:active`, workspaceId);
  }, [workspaces, workspaceId]);
  const [assetContextMenu, setAssetContextMenu] = useState<AssetContextMenu | null>(null);
  const [profileEditing, setProfileEditing] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [tickers, setTickers] = useState("PETR4, VALE3");
  const [mode, setMode] = useState<"analysis" | "portfolio">("analysis");
  const [positions, setPositions] = useState<PositionInput[]>([{ ticker: "PETR4.SA", quantity: "10", averagePrice: "32,50" }]);
  const [portfolioEntryMode, setPortfolioEntryMode] = useState<"position" | "movements">("position");
  const [autoMonitor, setAutoMonitor] = useState(false);
  const [browserAlerts, setBrowserAlerts] = useState(false);
  const [lastPortfolioRefresh, setLastPortfolioRefresh] = useState<string | null>(null);
  const [monitoringAlerts, setMonitoringAlerts] = useState<MonitoringAlert[]>([]);
  const [movements, setMovements] = useState<MovementInput[]>([{ ticker: "PETR4.SA", operation: "buy", quantity: "10", price: "32,50" }]);
  const [period, setPeriod] = useState("1y");
  const [rankingLimit, setRankingLimit] = useState("5");
  const [fundamentals, setFundamentals] = useState(true);
  const [payload, setPayloadState] = useState<Payload | null>(null);
  const setPayload = (value: Payload | null | undefined) => setPayloadState(normalizePayload(value));
  const [aiExplanations, setAiExplanations] = useState<Record<string, AiExplanation>>({});
  const [aiLoadingTicker, setAiLoadingTicker] = useState<string | null>(null);
  const [aiErrors, setAiErrors] = useState<Record<string, string>>({});
  const [aiQuestionTicker, setAiQuestionTicker] = useState("");
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiHistory, setAiHistory] = useState<AiHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [assetOptions, setAssetOptions] = useState<AssetOption[]>([]);
  const [selectedMarkets, setSelectedMarkets] = useState<MarketFilter[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [portfolioSuggestionIndex, setPortfolioSuggestionIndex] = useState<number | null>(null);
  const [movementSuggestionIndex, setMovementSuggestionIndex] = useState<number | null>(null);
  const [portfolioStorageReady, setPortfolioStorageReady] = useState(false);
  const [portfolioLoadedUserId, setPortfolioLoadedUserId] = useState<number | null>(null);
  const [universeAssets, setUniverseAssets] = useState<UniverseAsset[]>([]);
  const [universeQuery, setUniverseQuery] = useState("");
  const [universeSort, setUniverseSort] = useState<UniverseSort>("volume_desc");
  const [universeLoading, setUniverseLoading] = useState(false);
  const [universeError, setUniverseError] = useState("");
  const [historicalRanking, setHistoricalRanking] = useState<HistoricalRankingPayload | null>(null);
  const [historicalRankingLoading, setHistoricalRankingLoading] = useState(false);
  const [mlExperiment, setMlExperiment] = useState<MLExperimentPayload | null>(null);
  const [mlExperimentLoading, setMlExperimentLoading] = useState(false);
  const [mlExperimentError, setMlExperimentError] = useState("");
  const [mlMonitor, setMlMonitor] = useState<MLMonitorPayload | null>(null);
  const [mlFeedbackMessage, setMlFeedbackMessage] = useState("");
  const [historicalLimit, setHistoricalLimit] = useState("100");
  const [historicalSort, setHistoricalSort] = useState<HistoricalSort>("rank");
  const [historicalGuidanceFilter, setHistoricalGuidanceFilter] = useState("todos");
  const [historicalConfidenceFilter, setHistoricalConfidenceFilter] = useState("todas");
  const [profileForm, setProfileForm] = useState<ProfileForm>({ capital_brl: "10000", horizon_years: "5", loss_tolerance: "3", experience: "1", liquidity_need: "2", emergency_fund: true, high_debt: false, limit: "5" });
  const [recommendation, setRecommendation] = useState<RecommendationPayload | null>(null);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [currentRecommendation, setCurrentRecommendation] = useState<CurrentRecommendationPayload | null>(null);
  const [currentRecommendationLoading, setCurrentRecommendationLoading] = useState(false);
  const [currentRecommendationError, setCurrentRecommendationError] = useState("");
  const [currentRecommendationTicker, setCurrentRecommendationTicker] = useState("");
  const [newsPayload, setNewsPayloadState] = useState<NewsPayload | null>(null);
  const setNewsPayload = (value: NewsPayload | null | undefined) => setNewsPayloadState(normalizeNewsPayload(value));
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState("");
  const [newsImpactFilter, setNewsImpactFilter] = useState("todos");
  const [newsSourceFilter, setNewsSourceFilter] = useState("todas");

  const dayTradePaperPrice = replayEntryCandidate?.price ?? dayTrade?.snapshot.last_price ?? 0;
  const dayTradeMatchingPlan = dayTrade && preparedTradePlan?.ticker.toUpperCase() === dayTrade.ticker.toUpperCase() ? preparedTradePlan : null;
  const intradayMenuMarketContext: PaperMarketContext | undefined = dayTrade ? { data_state: "ready", quality: dayTrade.data_trust.quality, executable_quote: dayTrade.data_trust.executable_quote, candle_count: dayTrade.data_trust.candle_count, timestamp_precision: "intraday", freshness: dayTrade.data_trust.freshness, last_timestamp: dayTrade.data_trust.last_timestamp, source: dayTrade.data_trust.source, session_status: dayTrade.data_trust.session_status } : undefined;
  const cockpitMatchingPlan = preparedTradePlan?.ticker.toUpperCase() === cockpitSelectedTicker.toUpperCase() ? preparedTradePlan : null;
  const dayTradePlanConsistency = dayTrade && dayTradeMatchingPlan
    ? buildPaperPlanConsistency({ orderSide: "buy", orderQuantity: Number(paperQuantity.replace(",", ".")), orderPrice: dayTradePaperPrice, plannedSide: dayTradeMatchingPlan.side, plannedQuantity: dayTradeMatchingPlan.quantity, plannedEntryPrice: dayTradeMatchingPlan.entry_price, plannedStopPrice: dayTradeMatchingPlan.stop_price, plannedTargetPrice: dayTradeMatchingPlan.target_price, tickSize: dayTrade.instrument?.tick_size })
    : { hasPlan: false, aligned: true, warnings: [] as string[] };
  const dayTradePreflightBase = dayTrade && paperAccount && paperValuation
    ? buildPaperOrderPreflight({ side: "buy", quantity: Number(paperQuantity.replace(",", ".")), price: dayTradePaperPrice, cash: paperAccount.cash, maxOrderValue: paperValuation.max_order_value, dailyLossRemaining: paperValuation.daily_loss_remaining, plannedMaxLoss: dayTradeMatchingPlan?.max_loss, positionQuantity: paperAccount.positions[dayTrade.ticker]?.quantity ?? 0 })
    : null;
  const dayTradePreflight = dayTradePreflightBase
    ? { ...dayTradePreflightBase, checks: [...dayTradePreflightBase.checks, { key: "plan", label: dayTradePlanConsistency.aligned ? "Plano preservado" : "Cotação distante do plano", ok: dayTradePlanConsistency.aligned }], ready: dayTradePreflightBase.ready && dayTradePlanConsistency.aligned }
    : null;
  const replayPaperDataReady = Boolean(replayEntryCandidate && dayTrade && dayTrade.snapshot.candles.length >= 20);
  const dayTradeDataReady = replayPaperDataReady || Boolean(dayTrade?.data_trust.executable_quote && dayTrade.data_trust.candle_count > 0 && dayTrade.data_trust.quality === "usable" && ["fresh", "delayed"].includes(dayTrade.data_trust.freshness));
  const dayTradePlanReady = Boolean(dayTradeMatchingPlan);
  const dayTradeThesisReady = Boolean(dayTradeMatchingPlan?.entry_reason?.trim() && dayTradeMatchingPlan?.invalidation?.trim());
  const cockpitPlanConsistency = cockpitMarket && cockpitMatchingPlan
    ? buildPaperPlanConsistency({ orderSide: cockpitOrderSide, orderQuantity: Number(cockpitOrderQuantity.replace(",", ".")), orderPrice: cockpitMarket.last_price ?? 0, plannedSide: cockpitMatchingPlan.side, plannedQuantity: cockpitMatchingPlan.quantity, plannedEntryPrice: cockpitMatchingPlan.entry_price, plannedStopPrice: cockpitMatchingPlan.stop_price, plannedTargetPrice: cockpitMatchingPlan.target_price, tickSize: cockpitMarket.instrument?.tick_size })
    : { hasPlan: false, aligned: true, warnings: [] as string[] };
  const cockpitPreflightBase = cockpitMarket && paperAccount && paperValuation
    ? buildPaperOrderPreflight({ side: cockpitOrderSide, quantity: Number(cockpitOrderQuantity.replace(",", ".")), price: cockpitMarket.last_price ?? 0, cash: paperAccount.cash, maxOrderValue: paperValuation.max_order_value, dailyLossRemaining: paperValuation.daily_loss_remaining, plannedMaxLoss: cockpitMatchingPlan?.max_loss ?? null, positionQuantity: paperAccount.positions[cockpitSelectedTicker]?.quantity ?? 0 })
    : null;
  const cockpitPreflight = cockpitPreflightBase
    ? { ...cockpitPreflightBase, checks: [...cockpitPreflightBase.checks, { key: "plan", label: cockpitPlanConsistency.aligned ? "Plano preservado" : "Cotação distante do plano", ok: cockpitPlanConsistency.aligned }], ready: cockpitPreflightBase.ready && cockpitPlanConsistency.aligned }
    : null;
  const cockpitDataReady = Boolean(cockpitMarket?.last_price && cockpitMarket.data_state === "ready" && cockpitMarket.quality === "usable" && cockpitMarket.capabilities.intraday && cockpitMarket.observation_count > 0 && ["fresh", "delayed"].includes(cockpitMarket.freshness));
  const cockpitPlanReady = Boolean(cockpitMatchingPlan);
  const cockpitThesisReady = Boolean(cockpitMatchingPlan?.entry_reason?.trim() && cockpitMatchingPlan?.invalidation?.trim());
  const cockpitPaperReady = Boolean(cockpitDataReady && cockpitPlanReady && cockpitThesisReady && cockpitPreflight?.ready && paperChecklistAccepted);
  const cockpitPaperBlockReason = paperTradeBlockReason({ dataReady: cockpitDataReady, hasPlan: cockpitPlanReady, hasThesis: cockpitThesisReady, planAligned: cockpitPlanConsistency.aligned, preflightReady: cockpitPreflight?.ready ?? false, acknowledged: paperChecklistAccepted });

  useEffect(() => {
    setPaperChecklistAccepted(false);
  }, [dayTrade?.ticker, preparedTradePlan?.ticker, preparedTradePlan?.entry_price, cockpitSelectedTicker]);

  useEffect(() => {
    const selectFromScanner = (event: Event) => {
      const ticker = (event as CustomEvent<unknown>).detail;
      if (typeof ticker === "string" && ticker.trim()) selectCockpitAsset(ticker);
    };
    window.addEventListener("cockpit:select-asset", selectFromScanner);
    return () => window.removeEventListener("cockpit:select-asset", selectFromScanner);
  }, []);

  useEffect(() => {
    setDayTradeScenarioPrefill(null);
  }, [dayTrade?.ticker]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* tema continua ativo durante a sessão */ }
  }, [theme]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(UI_PREFERENCES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (!isRecord(parsed)) throw new Error("preferências inválidas");
        const preferences = parsed as Partial<UiPreferences>;
        if (["analysis", "cockpit", "ranking", "profile", "intraday", "diary", "robots"].includes(preferences.activePage ?? "")) setActivePage(preferences.activePage as AppPage);
        if (preferences.mode === "analysis" || preferences.mode === "portfolio") setMode(preferences.mode);
        if (typeof preferences.tickers === "string") setTickers(preferences.tickers);
        if (typeof preferences.period === "string") setPeriod(preferences.period);
        if (typeof preferences.fundamentals === "boolean") setFundamentals(preferences.fundamentals);
        if (typeof preferences.historicalLimit === "string") setHistoricalLimit(preferences.historicalLimit);
        if (typeof preferences.historicalGuidanceFilter === "string") setHistoricalGuidanceFilter(preferences.historicalGuidanceFilter);
        if (typeof preferences.historicalConfidenceFilter === "string") setHistoricalConfidenceFilter(preferences.historicalConfidenceFilter);
        if (typeof preferences.universeQuery === "string") setUniverseQuery(preferences.universeQuery);
        if (typeof preferences.newsImpactFilter === "string") setNewsImpactFilter(preferences.newsImpactFilter);
        if (typeof preferences.newsSourceFilter === "string") setNewsSourceFilter(preferences.newsSourceFilter);
        if (typeof preferences.dayTradeTicker === "string") setDayTradeTicker(preferences.dayTradeTicker);
        if (typeof preferences.dayTradePeriod === "string") setDayTradePeriod(preferences.dayTradePeriod);
        if (typeof preferences.dayTradeInterval === "string") setDayTradeInterval(preferences.dayTradeInterval);
        if (typeof preferences.dayTradeCapital === "string") setDayTradeCapital(preferences.dayTradeCapital);
        if (typeof preferences.dayTradeRiskPct === "string") setDayTradeRiskPct(preferences.dayTradeRiskPct);
        if (typeof preferences.dayTradeStopAtr === "string") setDayTradeStopAtr(preferences.dayTradeStopAtr);
        if (typeof preferences.dayTradeTargetRatio === "string") setDayTradeTargetRatio(preferences.dayTradeTargetRatio);
        if (typeof preferences.dayTradeCostPct === "string") setDayTradeCostPct(preferences.dayTradeCostPct);
        if (typeof preferences.dayTradeSlippagePct === "string") setDayTradeSlippagePct(preferences.dayTradeSlippagePct);
        if (typeof preferences.dayTradeDailyLossPct === "string") setDayTradeDailyLossPct(preferences.dayTradeDailyLossPct);
        if (typeof preferences.dayTradeAutoRefresh === "boolean") setDayTradeAutoRefresh(preferences.dayTradeAutoRefresh);
        if (["5", "15", "30", "60"].includes(preferences.dayTradeRefreshSeconds ?? "")) setDayTradeRefreshSeconds(preferences.dayTradeRefreshSeconds as string);
        if (typeof preferences.diaryFrom === "string") setDiaryFrom(preferences.diaryFrom);
        if (typeof preferences.diaryTo === "string") setDiaryTo(preferences.diaryTo);
        if (typeof preferences.diaryTicker === "string") setDiaryTicker(preferences.diaryTicker);
        if (typeof preferences.diaryStrategy === "string") setDiaryStrategy(preferences.diaryStrategy);
        if (Array.isArray(preferences.selectedMarkets)) setSelectedMarkets(preferences.selectedMarkets.filter((market): market is MarketFilter => typeof market === "string" && market !== "Todos"));
        else if (typeof preferences.selectedMarket === "string" && preferences.selectedMarket !== "Todos") setSelectedMarkets([preferences.selectedMarket]);
        if (typeof preferences.scrollY === "number") window.setTimeout(() => window.scrollTo({ top: preferences.scrollY, behavior: "auto" }), 0);
      }
    } catch {
      // Preferências corrompidas não devem impedir o carregamento do app.
    } finally {
      setUiPreferencesReady(true);
    }
  }, []);

  useEffect(() => {
    if (!uiPreferencesReady) return;
    const savePreferences = () => {
      const preferences: UiPreferences = {
        activePage, mode, tickers, period, fundamentals, historicalLimit, historicalGuidanceFilter,
        historicalConfidenceFilter, universeQuery, newsImpactFilter, newsSourceFilter,
        dayTradeTicker, dayTradePeriod, dayTradeInterval, dayTradeCapital, dayTradeRiskPct, dayTradeStopAtr,
        dayTradeTargetRatio, dayTradeCostPct, dayTradeSlippagePct, dayTradeDailyLossPct, dayTradeAutoRefresh, dayTradeRefreshSeconds,
        diaryFrom, diaryTo, diaryTicker, diaryStrategy, selectedMarkets,
        scrollY: window.scrollY,
      };
      try {
        localStorage.setItem(UI_PREFERENCES_KEY, JSON.stringify(preferences));
      } catch {
        // O app continua funcionando se o navegador bloquear o armazenamento local.
      }
    };
    savePreferences();
    window.addEventListener("scroll", savePreferences, { passive: true });
    return () => window.removeEventListener("scroll", savePreferences);
  }, [uiPreferencesReady, activePage, mode, tickers, period, fundamentals, historicalLimit, historicalGuidanceFilter, historicalConfidenceFilter, universeQuery, newsImpactFilter, newsSourceFilter, dayTradeTicker, dayTradePeriod, dayTradeInterval, dayTradeCapital, dayTradeRiskPct, dayTradeStopAtr, dayTradeTargetRatio, dayTradeCostPct, dayTradeSlippagePct, dayTradeDailyLossPct, dayTradeAutoRefresh, dayTradeRefreshSeconds, diaryFrom, diaryTo, diaryTicker, diaryStrategy, selectedMarkets]);

  useEffect(() => {
    if (!assetContextMenu) return;
    const close = () => setAssetContextMenu(null);
    const closeOnKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("click", close);
    window.addEventListener("keydown", closeOnKey);
    return () => { window.removeEventListener("click", close); window.removeEventListener("keydown", closeOnKey); };
  }, [assetContextMenu]);

  async function readApi(response: Response) {
    const body = await response.text();
    const data = body.trim() ? JSON.parse(body) as Record<string, unknown> : {};
    if (!response.ok) throw new Error(readableDetail(data.detail) || `A API respondeu HTTP ${response.status}.`);
    return data;
  }

  function resetUiPreferences() {
    try {
      localStorage.removeItem(UI_PREFERENCES_KEY);
    } catch {
      // A limpeza continua válida mesmo quando o navegador bloqueia o storage.
    }
    window.location.reload();
  }

  useEffect(() => {
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("acoes-com-clareza-daytrade-history");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setDayTradeHistory(parsed as DayTradeHistoryItem[]);
      }
    } catch {
      setDayTradeHistory([]);
    }
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("acoes-com-clareza-ai-history");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setAiHistory(parsed as AiHistoryItem[]);
      }
    } catch {
      setAiHistory([]);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("acoes-com-clareza-ai-history", JSON.stringify(aiHistory.slice(0, 20)));
    } catch {
      // O histórico é auxiliar; as análises continuam funcionando sem armazenamento local.
    }
  }, [aiHistory]);

  useEffect(() => {
    try {
      localStorage.setItem("acoes-com-clareza-daytrade-history", JSON.stringify(dayTradeHistory));
    } catch {
      // O histórico é auxiliar; a simulação continua funcionando se o navegador bloquear o armazenamento.
    }
  }, [dayTradeHistory]);

  useEffect(() => {
    if (!scrollTarget) return;
    const target = scrollTarget === "results" ? resultsRef.current : scrollTarget === "recommendation" ? recommendationRef.current : universeRef.current;
    if (target) {
      window.setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      setScrollTarget(null);
    }
  }, [payload, recommendation, historicalRanking, scrollTarget]);

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then(async (response) => response.ok ? (await response.json() as { user: AuthUser }).user : null)
      .then(setAuthUser)
      .catch(() => setAuthUser(null));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const googleStatus = params.get("google");
    if (googleStatus === "success") setAuthMessage("Login Google realizado.");
    if (googleStatus === "error") {
      setAuthError(params.get("message") || "Não foi possível concluir o login Google.");
      setAuthOpen(true);
    }
    if (googleStatus) window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  useEffect(() => {
    fetch("/api/status")
      .then(async (response) => response.ok ? await response.json() as SourceStatus : null)
      .then(setSourceStatus)
      .catch(() => setSourceStatus(null));
  }, []);

  useEffect(() => {
    fetch("/api/broker/clear/status")
      .then(async (response) => response.ok ? await response.json() as ClearStatus : null)
      .then(setClearStatus)
      .catch(() => setClearStatus(null));
  }, []);

  useEffect(() => {
    if (!clearStatus?.integration_ready) {
      setClearHealth(null);
      return;
    }
    let cancelled = false;
    const loadHealth = () => fetch("/api/broker/clear/health")
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : "health check Clear indisponível");
        return payload as ClearHealth;
      })
      .then((health) => { if (!cancelled) setClearHealth(health); })
      .catch(() => { if (!cancelled) setClearHealth({ provider: "clear", status: "error", checked: true, credentials_exposed: false }); });
    loadHealth();
    const timer = window.setInterval(loadHealth, 30_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [clearStatus?.integration_ready]);

  useEffect(() => {
    const handleCockpitPlan = (event: Event) => {
      const plan = (event as CustomEvent<PreparedTradePlan>).detail;
      if (!plan || typeof plan.ticker !== "string" || !Number.isFinite(plan.quantity)) return;
      setPreparedTradePlan(plan);
      setPaperQuantity(String(plan.quantity));
      setCockpitOrderQuantity(String(plan.quantity));
      setPaperMessage("Plano preparado no gráfico. Revise o preflight e confirme separadamente no paper trading.");
    };
    window.addEventListener("cockpit-plan-prepared", handleCockpitPlan);
    return () => window.removeEventListener("cockpit-plan-prepared", handleCockpitPlan);
  }, []);

  useEffect(() => {
    fetch("/api/auth/google/status")
      .then(async (response) => response.ok ? await response.json() as { enabled: boolean } : { enabled: false })
      .then((data) => setGoogleEnabled(data.enabled))
      .catch(() => setGoogleEnabled(false));
  }, []);

  useEffect(() => {
    fetch("/api/assets")
      .then(async (response) => {
        if (!response.ok) return [];
        const body = await response.text();
        return body.trim() ? (JSON.parse(body) as AssetOption[]) : [];
      })
      .then(setAssetOptions)
      .catch(() => setAssetOptions([]));
  }, []);

  useEffect(() => {
    if (assetOptions.length === 0) return;
    const availableMarkets = new Set(assetOptions.map((asset) => asset.market));
    setSelectedMarkets((current) => current.filter((market) => availableMarkets.has(market)));
  }, [assetOptions]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(COCKPIT_WATCHLIST_KEY + workspaceSuffix);
      const settings = readCockpitPreference<{ ticker?: string; period?: string; interval?: string; refresh_seconds?: number | string; display_mode?: string } | null>(cockpitSettingsKey, null);
      const parsed = stored ? JSON.parse(stored) : [];
      if (Array.isArray(parsed)) {
        const normalized = parsed.filter((item): item is CockpitWatchlistItem => Boolean(item && typeof item.ticker === "string" && typeof item.name === "string"))
          .map((item) => ({ ticker: item.ticker.trim().toUpperCase(), name: item.name.trim() }))
          .filter((item, index, list) => item.ticker && list.findIndex((candidate) => candidate.ticker === item.ticker) === index)
          .slice(0, 30);
        const initial = stored ? normalized : [{ ticker: "PETR4.SA", name: "Petrobras" }];
        setCockpitWatchlist(initial);
        selectCockpitAsset(initial.find((item) => item.ticker === settings?.ticker)?.ticker ?? initial[0]?.ticker ?? "");
      }
      setCockpitPeriod(settings?.period ?? "1d");
      setCockpitInterval(settings?.interval ?? "5m");
      setCockpitRefreshSeconds(normalizeCockpitRefreshSeconds(settings?.refresh_seconds));
      setCockpitDisplayMode(displayModes.some((mode) => mode.id === settings?.display_mode) ? settings?.display_mode as CockpitDisplayMode : "essencial");
    } catch {
      setCockpitWatchlist([]);
    } finally {
      setCockpitStorageReady(true);
    }
  }, [workspaceSuffix, cockpitSettingsKey]);

  useEffect(() => {
    if (!cockpitStorageReady || loadedWorkspace !== workspaceId) return;
    writeCockpitPreference(COCKPIT_WATCHLIST_KEY + workspaceSuffix, cockpitWatchlist);
    writeCockpitPreference(cockpitSettingsKey, { ticker: cockpitSelectedTicker, period: cockpitPeriod, interval: cockpitInterval, refresh_seconds: cockpitRefreshSeconds, display_mode: cockpitDisplayMode });
  }, [cockpitStorageReady, loadedWorkspace, workspaceId, workspaceSuffix, cockpitSettingsKey, cockpitWatchlist, cockpitSelectedTicker, cockpitPeriod, cockpitInterval, cockpitRefreshSeconds, cockpitDisplayMode]);

  useEffect(() => {
    if (activePage !== "cockpit") return;
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".cockpit-watchlist-row"));
    const cleanup: Array<() => void> = [];
    rows.forEach((row) => {
      const ticker = row.querySelector<HTMLElement>(".cockpit-watchlist-select strong")?.textContent?.trim();
      if (!ticker) return;
      row.draggable = true;
      const onDragStart = (event: DragEvent) => {
        setDraggedWatchlistTicker(ticker);
        if (event.dataTransfer) { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", ticker); }
      };
      const onDragOver = (event: DragEvent) => event.preventDefault();
      const onDrop = (event: DragEvent) => { event.preventDefault(); dropCockpitAsset(ticker); };
      const onDragEnd = () => setDraggedWatchlistTicker(null);
      row.addEventListener("dragstart", onDragStart);
      row.addEventListener("dragover", onDragOver);
      row.addEventListener("drop", onDrop);
      row.addEventListener("dragend", onDragEnd);
      cleanup.push(() => { row.removeEventListener("dragstart", onDragStart); row.removeEventListener("dragover", onDragOver); row.removeEventListener("drop", onDrop); row.removeEventListener("dragend", onDragEnd); });
    });
    return () => cleanup.forEach((dispose) => dispose());
  }, [activePage, cockpitWatchlist, dropCockpitAsset]);

  useEffect(() => {
    try {
      const storageKey = COCKPIT_LAYOUT_KEY + workspaceSuffix;
      const rawStorage = localStorage.getItem(storageKey);
      const stored = readCockpitStorage(rawStorage);
      const incompatibleRaw = stored.recoveredRaw ?? (
        rawStorage !== null && !isCockpitLayoutStorage(stored.value)
          ? rawStorage
          : null
      );
      if (incompatibleRaw) {
        localStorage.setItem(`${storageKey}:recovery`, incompatibleRaw);
        localStorage.removeItem(storageKey);
        setCockpitRecoveryMessage("A configuração anterior estava corrompida ou incompatível. O Cockpit foi restaurado e uma cópia foi preservada neste navegador.");
      } else {
        setCockpitRecoveryMessage("");
      }
      setCockpitLayout(loadCockpitLayout(incompatibleRaw ? null : stored.value));
    } catch {
      setCockpitLayout(loadCockpitLayout(null));
    } finally {
      setCockpitLayoutReady(true);
      setLoadedWorkspace(workspaceId);
    }
  }, [workspaceId, workspaceSuffix]);

  useEffect(() => {
    if (!cockpitLayoutReady || loadedWorkspace !== workspaceId) return;
    writeCockpitPreference(COCKPIT_LAYOUT_KEY + workspaceSuffix, normalizeCockpitLayout(cockpitLayout));
  }, [cockpitLayoutReady, loadedWorkspace, workspaceId, workspaceSuffix, cockpitLayout]);

  useEffect(() => {
    if (!authUser) { setCockpitAccountReady(false); setCockpitSyncState("local"); return; }
    if (workspaceId !== DEFAULT_WORKSPACE) return;
    let cancelled = false;
    setCockpitSyncState("loading");
    fetch("/api/cockpit/preferences", { credentials: "include" })
      .then(async (response) => response.ok ? await response.json() as { watchlist?: CockpitWatchlistItem[]; selected_ticker?: string; period?: string; interval?: string; refresh_seconds?: number | string; display_mode?: string; layout?: unknown; workspaces?: CockpitWorkspaceOption[]; active_workspace?: string } : null)
      .then((preferences) => {
        if (cancelled || !preferences) return;
        if (!hasLocalDefaultSettings && workspaceId === DEFAULT_WORKSPACE && Array.isArray(preferences.watchlist)) {
          const list = preferences.watchlist.filter((item) => item && typeof item.ticker === "string").map((item) => ({ ticker: item.ticker.toUpperCase(), name: item.name || item.ticker.toUpperCase() })).slice(0, 30);
          setCockpitWatchlist(list);
          selectCockpitAsset(preferences.selected_ticker || list[0]?.ticker || "");
        }
        if (!hasLocalDefaultSettings && workspaceId === DEFAULT_WORKSPACE) {
          if (preferences.period) setCockpitPeriod(preferences.period);
          if (preferences.interval) setCockpitInterval(preferences.interval);
          if (preferences.refresh_seconds !== undefined) setCockpitRefreshSeconds(normalizeCockpitRefreshSeconds(preferences.refresh_seconds));
          if (displayModes.some((mode) => mode.id === preferences.display_mode)) setCockpitDisplayMode(preferences.display_mode as CockpitDisplayMode);
          if (Array.isArray(preferences.layout) && preferences.layout.length > 0) setCockpitLayout(loadCockpitLayout(preferences.layout));
          if (Array.isArray(preferences.workspaces)) {
            const normalizedWorkspaces = preferences.workspaces
              .filter((workspace) => workspace && typeof workspace.id === "string" && typeof workspace.name === "string")
              .map((workspace) => ({ id: workspace.id.trim().slice(0, 80), name: workspace.name.trim().slice(0, 60) }))
              .filter((workspace, index, list) => workspace.id && list.findIndex((candidate) => candidate.id === workspace.id) === index)
              .slice(0, 20);
            if (normalizedWorkspaces.length > 0) {
              setWorkspaces(normalizedWorkspaces);
              const active = preferences.active_workspace && normalizedWorkspaces.some((workspace) => workspace.id === preferences.active_workspace) ? preferences.active_workspace : normalizedWorkspaces[0].id;
              setWorkspaceId(active);
            }
          }
        }
        setCockpitAccountReady(true);
        setCockpitSyncState("synced");
      })
      .catch(() => { if (!cancelled) { setCockpitAccountReady(true); setCockpitSyncState("error"); } });
    return () => { cancelled = true; };
  }, [authUser, workspaceId]);

  useEffect(() => {
    if (!authUser || !cockpitAccountReady || loadedWorkspace !== workspaceId) return;
    let cancelled = false;
    setCockpitSyncState("saving");
    const timer = window.setTimeout(() => {
      fetch("/api/cockpit/preferences", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: 1, watchlist: cockpitWatchlist, selected_ticker: cockpitSelectedTicker, period: cockpitPeriod, interval: cockpitInterval, refresh_seconds: cockpitRefreshSeconds, display_mode: cockpitDisplayMode, layout: normalizeCockpitLayout(cockpitLayout), workspaces, active_workspace: workspaceId }) })
        .then((response) => { if (!response.ok) throw new Error("sync failed"); if (!cancelled) setCockpitSyncState("synced"); })
        .catch(() => { if (!cancelled) setCockpitSyncState("error"); });
    }, 350);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [authUser, cockpitAccountReady, workspaceId, loadedWorkspace, cockpitWatchlist, cockpitSelectedTicker, cockpitPeriod, cockpitInterval, cockpitRefreshSeconds, cockpitDisplayMode, cockpitLayout, workspaces]);

  useEffect(() => {
    if (activePage !== "cockpit" || !cockpitSelectedTicker || loadedWorkspace !== workspaceId) return;
    let firstLoad = true;
    const refresh = createPollingController<CockpitMarketView>({
      intervalMs: cockpitRefreshSeconds * 1000,
      load: async () => {
        if (firstLoad) setCockpitMarket(null);
        setCockpitLoading(firstLoad);
        setCockpitError("");
        const response = await fetch(`/api/cockpit/market?ticker=${encodeURIComponent(cockpitSelectedTicker)}&period=${encodeURIComponent(cockpitPeriod)}&interval=${encodeURIComponent(cockpitInterval)}`);
        const body = await response.text();
        const data = (body.trim() ? JSON.parse(body) : {}) as CockpitMarketView & { detail?: unknown };
        if (!response.ok) throw new Error(response.status === 404 ? "A API do Cockpit ainda não está carregada neste backend. Reinicie o servidor FastAPI e atualize a página." : readableDetail(data.detail) || `Falha ao carregar o mercado (HTTP ${response.status}).`);
        return data as CockpitMarketView;
      },
      onData: (data) => { setCockpitMarket(data); setCockpitLoading(false); firstLoad = false; },
      onError: (requestError) => {
        if (firstLoad) {
          setCockpitMarket(null);
          setCockpitError(requestError instanceof Error ? requestError.message : "Falha ao carregar o mercado.");
        }
        setCockpitLoading(false);
        firstLoad = false;
      },
    });
    refresh.start();
    return () => refresh.stop();
  }, [activePage, loadedWorkspace, workspaceId, cockpitSelectedTicker, cockpitPeriod, cockpitInterval, cockpitRefreshSeconds]);

  useEffect(() => {
    if (activePage !== "cockpit" || !cockpitSelectedTicker) return;
    let cancelled = false;
    setCockpitContextLoading(true); setCockpitContextError("");
    fetch("/api/news", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tickers: [cockpitSelectedTicker], refresh: false }) })
      .then(async (response) => {
        const body = await response.text();
        const data = (body.trim() ? JSON.parse(body) : {}) as Partial<NewsPayload> & { detail?: unknown };
        if (!response.ok || !data.summary) throw new Error(readableDetail(data.detail) || `Falha ao carregar contexto (HTTP ${response.status}).`);
        return data as NewsPayload;
      })
      .then((data) => { if (!cancelled) setCockpitNews(data); })
      .catch((requestError) => { if (!cancelled) { setCockpitNews(null); setCockpitContextError(requestError instanceof Error ? requestError.message : "Não foi possível carregar o contexto."); } })
      .finally(() => { if (!cancelled) setCockpitContextLoading(false); });
    return () => { cancelled = true; };
  }, [activePage, cockpitSelectedTicker]);

  useEffect(() => {
    if (!authUser) return;
    setAutoMonitor(false);
    setBrowserAlerts(false);
    setDayTradeHistory([]);
    fetch("/api/portfolio/saved", { credentials: "include" })
      .then(async (response) => response.ok ? await response.json() as { portfolio?: { positions?: PositionInput[]; movements?: MovementInput[]; auto_monitor?: boolean; browser_alerts?: boolean; daytrade_history?: DayTradeHistoryItem[] } | null } : null)
      .then((saved) => {
        if (saved?.portfolio) {
          if (Array.isArray(saved.portfolio.positions)) setPositions(saved.portfolio.positions);
          if (Array.isArray(saved.portfolio.movements)) setMovements(saved.portfolio.movements);
          if (typeof saved.portfolio.auto_monitor === "boolean") setAutoMonitor(saved.portfolio.auto_monitor);
          if (typeof saved.portfolio.browser_alerts === "boolean") setBrowserAlerts(saved.portfolio.browser_alerts && "Notification" in window && Notification.permission === "granted");
          if (Array.isArray(saved.portfolio.daytrade_history)) setDayTradeHistory(saved.portfolio.daytrade_history);
        }
        setPortfolioStorageReady(true);
        setPortfolioLoadedUserId(authUser.id);
      })
      .catch(() => {
        setPortfolioStorageReady(true);
        setPortfolioLoadedUserId(authUser.id);
      });
    fetch("/api/paper/account", { credentials: "include" })
      .then(async (response) => response.ok ? await response.json() as PaperResponse : null)
      .then((saved) => {
        setPaperAccount(saved?.account ?? null);
        setPaperValuation(saved?.valuation ?? null);
        const latestTrade = saved?.account?.trades?.slice().reverse().find((trade) => trade.order_id);
        setLastPaperOrder(latestTrade ? executionOrderFromTrade(latestTrade) : null);
      })
      .catch(() => setPaperAccount(null));
  }, [authUser]);

  useEffect(() => {
    if (!authUser) {
      setPaperSession(null);
      return;
    }
    const query = new URLSearchParams({ ticker: dayTradeTicker.trim() || "PETR4.SA" });
    fetch(`/api/paper/session?${query.toString()}`, { credentials: "include" })
      .then(async (response) => response.ok ? await response.json() as { session?: DayTradeSessionState } : null)
      .then((saved) => setPaperSession(saved?.session ?? null))
      .catch(() => setPaperSession(null));
  }, [authUser, dayTradeTicker]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("paper_approval");
    if (!token || !authUser) return;
    let cancelled = false;
    fetch("/api/paper/orders/approve", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const body = await response.text();
        const data = body.trim() ? JSON.parse(body) as PaperResponse : {};
        if (!response.ok || !data.account) throw new Error(readableDetail(data.detail) || "A aprovação não pôde ser concluída.");
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setPaperAccount(data.account ?? null);
        setPaperValuation(data.valuation ?? null);
        setPaperMessage("Entrada aprovada e registrada somente no paper trading.");
        setActivePage("intraday");
        window.history.replaceState({}, document.title, window.location.pathname);
      })
      .catch((requestError) => {
        if (!cancelled) setPaperMessage(requestError instanceof Error ? requestError.message : "A aprovação não pôde ser concluída.");
      });
    return () => { cancelled = true; };
  }, [authUser]);

  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;
    const refreshPaperValuation = () => {
      fetch("/api/paper/account", { credentials: "include" })
        .then(async (response) => response.ok ? await response.json() as PaperResponse : null)
        .then((payload) => {
          if (cancelled || !payload) return;
          setPaperAccount(payload.account ?? null);
          setPaperValuation(payload.valuation ?? null);
        })
        .catch(() => {
          // A temporary quote failure should preserve the last known paper view.
        });
    };
    const timer = window.setInterval(refreshPaperValuation, 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [authUser]);

  useEffect(() => {
    if (!authUser) return;
    fetch("/api/profile", { credentials: "include" })
      .then(async (response) => response.ok ? await response.json() as { answers?: Partial<ProfileForm> | null; profile?: SavedInvestorProfile | null } : null)
      .then((saved) => {
        setSavedProfile(saved?.profile || null);
        setProfileEditing(false);
        const answers = saved?.answers;
        if (!answers) return;
        setProfileForm((current) => ({
          ...current,
          ...(answers.capital_brl !== undefined ? { capital_brl: String(answers.capital_brl) } : {}),
          ...(answers.horizon_years !== undefined ? { horizon_years: String(answers.horizon_years) } : {}),
          ...(answers.loss_tolerance !== undefined ? { loss_tolerance: String(answers.loss_tolerance) } : {}),
          ...(answers.experience !== undefined ? { experience: String(answers.experience) } : {}),
          ...(answers.liquidity_need !== undefined ? { liquidity_need: String(answers.liquidity_need) } : {}),
          ...(answers.emergency_fund !== undefined ? { emergency_fund: Boolean(answers.emergency_fund) } : {}),
          ...(answers.high_debt !== undefined ? { high_debt: Boolean(answers.high_debt) } : {}),
        }));
      })
      .catch(() => undefined);
  }, [authUser]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("acoes-com-clareza-portfolio");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (isRecord(parsed)) {
          const saved = parsed as { positions?: PositionInput[]; movements?: MovementInput[] };
          if (Array.isArray(saved.positions) && saved.positions.length > 0) setPositions(saved.positions);
          if (Array.isArray(saved.movements) && saved.movements.length > 0) setMovements(saved.movements);
        }
      }
    } catch {
      // Dados locais corrompidos não devem impedir a abertura da aplicação.
    } finally {
      setPortfolioStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!portfolioStorageReady) return;
    try {
      if (!authUser) localStorage.setItem("acoes-com-clareza-portfolio", JSON.stringify({ positions, movements }));
    } catch {
      // Navegadores sem espaço ou permissão continuam funcionando sem persistência.
    }
    if (authUser && portfolioStorageReady && portfolioLoadedUserId === authUser.id) {
      fetch("/api/portfolio/saved", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positions, movements, auto_monitor: autoMonitor, browser_alerts: browserAlerts, daytrade_history: dayTradeHistory }),
      }).catch(() => undefined);
    }
  }, [authUser, autoMonitor, browserAlerts, dayTradeHistory, movements, portfolioLoadedUserId, portfolioStorageReady, positions]);

  async function loadDiary() {
    if (!authUser) return;
    const requestId = ++diaryRequestIdRef.current;
    const requestedUserId = authUser.id;
    setDiaryLoading(true);
    setDiaryError("");
    const query = new URLSearchParams();
    if (diaryFrom) query.set("from_date", diaryFrom);
    if (diaryTo) query.set("to_date", diaryTo);
    if (diaryTicker) query.set("ticker", diaryTicker);
    if (diaryStrategy) query.set("strategy", diaryStrategy);
    try {
      const response = await fetch(`/api/trader/diary?${query.toString()}`, { credentials: "include" });
      const data = await readApi(response) as TraderDiaryPayload;
      if (requestId !== diaryRequestIdRef.current || authUser?.id !== requestedUserId) return;
      setDiary(data);
      setDiaryGoals(data.goals);
    } catch (requestError) {
      if (requestId !== diaryRequestIdRef.current || authUser?.id !== requestedUserId) return;
      setDiaryError(requestError instanceof Error ? requestError.message : "Não foi possível carregar o diário.");
    } finally {
      if (requestId === diaryRequestIdRef.current && authUser?.id === requestedUserId) setDiaryLoading(false);
    }
  }

  useEffect(() => {
    if (activePage !== "diary" || !authUser) {
      if (activePage !== "diary") setDiary(null);
      return;
    }
    void loadDiary();
  }, [activePage, authUser, diaryFrom, diaryTo, diaryTicker, diaryStrategy]);

  async function archiveDiaryPosition(position: TraderDiaryPosition) {
    setDiaryPositionActionTicker(position.ticker);
    setDiaryError("");
    try {
      const response = await fetch("/api/trader/position-archives", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker: position.ticker, quantity: position.quantity, average_price: position.average_price }),
      });
      await readApi(response);
      await loadDiary();
    } catch (requestError) {
      setDiaryError(requestError instanceof Error ? requestError.message : "Não foi possível arquivar a posição.");
    } finally {
      setDiaryPositionActionTicker(null);
    }
  }

  async function restoreDiaryPosition(position: TraderDiaryPosition) {
    setDiaryPositionActionTicker(position.ticker);
    setDiaryError("");
    try {
      const response = await fetch(`/api/trader/position-archives/${encodeURIComponent(position.ticker)}`, { method: "DELETE", credentials: "include" });
      await readApi(response);
      await loadDiary();
    } catch (requestError) {
      setDiaryError(requestError instanceof Error ? requestError.message : "Não foi possível restaurar a posição.");
    } finally {
      setDiaryPositionActionTicker(null);
    }
  }

  async function saveDiaryGoals() {
    setDiaryGoalsMessage("");
    try {
      const response = await fetch("/api/trader/goals", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(diaryGoals) });
      const data = await readApi(response) as { goals: TraderGoals };
      setDiaryGoals(data.goals);
      setDiary((current) => current ? { ...current, goals: data.goals } : current);
      try {
        const paperResponse = await fetch("/api/paper/account", { credentials: "include" });
        if (paperResponse.ok) {
          const paper = await paperResponse.json() as PaperResponse;
          setPaperAccount(paper.account ?? null);
          setPaperValuation(paper.valuation ?? null);
        }
      } catch {
        // A meta salva continua válida mesmo se a atualização visual da conta falhar.
      }
      setDiaryGoalsMessage("Metas salvas nesta conta.");
    } catch (requestError) {
      setDiaryGoalsMessage(requestError instanceof Error ? requestError.message : "Não foi possível salvar as metas.");
    }
  }

  async function loadTradeNotes() {
    if (!authUser) return;
    setTradeNotesLoading(true);
    setTradeNotesError("");
    try {
      const [notesResponse, summaryResponse] = await Promise.all([
        fetch("/api/trader/notes", { credentials: "include" }),
        fetch("/api/trader/notes/summary", { credentials: "include" }),
      ]);
      const notesData = await readApi(notesResponse) as { items: TradeNote[] };
      const summaryData = await readApi(summaryResponse) as { summary: TradeNoteSummary };
      setTradeNotes(notesData.items);
      setTradeNoteSummary(summaryData.summary);
    } catch (requestError) {
      setTradeNotesError(requestError instanceof Error ? requestError.message : "Não foi possível carregar as anotações.");
    } finally {
      setTradeNotesLoading(false);
    }
  }

  useEffect(() => {
    if (activePage === "diary" && authUser) void loadTradeNotes();
    if (activePage !== "diary") {
      setTradeNotes([]);
      setTradeNoteSummary(null);
      setEditingTradeNoteId(null);
    }
  }, [activePage, authUser]);

  useEffect(() => {
    if (!authUser || activePage !== "intraday") return;
    let cancelled = false;
    fetch(`/api/market/calendar?year=${new Date().getFullYear()}&ticker=${encodeURIComponent(dayTradeTicker)}`, { credentials: "include" })
      .then((response) => response.json() as Promise<MarketCalendar>)
      .then((payload) => { if (!cancelled) setMarketCalendar(payload); })
      .catch(() => { if (!cancelled) setMarketCalendar(null); });
    return () => { cancelled = true; };
  }, [activePage, authUser, dayTradeTicker]);

  async function exportDailyHealth() {
    const response = await fetch("/api/operational-health/daily/export?format=csv", { credentials: "include" });
    if (!response.ok) return;
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "relatorio-saude-diario.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function startTradeNote(tradeId: number) {
    const note = tradeNotes.find((item) => item.trade_id === tradeId);
    setEditingTradeNoteId(tradeId);
    setTradeNoteDraft({
      entry_reason: note?.entry_reason ?? "",
      exit_reason: note?.exit_reason ?? "",
      setup: note?.setup ?? "",
      discipline: note?.discipline ? String(note.discipline) : "",
      emotion: note?.emotion ?? "",
      observation: note?.observation ?? "",
      tags: note?.tags.join(", ") ?? "",
    });
  }

  async function saveTradeNote() {
    if (editingTradeNoteId === null) return;
    setTradeNotesError("");
    try {
      const response = await fetch(`/api/trader/notes/${editingTradeNoteId}`, { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entry_reason: tradeNoteDraft.entry_reason || null, exit_reason: tradeNoteDraft.exit_reason || null, setup: tradeNoteDraft.setup || null, discipline: tradeNoteDraft.discipline ? Number(tradeNoteDraft.discipline) : null, emotion: tradeNoteDraft.emotion || null, observation: tradeNoteDraft.observation || null, tags: tradeNoteDraft.tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 10) }) });
      await readApi(response);
      setEditingTradeNoteId(null);
      await loadTradeNotes();
    } catch (requestError) {
      setTradeNotesError(requestError instanceof Error ? requestError.message : "Não foi possível salvar a anotação.");
    }
  }

  async function deleteTradeNote(tradeId: number) {
    setTradeNotesError("");
    try {
      const response = await fetch(`/api/trader/notes/${tradeId}`, { method: "DELETE", credentials: "include" });
      await readApi(response);
      setTradeNotes((current) => current.filter((note) => note.trade_id !== tradeId));
      if (editingTradeNoteId === tradeId) setEditingTradeNoteId(null);
      await loadTradeNotes();
    } catch (requestError) {
      setTradeNotesError(requestError instanceof Error ? requestError.message : "Não foi possível remover a anotação.");
    }
  }

  async function submitAuth(event: FormEvent) {
    event.preventDefault();
    setAuthError("");
    setAuthMessage("");
    try {
      if (authMode === "recovery") {
        const data = await readApi(await fetch("/api/auth/recovery/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: authEmail }) }));
        setAuthMessage(String(data.message));
        return;
      }
      if (authMode === "reset") {
        const data = await readApi(await fetch("/api/auth/recovery/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: resetToken, password: authPassword }) }));
        setAuthMessage(String(data.message));
        setAuthMode("login");
        setAuthPassword("");
        return;
      }
      const data = await readApi(await fetch(`/api/auth/${authMode}`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: authEmail, password: authPassword }) }));
      setPortfolioLoadedUserId(null);
      setAuthUser(data.user as AuthUser);
      setActivePage("analysis");
      setAuthPassword("");
      setAuthOpen(false);
      setAuthMessage(authMode === "register" ? "Conta criada com segurança." : "Login realizado.");
    } catch (requestError) {
      setAuthError(requestError instanceof Error ? requestError.message : "Não foi possível concluir a operação.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => undefined);
    setPortfolioLoadedUserId(null);
    setAuthUser(null);
    setSavedProfile(null);
    setProfileEditing(false);
    setDayTradeHistory([]);
    setAuthMessage("Sessão encerrada.");
  }

  async function toggleBrowserAlerts(enabled: boolean) {
    if (!enabled || !("Notification" in window)) {
      setBrowserAlerts(false);
      return;
    }
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    setBrowserAlerts(permission === "granted");
  }

  async function runDayTrade(event: FormEvent) {
    event.preventDefault();
    setDayTradeLoading(true);
    setDayTradeError("");
    try {
      const response = await fetch("/api/daytrade", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticker: dayTradeTicker, period: dayTradePeriod, interval: dayTradeInterval, capital: Number(dayTradeCapital.replace(",", ".")), risk_pct: Number(dayTradeRiskPct), stop_atr: Number(dayTradeStopAtr), target_ratio: Number(dayTradeTargetRatio), cost_pct: Number(dayTradeCostPct), slippage_pct: Number(dayTradeSlippagePct), daily_loss_pct: Number(dayTradeDailyLossPct), in_portfolio: isTickerInPortfolio(dayTradeTicker, positions) }) });
      const body = await response.text();
      const data: Partial<DayTradePayload> & { detail?: unknown } = body.trim() ? JSON.parse(body) as DayTradePayload & { detail?: unknown } : {};
      if (!response.ok || !data.snapshot) throw new Error(readableDetail(data.detail) || `Falha na simulação intraday (HTTP ${response.status}).`);
      const simulation = data as DayTradePayload;
      latestDayTradeFreshness = simulation.data_trust.freshness;
      setDayTrade(simulation);
      setDayTradeReplayRunning(false);
      setDayTradeHistory((current) => {
        const latest = current[0];
        const repeatedReading = latest
          && latest.ticker === simulation.ticker
          && latest.signal === simulation.snapshot.signal
          && latest.trend === simulation.snapshot.trend
          && latest.strength === simulation.snapshot.signal_strength;
        if (repeatedReading) return current;
        return [{ id: `${Date.now()}-${simulation.ticker}`, ticker: simulation.ticker, signal: simulation.snapshot.signal, trend: simulation.snapshot.trend, strength: simulation.snapshot.signal_strength, price: simulation.snapshot.last_price, interval: simulation.interval, created_at: new Date().toISOString() }, ...current].slice(0, 8);
      });
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Falha na simulação intraday.";
      setDayTradeError(/candle intraday|histórico intraday insuficiente/i.test(message) ? "A fonte não entregou candles intraday suficientes para este ativo. Tente a janela de 5 dias ou use a análise histórica; ativos sem negociação recente não podem ser simulados com segurança." : message);
    } finally {
      setDayTradeLoading(false);
    }
  }

  function startDayTradeReplay() {
    if (!dayTrade || dayTrade.snapshot.candles.length < 2) return;
    setActivePage("intraday");
    setReplayEntryCandidate(null);
    setDayTradeReplayRunning(true);
    window.dispatchEvent(new Event("intraday-replay-start"));
  }

  function handleReplayEntryCandidate(candidate: ReplayEntryCandidate) {
    if (!dayTrade) return;
    setReplayEntryCandidate(candidate);
    const riskDistance = Math.max(dayTrade.snapshot.atr ?? candidate.price * 0.01, candidate.price * 0.002);
    const stopPrice = candidate.side === "compra" ? candidate.price - riskDistance : candidate.price + riskDistance;
    const targetPrice = candidate.side === "compra" ? candidate.price + riskDistance * Number(dayTradeTargetRatio) : candidate.price - riskDistance * Number(dayTradeTargetRatio);
    setDayTradeScenarioPrefill({ side: candidate.side, entryPrice: candidate.price, stopPrice, targetPrice, entryReason: candidate.reason, invalidation: candidate.side === "compra" ? "Fechamento abaixo da EMA 9 ou VWAP." : "Fechamento acima da EMA 9 ou VWAP." });
    setPaperEntryReason(candidate.reason);
    setPaperMessage(`Entrada paper identificada em ${candidate.timestamp}. Revise o plano e confirme apenas se o checklist estiver completo.`);
    window.requestAnimationFrame(() => paperPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  useEffect(() => {
    const finishReplay = () => setDayTradeReplayRunning(false);
    window.addEventListener("intraday-replay-finished", finishReplay);
    return () => window.removeEventListener("intraday-replay-finished", finishReplay);
  }, []);

  useEffect(() => {
    const candidate = (event: Event) => handleReplayEntryCandidate((event as CustomEvent<ReplayEntryCandidate>).detail);
    window.addEventListener("intraday-replay-entry-candidate", candidate);
    return () => window.removeEventListener("intraday-replay-entry-candidate", candidate);
  }, [dayTrade, dayTradeTargetRatio]);

  async function resetPaperAccount() {
    if (!authUser) {
      setPaperMessage("Entre na conta para usar o paper trading.");
      return;
    }
    setPaperLoading(true);
    setPaperMessage("");
    try {
      const response = await fetch("/api/paper/account/reset", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ initial_capital: Number(paperCapital.replace(",", ".")), daily_loss_pct: Number(paperDailyLossPct), max_order_value_pct: Number(paperMaxOrderPct) }) });
      const body = await response.text();
      const data: PaperResponse = body.trim() ? JSON.parse(body) as PaperResponse : {};
      if (!response.ok || !data.account) throw new Error(readableDetail(data.detail) || `Falha ao iniciar conta simulada (HTTP ${response.status}).`);
      setPaperAccount(data.account);
      setPaperValuation(data.valuation ?? null);
      setLastPaperOrder(null);
      setPaperMessage("Conta simulada reiniciada. Nenhuma ordem real foi enviada.");
    } catch (requestError) {
      setPaperMessage(requestError instanceof Error ? requestError.message : "Não foi possível iniciar o paper trading.");
    } finally {
      setPaperLoading(false);
    }
  }

  async function closeTrackedPaperPosition(position: PaperPositionTrackerItem) {
    if (!authUser || position.current_price === null) {
      setPaperMessage("A cotação atual da posição está indisponível para encerramento.");
      return;
    }
    if (!(await requestConfirmation(`Encerrar a posição simulada de ${position.ticker} (${position.quantity} unidade(s)) a ${formatMoney(position.current_price)}?\n\nIsso altera somente o paper trading e não envia ordem à corretora.`, "Encerrar posição simulada", "Encerrar"))) return;
    setPaperLoading(true);
    setPaperMessage("");
    try {
      const response = await fetch("/api/paper/positions/close", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker: position.ticker, quantity: position.quantity, price: position.current_price }),
      });
      const body = await response.text();
      const data: PaperResponse = body.trim() ? JSON.parse(body) as PaperResponse : {};
      if (!response.ok || !data.account) throw new Error(readableDetail(data.detail) || `Falha ao encerrar a posição (HTTP ${response.status}).`);
      setPaperAccount(data.account);
      setPaperValuation(data.valuation ?? null);
      setPaperMessage(`Posição simulada de ${position.ticker} encerrada. Nenhuma ordem real foi enviada.`);
    } catch (requestError) {
      setPaperMessage(requestError instanceof Error ? requestError.message : "Não foi possível encerrar a posição simulada.");
    } finally {
      setPaperLoading(false);
    }
  }

  function paperPositionsWithSide(positions: PaperValuationPayload["positions"]): PaperPositionTrackerItem[] {
    return positions.map((position) => ({
      ...position,
      side: position.side ?? ([...(paperAccount?.trades ?? [])].reverse().find((trade) => trade.ticker === position.ticker && trade.side === "buy")?.side as "buy" | undefined) ?? "buy",
    }));
  }

  async function executePaperOrder(side: "buy" | "sell", overrides?: { quantity?: string; price?: number; entryReason?: string; marketContext?: PaperMarketContext; confirm?: boolean; clientOrderId?: string; riskWarningAcknowledged?: boolean }) {
    if (!authUser || !dayTrade) {
      setPaperMessage("Faça login e carregue um cenário intraday antes de simular a ordem.");
      return;
    }
    if ((!paperChecklistAccepted && !paperRiskOverride) || !dayTradeDataReady) {
      setPaperMessage("Conclua o checklist operacional, confirme dados intraday recentes e prepare entrada, stop e alvo antes de simular.");
      return;
    }
    const replaySessionAllowed = Boolean(replayEntryCandidate && paperSession && !["blocked", "data_blocked"].includes(paperSession.status));
    if (!paperSession?.can_paper_trade && !replaySessionAllowed) {
      setPaperMessage("Confirme os dados intraday e a sessão antes de simular a ordem.");
      return;
    }
    const entryReason = (overrides?.entryReason ?? paperEntryReason).trim();
    if (!entryReason) {
      setPaperMessage("Registre o motivo da entrada antes de confirmar a simulação.");
      return;
    }
    const quantity = Number((overrides?.quantity ?? paperQuantity).replace(",", "."));
    const price = overrides?.price ?? dayTrade.snapshot.last_price;
    const riskOverrideRequested = paperRiskOverride || Boolean(overrides?.riskWarningAcknowledged);
    const replayMarketContext: PaperMarketContext | undefined = replayEntryCandidate ? { data_state: "ready", quality: "usable", executable_quote: true, candle_count: dayTrade.snapshot.candles.length, timestamp_precision: "intraday", freshness: "delayed", last_timestamp: replayEntryCandidate.timestamp, source: "replay histórico local", session_status: "replay" } : undefined;
    const orderMarketContext = confirmPaperSessionContext(overrides?.marketContext ?? replayMarketContext ?? { data_state: "ready", quality: dayTrade.data_trust.quality, executable_quote: dayTrade.data_trust.executable_quote, candle_count: dayTrade.data_trust.candle_count, timestamp_precision: "intraday", freshness: dayTrade.data_trust.freshness, last_timestamp: dayTrade.data_trust.last_timestamp, session_status: dayTrade.data_trust.session_status }, Boolean(paperSession?.can_paper_trade || replaySessionAllowed));
    if (!canOpenPaperOrder(orderMarketContext)) {
      setPaperMessage(`Simulação indisponível: ${paperOrderAvailabilityReason(orderMarketContext) ?? "revise os dados do mercado"}.`);
      return;
    }
    const planSummary = dayTradeMatchingPlan
      ? `\nPlano: entrada R$ ${dayTradeMatchingPlan.entry_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}, stop R$ ${dayTradeMatchingPlan.stop_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}, alvo R$ ${dayTradeMatchingPlan.target_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}, perda máxima R$ ${dayTradeMatchingPlan.max_loss.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}.`
      : "\nNenhum stop/alvo está vinculado a esta ordem.";
    if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price <= 0) {
      setPaperMessage("Revise quantidade e preço antes de confirmar.");
      return;
    }
    if (!riskOverrideRequested && paperValuation?.max_trades_per_day !== undefined && (paperValuation.trades_today ?? 0) >= paperValuation.max_trades_per_day) {
      setPaperMessage(`Limite de operações diárias atingido (${paperValuation.max_trades_per_day}). Revise suas metas antes de continuar.`);
      return;
    }
    {
      const guard = buildPaperExecutionGuard({ side, quantity, price, cash: paperAccount?.cash, maxOrderValue: paperValuation?.max_order_value, dailyLossRemaining: paperValuation?.daily_loss_remaining, plannedMaxLoss: dayTradeMatchingPlan?.max_loss, plannedSide: dayTradeMatchingPlan?.side, plannedQuantity: dayTradeMatchingPlan?.quantity, plannedEntryPrice: dayTradeMatchingPlan?.entry_price, plannedStopPrice: dayTradeMatchingPlan?.stop_price, plannedTargetPrice: dayTradeMatchingPlan?.target_price, tickSize: dayTrade.instrument?.tick_size, positionQuantity: paperAccount?.positions[dayTrade.ticker]?.quantity ?? 0 });
      if (!guard.ready && !overrides?.riskWarningAcknowledged) {
        const reasons = guard.reasons.join(", ");
        if (await requestConfirmation(`Esta simulação está fora da regra: ${reasons}.\n\nA operação será registrada somente no paper trading e não será enviada a nenhuma corretora.`, "Aviso educativo de risco", "Continuar no paper")) {
          await executePaperOrder(side, { ...overrides, riskWarningAcknowledged: true });
        }
        return;
      }
    }
    if (paperRiskOverride && !overrides?.riskWarningAcknowledged && !(await requestConfirmation("Você marcou uma exceção educativa de risco. A operação ficará registrada fora do limite e não será enviada a nenhuma corretora.", "Exceção educativa de risco", "Continuar"))) return;
    if (overrides?.confirm !== false && !(await requestConfirmation(`${side === "buy" ? "Compra" : "Venda"} simulada de ${quantity} unidade(s) de ${dayTrade.ticker} a R$ ${price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}.${planSummary}\n\nA operação será registrada somente no paper trading.`, "Revisar simulação", "Confirmar simulação"))) return;
    setPaperLoading(true);
    setPaperMessage("");
    try {
      const response = await fetch("/api/paper/orders", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ ticker: dayTrade.ticker, side, quantity, price, fee_pct: Number(dayTradeCostPct), plan: dayTradeMatchingPlan, plan_id: `${dayTrade.ticker}-${dayTradeMatchingPlan?.entry_price}-${dayTradeMatchingPlan?.stop_price}`, entry_reason: riskOverrideRequested ? `[EXCEÇÃO EDUCATIVA DE RISCO] ${entryReason}` : entryReason, discipline_acknowledged: true, simulation_override: riskOverrideRequested, require_approval: true, client_order_id: overrides?.clientOrderId ?? createClientOrderId("intraday"), market_context: orderMarketContext }) });
      const body = await response.text();
      const data: PaperResponse = body.trim() ? JSON.parse(body) as PaperResponse : {};
      if (data.approval_required) { setPaperMessage(data.message || "Entrada pendente: aprove pelo e-mail ou WhatsApp."); return; }
      if (!response.ok || !data.account) throw new Error(readableDetail(data.detail) || `Falha na ordem simulada (HTTP ${response.status}).`);
      setPaperAccount(data.account);
      setPaperValuation(data.valuation ?? null);
      const latestTrade = data.trade ?? data.account.trades[data.account.trades.length - 1] ?? null;
      setLastPaperOrder(data.order ? { ...data.order, confirmed_price: latestTrade?.price ?? null, confirmed_timestamp: latestTrade?.market_context?.last_timestamp ?? null, source: latestTrade?.market_context?.source ?? null, execution_estimate: data.execution_estimate ?? latestTrade?.execution_estimate ?? null } : latestTrade ? executionOrderFromTrade(latestTrade) : null);
      if (latestTrade && dayTradeMatchingPlan) {
        void fetch("/api/paper/monitors", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ ticker: latestTrade.ticker, position: { side: latestTrade.side, entry_price: dayTradeMatchingPlan.entry_price, stop_price: dayTradeMatchingPlan.stop_price, target_price: dayTradeMatchingPlan.target_price, max_loss: dayTradeMatchingPlan.max_loss, quantity: latestTrade.quantity, status: "open" }, preferences: { email: true, whatsapp: true } }) }).catch(() => undefined);
      }
      setPaperEntryReason("");
      if (overrides?.confirm === false) {
        setCockpitOrderReason("");
        setCockpitOrderMessage(`${side === "buy" ? "Compra" : "Venda"} simulada registrada para ${dayTrade.ticker}.`);
        quickOrderDialog.current?.close();
        intradayQuickOrderDialog.current?.close();
        setQuickOrder(null);
      }
      const sessionResponse = await fetch("/api/paper/session", { credentials: "include" });
      if (sessionResponse.ok) setPaperSession((await sessionResponse.json() as { session: DayTradeSessionState }).session);
      setPaperMessage(`${side === "buy" ? "Compra" : "Venda"} simulada registrada para ${dayTrade.ticker}.`);
    } catch (requestError) {
      setPaperMessage(requestError instanceof Error ? requestError.message : "Não foi possível registrar a ordem simulada.");
    } finally {
      setPaperLoading(false);
    }
  }

  function prepareIntradayPaperTrade(plan: PreparedTradePlan) {
    const preparation = buildPaperTradePreparation(plan.ticker, plan.quantity);
    setPreparedTradePlan(plan);
    setPaperQuantity(preparation.quantity);
    setPaperEntryReason(plan.entry_reason?.trim() ?? "");
    setPaperMessage(preparation.message);
    window.requestAnimationFrame(() => paperPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function openQuickOrder(target: QuickOrderTarget) {
    setCockpitOrderMessage("");
    setCockpitOrderSide(target.side);
    const matchingPlan = preparedTradePlan?.ticker.toUpperCase() === target.ticker.toUpperCase() ? preparedTradePlan : null;
    setCockpitOrderReason(matchingPlan?.entry_reason?.trim() ?? "");
    setQuickOrder({ ...target, clientOrderId: target.clientOrderId ?? createClientOrderId(target.source === "intraday" ? "intraday" : "cockpit") });
  }

  async function executeCockpitPaperOrder(target?: QuickOrderTarget) {
    if (!authUser) { setCockpitOrderMessage("Entre na conta para usar o paper trading."); return; }
    if (target?.source === "intraday") {
      await executePaperOrder(cockpitOrderSide, { quantity: cockpitOrderQuantity, price: target.price ?? undefined, entryReason: cockpitOrderReason, marketContext: target.marketContext, clientOrderId: target.clientOrderId, confirm: false });
      return;
    }
    const ticker = target?.ticker ?? cockpitSelectedTicker;
    const price = target ? target.price : cockpitMarket?.last_price;
    if (!ticker || !price || !Number.isFinite(price) || price <= 0) { setCockpitOrderMessage("Selecione um ativo com preço disponível."); return; }
    const targetFreshness = target?.marketContext?.freshness;
    if (target && (!targetFreshness || !["fresh", "delayed"].includes(targetFreshness))) { setCockpitOrderMessage("A leitura intraday está obsoleta ou sem horário; atualize o gráfico antes de simular."); return; }
    if (target && !canOpenPaperOrder(target.marketContext)) { setCockpitOrderMessage(`Simulação indisponível: ${paperOrderAvailabilityReason(target.marketContext) ?? "revise os dados do mercado"}.`); return; }
    const matchingPlan = preparedTradePlan?.ticker.toUpperCase() === ticker.toUpperCase() ? preparedTradePlan : null;
    const entryReason = cockpitOrderReason.trim() || matchingPlan?.entry_reason?.trim() || "";
    const quantity = Number(cockpitOrderQuantity.replace(",", "."));
    if (!Number.isFinite(quantity) || quantity <= 0) { setCockpitOrderMessage("Informe uma quantidade maior que zero."); return; }
    if (!matchingPlan) { setCockpitOrderMessage("Prepare entrada, stop e alvo para este ativo antes de simular."); return; }
    if (!entryReason) { setCockpitOrderMessage("Registre o motivo da entrada antes de confirmar a simulação."); return; }
    if (!cockpitPaperReady) { setCockpitOrderMessage("Conclua o checklist operacional, confirme os dados intraday, prepare entrada, stop e alvo e respeite os limites antes de simular."); return; }
    if (paperValuation?.max_trades_per_day !== undefined && (paperValuation.trades_today ?? 0) >= paperValuation.max_trades_per_day) { setCockpitOrderMessage(`Limite de operações diárias atingido (${paperValuation.max_trades_per_day}). Revise suas metas antes de continuar.`); return; }
    {
      const matchingMarket = cockpitMarket?.ticker.toUpperCase() === ticker.toUpperCase() ? cockpitMarket : null;
      const guard = buildPaperExecutionGuard({ side: cockpitOrderSide, quantity, price, cash: paperAccount?.cash, maxOrderValue: paperValuation?.max_order_value, dailyLossRemaining: paperValuation?.daily_loss_remaining, plannedMaxLoss: matchingPlan?.max_loss, plannedSide: matchingPlan?.side, plannedQuantity: matchingPlan?.quantity, plannedEntryPrice: matchingPlan?.entry_price, plannedStopPrice: matchingPlan?.stop_price, plannedTargetPrice: matchingPlan?.target_price, tickSize: matchingMarket?.instrument?.tick_size, positionQuantity: paperAccount?.positions[ticker]?.quantity ?? 0 });
      if (!guard.ready) { setCockpitOrderMessage(`Operação não confirmada: revise ${guard.reasons.join(", ")}. Recalcule o risco antes de confirmar.`); return; }
    }
    if (!target && !(await requestConfirmation(`Confirmar ${cockpitOrderSide === "buy" ? "compra" : "venda"} simulada de ${quantity} unidade(s) de ${ticker}?`, "Revisar simulação", "Confirmar simulação"))) return;
    setPaperLoading(true); setCockpitOrderMessage("");
    try {
      const marketContext = target?.marketContext ?? (cockpitMarket ? buildPaperMarketContext(cockpitMarket) : null);
      const response = await fetch("/api/paper/orders", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ ticker, side: cockpitOrderSide, quantity, price, fee_pct: Number(dayTradeCostPct), client_order_id: target?.clientOrderId ?? createClientOrderId("cockpit"), plan: matchingPlan, plan_id: `${ticker}-${matchingPlan.entry_price}-${matchingPlan.stop_price}`, entry_reason: entryReason, discipline_acknowledged: true, require_approval: true, market_context: marketContext }) });
      const body = await response.text();
      const data: PaperResponse = body.trim() ? JSON.parse(body) as PaperResponse : {};
      if (data.approval_required) { setCockpitOrderMessage(data.message || "Entrada pendente: aprove pelo e-mail ou WhatsApp."); return; }
      if (!response.ok || !data.account) throw new Error(readableDetail(data.detail) || `Falha na ordem simulada (HTTP ${response.status}).`);
      setPaperAccount(data.account); setPaperValuation(data.valuation ?? null); setLastPaperOrder(data.order ? { ...data.order, confirmed_price: data.trade?.price ?? null, confirmed_timestamp: data.trade?.market_context?.last_timestamp ?? null, source: data.trade?.market_context?.source ?? null, execution_estimate: data.execution_estimate ?? data.trade?.execution_estimate ?? null } : null); setCockpitOrderMessage("Operação simulada registrada. Nenhuma ordem real foi enviada.");
      setCockpitOrderReason("");
    } catch (requestError) { setCockpitOrderMessage(requestError instanceof Error ? requestError.message : "Não foi possível registrar a operação simulada."); }
    finally { setPaperLoading(false); }
  }

  function paperHistoryTrades() {
    return (paperAccount?.trades ?? []).filter((trade) => (!paperHistoryFrom || trade.created_at.slice(0, 10) >= paperHistoryFrom) && (!paperHistoryTo || trade.created_at.slice(0, 10) <= paperHistoryTo));
  }

  function exportPaperHistory() {
    const rows = paperHistoryTrades();
    const csv = ["id;data;ativo;lado;quantidade;preço;taxa;p/l realizado;client_order_id;order_id;order_status;order_events", ...rows.map((trade) => [trade.id, trade.created_at, trade.ticker, trade.side === "buy" ? "compra" : "venda", trade.quantity, trade.price, trade.fee, trade.realized_pnl, trade.client_order_id, trade.order_id, trade.order_status, JSON.stringify(trade.order_events ?? [])].map((value) => `"${String(value ?? "").split('"').join('""')}"`).join(";"))].join("\n");
    const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "paper-trading-operacoes.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function diaryFilteredTrades() {
    return (paperAccount?.trades ?? []).filter((trade) => (!diaryFrom || trade.created_at.slice(0, 10) >= diaryFrom) && (!diaryTo || trade.created_at.slice(0, 10) <= diaryTo) && (!diaryTicker || trade.ticker === diaryTicker) && (!diaryStrategy || (trade.strategy || "manual") === diaryStrategy));
  }

  function downloadDiaryFile(content: string, filename: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function exportDiaryReport(format: "csv" | "json") {
    if (!diary) return;
    const trades = diary.filtered_trades ?? diaryFilteredTrades();
    const currentExposure = paperAccount ? Object.values(paperAccount.positions) : diary.exposure;
    const notesByTrade = new Map(tradeNotes.map((note) => [note.trade_id, note]));
    if (format === "json") {
      downloadDiaryFile(JSON.stringify({ exported_at: new Date().toISOString(), filters: diary.filters, goals: diary.goals, summary: diary.summary, plan_adherence: diary.plan_adherence ?? null, exposure: currentExposure, trades: trades.map((trade) => ({ ...trade, note: notesByTrade.get(trade.id) ?? null })) }, null, 2), "diario-trader.json", "application/json;charset=utf-8");
      return;
    }
    const escape = (value: unknown) => `"${String(value ?? "").split('"').join('""')}"`;
    const header = ["id", "data", "ativo", "lado", "quantidade", "preço", "taxa", "p/l realizado", "estratégia", "qualidade dos dados", "frescor dos dados", "precisão temporal", "candles usados", "último dado de mercado", "fonte de mercado", "sessão", "fluxo observado", "entrada planejada", "stop planejado", "alvo planejado", "perda máxima planejada", "aderência", "desvio entrada %", "desvio saída %", "client_order_id", "order_id", "order_status", "order_events", "motivo entrada", "motivo saída", "setup", "disciplina", "estado emocional", "observações", "tags"];
      const rows = trades.map((trade) => { const note = notesByTrade.get(trade.id); const review = trade.plan ? reviewPlanAdherence(trade) : null; const context = trade.market_context; return [trade.id, trade.created_at, trade.ticker, trade.side === "buy" ? "compra" : "venda", trade.quantity, trade.price, trade.fee, trade.realized_pnl, trade.strategy || "manual", context?.quality, context?.freshness, context?.timestamp_precision, context?.candle_count, context?.last_timestamp, context?.source, context?.session_status, context?.flow_classification, trade.plan?.entry_price, trade.plan?.stop_price, trade.plan?.target_price, trade.plan?.max_loss, review?.label, review?.entryDeviationPct, review?.exitDeviationPct, trade.client_order_id, trade.order_id, trade.order_status, JSON.stringify(trade.order_events ?? []), note?.entry_reason, note?.exit_reason, note?.setup, note?.discipline, note?.emotion, note?.observation, note?.tags.join(", ")].map(escape).join(";"); });
    downloadDiaryFile(`\ufeff${[header.join(";"), ...rows].join("\n")}`, "diario-trader.csv", "text/csv;charset=utf-8");
  }

  async function importPaperHistory(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPaperMessage("");
    try {
      const lines = (await file.text()).split(/\r?\n/).filter((line) => line.trim());
      const orders = lines.slice(1).map((line) => {
        const columns = line.split(";").map((value) => value.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
        const [, , ticker, side, quantity, price, fee] = columns;
        return { ticker, side: side === "compra" ? "buy" : "sell", quantity: Number(quantity), price: Number(price), fee_pct: Number(fee) > 0 && Number(price) > 0 && Number(quantity) > 0 ? Number(fee) / (Number(quantity) * Number(price)) * 100 : 0 };
      }).filter((order) => order.ticker && Number.isFinite(order.quantity) && Number.isFinite(order.price));
      if (orders.length === 0) throw new Error("o CSV não contém operações válidas");
      const response = await fetch("/api/paper/import", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ orders }) });
      const body = await response.text();
      const data: PaperResponse & { imported?: number } = body.trim() ? JSON.parse(body) as PaperResponse & { imported?: number } : {};
      if (!response.ok || !data.account) throw new Error(readableDetail(data.detail) || `Falha ao importar operações (HTTP ${response.status}).`);
      setPaperAccount(data.account);
      setPaperValuation(data.valuation ?? null);
      setLastPaperOrder(data.order ?? executionOrderFromTrade(data.account.trades[data.account.trades.length - 1] ?? {}) ?? null);
      setPaperMessage(`${data.imported ?? orders.length} operação(ões) importada(s) com sucesso.`);
    } catch (requestError) {
      setPaperMessage(requestError instanceof Error ? requestError.message : "Não foi possível importar o CSV.");
    }
  }

  useEffect(() => {
    if (!authUser || activePage !== "intraday") return;
    let cancelled = false;
    fetch("/api/operational-health/daily", { credentials: "include" })
      .then(async (response) => {
        const payload = await response.json() as DailyHealth;
        if (!response.ok) throw new Error("saúde operacional indisponível");
        return payload;
      })
      .then((payload) => { if (!cancelled) setDailyHealth(payload); })
      .catch(() => { if (!cancelled) setDailyHealth(null); });
    return () => { cancelled = true; };
  }, [activePage, authUser]);

  useEffect(() => {
    if (!dayTradeAutoRefresh || !dayTrade) return;
    if (["closed", "fechada", "pos_fechamento"].includes((dayTrade.data_trust.session_status ?? "").toLowerCase())) {
      setDayTradeAutoRefresh(false);
      setDayTradeNextRefresh(null);
      return;
    }
    const refreshMs = Number(dayTradeRefreshSeconds) * 1000;
    const deadline = Date.now() + refreshMs;
    setDayTradeNextRefresh(Math.ceil(refreshMs / 1000));
    const countdown = window.setInterval(() => setDayTradeNextRefresh(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 1000);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !dayTradeLoading) void runDayTrade({ preventDefault: () => undefined } as FormEvent);
    }, refreshMs);
    return () => { window.clearInterval(timer); window.clearInterval(countdown); };
  }, [dayTradeAutoRefresh, dayTrade, dayTradeRefreshSeconds, dayTradeLoading]);

  const currentAssetQuery = (tickers.match(/(?:^|[,;\s])([^,;\s]*)$/)?.[1] ?? "").toLowerCase();
  const marketTabs = useMemo(() => listCatalogMarkets(assetOptions), [assetOptions]);
  const filteredAssetOptions = useMemo(() => filterCatalogAssets(assetOptions, selectedMarkets), [assetOptions, selectedMarkets]);
  const suggestions = filteredAssetOptions
    .filter((asset) => assetMatchesQuery(asset, currentAssetQuery))
    .slice(0, 6);
  const suggestionGroups = useMemo(() => groupAssetSuggestions(suggestions), [suggestions]);

  const dayTradeCatalog = useMemo(() => Array.from(new Map([...DAYTRADE_FALLBACK_ASSETS, ...filteredAssetOptions].map((asset) => [asset.ticker, asset])).values()).filter((asset) => selectedMarkets.length === 0 || selectedMarkets.includes(asset.market as MarketFilter)), [filteredAssetOptions, selectedMarkets]);
  const dayTradeQuery = dayTradeTicker.trim().toLowerCase().replace(/\.sa$/, "");
  const dayTradeSuggestions = useMemo(() => dayTradeCatalog
    .filter((asset) => assetMatchesQuery(asset, dayTradeQuery.replace(/\.sa$/, "")))
    .slice(0, 6)
    .map((asset) => ({ ...asset, name: asset.market ? `${asset.name} · ${asset.market}` : asset.name })), [dayTradeCatalog, dayTradeQuery]);

  const cockpitSuggestions = useMemo(() => filteredAssetOptions
    .filter((asset) => assetMatchesQuery(asset, cockpitQuery))
    .filter((asset) => !cockpitWatchlist.some((item) => item.ticker === asset.ticker.toUpperCase()))
    .slice(0, 8), [filteredAssetOptions, cockpitQuery, cockpitWatchlist]);
  const cockpitSuggestionGroups = useMemo(() => groupAssetSuggestions(cockpitSuggestions), [cockpitSuggestions]);

  function selectCockpitAsset(ticker: string) {
    setCockpitStudyContext((current) => selectCockpitTickerContext(current, ticker));
  }

  function addCockpitAsset(asset: AssetOption) {
    const ticker = asset.ticker.trim().toUpperCase();
    if (!ticker || cockpitWatchlist.some((item) => item.ticker === ticker) || cockpitWatchlist.length >= 30) return;
    const item = { ticker, name: asset.name.trim() || ticker };
    setCockpitWatchlist((current) => [...current, item]);
    selectCockpitAsset(ticker);
    setCockpitQuery("");
  }

  function removeCockpitAsset(ticker: string) {
    setCockpitWatchlist((current) => current.filter((item) => item.ticker !== ticker));
    if (cockpitSelectedTicker === ticker) {
      const next = cockpitWatchlist.find((item) => item.ticker !== ticker);
      selectCockpitAsset(next?.ticker ?? "");
    }
  }

  function moveCockpitAsset(ticker: string, direction: -1 | 1) {
    setCockpitWatchlist((current) => {
      const index = current.findIndex((item) => item.ticker === ticker);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function dropCockpitAsset(targetTicker: string) {
    if (!draggedWatchlistTicker) return;
    setCockpitWatchlist((current) => reorderWatchlist(current, draggedWatchlistTicker, targetTicker));
    setDraggedWatchlistTicker(null);
  }

  function createCockpitWorkspace(event: FormEvent) {
    event.preventDefault();
    const name = workspaceName.trim();
    if (!name) return;
    const id = crypto.randomUUID();
    setWorkspaces((current) => [...current, { id, name }]);
    setWorkspaceName("");
    switchCockpitWorkspace(id);
  }

  function switchCockpitWorkspace(id: string) {
    setCockpitMarket(null);
    setCockpitError("");
    setCockpitQuery("");
    setWorkspaceId(id);
  }

  function changeCockpitDisplayMode(mode: CockpitDisplayMode) {
    setCockpitDisplayMode(mode);
    setCockpitLayout((current) => applyCockpitDisplayMode(current, mode));
  }

  function addPinnedMarketCard(type: "market" | "chart", requestedTicker?: string) {
    const ticker = (requestedTicker ?? cockpitSelectedTicker).trim().toUpperCase();
    if (!ticker) return;
    const id = `${type}-${ticker}`;
    setCockpitLayout((current) => {
      const position = findFirstFreePanelPosition(current, 8, 7, id);
      if (current.some((panel) => panel.id === id)) {
        return current.map((panel) => panel.id === id ? { ...panel, ...position, visible: true, minimized: false } : panel);
      }
      return normalizeCockpitLayout([
        ...current,
        { id, type, ticker, ...position, width: 8, height: 7, visible: true, minimized: false },
      ]);
    });
  }

  function updateCockpitPanel(id: string, updater: (panel: PanelLayout) => PanelLayout, resolveMove = true) {
    setCockpitLayout((current) => {
      const previous = current.find((panel) => panel.id === id);
      const drafted = current.map((panel) => panel.id === id ? updater(panel) : panel);
      const draftedPanel = drafted.find((panel) => panel.id === id);
      const resizing = Boolean(previous && draftedPanel && (previous.width !== draftedPanel.width || previous.height !== draftedPanel.height));
      // During resize, keep the edited panel first so normalization moves a
      // blocking neighbour instead of silently rejecting the user's resize.
      const normalizationOrder = resizing && draftedPanel
        ? [draftedPanel, ...drafted.filter((panel) => panel.id !== id)]
        : drafted;
      const normalized = normalizeCockpitLayout(normalizationOrder);
      const updated = normalized.find((panel) => panel.id === id);
      const isMove = previous && updated
        && (previous.x !== updated.x || previous.y !== updated.y)
        && previous.width === updated.width
        && previous.height === updated.height;
      if (resolveMove && isMove) return movePanelToFreeSpace(normalized, id, updated.x, updated.y);
      if (updated && layoutHasOverlap(normalized, id)) return current;
      return normalized;
    });
  }

  function toggleCockpitPanelVisibility(id: string) {
    updateCockpitPanel(id, (panel) => ({ ...panel, visible: !panel.visible }));
  }

  function toggleCockpitPanelMinimized(id: string) {
    updateCockpitPanel(id, (panel) => ({ ...panel, minimized: !panel.minimized }));
  }

  function restoreCockpitPanel(id: string) {
    setCockpitLayout((current) => restorePanel(current, id));
  }

  function addCockpitAuxiliaryPanel(type: AuxiliaryPanelType) {
    setCockpitLayout((current) => {
      const closed = current.find((panel) => panel.type === type && !panel.visible);
      if (closed) return restorePanel(current, closed.id);
      const id = nextCockpitPanelId(type, current);
      const position = findFirstFreePanelPosition(current, 4, 4, id);
      return normalizeCockpitLayout([
        ...current,
        { id, type, ...position, width: 4, height: 4, visible: true, minimized: false },
      ]);
    });
  }

  function chooseAsset(ticker: string) {
    const existing = tickers.split(/[,;\s]+/).filter(Boolean);
    existing[existing.length - 1] = ticker;
    setTickers(`${existing.join(", ")}, `);
    setShowSuggestions(false);
  }

  function useKnownUniverse() {
    setTickers(filteredAssetOptions.map((asset) => asset.ticker).join(", "));
    setShowSuggestions(false);
  }

  function changeMarketFilter(market: MarketFilter, combine: boolean) {
    const nextMarkets = market === "Todos" ? [] : combine
      ? selectedMarkets.includes(market) ? selectedMarkets.filter((item) => item !== market) : [...selectedMarkets, market]
      : [market];
    setSelectedMarkets(nextMarkets);
    window.dispatchEvent(new CustomEvent("acoes:market-filter", { detail: nextMarkets }));
    setHistoricalRanking(null);
    setUniverseError("");
    setMlExperiment(null);
    setCurrentRecommendation(null);
    setCurrentRecommendationError("");
    const available = nextMarkets.length === 0 ? assetOptions : assetOptions.filter((asset) => nextMarkets.includes(asset.market as MarketFilter));
    const knownTickers = new Set(assetOptions.map((asset) => asset.ticker.toUpperCase()));
    const tickerParts = tickers.trim().split(/[,;\s]+/).filter(Boolean);
    const currentTicker = tickerParts.length > 0 ? tickerParts[tickerParts.length - 1].toUpperCase() : "";
    if (available.length > 0 && (!currentTicker || knownTickers.has(currentTicker))) setTickers(`${available[0].ticker}, `);
    if (available.length > 0 && (!dayTradeTicker.trim() || knownTickers.has(dayTradeTicker.trim().toUpperCase()))) setDayTradeTicker(available[0].ticker);
    if (available.length > 0 && (!cockpitSelectedTicker || knownTickers.has(cockpitSelectedTicker.toUpperCase()))) selectCockpitAsset(available[0].ticker);
  }

  function portfolioSuggestions(query: string) {
    const normalized = query.trim().toLowerCase();
    return filteredAssetOptions
      .filter((asset) => !normalized || asset.ticker.toLowerCase().includes(normalized) || asset.name.toLowerCase().includes(normalized))
      .slice(0, 6);
  }

  function choosePortfolioAsset(index: number, ticker: string) {
    setPositions((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ticker } : item));
    setPortfolioSuggestionIndex(null);
  }

  function removePosition(index: number) {
    setPositions((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function chooseMovementAsset(index: number, ticker: string) {
    setMovements((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ticker } : item));
    setMovementSuggestionIndex(null);
  }

  function parsePositive(value: string) {
    const parsed = Number(value.replace(",", "."));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  async function loadUniverse() {
    setUniverseLoading(true);
    setUniverseError("");
    try {
      const requestedMarkets = selectedMarkets.length > 0 ? selectedMarkets : marketTabs.filter((market) => market !== "Todos");
      const response = await fetch(`/api/universe?limit=2000&markets=${encodeURIComponent(requestedMarkets.join(","))}`);
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as { assets?: UniverseAsset[]; detail?: unknown } : {};
      if (!response.ok || !data.assets) throw new Error(readableDetail(data.detail) || `Falha ao carregar o universo (HTTP ${response.status}).`);
      const catalogAssets: UniverseAsset[] = filteredAssetOptions.map((asset) => ({ ticker: asset.ticker, name: asset.name, subtype: asset.asset_type ?? asset.market ?? "catálogo", market: asset.market as MarketFilter | undefined, sector: null, close: null, change_pct: null, volume: null, market_cap: null }));
      const catalogByTicker = new Map(filteredAssetOptions.map((asset) => [normalizeAssetTicker(asset.ticker), asset]));
      const b3Assets = data.assets.flatMap((asset) => {
        const catalogAsset = catalogByTicker.get(normalizeAssetTicker(asset.ticker))
          ?? catalogByTicker.get(normalizeAssetTicker(`${asset.ticker}.SA`));
        if (!catalogAsset) return [];
        return [{ ...asset, ticker: catalogAsset.ticker, name: catalogAsset.name, subtype: catalogAsset.asset_type ?? asset.subtype, market: catalogAsset.market ?? asset.market ?? ("Ações" as MarketFilter) }];
      });
      const merged = new Map<string, UniverseAsset>();
      for (const asset of [...catalogAssets, ...b3Assets]) merged.set(asset.ticker.toUpperCase(), asset);
      setUniverseAssets([...merged.values()]);
    } catch (requestError) {
      setUniverseError(requestError instanceof TypeError ? "Não foi possível conectar à API para atualizar o universo." : requestError instanceof Error ? requestError.message : "Falha ao carregar o universo.");
    } finally {
      setUniverseLoading(false);
    }
  }

  function studyRankingAsset(ticker: string) {
    sendAssetTo(ticker, "analysis");
  }

  function sendAssetTo(ticker: string, destination: "analysis" | "intraday" | "cockpit") {
    setAssetContextMenu(null);
    if (destination === "analysis") {
      setTickers(ticker);
      setMode("analysis");
      setActivePage("analysis");
      setPayload(null);
      setError("");
    } else if (destination === "intraday") {
      setDayTradeTicker(ticker);
      setDayTradeError("");
      setActivePage("intraday");
    } else {
      const normalizedTicker = normalizeAssetTicker(ticker);
      // Cards de mercado com ticker são instâncias independentes. O card
      // central continua sendo a seleção atual; este comando adiciona apenas
      // um novo painel, sem substituir o mercado principal.
      addPinnedMarketCard("market", normalizedTicker);
      setActivePage("cockpit");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addAssetToCockpitWatchlist(ticker: string) {
    const normalizedTicker = normalizeAssetTicker(ticker);
    if (!normalizedTicker) return;
    const knownAsset = assetOptions.find((asset) => normalizeAssetTicker(asset.ticker) === normalizedTicker)
      ?? universeAssets.find((asset) => normalizeAssetTicker(asset.ticker) === normalizedTicker);
    setCockpitWatchlist((current) => addWatchlistAsset(current, { ticker: normalizedTicker, name: knownAsset?.name ?? normalizedTicker }));
    selectCockpitAsset(normalizedTicker);
    setAssetContextMenu(null);
    setActivePage("cockpit");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openAssetContextMenu(event: ReactMouseEvent, ticker: string) {
    event.preventDefault();
    event.stopPropagation();
    const normalizedTicker = normalizeAssetTicker(ticker);
    if (!normalizedTicker) return;
    const position = clampAssetContextMenuPosition({ x: event.clientX, y: event.clientY }, { width: window.innerWidth, height: window.innerHeight });
    setAssetContextMenu({ ticker: normalizedTicker, ...position });
  }

  function handleAssetContextMenuCapture(event: ReactMouseEvent<HTMLElement>) {
    const target = event.target instanceof HTMLElement ? event.target.closest(".asset-context-target, .ml-row") : null;
    if (!target) return;
    const label = target.querySelector("strong")?.textContent ?? target.textContent;
    const ticker = label?.trim().split(/\s+/).pop();
    if (ticker) openAssetContextMenu(event, ticker);
  }

  async function loadHistoricalRanking() {
    setHistoricalRankingLoading(true);
    setUniverseError("");
    try {
      const requestedMarkets = selectedMarkets.length > 0 ? selectedMarkets.join(",") : marketTabs.filter((market) => market !== "Todos").join(",") || "Ações";
      const rankingPeriod = period === "1d" || period === "5d" ? "1y" : period;
      const response = await fetch(`/api/database/ranking?limit=${historicalLimit}&markets=${encodeURIComponent(requestedMarkets)}&period=${encodeURIComponent(rankingPeriod)}`);
      const body = await response.text();
      const data: Partial<HistoricalRankingPayload> & { detail?: unknown } = body.trim() ? JSON.parse(body) as HistoricalRankingPayload & { detail?: unknown } : {};
      if (!response.ok || !data.dataset || !data.ranking) throw new Error(readableDetail(data.detail) || `Falha ao calcular ranking histórico (HTTP ${response.status}).`);
      setHistoricalRanking(data as HistoricalRankingPayload);
      setScrollTarget("universe");
    } catch (requestError) {
      setUniverseError(requestError instanceof TypeError ? "Não foi possível conectar à API para calcular o ranking histórico." : requestError instanceof Error ? requestError.message : "Falha ao calcular ranking histórico.");
    } finally {
      setHistoricalRankingLoading(false);
    }
  }

  async function runMlExperiment() {
    setMlExperimentLoading(true);
    setMlExperimentError("");
    try {
      let ranking = historicalRanking;
      if (!ranking) {
        const requestedMarkets = selectedMarkets.length > 0 ? selectedMarkets.join(",") : marketTabs.filter((market) => market !== "Todos").join(",") || "Ações";
        const rankingResponse = await fetch(`/api/database/ranking?limit=20&markets=${encodeURIComponent(requestedMarkets)}`);
        const rankingBody = await rankingResponse.text();
        const rankingData: Partial<HistoricalRankingPayload> & { detail?: unknown } = rankingBody.trim() ? JSON.parse(rankingBody) as HistoricalRankingPayload & { detail?: unknown } : {};
        if (!rankingResponse.ok || !rankingData.dataset || !rankingData.ranking) throw new Error(readableDetail(rankingData.detail) || `Falha ao preparar o ranking para o experimento (HTTP ${rankingResponse.status}).`);
        ranking = rankingData as HistoricalRankingPayload;
        setHistoricalRanking(ranking);
      }
      const allowedCatalogTickers = new Set(filteredAssetOptions.map((asset) => normalizeAssetTicker(asset.ticker)));
      const selectedEntries = ranking.ranking.entries
        .filter((entry) => selectedMarkets.length === 0 || (entry.market ? selectedMarkets.includes(entry.market) : allowedCatalogTickers.has(normalizeAssetTicker(entry.ticker))))
        .slice(0, 5);
      if (selectedEntries.length === 0) throw new Error("O ranking histórico não possui ativos do mercado selecionado.");
      const tickers = selectedEntries.map((entry) => entry.ticker);
      const base_scores = Object.fromEntries(selectedEntries.map((entry) => [entry.ticker, entry.score]));
      const requestBody = { tickers, markets: selectedMarkets, min_train_size: 60, test_size: 5, transaction_cost: 0.001, include_blended: true, base_scores, max_assets: 5, max_windows: 8, neural_epochs: 120 };
      const queueResponse = await fetch("/api/ml/experiment/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(requestBody) });
      const queueBody = await queueResponse.text();
      const queued: Partial<MLExperimentJobPayload> & { detail?: unknown } = queueBody.trim() ? JSON.parse(queueBody) as MLExperimentJobPayload & { detail?: unknown } : {};
      if (!queueResponse.ok || typeof queued.job_id !== "string") throw new Error(readableDetail(queued.detail) || `Falha ao iniciar o estudo de cenários (HTTP ${queueResponse.status}).`);
      let job = queued as MLExperimentJobPayload;
      const deadline = Date.now() + 5 * 60 * 1000;
      while (job.status === "queued" || job.status === "running") {
        if (Date.now() >= deadline) throw new Error("O estudo de cenários excedeu o tempo esperado; tente novamente mais tarde.");
        setMlExperimentLoading(true);
        await new Promise((resolve) => window.setTimeout(resolve, 400));
        const statusResponse = await fetch(`/api/ml/experiment/jobs/${encodeURIComponent(job.job_id)}`);
        const statusBody = await statusResponse.text();
        const statusData: Partial<MLExperimentJobPayload> & { detail?: unknown } = statusBody.trim() ? JSON.parse(statusBody) as MLExperimentJobPayload & { detail?: unknown } : {};
        if (!statusResponse.ok || !statusData.status) throw new Error(readableDetail(statusData.detail) || `Falha ao consultar o estudo de cenários (HTTP ${statusResponse.status}).`);
        job = statusData as MLExperimentJobPayload;
      }
      if (job.status === "failed") throw new Error(job.error || "O estudo de cenários não pôde ser concluído.");
      if (!job.result?.report || !job.result.dataset) throw new Error("O estudo de cenários terminou sem resultado válido.");
      setMlExperiment(job.result);
      void loadMlMonitor();
    } catch (requestError) {
      setMlExperimentError(requestError instanceof TypeError ? "Não foi possível conectar à API para executar o experimento ML." : requestError instanceof Error ? requestError.message : "Falha no experimento ML.");
    } finally {
      setMlExperimentLoading(false);
    }
  }

  async function loadMlMonitor() {
    try {
      const response = await fetch("/api/ml/monitor");
      const body = await response.text();
      const data: Partial<MLMonitorPayload> & { detail?: unknown } = body.trim() ? JSON.parse(body) as MLMonitorPayload & { detail?: unknown } : {};
      if (!response.ok || !data.status) return;
      setMlMonitor(data as MLMonitorPayload);
    } catch {
      setMlMonitor(null);
    }
  }

  async function sendMlFeedback(entry: NonNullable<MLExperimentPayload["report"]["experimental_blended_ranking"]>[number], outcome: MLFeedbackOutcome) {
    setMlFeedbackMessage("");
    if (!authUser) {
      setMlFeedbackMessage("Entre na conta para registrar o acompanhamento do sinal.");
      return;
    }
    try {
      const response = await fetch("/api/ml/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ snapshot_id: mlExperiment?.snapshot_id, ticker: entry.ticker, signal: entry.signal, outcome }) });
      const body = await response.text();
      const data: { detail?: unknown } = body.trim() ? JSON.parse(body) as { detail?: unknown } : {};
      if (!response.ok) throw new Error(readableDetail(data.detail) || `Falha ao salvar feedback (HTTP ${response.status}).`);
      setMlFeedbackMessage(`Feedback de ${entry.ticker} salvo: ${outcome}.`);
    } catch (requestError) {
      setMlFeedbackMessage(requestError instanceof Error ? requestError.message : "Não foi possível salvar o feedback.");
    }
  }

  useEffect(() => {
    if (!uiPreferencesReady || activePage !== "ranking" || historicalRankingLoading) return;
    void loadUniverse();
    if (!historicalRanking && !universeError) void loadHistoricalRanking();
  }, [uiPreferencesReady, activePage, historicalRanking, historicalRankingLoading, selectedMarkets, assetOptions.length]);

  async function loadRecommendations(event: FormEvent) {
    event.preventDefault();
    setRecommendationLoading(true);
    setUniverseError("");
    try {
      const response = await fetch("/api/database/recommendations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...profileForm, capital_brl: Number(profileForm.capital_brl.replace(",", ".")), horizon_years: Number(profileForm.horizon_years), loss_tolerance: Number(profileForm.loss_tolerance), experience: Number(profileForm.experience), liquidity_need: Number(profileForm.liquidity_need), limit: Number(profileForm.limit) }) });
      const body = await response.text();
      const data: Partial<RecommendationPayload> & { detail?: unknown } = body.trim() ? JSON.parse(body) as RecommendationPayload & { detail?: unknown } : {};
      if (!response.ok || !data.ranking || !data.profile) throw new Error(readableDetail(data.detail) || `Falha ao montar a shortlist (HTTP ${response.status}).`);
      setRecommendation(data as RecommendationPayload);
      setSavedProfile(data.profile as SavedInvestorProfile);
      setProfileEditing(false);
      setScrollTarget("recommendation");
      if (authUser) {
        fetch("/api/profile", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...profileForm, capital_brl: Number(profileForm.capital_brl.replace(",", ".")), horizon_years: Number(profileForm.horizon_years), loss_tolerance: Number(profileForm.loss_tolerance), experience: Number(profileForm.experience), liquidity_need: Number(profileForm.liquidity_need) }) }).catch(() => undefined);
      }
    } catch (requestError) {
      setUniverseError(requestError instanceof Error ? requestError.message : "Falha ao montar a shortlist educativa.");
    } finally {
      setRecommendationLoading(false);
    }
  }

  async function loadCurrentRecommendation() {
    setCurrentRecommendationLoading(true);
    setCurrentRecommendationError("");
    try {
      const markets = selectedMarkets.length > 0 ? selectedMarkets.join(",") : "Todos";
      const selectedTicker = currentRecommendationTicker.trim().toUpperCase().replace("/", "");
      const tickerParam = selectedTicker ? `&ticker=${encodeURIComponent(selectedTicker)}` : "";
      const response = await fetch(`/api/market/current-recommendation?markets=${encodeURIComponent(markets)}&interval=1h&limit=30${tickerParam}`);
      const body = await response.text();
      const data = body.trim() ? JSON.parse(body) as CurrentRecommendationPayload & { detail?: unknown } : {} as CurrentRecommendationPayload & { detail?: unknown };
      if (!response.ok || !data.recommendation) throw new Error(readableDetail(data.detail) || `Falha ao avaliar o cenário atual (HTTP ${response.status}).`);
      setCurrentRecommendation(data as CurrentRecommendationPayload);
    } catch (requestError) {
      setCurrentRecommendationError(requestError instanceof Error ? requestError.message : "Falha ao avaliar o cenário atual.");
    } finally {
      setCurrentRecommendationLoading(false);
    }
  }

  async function loadNews(force = false) {
    const requestedTickers = mode === "portfolio"
      ? positions.map((position) => position.ticker).filter(Boolean)
      : tickers.split(/[,;\s]+/).filter(Boolean);
    if (requestedTickers.length === 0) {
      setNewsError("Informe ao menos um ativo para consultar notícias.");
      return;
    }
    setNewsLoading(true);
    setNewsError("");
    try {
      const response = await fetch("/api/news", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tickers: requestedTickers, refresh: force }) });
      const body = await response.text();
      const data: Partial<NewsPayload> & { detail?: unknown } = body.trim() ? JSON.parse(body) as NewsPayload & { detail?: unknown } : {};
      if (!response.ok || !data.summary) throw new Error(readableDetail(data.detail) || `Falha ao atualizar notícias (HTTP ${response.status}).`);
      setNewsPayload(data as NewsPayload);
    } catch (requestError) {
      setNewsError(requestError instanceof Error ? requestError.message : "Falha ao atualizar notícias.");
    } finally {
      setNewsLoading(false);
    }
  }

  useEffect(() => {
    if (!payload) return;
    void loadNews();
    const timer = window.setInterval(() => void loadNews(), 15 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [payload]);

  const visibleUniverse = useMemo(() => {
    const value = (candidate: number | null | undefined) => candidate ?? Number.NEGATIVE_INFINITY;
    return universeAssets
      .filter((asset) => selectedMarkets.length === 0 || selectedMarkets.includes(asset.market ?? "Ações"))
      .filter((asset) => `${asset.ticker} ${asset.name} ${asset.sector ?? ""}`.toLowerCase().includes(universeQuery.toLowerCase()))
      .sort((left, right) => {
        if (universeSort === "price_desc") return value(right.close) - value(left.close);
        if (universeSort === "price_asc") return (left.close ?? Number.POSITIVE_INFINITY) - (right.close ?? Number.POSITIVE_INFINITY);
        if (universeSort === "change_desc") return value(right.change_pct) - value(left.change_pct);
        if (universeSort === "change_asc") return value(left.change_pct) - value(right.change_pct);
        return value(right.volume) - value(left.volume);
      })
      .slice(0, 100);
  }, [universeAssets, universeQuery, universeSort, selectedMarkets]);
  const visibleHistoricalEntries = useMemo(() => {
    const entries = (historicalRanking?.ranking.entries ?? []).filter((entry) => (historicalGuidanceFilter === "todos" || entry.long_term_operation === historicalGuidanceFilter) && (historicalConfidenceFilter === "todas" || entry.long_term_confidence === historicalConfidenceFilter));
    return entries.sort((left, right) => {
      if (historicalSort === "price_desc") return (right.last_price ?? Number.NEGATIVE_INFINITY) - (left.last_price ?? Number.NEGATIVE_INFINITY);
      if (historicalSort === "price_asc") return (left.last_price ?? Number.POSITIVE_INFINITY) - (right.last_price ?? Number.POSITIVE_INFINITY);
      if (historicalSort === "score_desc") return right.score - left.score;
      return left.rank - right.rank;
    });
  }, [historicalRanking, historicalGuidanceFilter, historicalConfidenceFilter, historicalSort]);
  const dayTradeRecovery = /candle intraday|histórico intraday insuficiente/i.test(dayTradeError);

  const filteredNewsItems = (newsPayload?.items ?? []).filter((item) =>
    (newsImpactFilter === "todos" || item.classification.impact === newsImpactFilter)
    && (newsSourceFilter === "todas" || item.source === newsSourceFilter),
  );
  const newsSources = Array.from(new Set((newsPayload?.items ?? []).map((item) => item.source))).sort();

  function registerAiAnswer(key: string, answer: AiExplanation, question: string, scope: string) {
    setAiExplanations((current) => ({ ...current, [key]: answer }));
    setAiHistory((current) => [{ id: `${Date.now()}-${key}`, ticker: answer.ticker, question, text: answer.text, scope, created_at: new Date().toISOString() }, ...current.filter((item) => item.ticker !== answer.ticker || item.question !== question)].slice(0, 20));
  }

  async function explainWithAi(result: Result) {
    setAiLoadingTicker(result.ticker);
    setAiErrors((current) => ({ ...current, [result.ticker]: "" }));
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker: result.ticker, analysis: result, context: payload?.context?.[result.ticker] ?? [] }),
      });
      const body = await response.text();
      let data: Partial<AiExplanation> & { detail?: unknown } = {};
      if (body.trim()) data = JSON.parse(body) as Partial<AiExplanation> & { detail?: unknown };
      if (!response.ok || !data.text) throw new Error(readableDetail(data.detail) || `A explicação da IA falhou (HTTP ${response.status}).`);
      registerAiAnswer(result.ticker, data as AiExplanation, "Explicação geral", "asset");
    } catch (requestError) {
      setAiErrors((current) => ({ ...current, [result.ticker]: requestError instanceof Error ? requestError.message : "Não foi possível obter a explicação da IA." }));
    } finally {
      setAiLoadingTicker(null);
    }
  }

  async function explainDayTradeWithAi() {
    if (!dayTrade) return;
    const key = `intraday:${dayTrade.ticker}`;
    setAiLoadingTicker(key);
    setAiErrors((current) => ({ ...current, [key]: "" }));
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker: dayTrade.ticker, analysis: dayTrade, context: [], scope: "intraday" }),
      });
      const body = await response.text();
      let data: Partial<AiExplanation> & { detail?: unknown } = {};
      if (body.trim()) data = JSON.parse(body) as Partial<AiExplanation> & { detail?: unknown };
      if (!response.ok || !data.text) throw new Error(readableDetail(data.detail) || `A explicação da IA falhou (HTTP ${response.status}).`);
      registerAiAnswer(key, data as AiExplanation, "Explicação do cenário intraday", "intraday");
    } catch (requestError) {
      setAiErrors((current) => ({ ...current, [key]: requestError instanceof Error ? requestError.message : "Não foi possível obter a explicação da IA." }));
    } finally {
      setAiLoadingTicker(null);
    }
  }

  async function explainPortfolioWithAi() {
    if (!payload?.portfolio) return;
    const key = "portfolio";
    setAiLoadingTicker(key);
    setAiErrors((current) => ({ ...current, [key]: "" }));
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker: "CARTEIRA", analysis: { portfolio: payload.portfolio, results: payload.analysis.results }, context: [], scope: "portfolio" }),
      });
      const body = await response.text();
      let data: Partial<AiExplanation> & { detail?: unknown } = {};
      if (body.trim()) data = JSON.parse(body) as Partial<AiExplanation> & { detail?: unknown };
      if (!response.ok || !data.text) throw new Error(readableDetail(data.detail) || `A explicação da IA falhou (HTTP ${response.status}).`);
      registerAiAnswer(key, data as AiExplanation, "Explicação da carteira", "portfolio");
    } catch (requestError) {
      setAiErrors((current) => ({ ...current, [key]: requestError instanceof Error ? requestError.message : "Não foi possível obter a explicação da IA." }));
    } finally {
      setAiLoadingTicker(null);
    }
  }

  async function askAboutAsset() {
    const result = payload?.analysis.results.find((item) => item.ticker === aiQuestionTicker) ?? payload?.analysis.results[0];
    if (!result || !aiQuestion.trim()) return;
    const key = `question:${result.ticker}`;
    setAiLoadingTicker(key);
    setAiErrors((current) => ({ ...current, [key]: "" }));
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker: result.ticker, analysis: result, context: payload?.context?.[result.ticker] ?? [], scope: "asset", question: aiQuestion.trim() }),
      });
      const body = await response.text();
      let data: Partial<AiExplanation> & { detail?: unknown } = {};
      if (body.trim()) data = JSON.parse(body) as Partial<AiExplanation> & { detail?: unknown };
      if (!response.ok || !data.text) throw new Error(readableDetail(data.detail) || `A explicação da IA falhou (HTTP ${response.status}).`);
      registerAiAnswer(key, data as AiExplanation, aiQuestion.trim(), "asset-question");
      setAiQuestion("");
    } catch (requestError) {
      setAiErrors((current) => ({ ...current, [key]: requestError instanceof Error ? requestError.message : "Não foi possível responder à pergunta." }));
    } finally {
      setAiLoadingTicker(null);
    }
  }

  async function submit(event: FormEvent, shouldScroll = true) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setPayload(null);
    try {
      const isPortfolio = mode === "portfolio";
      if (isPortfolio && portfolioEntryMode === "position") {
        positions.forEach((position, index) => {
          if (!position.ticker.trim()) throw new Error(`Informe o ativo da posição ${index + 1}.`);
          if (parsePositive(position.quantity) === null) throw new Error(`Informe uma quantidade positiva na posição ${index + 1}.`);
          if (parsePositive(position.averagePrice) === null) throw new Error(`Informe um preço médio positivo na posição ${index + 1}.`);
        });
      }
      if (isPortfolio && portfolioEntryMode === "movements") {
        movements.forEach((movement, index) => {
          if (!movement.ticker.trim()) throw new Error(`Informe o ativo da movimentação ${index + 1}.`);
          if (parsePositive(movement.quantity) === null) throw new Error(`Informe uma quantidade positiva na movimentação ${index + 1}.`);
          if (parsePositive(movement.price) === null) throw new Error(`Informe um preço positivo na movimentação ${index + 1}.`);
        });
      }
      let portfolioPositions = positions.map((position) => ({
        ticker: position.ticker,
        quantity: Number(position.quantity.replace(",", ".")),
        average_price: Number(position.averagePrice.replace(",", ".")),
      }));
      if (isPortfolio && portfolioEntryMode === "movements") {
        const consolidationResponse = await fetch("/api/portfolio/consolidate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movements: movements.map((movement) => ({
            ticker: movement.ticker,
            operation: movement.operation,
            quantity: Number(movement.quantity.replace(",", ".")),
            price: Number(movement.price.replace(",", ".")),
          })) }),
        });
        const consolidationBody = await consolidationResponse.text();
        let consolidationData: { positions?: typeof portfolioPositions; detail?: unknown } = {};
        if (consolidationBody.trim()) {
          try {
            consolidationData = JSON.parse(consolidationBody) as typeof consolidationData;
          } catch {
            throw new Error(`A API respondeu em formato inesperado (HTTP ${consolidationResponse.status}).`);
          }
        }
        if (!consolidationResponse.ok || !consolidationData.positions) {
          throw new Error(readableDetail(consolidationData.detail) || "Não foi possível consolidar as movimentações.");
        }
        portfolioPositions = consolidationData.positions;
      }
      const response = await fetch(isPortfolio ? "/api/portfolio" : "/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isPortfolio ? {
          positions: portfolioPositions,
          period,
          fundamentals,
        } : {
          tickers: tickers.split(/[,;\s]+/).filter(Boolean), period, fundamentals, ranking: true, ranking_limit: parsePositive(rankingLimit), combined: true,
        }),
      });
      const body = await response.text();
      let data: { analysis?: Payload["analysis"]; detail?: string; [key: string]: unknown } = {};
      if (body.trim()) {
        try {
          data = JSON.parse(body) as { analysis?: Payload["analysis"]; detail?: string; [key: string]: unknown };
        } catch {
          throw new Error(`A API respondeu em formato inesperado (HTTP ${response.status}).`);
        }
      }
      if (!response.ok) {
        throw new Error(
          readableDetail(data.detail) ||
          (body.trim() ? `A API não conseguiu concluir a análise (HTTP ${response.status}).` : `A API respondeu sem conteúdo (HTTP ${response.status}). Inicie o backend e tente novamente.`),
        );
      }
      if (!data.analysis) {
        throw new Error("A API respondeu sem dados de análise. Confirme se o backend está atualizado.");
      }
      const nextPayload = data as Payload;
      if (isPortfolio && payload?.portfolio && nextPayload.portfolio) {
        const previousResults = Object.fromEntries(payload.analysis.results.map((result) => [result.ticker, result]));
        const alerts: MonitoringAlert[] = [];
        for (const result of nextPayload.analysis.results) {
          const previous = previousResults[result.ticker];
          if (!previous) continue;
          const scoreDelta = result.score.total - previous.score.total;
          if (previous.score.classification !== result.score.classification) {
            alerts.push({ ticker: result.ticker, severity: "atenção", message: `classificação mudou de ${previous.score.classification} para ${result.score.classification}` });
          } else if (Math.abs(scoreDelta) >= 10) {
            alerts.push({ ticker: result.ticker, severity: scoreDelta < 0 ? "atenção" : "informativo", message: `score variou ${scoreDelta > 0 ? "+" : ""}${scoreDelta.toFixed(1)} pontos` });
          }
        }
        setMonitoringAlerts(alerts);
        if (browserAlerts && alerts.some((alert) => alert.severity === "atenção") && "Notification" in window && Notification.permission === "granted") {
          new Notification("Ações com clareza", { body: `${alerts.length} mudança(s) relevante(s) na sua carteira.` });
        }
      }
      setPayload(nextPayload);
      if (shouldScroll) setScrollTarget("results");
      if (isPortfolio) setLastPortfolioRefresh(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    } catch (requestError) {
      if (requestError instanceof TypeError) {
        setError("Não foi possível conectar à API. Inicie o backend com ./.venv/bin/acoes-api e tente novamente.");
      } else {
        setError(requestError instanceof Error ? requestError.message : "Falha inesperada.");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!autoMonitor || !authUser || mode !== "portfolio") return;
    const timer = window.setInterval(() => {
      if (!loading) void submit({ preventDefault: () => undefined } as FormEvent, false);
    }, 15 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [autoMonitor, authUser, fundamentals, loading, mode, period, portfolioEntryMode, positions, movements]);

  async function loadRobots() {
    if (!authUser) return;
    setRobotLoading(true);
    setRobotError("");
    try {
      const response = await fetch("/api/robots");
      const body = await response.json() as { robots?: RobotView[]; detail?: unknown };
      if (!response.ok) throw new Error(readableDetail(body.detail) || `Não foi possível carregar os robôs (HTTP ${response.status}).`);
      setRobots(Array.isArray(body.robots) ? body.robots : []);
    } catch (requestError) {
      setRobotError(requestError instanceof Error ? requestError.message : "Não foi possível carregar os robôs.");
    } finally {
      setRobotLoading(false);
    }
  }

  async function createRobot(event: FormEvent) {
    event.preventDefault();
    setRobotLoading(true);
    setRobotError("");
    setRobotMessage("");
    try {
      const response = await fetch("/api/robots", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        name: robotDraft.name,
        account_type: "paper",
        account_id: `paper-${authUser?.id ?? "session"}`,
        scopes: robotDraft.scopes,
        allowed_assets: robotDraft.allowed_assets,
        max_order_value: Number(robotDraft.max_order_value),
        max_exposure: Number(robotDraft.max_order_value) * 2,
        daily_loss_limit: Number(robotDraft.max_daily_loss),
        max_orders_per_day: Number(robotDraft.max_orders_per_day),
        max_orders_per_minute: Number(robotDraft.max_orders_per_minute),
      }) });
      const body = await response.json() as { robot?: RobotView; detail?: unknown };
      if (!response.ok || !body.robot) throw new Error(readableDetail(body.detail) || "Não foi possível criar o robô.");
      setRobotDraft(buildRobotDraft());
      setRobotMessage("Robô criado com permissões mínimas. Gere um token quando estiver pronto para conectar.");
      await loadRobots();
    } catch (requestError) {
      setRobotError(requestError instanceof Error ? requestError.message : "Não foi possível criar o robô.");
      setRobotLoading(false);
    }
  }

  async function rotateRobotToken(robot: RobotView) {
    setRobotLoading(true);
    setRobotError("");
    setRobotMessage("");
    try {
      const scopes = listGrantedScopes({ scopes: robot.permission?.scopes ?? robot.tokens?.[0]?.scopes ?? [] });
      const response = await fetch(`/api/robots/${robot.id}/rotate-token`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "principal", scopes }) });
      const body = await response.json() as { access_token?: string; refresh_token?: string; token?: { name: string }; detail?: unknown };
      if (!response.ok || !body.access_token || !body.refresh_token) throw new Error(readableDetail(body.detail) || "Não foi possível gerar o token.");
      setRobotSecret({ robotId: robot.id, access_token: body.access_token, refresh_token: body.refresh_token, token_name: body.token?.name ?? "principal" });
      setRobotMessage("Credenciais exibidas uma única vez. Copie-as agora; elas não são armazenadas neste navegador.");
      await loadRobots();
    } catch (requestError) {
      setRobotError(requestError instanceof Error ? requestError.message : "Não foi possível gerar o token.");
      setRobotLoading(false);
    }
  }

  async function changeRobotStatus(robot: RobotView, action: "pause" | "revoke") {
    setRobotLoading(true);
    setRobotError("");
    try {
      const response = await fetch(`/api/robots/${robot.id}/${action}`, { method: "POST" });
      const body = await response.json() as { detail?: unknown };
      if (!response.ok) throw new Error(readableDetail(body.detail) || "Não foi possível atualizar o robô.");
      await loadRobots();
    } catch (requestError) {
      setRobotError(requestError instanceof Error ? requestError.message : "Não foi possível atualizar o robô.");
      setRobotLoading(false);
    }
  }

  async function loadRobotAudit(robot: RobotView) {
    const response = await fetch(`/api/robots/${robot.id}/audit`);
    const body = await response.json() as { events?: Array<{ action: string; outcome: string; created_at: string }> };
    if (response.ok) setRobotAudits((current) => ({ ...current, [robot.id]: body.events ?? [] }));
  }

  async function loadRobotWebhooks(robotId: number) {
    const response = await fetch(`/api/robots/${robotId}/webhooks`);
    const body = await response.json() as { subscriptions?: RobotWebhookView[] };
    if (response.ok) setRobotWebhooks((current) => ({ ...current, [robotId]: body.subscriptions ?? [] }));
  }

  async function createRobotWebhook(event: FormEvent) {
    event.preventDefault();
    if (!webhookDraft.robotId) return;
    setRobotLoading(true);
    setRobotError("");
    try {
      const response = await fetch(`/api/robots/${webhookDraft.robotId}/webhooks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: webhookDraft.url, event_types: webhookDraft.event_types }) });
      const body = await response.json() as { secret?: string; detail?: unknown };
      if (!response.ok || !body.secret) throw new Error(readableDetail(body.detail) || "Não foi possível criar o webhook.");
      setWebhookSecret(body.secret);
      setWebhookDraft({ ...webhookDraft, url: "" });
      await loadRobotWebhooks(webhookDraft.robotId);
    } catch (requestError) {
      setRobotError(requestError instanceof Error ? requestError.message : "Não foi possível criar o webhook.");
      setRobotLoading(false);
    }
  }

  async function revokeRobotWebhook(robotId: number, subscriptionId: number) {
    const response = await fetch(`/api/robots/${robotId}/webhooks/${subscriptionId}/revoke`, { method: "POST" });
    if (response.ok) await loadRobotWebhooks(robotId);
  }

  async function saveRobotPolicy(event: FormEvent) {
    event.preventDefault();
    if (!robotEdit) return;
    setRobotLoading(true);
    setRobotError("");
    try {
      const permissionResponse = await fetch(`/api/robots/${robotEdit.robotId}/permission`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scopes: robotEdit.scopes, allowed_assets: robotEdit.allowed_assets }) });
      const limitResponse = await fetch(`/api/robots/${robotEdit.robotId}/limits`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ max_order_value: Number(robotEdit.max_order_value), max_exposure: Number(robotEdit.max_exposure), daily_loss_limit: Number(robotEdit.daily_loss_limit), max_orders_per_day: Number(robotEdit.max_orders_per_day), max_orders_per_minute: Number(robotEdit.max_orders_per_minute) }) });
      const permissionBody = await permissionResponse.json() as { detail?: unknown };
      const limitBody = await limitResponse.json() as { detail?: unknown };
      if (!permissionResponse.ok || !limitResponse.ok) throw new Error(readableDetail(permissionBody.detail) || readableDetail(limitBody.detail) || "Não foi possível salvar a política.");
      setRobotEdit(null);
      setRobotMessage("Política atualizada imediatamente para os tokens deste robô.");
      await loadRobots();
    } catch (requestError) {
      setRobotError(requestError instanceof Error ? requestError.message : "Não foi possível salvar a política.");
      setRobotLoading(false);
    }
  }

  useEffect(() => {
    if (!authUser && isProtectedAppPage(activePage)) setActivePage("analysis");
  }, [authUser, activePage]);

  useEffect(() => {
    if (authUser && new URLSearchParams(window.location.search).has("binance_approval")) setActivePage("binance-live");
  }, [authUser]);

  useEffect(() => {
    if (activePage === "robots" && authUser) void loadRobots();
    if (activePage !== "robots" || !authUser) setRobotSecret(null);
  }, [activePage, authUser]);

  useEffect(() => {
    if (activePage === "robots" && authUser && robots.length > 0) {
      if (!webhookDraft.robotId) setWebhookDraft((current) => ({ ...current, robotId: robots[0].id }));
      void Promise.all(robots.map((robot) => loadRobotWebhooks(robot.id)));
    }
  }, [activePage, authUser, robots.length]);

  useEffect(() => {
    const clearPreparedPlan = () => setPreparedTradePlan(null);
    window.addEventListener("cockpit-plan-draft-changed", clearPreparedPlan);
    return () => window.removeEventListener("cockpit-plan-draft-changed", clearPreparedPlan);
  }, []);

  const profileComplete = Boolean(savedProfile || recommendation);
  async function switchClearEnvironment(confirmed = false) {
    if (!clearStatus || clearEnvironmentLoading) return;
    const nextEnvironment = clearStatus.environment === "production" ? "simulator" : "production";
    if (nextEnvironment === "production" && !confirmed) {
      setClearEnvironmentConfirmOpen(true);
      return;
    }
    setClearEnvironmentConfirmOpen(false);
    setClearEnvironmentLoading(true);
    setClearEnvironmentMessage("");
    try {
      const response = await fetch("/api/broker/clear/environment", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ environment: nextEnvironment, confirmation: nextEnvironment === "production" }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(readableDetail(payload.detail) || `Não foi possível alternar o ambiente (HTTP ${response.status}).`);
      setClearStatusState(payload as ClearStatus);
      setClearEnvironmentMessage(nextEnvironment === "production" ? "Produção selecionada; ordens continuam manuais." : "Homologação selecionada.");
    } catch (error) {
      setClearEnvironmentMessage(error instanceof Error ? error.message : "Não foi possível alternar o ambiente.");
    } finally {
      setClearEnvironmentLoading(false);
    }
  }
  function selectDayTradeScenario(scenario: DayTradePayload["brief"]["scenarios"][number]) {
    const next = buildScenarioPlanPrefill(scenario);
    if (dayTradeScenarioPrefill) {
      setPendingDayTradeScenario(next);
      setDayTradeScenarioConfirmOpen(true);
      return;
    }
    setDayTradeScenarioPrefill(next);
  }
  function requestConfirmation(message: string, title = "Confirmar ação", confirmLabel = "Confirmar") {
    return new Promise<boolean>((resolve) => {
      confirmationResolverRef.current = resolve;
      setConfirmationDialog({ title, message, confirmLabel });
    });
  }
  function resolveConfirmation(confirmed: boolean) {
    const resolver = confirmationResolverRef.current;
    confirmationResolverRef.current = null;
    setConfirmationDialog(null);
    resolver?.(confirmed);
  }
  const cockpitGridRows = cockpitLayout
    .filter((panel) => panel.visible && loadedWorkspace === workspaceId && !isAuxiliaryPanelEmpty(panel.type, cockpitPanelAvailability))
    .reduce((maxRow, panel) => Math.max(maxRow, panel.y + (panel.minimized ? 1 : panel.height)), 0);
  const cockpitGridMinHeight = Math.max(820, cockpitGridRows * 64 + Math.max(0, cockpitGridRows - 1) * 32 + 32);

  return (
    <main className={`shell page-${activePage} ${!authUser ? "public-visitor" : ""}`} onContextMenuCapture={handleAssetContextMenuCapture}>
      <header className="topbar">
        <div className="brand-mark"><img src={netinvestLogo} alt="Netinvest" /><span>Ações com clareza</span></div>
        <div className="topbar-actions"><span className="status-label">modo educativo</span>{authUser && clearStatus && <button type="button" className={`clear-environment-toggle${clearStatus.environment === "production" ? " production" : " simulator"}`} onClick={() => void switchClearEnvironment()} disabled={clearEnvironmentLoading} title="Alternar ambiente da integração Clear">{clearEnvironmentLoading ? "Alternando…" : clearStatus.environment === "production" ? "Clear · Produção" : "Clear · Homologação"}</button>}{authUser && dayTrade && <button type="button" className={`replay-top-button${dayTradeReplayRunning ? " active" : ""}`} onClick={startDayTradeReplay} aria-label="Iniciar replay educativo do dia">{dayTradeReplayRunning ? "Replay ativo" : "Replay do dia"}</button>}<button type="button" className="theme-toggle" aria-label={`Ativar tema ${theme === "light" ? "escuro" : "claro"}`} aria-pressed={theme === "dark"} onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}><span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>{theme === "light" ? "Escuro" : "Claro"}</button>{installPrompt && <button type="button" className="install-button" onClick={installApp}>Instalar app</button>}{authUser ? <><span className="account-label">{authUser.display_name || authUser.email}</span>{savedProfile && <button type="button" className="profile-chip" onClick={() => { setActivePage("profile"); setScrollTarget("recommendation"); }}>Perfil {savedProfile.name}</button>}<button type="button" className="text-button" onClick={logout}>Sair</button></> : <button type="button" className="text-button" onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>Entrar / cadastrar</button>}</div>
      </header>
      {clearEnvironmentConfirmOpen && <div className="auth-modal-backdrop" role="presentation"><section className="auth-modal clear-environment-modal" role="dialog" aria-modal="true" aria-labelledby="clear-environment-confirm-title"><div className="auth-modal-heading"><div><span className="eyebrow">troca de ambiente</span><h2 id="clear-environment-confirm-title">Entrar em produção?</h2></div><button type="button" className="modal-close" aria-label="Fechar" onClick={() => setClearEnvironmentConfirmOpen(false)}>×</button></div><div className="dataset-warning"><strong>Atenção:</strong> uma ordem confirmada poderá usar dinheiro real na Clear.</div><p className="field-help">A troca não ativa ordens automáticas. O envio continuará exigindo confirmação manual e ficará sujeito aos limites configurados.</p><div className="auth-actions"><button type="button" className="secondary-button" onClick={() => setClearEnvironmentConfirmOpen(false)}>Continuar na homologação</button><button type="button" className="primary-small-button" onClick={() => void switchClearEnvironment(true)}>Confirmar produção</button></div></section></div>}
      {clearEnvironmentMessage && <div className="clear-environment-message" role="status">{clearEnvironmentMessage}</div>}
      {dayTradeScenarioConfirmOpen && <div className="auth-modal-backdrop" role="presentation"><section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="scenario-confirm-title"><div className="auth-modal-heading"><div><span className="eyebrow">revisar sugestão</span><h2 id="scenario-confirm-title">Substituir a sugestão atual?</h2></div><button type="button" className="modal-close" aria-label="Fechar" onClick={() => setDayTradeScenarioConfirmOpen(false)}>×</button></div><p className="field-help">Suas edições manuais não serão preservadas se você aplicar o novo cenário.</p><div className="auth-actions"><button type="button" className="secondary-button" onClick={() => setDayTradeScenarioConfirmOpen(false)}>Cancelar</button><button type="button" className="primary-small-button" onClick={() => { if (pendingDayTradeScenario) setDayTradeScenarioPrefill(pendingDayTradeScenario); setPendingDayTradeScenario(null); setDayTradeScenarioConfirmOpen(false); }}>Aplicar cenário</button></div></section></div>}
      {confirmationDialog && <div className="auth-modal-backdrop" role="presentation"><section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="confirmation-dialog-title"><div className="auth-modal-heading"><div><span className="eyebrow">confirmação educativa</span><h2 id="confirmation-dialog-title">{confirmationDialog.title}</h2></div><button type="button" className="modal-close" aria-label="Fechar" onClick={() => resolveConfirmation(false)}>×</button></div><p className="field-help confirmation-dialog-message">{confirmationDialog.message}</p><div className="auth-actions"><button type="button" className="secondary-button" onClick={() => resolveConfirmation(false)}>Cancelar</button><button type="button" className="primary-small-button" onClick={() => resolveConfirmation(true)}>{confirmationDialog.confirmLabel}</button></div></section></div>}
      <nav className="app-nav" aria-label="Navegação principal">
        <button type="button" className={activePage === "analysis" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("analysis")}>{authUser ? "Análise e carteira" : "Como funciona"}</button>
        {authUser && <><button type="button" className={activePage === "cockpit" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("cockpit")}>Cockpit Trader</button><button type="button" className={activePage === "binance" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("binance")}>Binance Testnet</button><button type="button" className={activePage === "binance-live" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("binance-live")}>Binance Real</button><button type="button" className={activePage === "ranking" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("ranking")}>Ranking geral</button><button type="button" className={activePage === "profile" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("profile")}>Meu perfil</button><button type="button" className={activePage === "intraday" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("intraday")}>Estudo intraday</button><button type="button" className={activePage === "diary" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("diary")}>Diário</button><button type="button" className={activePage === "robots" ? "app-nav-item active" : "app-nav-item"} onClick={() => setActivePage("robots")}>Robôs</button></>}
      </nav>
      {assetOptions.length > 0 && <section className="market-filter" aria-label="Filtro global de mercado"><div className="market-filter-heading"><span>Filtrar catálogo</span><small>{selectedMarkets.length === 0 ? `${assetOptions.length} ativos disponíveis` : `${filteredAssetOptions.length} em ${selectedMarkets.join(" + ")}`}</small></div><div className="market-filter-tabs" aria-label="Mercados">{marketTabs.map((market) => <button type="button" key={market} className={`market-filter-tab${(market === "Todos" ? selectedMarkets.length === 0 : selectedMarkets.includes(market)) ? " active" : ""}`} aria-pressed={market === "Todos" ? selectedMarkets.length === 0 : selectedMarkets.includes(market)} onClick={(event) => changeMarketFilter(market, event.ctrlKey || event.metaKey)}>{market}</button>)}</div><small className="market-filter-help">Use Ctrl/⌘ + clique para combinar mercados.</small></section>}
      {assetOptions.length > 0 && <LazyPanelBoundary><MarketRecommendationRankingPanel markets={selectedMarkets.length > 0 ? selectedMarkets : marketTabs.filter((market) => market !== "Todos")} authenticated={Boolean(authUser)} onLogin={() => { setAuthMode("login"); setAuthOpen(true); }} /></LazyPanelBoundary>}
      {!authUser && <section className="public-landing" aria-label="Como funciona a aplicação"><span className="eyebrow">estudo educativo de mercado</span><h1>Entenda seus dados antes de tomar decisões</h1><p className="public-landing-lead">A aplicação reúne análise histórica, carteira, intraday, diário e paper trading em um só lugar — sempre separando estudo de execução real.</p><div className="public-landing-grid"><article><strong>1. Observe</strong><span>Consulte preços, histórico, fundamentos e contexto de mercado.</span></article><article><strong>2. Estude</strong><span>Compare cenários, monte planos e revise riscos sem enviar ordens.</span></article><article><strong>3. Simule</strong><span>Use paper trading, metas, limites e robôs externos sem capital real.</span></article></div><div className="public-landing-actions"><button type="button" className="primary-small-button" onClick={() => { setAuthMode("register"); setAuthOpen(true); }}>Criar conta</button><button type="button" className="secondary-button" onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>Entrar</button></div><p className="field-help">Os módulos pessoais ficam disponíveis somente após login. Ordens reais não são enviadas nesta versão.</p></section>}
      {activePage === "robots" && <section className="robots-page" aria-label="Gestão de robôs de investimento">
        {!authUser ? <div className="robots-empty"><span className="eyebrow">acesso protegido</span><h2>Conecte seus robôs com controle</h2><p>Entre na sua conta para cadastrar robôs externos e acompanhar suas permissões.</p><button type="button" className="primary-small-button" onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>Entrar / cadastrar</button></div> : <>
          <div className="robots-heading"><div><span className="eyebrow">integrações educativas</span><h2>Robôs de investimento</h2><p className="universe-intro">A primeira versão permite consultar dados e executar estratégias somente no paper trading. Ordens reais continuam bloqueadas.</p></div><span className="robots-phase-badge">fase 1 · paper only</span></div>
          {robotError && <div className="error-box" role="alert">{robotError}</div>}
          {robotMessage && <div className="robots-message" role="status">{robotMessage}</div>}
          {robotSecret && <section className="robot-secret-panel" aria-label="Credenciais exibidas uma única vez"><div><span className="eyebrow">copie agora</span><h3>Credenciais do robô</h3><p>Estas credenciais não serão mostradas novamente e não são salvas no navegador.</p></div><label>Access token<textarea readOnly value={robotSecret.access_token} onFocus={(event) => event.currentTarget.select()} /></label><label>Refresh token<textarea readOnly value={robotSecret.refresh_token} onFocus={(event) => event.currentTarget.select()} /></label><button type="button" className="secondary-button" onClick={() => setRobotSecret(null)}>Já copiei, ocultar</button></section>}
          <div className="robots-grid">
            <form className="robot-create-card" onSubmit={createRobot}><span className="eyebrow">novo robô</span><h3>Comece com acesso mínimo</h3><label>Nome<input required maxLength={100} value={robotDraft.name} onChange={(event) => setRobotDraft({ ...robotDraft, name: event.target.value })} placeholder="Ex.: estratégia de estudo" /></label><label>Ativos permitidos<input value={robotDraft.allowed_assets.join(", ")} onChange={(event) => setRobotDraft({ ...robotDraft, allowed_assets: event.target.value.split(",").map((asset) => asset.trim().toUpperCase()).filter(Boolean) })} placeholder="PETR4.SA, VALE3.SA" /><small>Vazio significa nenhum ativo autorizado.</small></label><div className="robot-scope-list"><strong>Permissões iniciais</strong>{[["market:read", "Consultar cotações"], ["portfolio:read", "Consultar carteira"], ["paper:trade", "Criar operações paper"], ["paper:strategy", "Criar estratégias"], ["events:read", "Ler eventos"]].map(([scope, label]) => <label className="check-row" key={scope}><input type="checkbox" checked={robotDraft.scopes.includes(scope)} onChange={(event) => setRobotDraft({ ...robotDraft, scopes: event.target.checked ? [...robotDraft.scopes, scope] : robotDraft.scopes.filter((item) => item !== scope) })} /><span>{label}</span></label>)}</div><div className="robot-limit-grid"><label>Máx. por ordem<input type="number" min="1" value={robotDraft.max_order_value} onChange={(event) => setRobotDraft({ ...robotDraft, max_order_value: event.target.value })} /></label><label>Perda diária<input type="number" min="1" value={robotDraft.max_daily_loss} onChange={(event) => setRobotDraft({ ...robotDraft, max_daily_loss: event.target.value })} /></label><label>Ordens/dia<input type="number" min="1" value={robotDraft.max_orders_per_day} onChange={(event) => setRobotDraft({ ...robotDraft, max_orders_per_day: event.target.value })} /></label><label>Ordens/minuto<input type="number" min="1" value={robotDraft.max_orders_per_minute} onChange={(event) => setRobotDraft({ ...robotDraft, max_orders_per_minute: event.target.value })} /></label></div><p className="field-help">Mesmo com todas as permissões, os limites de risco e a auditoria continuam valendo.</p><button className="primary-small-button" disabled={robotLoading}>{robotLoading ? "Salvando…" : "Cadastrar robô"}</button></form>
            <section className="robot-list-card"><div className="robot-list-heading"><div><span className="eyebrow">robôs cadastrados</span><h3>Robôs cadastrados</h3></div><button type="button" className="secondary-button" onClick={() => void loadRobots()} disabled={robotLoading}>Atualizar</button></div>{robotLoading && robots.length === 0 && <p className="field-help">Carregando robôs…</p>}{!robotLoading && robots.length === 0 && <p className="field-help">Nenhum robô cadastrado ainda.</p>}{robots.map((robot) => { const status = getRobotStatusCopy(robot.status); const granted = listGrantedScopes({ scopes: robot.tokens?.flatMap((token) => token.scopes) ?? [] }); return <article className={`robot-row robot-row-${status.tone}`} key={robot.id}><div className="robot-row-heading"><div><strong>{robot.name}</strong><span>{robot.account_type === "paper" ? "paper trading" : "corretora preparada"} · conta {robot.account_id}</span></div><span className={`robot-status robot-status-${status.tone}`}>{status.label}</span></div><p>{status.paperOnly}</p><p className="robot-scope-summary">Permissões da política: {robot.permission?.scopes.length ? robot.permission.scopes.join(", ") : "nenhuma concedida"}</p><p className="robot-scope-summary">Ativos: {robot.permission?.allowed_assets.length ? robot.permission.allowed_assets.join(", ") : "nenhum ativo autorizado"}</p><p className="robot-limit-summary">{robot.limits ? formatRobotLimits(robot.limits) : "Limites não configurados"}</p><div className="robot-row-actions"><button type="button" className="primary-small-button" onClick={() => void rotateRobotToken(robot)} disabled={robot.status !== "active" || robotLoading}>Gerar token</button>{robot.status === "active" ? <button type="button" className="secondary-button" onClick={() => void changeRobotStatus(robot, "pause")} disabled={robotLoading}>Pausar</button> : robot.status === "paused" ? <button type="button" className="secondary-button" onClick={() => void fetch(`/api/robots/${robot.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "active" }) }).then(() => loadRobots())} disabled={robotLoading}>Reativar</button> : null}{robot.status !== "revoked" && <button type="button" className="text-button danger-text" onClick={() => void changeRobotStatus(robot, "revoke")} disabled={robotLoading}>Revogar</button>}<button type="button" className="text-button" onClick={() => void loadRobotAudit(robot)}>Ver auditoria</button></div>{robotAudits[robot.id] && <div className="robot-audit-list">{robotAudits[robot.id].slice(0, 8).map((event, index) => <span key={`${event.action}-${event.created_at}-${index}`}>{event.action} · {event.outcome} · {new Date(event.created_at).toLocaleString("pt-BR")}</span>)}</div>}</article>; })}</section>
          </div>
          {robots.length > 0 && <section className="robot-policy-editor" aria-label="Editar política do robô"><span className="eyebrow">política ativa</span><h3>Editar permissões e limites</h3><div className="robot-policy-picker">{robots.map((robot) => <button type="button" className="secondary-button" key={robot.id} onClick={() => setRobotEdit({ robotId: robot.id, scopes: robot.permission?.scopes ?? [], allowed_assets: robot.permission?.allowed_assets ?? [], max_order_value: String(robot.limits?.max_order_value ?? 1000), max_exposure: String(robot.limits?.max_exposure ?? 5000), daily_loss_limit: String(robot.limits?.daily_loss_limit ?? 250), max_orders_per_day: String(robot.limits?.max_orders_per_day ?? 100), max_orders_per_minute: String(robot.limits?.max_orders_per_minute ?? 10) })}>{robot.name}</button>)}</div>{robotEdit && <form className="robot-edit-form" onSubmit={saveRobotPolicy}><label>Ativos permitidos<input value={robotEdit.allowed_assets.join(", ")} onChange={(event) => setRobotEdit({ ...robotEdit, allowed_assets: event.target.value.split(",").map((asset) => asset.trim().toUpperCase()).filter(Boolean) })} /></label><div className="robot-scope-list"><strong>Escopos</strong>{["market:read", "portfolio:read", "paper:trade", "paper:strategy", "events:read"].map((scope) => <label className="check-row" key={scope}><input type="checkbox" checked={robotEdit.scopes.includes(scope)} onChange={(event) => setRobotEdit({ ...robotEdit, scopes: event.target.checked ? [...robotEdit.scopes, scope] : robotEdit.scopes.filter((item) => item !== scope) })} /><span>{scope}</span></label>)}</div><div className="robot-limit-grid">{([["max_order_value", "Máx. por ordem"], ["max_exposure", "Máx. exposição"], ["daily_loss_limit", "Perda diária"], ["max_orders_per_day", "Ordens/dia"], ["max_orders_per_minute", "Ordens/minuto"]] as const).map(([field, label]) => <label key={field}>{label}<input type="number" min="1" value={robotEdit[field]} onChange={(event) => setRobotEdit({ ...robotEdit, [field]: event.target.value })} /></label>)}</div><div className="robot-row-actions"><button type="submit" className="primary-small-button" disabled={robotLoading}>Salvar política</button><button type="button" className="secondary-button" onClick={() => setRobotEdit(null)}>Cancelar</button></div></form>}</section>}
          {robots.length > 0 && <section className="robot-policy-editor" aria-label="Gerenciar webhooks"><span className="eyebrow">eventos externos</span><h3>Webhooks</h3><p className="field-help">O segredo aparece somente na criação. As entregas são assinadas e podem ser revogadas individualmente.</p><form className="robot-edit-form" onSubmit={createRobotWebhook}><label>Robô<select value={webhookDraft.robotId} onChange={(event) => setWebhookDraft({ ...webhookDraft, robotId: Number(event.target.value) })}>{robots.map((robot) => <option key={robot.id} value={robot.id}>{robot.name}</option>)}</select></label><label>URL HTTPS<input type="url" required value={webhookDraft.url} onChange={(event) => setWebhookDraft({ ...webhookDraft, url: event.target.value })} placeholder="https://seu-robô.example/events" /></label><button className="primary-small-button" disabled={robotLoading}>Criar webhook</button></form>{webhookSecret && <div className="robot-secret-panel"><strong>Segredo do webhook — copie agora</strong><textarea readOnly value={webhookSecret} onFocus={(event) => event.currentTarget.select()} /><button type="button" className="secondary-button" onClick={() => setWebhookSecret(null)}>Já copiei, ocultar</button></div>}{robots.map((robot) => <div className="robot-webhook-list" key={`hooks-${robot.id}`}><strong>{robot.name}</strong>{(robotWebhooks[robot.id] ?? []).length === 0 ? <span>Nenhum webhook cadastrado.</span> : (robotWebhooks[robot.id] ?? []).map((hook) => <div className="robot-webhook-row" key={hook.id}><span>{hook.url} · {hook.event_types.join(", ")} · {hook.status}</span>{hook.status === "active" && <button type="button" className="text-button danger-text" onClick={() => void revokeRobotWebhook(robot.id, hook.id)}>Revogar</button>}</div>)}</div>)}</section>}
        </>}
      </section>}
      {activePage === "intraday" && <section className="realtime-toolbar" aria-label="Atualização do gráfico intraday"><div><span className="eyebrow">modo gratuito · polling</span><strong>Atualização automática do gráfico</strong></div><label>Frequência<select value={dayTradeRefreshSeconds} onChange={(event) => setDayTradeRefreshSeconds(event.target.value)}><option value="5">5 segundos</option><option value="15">15 segundos</option><option value="30">30 segundos</option><option value="60">1 minuto</option></select></label><button type="button" className="secondary-button realtime-refresh-button" onClick={() => void runDayTrade({ preventDefault: () => undefined } as FormEvent)} disabled={dayTradeLoading}>{dayTradeLoading ? "Atualizando…" : "Atualizar agora"}</button><small>Ative “Atualizar automaticamente” no estudo intraday. A consulta usa a fonte disponível e pode ter atraso.</small></section>}
      {activePage === "intraday" && paperAccount && <label className="paper-import-control">Importar histórico CSV<input type="file" accept=".csv,text/csv" onChange={(event) => void importPaperHistory(event)} /></label>}
      {activePage === "intraday" && paperAccount && <section className="paper-history-tools" aria-label="Filtro e exportação do paper trading"><div className="paper-history-toolbar"><span className="eyebrow">histórico filtrável</span><label>De<input type="date" value={paperHistoryFrom} onChange={(event) => setPaperHistoryFrom(event.target.value)} /></label><label>Até<input type="date" value={paperHistoryTo} onChange={(event) => setPaperHistoryTo(event.target.value)} /></label><button type="button" className="secondary-button" onClick={exportPaperHistory} disabled={paperHistoryTrades().length === 0}>Exportar CSV</button></div><p className="field-help">{paperHistoryTrades().length} operação(ões) no período selecionado.</p><div className="paper-filtered-list">{paperHistoryTrades().slice().reverse().map((trade) => <span key={`filtered-${trade.id}`}><strong>{trade.side === "buy" ? "Compra" : "Venda"} {trade.ticker}</strong> · {trade.quantity} × R$ {trade.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} · {trade.created_at.slice(0, 16).replace("T", " ")}</span>)}</div></section>}
      {activePage === "intraday" && paperValuation && <PaperPositionTracker positions={paperPositionsWithSide(paperValuation.positions)} onClose={(position) => void closeTrackedPaperPosition(position)} />}
      {activePage === "intraday" && paperValuation && <section className="paper-chart-panel" aria-label="Curva do patrimônio simulado"><span className="eyebrow">evolução simulada</span><h3>Curva do patrimônio e drawdown</h3><PaperEquityChart curve={paperValuation.statistics.equity_curve} /><p className="field-help">A curva considera apenas P/L realizado em operações fechadas; posições abertas não entram nesta linha.</p></section>}
      {activePage === "intraday" && paperValuation && <div className="paper-valuation-banner" role="status"><span>Patrimônio simulado: <strong>R$ {paperValuation.equity.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>Valor das posições: <strong>R$ {paperValuation.market_value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>P/L não realizado: <strong className={paperValuation.unrealized_pnl >= 0 ? "positive-value" : "negative-value"}>R$ {paperValuation.unrealized_pnl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span>{Object.keys(paperValuation.errors ?? {}).length > 0 && <span className="concentration-value">Cotação indisponível: {Object.keys(paperValuation.errors ?? {}).join(", ")}</span>}</div>}
      {activePage === "intraday" && authUser && !paperAccount && <div className="paper-risk-setup"><span>Limites da simulação</span><label>Perda diária<input type="number" min="0.1" max="20" step="0.1" value={paperDailyLossPct} onChange={(event) => setPaperDailyLossPct(event.target.value)} />%</label><label>Máximo por ordem<input type="number" min="1" max="100" step="1" value={paperMaxOrderPct} onChange={(event) => setPaperMaxOrderPct(event.target.value)} />%</label></div>}
      {activePage === "intraday" && paperValuation && <div className="paper-risk-status"><span>Limite diário: R$ {paperValuation.daily_loss_limit.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span><span>Disponível hoje: <strong>R$ {paperValuation.daily_loss_remaining.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>Máximo por ordem: R$ {paperValuation.max_order_value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>{paperValuation.max_trades_per_day !== undefined && <span>Operações hoje: <strong>{paperValuation.trades_today ?? 0}/{paperValuation.max_trades_per_day}</strong></span>}</div>}
      {activePage === "intraday" && paperValuation && <div className="paper-statistics" aria-label="Estatísticas do paper trading"><span>Operações fechadas<strong>{paperValuation.statistics.closed_trades}</strong></span><span>Acerto<strong>{paperValuation.statistics.win_rate_pct.toFixed(1)}%</strong></span><span>Lucro médio<strong>R$ {paperValuation.statistics.average_win.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>Perda média<strong>R$ {paperValuation.statistics.average_loss.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>Profit factor<strong>{paperValuation.statistics.profit_factor === null ? "n/d" : paperValuation.statistics.profit_factor.toFixed(2)}</strong></span><span>Drawdown<strong>R$ {paperValuation.statistics.max_drawdown.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span></div>}
      {activePage === "intraday" && paperValuation && <section className="diary-mini-summary" aria-label="Resumo do diário"><div><span className="eyebrow">gestão de desempenho</span><strong>Veja sua evolução sem planilhas</strong></div><span>Resultado <b className={paperValuation.realized_pnl >= 0 ? "positive-value" : "negative-value"}>{formatMoney(paperValuation.realized_pnl)}</b></span><span>Acerto <b>{paperValuation.statistics.win_rate_pct.toFixed(1)}%</b></span><span>Drawdown <b>{formatMoney(paperValuation.statistics.max_drawdown)}</b></span><button type="button" className="text-button" onClick={() => setActivePage("diary")}>Abrir Diário →</button></section>}
      {activePage === "intraday" && paperAccount && paperAccount.trades.length > 0 && <div className="paper-trade-history" aria-label="Histórico do paper trading"><span className="eyebrow">últimas operações simuladas</span>{paperAccount.trades.slice(-8).reverse().map((trade) => <span key={trade.id}><strong>{trade.side === "buy" ? "Compra" : "Venda"} {trade.ticker}</strong> · {trade.quantity} × R$ {trade.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} · {trade.realized_pnl === 0 ? "aberta" : `P/L R$ ${trade.realized_pnl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}</span>)}</div>}
      {assetContextMenu && <div className="asset-context-menu" role="menu" style={{ left: assetContextMenu.x, top: assetContextMenu.y }} onClick={(event) => event.stopPropagation()}><strong>{assetContextMenu.ticker}</strong><button type="button" role="menuitem" onClick={() => sendAssetTo(assetContextMenu.ticker, "analysis")}>Abrir análise do ativo</button><button type="button" role="menuitem" onClick={() => sendAssetTo(assetContextMenu.ticker, "intraday")}>Abrir estudo intraday</button><button type="button" role="menuitem" onClick={() => addAssetToCockpitWatchlist(assetContextMenu.ticker)}>Adicionar ao acompanhamento</button><button type="button" role="menuitem" onClick={() => sendAssetTo(assetContextMenu.ticker, "cockpit")}>Adicionar em novo card de mercado</button></div>}

      {!authUser && authOpen && <div className="auth-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthOpen(false); }}><section className="auth-panel auth-modal" role="dialog" aria-modal="true" aria-label="Acesso à conta">
        <div className="auth-modal-heading"><div><span className="eyebrow">carteira protegida</span><h2>{authMode === "register" ? "Crie sua conta" : authMode === "recovery" || authMode === "reset" ? "Recupere seu acesso" : "Entre para salvar sua carteira"}</h2><p className="field-help">A carteira da conta fica associada ao seu login. Nunca armazenamos sua senha no navegador.</p></div><button type="button" className="modal-close" aria-label="Fechar acesso" onClick={() => setAuthOpen(false)}>×</button></div>
        <form onSubmit={submitAuth} className="auth-form">
          {authMode !== "reset" && <label>E-mail<input type="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} required autoComplete="email" /></label>}
          {authMode === "reset" && <label>Token recebido por e-mail<input value={resetToken} onChange={(event) => setResetToken(event.target.value)} required autoComplete="one-time-code" /></label>}
          {authMode !== "recovery" && <label className="auth-password-field">{authMode === "register" ? "Senha (mínimo de 10 caracteres)" : "Senha"}<span className="password-input-wrap"><input type={showAuthPassword ? "text" : "password"} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} required minLength={10} autoComplete={authMode === "register" ? "new-password" : "current-password"} /><button type="button" className="password-toggle" aria-label={showAuthPassword ? "Ocultar senha" : "Mostrar senha"} aria-pressed={showAuthPassword} onClick={() => setShowAuthPassword((current) => !current)}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="M2.5 12s3.5-5 9.5-5 9.5 5 9.5 5-3.5 5-9.5 5-9.5-5-9.5-5Z" /><circle cx="12" cy="12" r="2.5" /></svg></button></span></label>}
          <button className="primary-small-button">{authMode === "register" ? "Criar conta" : authMode === "recovery" ? "Enviar instruções" : authMode === "reset" ? "Redefinir senha" : "Entrar"}</button>
          {(authMode === "login" || authMode === "register") && googleEnabled && <a className="google-button" href="/api/auth/google/start"><span className="google-mark" aria-hidden="true">G</span><span>Continuar com Google</span></a>}
          <div className="auth-links">{authMode !== "login" && <button type="button" className="text-button" onClick={() => setAuthMode("login")}>Voltar para entrar</button>}{authMode === "login" && <><button type="button" className="text-button" onClick={() => setAuthMode("register")}>Criar conta</button><button type="button" className="text-button" onClick={() => setAuthMode("recovery")}>Esqueci a senha</button></>}{authMode === "recovery" && <button type="button" className="text-button" onClick={() => setAuthMode("reset")}>Já tenho o token</button>}</div>
        </form>
        {authMessage && <p className="success-box">{authMessage}</p>}{authError && <p className="error-box">{authError}</p>}
      </section></div>}

      {activePage === "analysis" && <section className="hero">
        <div className="hero-banner" aria-label="Visualização educativa de mercado">
          <img src="/assets/market-hero-banner.png" alt="Ilustração de candles e trajetórias de mercado" />
          <div className="hero-banner-overlay"><span>leitura de mercado</span><strong>histórico · fundamentos · contexto</strong></div>
        </div>
        <div className="hero-copy">
          <p className="kicker">decisões mais compreensíveis</p>
          <h1>Entenda o ativo antes de agir.</h1>
          <p className="hero-text">Compare comportamento, fundamentos e contexto em uma leitura simples, sem promessa de retorno.</p>
        </div>
        <div className="hero-note">
          <span className="note-number">01</span>
          <p>Comece com poucos ativos. O sistema busca os dados e explica o que encontrou.</p>
        </div>
      </section>}

      {activePage === "analysis" && sourceStatus && <section className="source-status" aria-label="Status das fontes"><span><i className="status-dot online" />API {sourceStatus.api}</span><span><i className="status-dot" />{sourceStatus.market_data}</span><span><i className="status-dot" />Notícias: {sourceStatus.news.mode} · {sourceStatus.news.sources.length} fonte(s)</span>{sourceStatus.ai && <span title={sourceStatus.ai.enabled ? `Modelo: ${sourceStatus.ai.model}` : "Configure OPENAI_API_KEY no backend"}><i className={`status-dot ${sourceStatus.ai.enabled ? "online" : ""}`} />IA: {sourceStatus.ai.enabled ? sourceStatus.ai.model : "indisponível"}</span>}<details><summary>Ver saúde das fontes</summary><div className="source-health-list">{sourceStatus.news.health.map((source) => <span key={source.source}><i className={`status-dot ${source.status === "ok" ? "online" : ""}`} />{source.source}: {source.status}{source.error ? ` — ${source.error}` : ""}</span>)}</div></details>{sourceStatus.news.last_collected_at && <small>Última coleta: {new Date(sourceStatus.news.last_collected_at).toLocaleString("pt-BR")}</small>}{sourceStatus.dataset && <small>Dataset #{sourceStatus.dataset.id} · até {sourceStatus.dataset.period}</small>}</section>}

      {activePage === "diary" && <section className="diary-page" aria-label="Diário do trader"><div className="diary-heading"><div><span className="eyebrow">gestão de desempenho</span><h2>Diário do trader</h2><p className="universe-intro">Acompanhe execução, risco e evolução do capital sem depender de planilhas. Os números são históricos e educativos.</p></div>{authUser && <span className="diary-account-badge">dados da sua conta</span>}</div>{!authUser ? <div className="diary-empty"><span className="eyebrow">carteira protegida</span><h3>Entre para acompanhar seu desempenho</h3><p>As métricas e metas ficam isoladas na sua conta e são alimentadas pelo paper trading.</p><button type="button" className="primary-small-button" onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>Entrar / cadastrar</button></div> : <>{diaryError && <div className="error-box" role="alert">{diaryError}</div>}<div className="diary-filters"><div><span className="eyebrow">filtros do período</span><strong>Escolha o recorte do estudo</strong></div><label>De<input type="date" value={diaryFrom} onChange={(event) => setDiaryFrom(event.target.value)} /></label><label>Até<input type="date" value={diaryTo} onChange={(event) => setDiaryTo(event.target.value)} /></label><label>Ativo<select value={diaryTicker} onChange={(event) => setDiaryTicker(event.target.value)}><option value="">Todos</option>{Array.from(new Set((paperAccount?.trades ?? []).map((trade) => trade.ticker))).sort().map((ticker) => <option key={ticker} value={ticker}>{ticker}</option>)}</select></label><label>Estratégia<select value={diaryStrategy} onChange={(event) => setDiaryStrategy(event.target.value)}><option value="">Todas</option>{Array.from(new Set((paperAccount?.trades ?? []).map((trade) => trade.strategy || "manual"))).sort().map((strategy) => <option key={strategy} value={strategy}>{strategy}</option>)}</select></label></div>{diaryLoading && <p className="diary-loading" role="status">Calculando seu desempenho…</p>}{diary && <><div className="diary-metrics" aria-label="Métricas do diário"><div><span>Resultado líquido</span><strong className={diary.summary.net_pnl >= 0 ? "positive-value" : "negative-value"}>{formatMoney(diary.summary.net_pnl)}</strong></div><div><span>Taxa de acerto</span><strong>{diary.summary.win_rate_pct === null ? "n/d" : `${diary.summary.win_rate_pct.toFixed(1)}%`}</strong></div><div><span>Operações fechadas</span><strong>{diary.summary.has_data ? diary.summary.closed_trades : "n/d"}</strong></div><div><span>Fator de lucro</span><strong>{diary.summary.profit_factor === null ? "n/d" : diary.summary.profit_factor.toFixed(2)}</strong></div><div><span>Drawdown máximo</span><strong>{diary.summary.max_drawdown === null ? "n/d" : formatMoney(diary.summary.max_drawdown)}</strong></div><div><span>Sequência atual</span><strong>{diary.summary.current_streak ? `${diary.summary.current_streak} ${diary.summary.streak_type === "win" ? "ganho(s)" : "perda(s)"}` : "n/d"}</strong></div></div>{!diary.summary.has_data ? <div className="diary-empty"><span className="eyebrow">sem operações fechadas</span><h3>Seu diário começa na próxima venda simulada</h3><p>Compras abertas aparecem como exposição, mas as métricas de desempenho só são calculadas quando uma posição é fechada.</p><button type="button" className="secondary-button" onClick={() => setActivePage("intraday")}>Abrir Estudo intraday</button></div> : <div className="diary-grid"><section className="diary-chart-panel"><div><span className="eyebrow">evolução</span><h3>Curva do patrimônio</h3></div><DiaryEquityChart curve={diary.summary.equity_curve} /></section><section className="diary-chart-panel"><div><span className="eyebrow">consistência</span><h3>Ganhos e perdas</h3></div><DiaryDistribution summary={diary.summary} /><div className="diary-result-lines"><span>Ganho médio <b className="positive-value">{diary.summary.average_win === null ? "n/d" : formatMoney(diary.summary.average_win)}</b></span><span>Perda média <b className="negative-value">{diary.summary.average_loss === null ? "n/d" : formatMoney(diary.summary.average_loss)}</b></span><span>Resultado bruto <b>{formatMoney(diary.summary.net_pnl)}</b></span></div></section></div>}<section className="diary-goals-panel"><div><span className="eyebrow">plano pessoal</span><h3>Metas e limites</h3><p className="field-help">Use metas para avaliar disciplina, não para pressionar decisões.</p></div><div className="diary-goals-form"><label>Capital de referência<input type="number" min="1" step="0.01" value={diaryGoals.initial_capital} onChange={(event) => setDiaryGoals((current) => ({ ...current, initial_capital: Number(event.target.value) }))} /></label><label>Limite de perda diária<input type="number" min="0.1" max="100" step="0.1" value={diaryGoals.daily_loss_limit_pct} onChange={(event) => setDiaryGoals((current) => ({ ...current, daily_loss_limit_pct: Number(event.target.value) }))} />%</label><label>Meta de resultado<input type="number" min="0" max="1000" step="0.1" value={diaryGoals.target_return_pct} onChange={(event) => setDiaryGoals((current) => ({ ...current, target_return_pct: Number(event.target.value) }))} />%</label><label>Máx. operações/dia<input type="number" min="1" max="10000" step="1" value={diaryGoals.max_trades_per_day} onChange={(event) => setDiaryGoals((current) => ({ ...current, max_trades_per_day: Number(event.target.value) }))} /></label><label>Política de risco paper<select value={diaryGoals.risk_policy} onChange={(event) => setDiaryGoals((current) => ({ ...current, risk_policy: event.target.value as TraderGoals["risk_policy"] }))}><option value="protected">Proteção ativa</option><option value="warn_only">Somente avisar e permitir</option></select></label><button type="button" className="primary-small-button" onClick={() => void saveDiaryGoals()}>Salvar metas</button></div>{diaryGoalsMessage && <p className="field-help" role="status">{diaryGoalsMessage}</p>}</section>{diary.exposure.length > 0 && <section className="diary-exposure"><span className="eyebrow">exposição atual</span><h3>Posições ainda abertas</h3><div>{diary.exposure.map((position) => <span key={position.ticker}><strong>{position.ticker}</strong> · {position.quantity} unidade(s) · médio {formatMoney(position.average_price)}</span>)}</div><p className="field-help">A exposição não altera o resultado fechado acima.</p></section>}<details className="trade-notes-panel"><summary><span><span className="eyebrow">aprendizado por operação</span><strong>O que você pode aprender com cada trade?</strong></span><small>{tradeNoteSummary?.annotated_count ?? 0} anotação(ões)</small></summary>{tradeNotesError && <div className="error-box" role="alert">{tradeNotesError}</div>}{tradeNotesLoading && <p className="diary-loading">Carregando anotações…</p>}{tradeNoteSummary && (Object.keys(tradeNoteSummary.by_setup).length > 0 || Object.keys(tradeNoteSummary.by_discipline).length > 0) && <div className="trade-notes-summary"><div><span className="eyebrow">por setup</span>{Object.entries(tradeNoteSummary.by_setup).map(([setup, result]) => <span key={setup}><strong>{setup}</strong> · {result.operations} op. · {formatMoney(result.net_pnl)} · {result.win_rate_pct.toFixed(0)}% acerto</span>)}</div><div><span className="eyebrow">por disciplina</span>{Object.entries(tradeNoteSummary.by_discipline).map(([discipline, result]) => <span key={discipline}><strong>Nota {discipline}/5</strong> · {result.operations} op. · {formatMoney(result.net_pnl)}</span>)}</div></div>}{tradeNoteSummary && <p className="field-help">{tradeNoteSummary.note}</p>}{(paperAccount?.trades ?? []).filter((trade) => trade.side === "sell").length === 0 ? <div className="trade-notes-empty">As anotações aparecem depois da primeira operação fechada.</div> : <div className="trade-notes-list">{(paperAccount?.trades ?? []).filter((trade) => trade.side === "sell").slice().reverse().map((trade) => { const note = tradeNotes.find((item) => item.trade_id === trade.id); return <article className="trade-note-row" key={trade.id}><div className="trade-note-heading"><div><strong>{trade.ticker}</strong><span>{formatIntradayDate(trade.created_at)} · {trade.strategy || "manual"} · <b className={trade.realized_pnl >= 0 ? "positive-value" : "negative-value"}>{formatMoney(trade.realized_pnl)}</b></span></div>{editingTradeNoteId !== trade.id && <div><button type="button" className="text-button" onClick={() => startTradeNote(trade.id)}>{note ? "Editar anotação" : "Anotar operação"}</button>{note && <button type="button" className="text-button" onClick={() => void deleteTradeNote(trade.id)}>Remover</button>}</div>}</div>{note && editingTradeNoteId !== trade.id && <div className="trade-note-preview"><span>{note.setup || "sem setup"}{note.discipline ? ` · disciplina ${note.discipline}/5` : ""}</span>{note.tags.length > 0 && <small>#{note.tags.join(" #")}</small>}{note.observation && <p>{note.observation}</p>}</div>}{editingTradeNoteId === trade.id && <div className="trade-note-form"><label>Motivo da entrada<textarea maxLength={500} value={tradeNoteDraft.entry_reason} onChange={(event) => setTradeNoteDraft((current) => ({ ...current, entry_reason: event.target.value }))} /></label><label>Motivo da saída<textarea maxLength={500} value={tradeNoteDraft.exit_reason} onChange={(event) => setTradeNoteDraft((current) => ({ ...current, exit_reason: event.target.value }))} /></label><label>Setup<textarea maxLength={500} value={tradeNoteDraft.setup} onChange={(event) => setTradeNoteDraft((current) => ({ ...current, setup: event.target.value }))} /></label><label>Disciplina<select value={tradeNoteDraft.discipline} onChange={(event) => setTradeNoteDraft((current) => ({ ...current, discipline: event.target.value }))}><option value="">Não informado</option><option value="1">1 · muito fraca</option><option value="2">2 · fraca</option><option value="3">3 · regular</option><option value="4">4 · boa</option><option value="5">5 · excelente</option></select></label><label>Observações<textarea maxLength={500} value={tradeNoteDraft.observation} onChange={(event) => setTradeNoteDraft((current) => ({ ...current, observation: event.target.value }))} /></label><label>Tags separadas por vírgula<input maxLength={500} value={tradeNoteDraft.tags} onChange={(event) => setTradeNoteDraft((current) => ({ ...current, tags: event.target.value }))} placeholder="volume, rompimento" /></label><div className="trade-note-actions"><button type="button" className="primary-small-button" onClick={() => void saveTradeNote()}>Salvar anotação</button><button type="button" className="text-button" onClick={() => setEditingTradeNoteId(null)}>Cancelar</button></div></div>}</article>; })}</div>}<p className="field-help">Anotações ajudam a encontrar padrões no seu comportamento, mas correlação histórica não prova causalidade.</p></details><p className="diary-disclaimer">Dados do paper trading. Métricas passadas não representam probabilidade de lucro futuro nem recomendação financeira.</p></>}</>}</section>}

      {activePage === "diary" && diary && <section className="diary-export-panel" aria-label="Exportar relatório do Diário"><span><span className="eyebrow">portabilidade</span><strong>Levar este estudo com você</strong><small>{diaryFilteredTrades().length} operação(ões) com os filtros atuais · anotações incluem estado emocional</small></span><button type="button" className="secondary-button" onClick={() => exportDiaryReport("csv")} disabled={diaryFilteredTrades().length === 0}>Exportar CSV</button><button type="button" className="secondary-button" onClick={() => exportDiaryReport("json")} disabled={diaryFilteredTrades().length === 0}>Backup JSON</button></section>}
      {activePage === "diary" && diary && <TradeReviewFocusPanel summary={diary.summary} notes={tradeNoteSummary} />}
      {activePage === "diary" && diary && <BehavioralCoachPanel coach={diary.behavioral_coach} />}
      {activePage === "diary" && diary && <TradeNoteBreakdownPanel summary={tradeNoteSummary} />}
      {activePage === "diary" && diary && <TradeReviewCoverage summary={tradeNoteSummary} />}
      {activePage === "diary" && diary?.trades && <><PlanAdherencePanel trades={diary.filtered_trades ?? diary.trades} backendSummary={diary.plan_adherence} /><ExecutionComparisonPanel trades={diary.filtered_trades ?? diary.trades} /></>}

      {activePage === "analysis" && <section className="workspace" aria-label="Área de análise">
        <form className="input-panel" onSubmit={submit}>
          <div className="mode-switch" role="tablist" aria-label="Tipo de leitura">
            <button type="button" className={mode === "analysis" ? "mode-tab active" : "mode-tab"} onClick={() => setMode("analysis")}>Analisar ativos</button>
            <button type="button" className={mode === "portfolio" ? "mode-tab active" : "mode-tab"} onClick={() => setMode("portfolio")}>Minha carteira</button>
          </div>
          <div className="panel-heading">
            <div><span className="eyebrow">nova leitura</span><h2>O que você quer estudar?</h2></div>
            <span className="panel-step">1 / 1</span>
          </div>
          {mode === "analysis" ? <>
            <label htmlFor="tickers">Ativos</label>
            <div className="asset-input-wrap">
              <input id="tickers" value={tickers} onFocus={() => setShowSuggestions(true)} onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)} onChange={(event) => { setTickers(event.target.value); setShowSuggestions(true); }} placeholder="PETR4, VALE3 ou Microsoft" autoComplete="off" />
              {showSuggestions && suggestions.length > 0 && <div className="suggestions" role="listbox" aria-label="Sugestões de ativos">
                {suggestionGroups.map(([market, assets]) => <div className="asset-suggestion-group" key={market}><span className="asset-suggestion-market">{market}</span>{assets.map((asset) => <button type="button" key={asset.ticker} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseAsset(asset.ticker)}><strong>{asset.ticker}</strong><span>{asset.name}{asset.asset_type && asset.asset_type !== "unknown" ? ` · ${asset.asset_type}` : ""}</span></button>)}</div>)}
              </div>}
            </div>
            <p className="field-help">Separe por vírgula ou espaço. Códigos brasileiros recebem .SA automaticamente.</p>
            {filteredAssetOptions.length > 0 && <button type="button" className="secondary-button universe-button" onClick={useKnownUniverse}>Usar lista de {selectedMarkets.length === 0 ? "todos os ativos" : selectedMarkets.join(" + ").toLowerCase()} ({filteredAssetOptions.length} ativos)</button>}
          </> : <div className="portfolio-inputs">
            <p className="storage-note">{portfolioStorageReady ? authUser ? "Carteira sincronizada com sua conta." : "Carteira salva neste dispositivo." : "Carregando carteira salva…"}</p>
            {authUser && <label className="monitor-toggle"><input type="checkbox" checked={autoMonitor} onChange={(event) => setAutoMonitor(event.target.checked)} /><span>Atualizar carteira automaticamente a cada 15 minutos</span></label>}
            {authUser && <label className="monitor-toggle"><input type="checkbox" checked={browserAlerts} onChange={(event) => void toggleBrowserAlerts(event.target.checked)} /><span>Notificar mudanças relevantes no navegador</span></label>}
            {lastPortfolioRefresh && <p className="field-help">Última atualização da carteira: {lastPortfolioRefresh}.</p>}
            <div className="entry-mode-switch" role="tablist" aria-label="Forma de informar a carteira"><button type="button" className={portfolioEntryMode === "position" ? "mode-tab active" : "mode-tab"} onClick={() => setPortfolioEntryMode("position")}>Posição pronta</button><button type="button" className={portfolioEntryMode === "movements" ? "mode-tab active" : "mode-tab"} onClick={() => setPortfolioEntryMode("movements")}>Movimentações</button></div>
            {portfolioEntryMode === "position" ? <>
            <label>Posições</label>
            {positions.map((position, index) => <div className="position-row" key={index}>
              <div className="position-field"><label htmlFor={`position-ticker-${index}`}>Ativo</label><div className="asset-input-wrap"><input id={`position-ticker-${index}`} value={position.ticker} onFocus={() => setPortfolioSuggestionIndex(index)} onBlur={() => window.setTimeout(() => setPortfolioSuggestionIndex(null), 150)} onChange={(event) => { setPositions((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ticker: event.target.value } : item)); setPortfolioSuggestionIndex(index); }} placeholder="PETR4.SA" autoComplete="off" />{portfolioSuggestionIndex === index && portfolioSuggestions(position.ticker).length > 0 && <div className="suggestions" role="listbox" aria-label={`Sugestões para posição ${index + 1}`}>{portfolioSuggestions(position.ticker).map((asset) => <button type="button" key={asset.ticker} onMouseDown={(event) => event.preventDefault()} onClick={() => choosePortfolioAsset(index, asset.ticker)}><strong>{asset.ticker}</strong><span>{asset.name}</span></button>)}</div>}</div></div>
              <label className="position-field"><span>Quantidade</span><input value={position.quantity} onChange={(event) => setPositions((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, quantity: event.target.value } : item))} placeholder="Ex.: 10" inputMode="decimal" /></label>
              <label className="position-field"><span>Preço médio</span><input value={position.averagePrice} onChange={(event) => setPositions((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, averagePrice: event.target.value } : item))} placeholder="Ex.: 32,50" inputMode="decimal" /></label>
              <button type="button" className="remove-button" onClick={() => removePosition(index)}>Remover</button>
            </div>)}
            <button type="button" className="secondary-button" onClick={() => setPositions((current) => [...current, { ticker: "", quantity: "", averagePrice: "" }])}>+ Adicionar posição</button>
            <p className="field-help">Informe quantidade e preço médio. O preço atual será buscado automaticamente.</p>
            </> : <>
              <label>Movimentações</label>
              {movements.map((movement, index) => <div className="movement-row" key={index}>
                <div className="position-field"><label htmlFor={`movement-ticker-${index}`}>Ativo</label><div className="asset-input-wrap"><input id={`movement-ticker-${index}`} value={movement.ticker} onFocus={() => setMovementSuggestionIndex(index)} onBlur={() => window.setTimeout(() => setMovementSuggestionIndex(null), 150)} onChange={(event) => { setMovements((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ticker: event.target.value } : item)); setMovementSuggestionIndex(index); }} placeholder="PETR4.SA" autoComplete="off" />{movementSuggestionIndex === index && portfolioSuggestions(movement.ticker).length > 0 && <div className="suggestions" role="listbox" aria-label={`Sugestões para movimentação ${index + 1}`}>{portfolioSuggestions(movement.ticker).map((asset) => <button type="button" key={asset.ticker} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseMovementAsset(index, asset.ticker)}><strong>{asset.ticker}</strong><span>{asset.name}</span></button>)}</div>}</div></div>
                <label className="position-field"><span>Operação</span><select value={movement.operation} onChange={(event) => setMovements((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, operation: event.target.value as MovementInput["operation"] } : item))}><option value="buy">Compra</option><option value="sell">Venda</option></select></label>
                <label className="position-field"><span>Quantidade</span><input value={movement.quantity} onChange={(event) => setMovements((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, quantity: event.target.value } : item))} placeholder="Ex.: 10" inputMode="decimal" /></label>
                <label className="position-field"><span>Preço</span><input value={movement.price} onChange={(event) => setMovements((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, price: event.target.value } : item))} placeholder="Ex.: 32,50" inputMode="decimal" /></label>
                {movements.length > 1 && <button type="button" className="remove-button" onClick={() => setMovements((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remover</button>}
              </div>)}
              <button type="button" className="secondary-button" onClick={() => setMovements((current) => [...current, { ticker: "", operation: "buy", quantity: "", price: "" }])}>+ Adicionar movimentação</button>
              <p className="field-help">Registre suas compras e vendas; o preço médio será calculado automaticamente.</p>
            </>}
          </div>}
          <div className="form-row">
            <div>
              <label htmlFor="period">Período</label>
              <select id="period" value={period} onChange={(event) => setPeriod(event.target.value)}>
                <option value="1d">1 dia</option><option value="5d">5 dias</option><option value="1mo">1 mês</option><option value="3mo">3 meses</option><option value="6mo">6 meses</option><option value="1y">1 ano</option><option value="5y">5 anos</option>
              </select>
            </div>
            {mode === "analysis" && <div><label htmlFor="ranking-limit">Ativos no ranking</label><input id="ranking-limit" type="number" min="1" max="100" value={rankingLimit} onChange={(event) => setRankingLimit(event.target.value)} /></div>}
            <label className="check-row"><input type="checkbox" checked={fundamentals} onChange={(event) => setFundamentals(event.target.checked)} /><span>Incluir fundamentos</span></label>
          </div>
          <button className="primary-button" disabled={loading}>{loading ? "Buscando dados…" : "Ver análise"}<span>↗</span></button>
          <p className="form-disclaimer">Análise histórica educativa. Não é recomendação personalizada.</p>
        </form>

        <aside className="side-panel">
          <span className="eyebrow">como ler</span>
          <div className="reading-item"><span className="reading-line green" /><div><strong>Técnico</strong><p>O que o preço fez no período.</p></div></div>
          <div className="reading-item"><span className="reading-line blue" /><div><strong>Fundamentos</strong><p>O que os números da empresa sugerem estudar.</p></div></div>
          <div className="reading-item"><span className="reading-line amber" /><div><strong>Contexto</strong><p>O que as notícias podem estar sinalizando.</p></div></div>
        </aside>
      </section>}

      {activePage === "ranking" && <section ref={universeRef} className="universe-panel" aria-label="Ranking geral de ativos selecionados">
         <div className="universe-heading"><div><span className="eyebrow">{selectedMarkets.length === 0 ? "catálogo global" : selectedMarkets.join(" + ")}</span><h2>Ranking geral</h2></div><div className="universe-actions"><button type="button" className="secondary-button" onClick={loadUniverse} disabled={universeLoading}>{universeLoading ? "Atualizando…" : "Atualizar universo"}</button><button type="button" className="primary-small-button" onClick={loadHistoricalRanking} disabled={historicalRankingLoading}>{historicalRankingLoading ? "Calculando…" : "Calcular ranking técnico"}</button></div></div>
         <p className="universe-intro">O ranking considera os mercados selecionados no filtro global acima. Ativos sem cotação desta fonte aparecem no catálogo para estudo e aguardam dados de preço.</p>
         <section className="current-recommendation-panel" aria-label="Avaliação atual intraday"><div className="universe-heading"><div><span className="eyebrow">cenário atual · candles de 1h</span><h3>Qual ativo merece estudo agora?</h3></div><button type="button" className="primary-small-button" onClick={() => void loadCurrentRecommendation()} disabled={currentRecommendationLoading}>{currentRecommendationLoading ? "Avaliando…" : "Avaliar cenário atual"}</button></div>{currentRecommendationError && <p className="error-box" role="alert">{currentRecommendationError}</p>}{!currentRecommendation && !currentRecommendationLoading && <p className="field-help">Cruza todos os mercados selecionados com dados intraday atuais, qualidade e volume. Nenhuma ordem é criada.</p>}{currentRecommendation && <div className="current-recommendation-result"><strong>{currentRecommendation.recommendation.asset ? `${currentRecommendation.recommendation.asset.ticker} · ${currentRecommendation.recommendation.action}` : "Aguardar confirmação"}</strong><span>{currentRecommendation.recommendation.explanation}</span>{currentRecommendation.recommendation.asset && <small>{currentRecommendation.recommendation.asset.market} · preço {formatMoney(currentRecommendation.recommendation.asset.price)} · score atual {currentRecommendation.recommendation.asset.score.toFixed(1)} · força {currentRecommendation.recommendation.asset.signal_strength} · volume {currentRecommendation.recommendation.asset.volume_ratio.toFixed(2)}x{currentRecommendation.recommendation.asset.historical_directional_probability_pct != null ? ` · probabilidade direcional histórica ${currentRecommendation.recommendation.asset.historical_directional_probability_pct.toFixed(1)}%` : ""}{currentRecommendation.recommendation.asset.historical_expected_return_pct != null ? ` · retorno histórico OOS ${currentRecommendation.recommendation.asset.historical_expected_return_pct.toFixed(2)}%` : ""}</small>}<small>{currentRecommendation.evaluated} ativo(s) avaliados · intervalo 1h · estudo educativo e paper trading somente. Probabilidades são históricas/calibradas, não garantia de rentabilidade.</small>{currentRecommendation.recommendation.examples.length > 0 && <div className="current-recommendation-examples">{currentRecommendation.recommendation.examples.map((example) => <span key={example.ticker}><strong>{example.ticker}</strong> · {example.signal} · {example.positionable && example.position ? `entrada ${formatMoney(example.position.entry)} · stop ${formatMoney(example.position.stop)} · alvo ${formatMoney(example.position.target)}` : "sem confirmação para posicionar"}</span>)}</div>}</div>}</section>
         {currentRecommendation?.recommendation.asset && <section className="current-recommendation-detail" aria-label="Evidências e ativos priorizados"><div className="current-recommendation-detail-columns"><div><strong>Evidências para {currentRecommendation.recommendation.asset.ticker}</strong>{currentRecommendation.recommendation.asset.evidence.length > 0 ? <ul>{currentRecommendation.recommendation.asset.evidence.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="field-help">Sem evidências adicionais disponíveis.</p>}</div><div><strong>Riscos observados</strong>{currentRecommendation.recommendation.asset.risks.length > 0 ? <ul>{currentRecommendation.recommendation.asset.risks.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="field-help">Nenhum risco adicional retornado pela análise.</p>}</div></div>{currentRecommendation.recommendation.candidates.length > 1 && <div className="current-recommendation-candidates"><strong>Outros ativos que passaram pelos critérios</strong>{currentRecommendation.recommendation.candidates.slice(1).map((candidate) => <span key={candidate.ticker}><b>{candidate.ticker}</b> · {candidate.market} · {formatMoney(candidate.price)} · score {candidate.score.toFixed(1)}</span>)}</div>}</section>}
         {universeError && <div className="error-box" role="alert">{universeError}</div>}
        {universeAssets.length > 0 && <><div className="universe-toolbar"><input aria-label="Buscar no ranking geral" value={universeQuery} onChange={(event) => setUniverseQuery(event.target.value)} placeholder="Buscar por ticker, empresa ou setor" /><label className="ranking-limit-field">Ordenar por<select aria-label="Ordenar ranking geral" value={universeSort} onChange={(event) => setUniverseSort(event.target.value as UniverseSort)}><option value="volume_desc">Volume · maior primeiro</option><option value="price_desc">Preço · maior primeiro</option><option value="price_asc">Preço · menor primeiro</option><option value="change_desc">Variação · maior primeiro</option><option value="change_asc">Variação · menor primeiro</option></select></label><span>{visibleUniverse.length} ativos no filtro · mostrando até 100</span></div><div className="universe-list"><div className="universe-row universe-header"><span>#</span><span>Ativo</span><span>Fechamento</span><span>Variação</span><span>Volume</span><span>Valor de mercado</span></div>{visibleUniverse.map((asset, index) => <div className="universe-row asset-context-target" key={asset.ticker} onContextMenu={(event) => openAssetContextMenu(event, asset.ticker)}><span className="ranking-position">{index + 1}</span><div><strong>{asset.ticker}</strong><small>{asset.name} · {asset.subtype}</small></div><span>{formatMoney(asset.close)}</span><span className={asset.change_pct !== null && asset.change_pct >= 0 ? "positive-value" : "negative-value"}>{formatNumber(asset.change_pct, "%")}</span><span>{formatCompact(asset.volume)}</span><span>{formatCompact(asset.market_cap)}</span></div>)}</div></>}
        {historicalRanking && <div className="historical-ranking"><div className="historical-heading"><div><span className="eyebrow">histórico local</span><h3>Ranking técnico do dataset #{historicalRanking.dataset.id}</h3><p className="field-help">{historicalRanking.dataset.assets} ativos · período {historicalRanking.dataset.period} · {historicalRanking.dataset.source} · {historicalRanking.dataset.errors} registro(s) com erro</p></div><div className="ranking-controls"><label className="ranking-limit-field">Mostrar<select value={historicalLimit} onChange={(event) => setHistoricalLimit(event.target.value)}><option value="100">100</option><option value="500">500</option><option value="1000">1.000</option><option value="10000">Todos</option></select></label><label className="ranking-limit-field">Norte<select value={historicalGuidanceFilter} onChange={(event) => setHistoricalGuidanceFilter(event.target.value)}><option value="todos">Todos</option><option value="estudar compra">Estudar compra</option><option value="aguardar">Aguardar</option><option value="alerta de saída">Alerta de saída</option></select></label><label className="ranking-limit-field">Confiança<select value={historicalConfidenceFilter} onChange={(event) => setHistoricalConfidenceFilter(event.target.value)}><option value="todas">Todas</option><option value="alta">Alta</option><option value="média">Média</option><option value="baixa">Baixa</option></select></label><label className="ranking-limit-field">Ordenar por<select aria-label="Ordenar ranking histórico" value={historicalSort} onChange={(event) => setHistoricalSort(event.target.value as HistoricalSort)}><option value="rank">Ranking original</option><option value="price_desc">Preço · maior primeiro</option><option value="price_asc">Preço · menor primeiro</option><option value="score_desc">Score · maior primeiro</option></select></label></div></div><p className="dataset-warning">{historicalRanking.dataset.warning}</p><div className="historical-list"><div className="historical-row historical-header"><span>#</span><span>Ativo</span><span>Último preço</span><span>Score</span><span>Volatilidade</span><span>Drawdown</span><span>Norte educativo</span><span>Confiança</span><span>Estudo</span></div>{visibleHistoricalEntries.map((entry) => <div className="historical-row asset-context-target" key={entry.ticker} onContextMenu={(event) => openAssetContextMenu(event, entry.ticker)}><span className="ranking-position">{entry.rank}</span><div><strong>{entry.ticker}</strong><small className={`classification ${entry.classification}`}>{entry.classification}</small></div><span>{formatMoney(entry.last_price)}</span><span>{entry.score.toFixed(1)}</span><span>{formatNumber(entry.volatility_pct, "%")}</span><span>{formatNumber(entry.max_drawdown_pct, "%")}</span><span className="ranking-guidance">{entry.long_term_operation ?? "aguardar"}</span><span>{entry.long_term_confidence ?? "baixa"}</span><button type="button" className="text-button ranking-study-button" onClick={() => studyRankingAsset(entry.ticker)}>Estudar</button></div>)}</div><p className="field-help">Último preço = fechamento mais recente do dataset importado.</p><p className="field-help">{historicalRanking.ranking.note}</p></div>}
      </section>}

      {activePage === "ranking" && <section className="ml-panel" aria-label="Comparação de cenários do mercado"><div className="ml-panel-heading"><div><span className="eyebrow">{experimentPanelCopy.eyebrow}</span><h2>{experimentPanelCopy.title}</h2><p className="universe-intro">{experimentPanelCopy.description}</p></div><button type="button" className="primary-small-button" onClick={() => void runMlExperiment()} disabled={experimentButtonDisabled(mlExperimentLoading)}>{experimentButtonLabel(mlExperimentLoading, Boolean(historicalRanking))}</button></div>{mlExperimentLoading && <p className="ml-run-status" role="status">{experimentPanelCopy.loading}</p>}{!historicalRanking && !mlExperimentLoading && <p className="field-help">{experimentPanelCopy.empty}</p>}{mlExperimentError && <div className="error-box" role="alert">{mlExperimentError}</div>}{mlExperiment && <><p className="field-help">Histórico #{mlExperiment.dataset.id} · {mlExperiment.dataset.assets} ativos selecionados · custos simulados de 0,1% por mudança de posição.</p>{Object.keys(mlExperiment.report.champions ?? {}).length > 0 ? <div className="ml-list">{Object.entries(mlExperiment.report.champions ?? {}).map(([ticker, champion]) => { const metrics = mlExperiment.report.results?.[ticker]?.[champion]; const confidence = mlExperiment.report.confidence?.[ticker]?.[champion]; return <div className="ml-row asset-context-target" key={ticker} onContextMenu={(event) => openAssetContextMenu(event, ticker)}><strong>{ticker}</strong><span>melhor leitura histórica: <b>{champion}</b></span><span>estabilidade histórica: <b>{formatMlNumber(confidence)}</b></span><span>retorno fora da amostra: <b>{metrics ? formatNumber(metrics.cumulative_return_pct, "%") : "n/d"}</b></span><span>acerto: <b>{metrics ? formatNumber(metrics.hit_rate_pct, "%") : "n/d"}</b></span><span>drawdown: <b>{metrics ? formatNumber(metrics.max_drawdown_pct, "%") : "n/d"}</b></span></div>; })}</div> : <p className="field-help">A comparação respondeu, mas não encontrou leituras suficientes para os ativos selecionados.</p>}<p className="field-help">“Estabilidade histórica” resume as janelas testadas; não é probabilidade de lucro futuro.</p></>}</section>}


      {activePage === "ranking" && mlExperiment?.report.global && <section className="ml-global-panel" aria-label="Comparação histórica entre ativos"><span className="eyebrow">{experimentMonitorCopy.globalEyebrow}</span><h3>{experimentMonitorCopy.globalTitle}</h3><p className="field-help">{experimentMonitorCopy.globalDescription(mlExperiment.report.global.assets, mlExperiment.report.global.observations_per_asset, mlExperiment.report.global.champion ?? "n/d")}</p>{mlExperiment.report.global.champion && <div className="ml-global-metrics"><span>{experimentMonitorCopy.returnLabel}<strong>{formatMlNumber(mlExperiment.report.global.aggregate?.[mlExperiment.report.global.champion]?.cumulative_return_pct, "%")}</strong></span><span>Acerto<strong>{formatMlNumber(mlExperiment.report.global.aggregate?.[mlExperiment.report.global.champion]?.hit_rate_pct, "%")}</strong></span><span>Drawdown<strong>{formatMlNumber(mlExperiment.report.global.aggregate?.[mlExperiment.report.global.champion]?.max_drawdown_pct, "%")}</strong></span><span>{experimentMonitorCopy.confidenceLabel}<strong>{formatMlNumber(mlExperiment.report.global.confidence?.[mlExperiment.report.global.champion])}</strong></span></div>}<small>A comparação compartilha padrões entre ativos, continua experimental e não altera o ranking principal.</small></section>}
      {activePage === "ranking" && mlMonitor && <section className={`ml-monitor-panel ml-monitor-${mlMonitor.status.split(" ").join("-")}`} aria-label={experimentMonitorCopy.ariaLabel}><div><span className="eyebrow">{experimentMonitorCopy.eyebrow}</span><h3>Status da leitura: {mlMonitor.status}</h3><p className="field-help">{experimentMonitorCopy.description(mlMonitor.count)}</p></div><div className="ml-monitor-actions"><button type="button" className="secondary-button" onClick={() => void loadMlMonitor()}>{experimentMonitorCopy.refresh}</button>{mlMonitor.should_retrain && <button type="button" className="primary-small-button" onClick={() => void runMlExperiment()} disabled={mlExperimentLoading}>{mlExperimentLoading ? experimentMonitorCopy.running : experimentMonitorCopy.rerun}</button>}</div><ul className="field-help">{mlMonitor.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>{mlMonitor.latest && <div className="ml-global-metrics"><span>Melhor método atual<strong>{mlMonitor.latest.champion}</strong></span><span>{experimentMonitorCopy.returnLabel}<strong>{formatNumber(mlMonitor.latest.return_pct, "%")}</strong></span><span>{experimentMonitorCopy.confidenceLabel}<strong>{formatNumber(mlMonitor.latest.confidence)}</strong></span>{mlMonitor.previous && <span>Δ retorno<strong>{formatNumber(mlMonitor.deltas.return_pct, "%")}</strong></span>}</div>}<small>Comparação educativa baseada em validação fora da amostra; não envia ordens e não prevê lucro futuro.</small></section>}

      {activePage === "ranking" && Array.isArray(mlExperiment?.report.experimental_blended_ranking) && <section className="ml-blended-panel" aria-label="Comparação educativa com ajuste histórico"><span className="eyebrow">comparação educativa</span><h3>Comparação com ajuste histórico</h3><p className="field-help">O histórico continua com o maior peso. Esta camada acrescenta uma pequena comparação com outros padrões de estudo e não altera o ranking principal.</p><div className="ml-list">{mlExperiment.report.experimental_blended_ranking.map((entry, index) => { const signal = typeof entry.signal === "string" ? entry.signal : "neutro"; const evidence = Array.isArray(entry.evidence) ? entry.evidence : []; const risks = Array.isArray(entry.risks) ? entry.risks : []; return <div className="ml-row ml-blended-row asset-context-target" key={entry.ticker} onContextMenu={(event) => openAssetContextMenu(event, entry.ticker)}><strong>#{index + 1} {entry.ticker}</strong><span>histórico: <b>{formatMlNumber(entry.base_score)}</b></span><span>ajustado: <b>{formatMlNumber(entry.blended_score)}</b></span><span>modelo: <b>{entry.model}</b></span><span>confiança: <b>{formatMlNumber(entry.confidence)}</b></span><span>peso ML: <b>{formatMlNumber(typeof entry.weight === "number" ? entry.weight * 100 : Number(entry.weight) * 100)}%</b></span><span className={`classification ${entry.abstain ? "neutro" : signal.includes("atenção") ? "atenção" : signal.includes("favorável") ? "favorável" : "neutro"}`}>{signal}</span><small>{entry.reason}</small><small><b>Evidências:</b> {evidence.join(" · ")}</small><small><b>Riscos:</b> {risks.join(" · ")}</small><div className="ml-feedback-actions"><span>Como foi o acompanhamento?</span><button type="button" className="text-button" onClick={() => void sendMlFeedback(entry, "confirmado")}>Confirmado</button><button type="button" className="text-button" onClick={() => void sendMlFeedback(entry, "não confirmado")}>Não confirmado</button><button type="button" className="text-button" onClick={() => void sendMlFeedback(entry, "não acompanhado")}>Não acompanhei</button></div></div>; })}</div>{mlFeedbackMessage && <p className="field-help" role="status">{mlFeedbackMessage}</p>}<p className="field-help">Ajuste experimental, educativo e reversível; “abster-se” significa que o sistema não encontrou base suficiente para classificar o ativo. O feedback é usado apenas para medir o estudo e não altera o modelo sozinho.</p></section>}
      {activePage === "ranking" && <LazyPanelBoundary><PredictiveRankingPanel tickers={(historicalRanking?.ranking.entries ?? []).map((entry) => entry.ticker)} /></LazyPanelBoundary>}

      {activePage === "profile" && <section ref={recommendationRef} className="profile-panel" aria-label="Perfil e shortlist educativa">
        <div className="profile-heading"><div><span className="eyebrow">começando com contexto</span><h2>{profileComplete ? "Seu perfil educativo" : "Monte uma shortlist para o seu perfil"}</h2><p className="universe-intro">{profileComplete ? "Suas respostas já estão salvas. Edite somente quando sua situação mudar." : "Responda algumas perguntas e escolha quantos ativos quer estudar. O resultado é uma triagem educativa baseada no histórico local, não uma ordem de compra."}</p></div>{profileComplete && !profileEditing && <button type="button" className="secondary-button" onClick={() => setProfileEditing(true)}>Editar respostas</button>}</div>
        {savedProfile && !recommendation && <div className="profile-summary saved-profile-summary"><strong>Perfil salvo: {savedProfile.name}</strong><span>Compatibilidade com renda variável: {savedProfile.equity_compatibility}</span></div>}
        <form className="profile-form" onSubmit={loadRecommendations}>
          <label>Capital para estudo (R$)<input type="number" min="0" step="0.01" value={profileForm.capital_brl} onChange={(event) => setProfileForm({ ...profileForm, capital_brl: event.target.value })} placeholder="Ex.: 10000" /></label>
          <label>Horizonte<select disabled={profileComplete && !profileEditing} value={profileForm.horizon_years} onChange={(event) => setProfileForm({ ...profileForm, horizon_years: event.target.value })}><option value="1">Até 1 ano</option><option value="3">1 a 3 anos</option><option value="5">3 a 5 anos</option><option value="10">Mais de 5 anos</option></select></label>
          <label>Tolerância a queda de 30%<select disabled={profileComplete && !profileEditing} value={profileForm.loss_tolerance} onChange={(event) => setProfileForm({ ...profileForm, loss_tolerance: event.target.value })}><option value="1">Ficaria muito preocupado</option><option value="3">Aguardaria com cautela</option><option value="5">Aceitaria a oscilação</option></select></label>
          <label>Experiência<select disabled={profileComplete && !profileEditing} value={profileForm.experience} onChange={(event) => setProfileForm({ ...profileForm, experience: event.target.value })}><option value="1">Estou começando</option><option value="3">Já invisto um pouco</option><option value="5">Tenho bastante experiência</option></select></label>
          <label>Necessidade de resgate<select disabled={profileComplete && !profileEditing} value={profileForm.liquidity_need} onChange={(event) => setProfileForm({ ...profileForm, liquidity_need: event.target.value })}><option value="1">Quase nunca</option><option value="3">Talvez precise</option><option value="5">Posso precisar logo</option></select></label>
          <label>Quantidade de ativos<select disabled={profileComplete && !profileEditing} value={profileForm.limit} onChange={(event) => setProfileForm({ ...profileForm, limit: event.target.value })}><option value="3">3 ativos</option><option value="5">5 ativos</option><option value="10">10 ativos</option><option value="20">20 ativos</option></select></label>
          <label className="check-row"><input disabled={profileComplete && !profileEditing} type="checkbox" checked={profileForm.emergency_fund} onChange={(event) => setProfileForm({ ...profileForm, emergency_fund: event.target.checked })} /><span>Tenho reserva de emergência</span></label>
          <label className="check-row"><input disabled={profileComplete && !profileEditing} type="checkbox" checked={profileForm.high_debt} onChange={(event) => setProfileForm({ ...profileForm, high_debt: event.target.checked })} /><span>Tenho dívidas caras ou atrasadas</span></label>
          {(!profileComplete || profileEditing) && <button className="primary-small-button" disabled={recommendationLoading}>{recommendationLoading ? "Calculando…" : profileComplete ? "Atualizar shortlist" : "Ver shortlist educativa"}</button>}
        </form>
        {recommendation && <div className="recommendation-result"><div className="profile-summary"><strong>Perfil educativo: {recommendation.profile.name}</strong><span>Compatibilidade com renda variável: {recommendation.profile.equity_compatibility}</span></div>{recommendation.profile.reasons.map((reason) => <p className="field-help" key={reason}>{reason}</p>)}{recommendation.ranking.entries.length > 0 ? <div className="ranking-list">{recommendation.ranking.entries.map((entry) => <div className="ranking-row" key={entry.ticker}><span className="ranking-position">{entry.rank}</span><strong>{entry.ticker}</strong><span>{formatMoney(entry.last_price)}</span><span>{entry.score.toFixed(1)} pontos</span><span className={`classification ${entry.classification}`}>{entry.classification}</span></div>)}</div> : <p className="dataset-warning">Nenhum ativo foi selecionado pelos filtros de segurança do perfil. Priorize reserva, dívidas e educação financeira antes de assumir mais risco.</p>}<p className="field-help">{recommendation.profile.warning} Dataset: {recommendation.dataset.source}.</p></div>}
      </section>}

      {activePage === "profile" && authUser && <LazyPanelBoundary><PaperMonitorPreferences /></LazyPanelBoundary>}
      {activePage === "profile" && authUser && <LazyPanelBoundary><WhatsAppConnectionSettings /></LazyPanelBoundary>}
      {activePage === "binance" && authUser && <section className="profile-panel"><div className="profile-heading"><div><span className="eyebrow">ambiente de simulação da corretora</span><h2>Binance Spot Testnet</h2></div></div><p className="field-help">Acesse saldo virtual e faça ordens manuais de teste. As operações deste ambiente não são ordens reais e não são executadas automaticamente pelo monitor.</p><BinanceTestnetPanel /></section>}
      {activePage === "binance-live" && authUser && <section className="profile-panel"><div className="profile-heading"><div><span className="eyebrow">conta de produção</span><h2>Binance Real</h2></div></div><p className="field-help">Esta tela usa uma integração e credenciais separadas da Testnet. Ela continua bloqueada até as duas flags de produção e os limites serem configurados no backend.</p><BinanceLivePanel /></section>}
      {activePage === "profile" && authUser && <LazyPanelBoundary><AccountDetailsPanel onAccountSaved={(account: AccountDetails) => setAuthUser((current) => current ? { ...current, display_name: account.display_name, phone: account.phone } : current)} onPasswordChanged={() => void logout()} /></LazyPanelBoundary>}
      {activePage === "profile" && authUser && <LazyPanelBoundary><AccountNotificationHistory /></LazyPanelBoundary>}

      {activePage === "intraday" && <>
      <section className="daytrade-panel" aria-label="Simulação de day trade"><div><span className="eyebrow">modo simulação</span><h2>Estudo intraday</h2><p className="universe-intro">Use candles, VWAP, médias, RSI e ATR para estudar um cenário. Nenhuma ordem é enviada.</p></div><form className="daytrade-form" onSubmit={runDayTrade}><label>Ativo<div className="asset-input-wrap"><input value={dayTradeTicker} onFocus={() => setDayTradeSuggestionOpen(true)} onBlur={() => window.setTimeout(() => setDayTradeSuggestionOpen(false), 150)} onChange={(event) => { setDayTradeTicker(event.target.value); setDayTradeSuggestionOpen(true); }} placeholder="PETR4.SA ou NU" autoComplete="new-password" name="daytrade-ticker" />{dayTradeSuggestionOpen && dayTradeSuggestions.length > 0 && <div className="suggestions" role="listbox" aria-label="Sugestões de ativo para Day Trade">{dayTradeSuggestions.map((asset) => <button type="button" key={asset.ticker} onMouseDown={(event) => event.preventDefault()} onClick={() => { setDayTradeTicker(asset.ticker); setDayTradeSuggestionOpen(false); }}><strong>{asset.ticker}</strong><span>{asset.name}</span></button>)}</div>}</div></label><label>Janela<select value={dayTradePeriod} onChange={(event) => setDayTradePeriod(event.target.value)}><option value="1d">1 dia</option><option value="5d">5 dias</option></select></label><label>Capital<input type="number" min="1" step="0.01" value={dayTradeCapital} onChange={(event) => setDayTradeCapital(event.target.value)} placeholder="Ex.: 10000" inputMode="decimal" /></label><label>Intervalo<select value={dayTradeInterval} onChange={(event) => setDayTradeInterval(event.target.value)}><option value="1m">1 minuto</option><option value="5m">5 minutos</option><option value="15m">15 minutos</option><option value="1h">1 hora</option></select></label><label>Risco (%)<input type="number" min="0.1" max="10" step="0.1" value={dayTradeRiskPct} onChange={(event) => setDayTradeRiskPct(event.target.value)} /></label><label>Stop<select value={dayTradeStopAtr} onChange={(event) => setDayTradeStopAtr(event.target.value)}><option value="1">1 ATR</option><option value="2">2 ATR</option><option value="3">3 ATR</option></select></label><label>Alvo<select value={dayTradeTargetRatio} onChange={(event) => setDayTradeTargetRatio(event.target.value)}><option value="1.5">1,5x risco</option><option value="2">2x risco</option><option value="3">3x risco</option></select></label><label>Custos<select value={dayTradeCostPct} onChange={(event) => setDayTradeCostPct(event.target.value)}><option value="0">0%</option><option value="0.1">0,1%</option><option value="0.2">0,2%</option></select></label><label>Limite diário<select value={dayTradeDailyLossPct} onChange={(event) => setDayTradeDailyLossPct(event.target.value)}><option value="1">1% capital</option><option value="2">2% capital</option><option value="3">3% capital</option></select></label><label className="daytrade-auto-toggle"><input type="checkbox" checked={dayTradeAutoRefresh} onChange={(event) => setDayTradeAutoRefresh(event.target.checked)} /><span>Atualizar automaticamente</span></label><button className="primary-small-button" disabled={dayTradeLoading}>{dayTradeLoading ? "Lendo candles…" : "Simular cenário"}</button></form>{dayTradeError && <div className="error-box">{dayTradeError}{dayTradeRecovery && <div className="daytrade-recovery-actions"><button type="button" className="secondary-button" onClick={() => { setDayTradePeriod("5d"); setDayTradeError(""); }}>Tentar janela de 5 dias</button><button type="button" className="text-button" onClick={() => { setTickers(dayTradeTicker); setMode("analysis"); setActivePage("analysis"); setDayTradeError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Abrir análise histórica</button></div>}</div>}{dayTrade && <div className="daytrade-result"><div className="daytrade-signal"><span className={`classification ${dayTrade.snapshot.signal === "aguardar" ? "neutro" : dayTrade.snapshot.signal === "compra" ? "favorável" : "atenção"}`}>{dayTrade.snapshot.signal}</span><strong>{dayTrade.ticker}</strong><span>{dayTrade.snapshot.trend} · força {dayTrade.snapshot.signal_strength} · R$ {dayTrade.snapshot.last_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span></div><DecisionCard title="Curto prazo" guidance={dayTrade.decision_guidance?.intraday} /><p className="daytrade-data-meta">Dados até {formatIntradayDate(dayTrade.snapshot.last_timestamp)}{isIntradayStale(dayTrade.snapshot.last_timestamp) ? " · atualização possivelmente atrasada" : ""}</p>{dayTradeAutoRefresh && dayTradeNextRefresh !== null && <p className="daytrade-refresh-meta">Próxima atualização em {Math.floor(dayTradeNextRefresh / 60)}:{String(dayTradeNextRefresh % 60).padStart(2, "0")}</p>}<div className="daytrade-metrics"><span>VWAP<strong>{dayTrade.snapshot.vwap ? dayTrade.snapshot.vwap.toFixed(2) : "n/d"}</strong></span><span>EMA 9<strong>{dayTrade.snapshot.ema_fast ? dayTrade.snapshot.ema_fast.toFixed(2) : "n/d"}</strong></span><span>EMA 21<strong>{dayTrade.snapshot.ema_slow ? dayTrade.snapshot.ema_slow.toFixed(2) : "n/d"}</strong></span><span>RSI<strong>{dayTrade.snapshot.rsi ? dayTrade.snapshot.rsi.toFixed(1) : "n/d"}</strong></span><span>ATR<strong>{dayTrade.snapshot.atr ? dayTrade.snapshot.atr.toFixed(2) : "n/d"}</strong></span><span>Volume<strong>{dayTrade.snapshot.volume_ratio ? `${dayTrade.snapshot.volume_ratio.toFixed(2)}x` : "n/d"}</strong></span></div><div className="daytrade-chart"><span className="eyebrow">movimento recente</span><IntradayChart candles={dayTrade.snapshot.candles} levels={dayTrade.risk_plan ? [{ label: "entrada", value: dayTrade.risk_plan.entry_price, color: "#2563eb" }, { label: "stop", value: dayTrade.risk_plan.stop_price, color: "#dc2626" }, { label: "alvo", value: dayTrade.risk_plan.target_price, color: "#16a34a" }] : []} /></div>{dayTrade.risk_plan && <div className="risk-plan"><strong>Plano de risco simulado</strong><span>{dayTrade.risk_plan.quantity} unidade(s) · stop R$ {dayTrade.risk_plan.stop_price.toFixed(2)} · alvo R$ {dayTrade.risk_plan.target_price.toFixed(2)} · perda máxima R$ {dayTrade.risk_plan.max_loss.toFixed(2)} · custos R$ {dayTrade.risk_plan.estimated_cost.toFixed(2)} · limite diário R$ {dayTrade.risk_plan.daily_loss_limit.toFixed(2)} · até {dayTrade.risk_plan.suggested_trade_limit} operação(ões)</span></div>}<ul className="field-help">{dayTrade.snapshot.explanation.map((item) => <li key={item}>{item}</li>)}</ul><p className="dataset-warning">{dayTrade.warning}</p></div>}</section><section className="daytrade-history" aria-label="Histórico de simulações"><div className="daytrade-history-heading"><div><span className="eyebrow">memória de estudo</span><h3>Últimas simulações</h3></div><button type="button" className="text-button" onClick={() => setDayTradeHistory([])}>Limpar histórico</button></div><div className="daytrade-history-list">{dayTradeHistory.map((item) => <div className="daytrade-history-row" key={item.id}><strong>{item.ticker}</strong><span className={`classification ${item.signal === "compra" ? "favorável" : item.signal === "venda" ? "atenção" : "neutro"}`}>{item.signal}</span><span>{item.trend} · {item.strength}</span><span>R$ {item.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span><small>{item.interval} · {formatIntradayDate(item.created_at)}</small></div>)}</div><p className="field-help">Histórico salvo na conta quando você está logado; não representa resultado financeiro realizado.</p></section>
      {dayTrade && <section className={`daytrade-session-banner daytrade-session-${dayTrade.data_trust.session_status ?? "unknown"}`} aria-label="Status do pregão"><strong>Sessão: {formatSessionStatus(dayTrade.data_trust.session_status)}</strong><span>Janela educativa: ações das 09:00 às 17:00 · criptoativos 24h · nenhum envio de ordem real.</span></section>}
      {dailyHealth && <section className="daily-health-panel" aria-label="Saúde diária das fontes"><div><span className="eyebrow">saúde operacional</span><h3>Resumo do dia</h3></div><div className="daily-health-metrics"><span>Intraday<strong>{dailyHealth.intraday.assets_ready}/{dailyHealth.intraday.assets_observed} prontos</strong></span><span>Cobertura<strong>{dailyHealth.intraday.coverage_pct.toFixed(0)}%</strong></span><span>Clear<strong>{dailyHealth.clear_source.samples} amostras · {dailyHealth.clear_source.success_rate_pct.toFixed(0)}%</strong></span><span>Alertas<strong>{dailyHealth.notifications.delivery_failures} falhas</strong></span></div><p>{dailyHealth.findings.join(" · ")}</p><button type="button" className="secondary-button" onClick={() => void exportDailyHealth()}>Exportar relatório diário (CSV)</button></section>}
      {marketCalendar && <section className="daily-health-panel market-calendar-panel" aria-label="Calendário de negociação"><div><span className="eyebrow">calendário de negociação</span><h3>Hoje: {marketCalendar.session.label}</h3></div><p>{marketCalendar.session.date} · janela educativa {marketCalendar.session.open}–{marketCalendar.session.close} · status: {formatSessionStatus(marketCalendar.session.status)}</p>{marketCalendar.events.filter((event) => event.date >= marketCalendar.session.date).slice(0, 3).map((event) => <small key={event.date}>{event.date} · {event.label}</small>)}</section>}
      </>}

      {activePage === "intraday" && dayTrade && <section className="ai-study-panel" aria-label="Explicação educativa do intraday"><span className="eyebrow">tutor de IA</span><h3>Entenda este cenário</h3><p className="field-help">A IA interpreta os candles e indicadores desta simulação, sem emitir ordem.</p><button type="button" className="secondary-button ai-explain-button" onClick={() => void explainDayTradeWithAi()} disabled={aiLoadingTicker === `intraday:${dayTrade.ticker}`}>{aiLoadingTicker === `intraday:${dayTrade.ticker}` ? "IA lendo candles…" : "Explicar intraday com IA"}</button>{aiErrors[`intraday:${dayTrade.ticker}`] && <p className="ai-explanation-error">{aiErrors[`intraday:${dayTrade.ticker}`]}</p>}{aiExplanations[`intraday:${dayTrade.ticker}`] && <div className="ai-explanation"><span className="eyebrow">resposta educativa · {aiExplanations[`intraday:${dayTrade.ticker}`].model}</span><p>{aiExplanations[`intraday:${dayTrade.ticker}`].text}</p><small>Baseado nos dados desta simulação; não é recomendação financeira personalizada.</small></div>}</section>}

      {activePage === "analysis" && payload?.portfolio && <section className="ai-study-panel" aria-label="Explicação educativa da carteira"><span className="eyebrow">tutor de IA</span><h3>Entenda sua carteira</h3><p className="field-help">A IA resume concentração, resultado e lacunas dos dados disponíveis, sem emitir ordem.</p><button type="button" className="secondary-button ai-explain-button" onClick={() => void explainPortfolioWithAi()} disabled={aiLoadingTicker === "portfolio"}>{aiLoadingTicker === "portfolio" ? "IA analisando carteira…" : "Explicar carteira com IA"}</button>{aiErrors.portfolio && <p className="ai-explanation-error">{aiErrors.portfolio}</p>}{aiExplanations.portfolio && <div className="ai-explanation"><span className="eyebrow">resposta educativa · {aiExplanations.portfolio.model}</span><p>{aiExplanations.portfolio.text}</p><small>Baseado nos dados desta leitura; não é recomendação financeira personalizada.</small></div>}</section>}

      {activePage === "analysis" && error && <div className="error-box" role="alert">{error}</div>}

      {activePage === "analysis" && payload && <section ref={resultsRef} className="results" aria-label="Resultados">
        <div className="results-heading"><div><span className="eyebrow">leitura encontrada</span><h2>Seu ponto de partida</h2></div><div className="results-actions"><span className="result-count">{payload.analysis.results.length} ativos analisados</span><button type="button" className="secondary-button" onClick={() => void loadNews(true)} disabled={newsLoading}>{newsLoading ? "Atualizando notícias…" : "Atualizar notícias"}</button></div></div>
        {newsError && <div className="error-box" role="alert">{newsError}</div>}
        {newsPayload && <div className="news-panel"><div className="news-heading"><div><span className="eyebrow">contexto de cenário</span><h2>Notícias relacionadas</h2></div><span className="field-help">snapshot #{newsPayload.snapshot_id}</span></div>{newsPayload.alerts.length > 0 && <div className="dataset-warning">Mudança de contexto detectada: {newsPayload.alerts.map((alert) => `${alert.ticker} passou de ${alert.previous_context} para ${alert.current_context}`).join("; ")}</div>}<div className="news-summary">{Object.entries(newsPayload.summary).map(([ticker, summary]) => <div className="news-summary-card" key={ticker}><strong>{ticker}</strong><span className={`classification ${summary.net_context}`}>{summary.net_context}</span><small>{summary.positive_count} positivas · {summary.negative_count} negativas · {summary.uncertain_count} incertas</small></div>)}</div>{newsPayload.items.length > 0 && <div className="news-filters"><label>Impacto<select value={newsImpactFilter} onChange={(event) => setNewsImpactFilter(event.target.value)}><option value="todos">Todos</option><option value="positivo">Positivo</option><option value="negativo">Negativo</option><option value="incerto">Incerto</option></select></label><label>Fonte<select value={newsSourceFilter} onChange={(event) => setNewsSourceFilter(event.target.value)}><option value="todas">Todas</option>{newsSources.map((source) => <option key={source} value={source}>{source}</option>)}</select></label><span>{filteredNewsItems.length} notícia(s) relacionada(s) · exibindo até 24</span></div>}{newsPayload.items.length > 0 && filteredNewsItems.length > 0 ? <div className="news-list">{filteredNewsItems.slice(0, 24).map((item) => <a href={item.link} target="_blank" rel="noreferrer" className="news-item" key={`${item.source}-${item.link}-${item.title}`}>{item.image_url && <img src={item.image_url} alt="" loading="lazy" /> }<div><strong>{item.title}</strong><span>{item.source} · {item.classification.impact}</span></div></a>)}</div> : <div className="news-empty">{newsPayload.items.length > 0 ? "Nenhuma notícia corresponde aos filtros escolhidos." : "Nenhuma manchete recente teve vínculo suficiente com os ativos desta leitura. Isso não significa ausência de notícias no mercado; apenas não houve correspondência segura pelo ticker ou nome."}</div>}{Object.keys(newsPayload.errors).length > 0 && <p className="field-help">Fontes com erro: {Object.entries(newsPayload.errors).map(([source, message]) => `${source}: ${message}`).join("; ")}</p>}</div>}
        {payload.educational_recommendation && <LazyPanelBoundary><EducationalRecommendationPanel recommendation={payload.educational_recommendation} /></LazyPanelBoundary>}
        <div className="result-grid">
          {payload.analysis.results.map((result) => <article className="result-card" key={result.ticker}>
            <div className="result-card-top"><h3 className="asset-context-target" onContextMenu={(event) => openAssetContextMenu(event, result.ticker)}>{result.ticker}</h3><span className={`classification ${result.score.classification}`}>{result.score.classification}</span></div>
            <div className="score-line"><strong>{result.score.total.toFixed(1)}</strong><span>/ 100 score histórico</span></div>
            <div className="metric-grid"><div><span>Retorno</span><strong>{formatNumber(result.metrics.return_pct, "%")}</strong></div><div><span>Volatilidade</span><strong>{formatNumber(result.metrics.volatility_pct, "%")}</strong></div><div><span>Drawdown</span><strong>{formatNumber(result.metrics.max_drawdown_pct, "%")}</strong></div></div>
            <PriceChart prices={result.chart_prices ?? []} />
            {fundamentals && result.fundamentals?.company_name && <div className="company-identity"><strong>{result.fundamentals.company_name}</strong><span>{result.fundamentals.sector ?? "Setor não informado"}{result.fundamentals.industry ? ` · ${result.fundamentals.industry}` : ""}</span></div>}
            {fundamentals && <div className="fundamental-strip"><span>P/L {formatNumber(result.fundamentals?.trailing_pe)}</span><span>P/VP {formatNumber(result.fundamentals?.price_to_book)}</span><span>DY {formatNumber(result.fundamentals?.dividend_yield_pct, "%")}</span><span>D/P {formatNumber(result.fundamentals?.debt_to_equity)}</span></div>}
            {fundamentals && result.fundamentals?.financial_data && <div className="financial-strip"><span>Receita<strong>{formatCompact(result.fundamentals.financial_data.revenue)}</strong></span><span>EBITDA<strong>{formatCompact(result.fundamentals.financial_data.ebitda)}</strong></span><span>Lucro<strong>{formatCompact(result.fundamentals.financial_data.net_income)}</strong></span><span>Caixa op.<strong>{formatCompact(result.fundamentals.financial_data.operating_cash_flow)}</strong></span></div>}
            {fundamentals && result.fundamentals && <p className="fundamental-source">Fonte dos fundamentos: {result.fundamentals.source}{result.fundamentals.financial_history?.length ? ` · demonstrações até ${result.fundamentals.financial_history[result.fundamentals.financial_history.length - 1].period ?? "período não informado"}` : ""}</p>}
            {fundamentals && result.fundamentals && result.fundamentals.warnings && result.fundamentals.warnings.length > 0 && <p className="fundamental-warning">Fundamentos: {result.fundamentals.warnings.join("; ")}. A análise técnica continua disponível.</p>}
            {payload.educational_context?.[result.ticker] && <LazyPanelBoundary><AssetStudyPanel context={payload.educational_context[result.ticker]} /></LazyPanelBoundary>}
            {result.company_education && <div className="company-education"><span className="eyebrow">aprenda com a leitura</span><strong>{result.company_education.summary}</strong><div><b>Como interpretar</b><ul>{result.company_education.what_it_means.map((item) => <li key={item}>{item}</li>)}</ul></div>{result.company_education.strengths.length > 0 && <div><b>Pontos favoráveis observados</b><ul>{result.company_education.strengths.map((item) => <li key={item}>{item}</li>)}</ul></div>}<div><b>Pontos de atenção</b><ul>{result.company_education.attention_points.map((item) => <li key={item}>{item}</li>)}</ul></div>{result.company_education.missing_data.length > 0 && <div><b>Dados ausentes</b><ul>{result.company_education.missing_data.map((item) => <li key={item}>{item}</li>)}</ul></div>}<small>{result.company_education.note}</small></div>}
            {payload.peer_comparison?.[result.ticker] && <div className="peer-comparison"><span className="eyebrow">comparação setorial</span><strong>{payload.peer_comparison[result.ticker].sector ?? "Setor não informado"}</strong>{payload.peer_comparison[result.ticker].peers.length > 0 ? <><span>Ativos semelhantes nesta consulta: {payload.peer_comparison[result.ticker].peers.join(", ")}</span><span>Score do ativo: {payload.peer_comparison[result.ticker].score?.toFixed(1)} · média dos pares: {payload.peer_comparison[result.ticker].peer_average_score?.toFixed(1)}</span></> : <span>{payload.peer_comparison[result.ticker].note}</span>}</div>}
            {payload.integrated?.[result.ticker] && <div className="integrated-assessment"><div><span className="eyebrow">leitura integrada</span><strong>{payload.integrated[result.ticker].score.toFixed(1)}/100 · {payload.integrated[result.ticker].stance}</strong><small>Confiança educativa: {payload.integrated[result.ticker].confidence} · cobertura dos dados: {payload.integrated[result.ticker].data_coverage_pct.toFixed(0)}%</small></div><p><b>Sinais:</b> {payload.integrated[result.ticker].evidence.join(" · ")}</p><p><b>Qualidade:</b> {payload.integrated[result.ticker].data_quality.join(" · ")}</p>{payload.integrated[result.ticker].conflicts.length > 0 && <p><b>Conflitos ou lacunas:</b> {payload.integrated[result.ticker].conflicts.join(" · ")}</p>}<small>{payload.integrated[result.ticker].note}</small><button type="button" className="secondary-button ai-explain-button" onClick={() => void explainWithAi(result)} disabled={aiLoadingTicker === result.ticker}>{aiLoadingTicker === result.ticker ? "IA lendo os dados…" : "Explicar com IA"}</button>{aiErrors[result.ticker] && <p className="ai-explanation-error">{aiErrors[result.ticker]}</p>}{aiExplanations[result.ticker] && <div className="ai-explanation"><span className="eyebrow">tutor de IA · {aiExplanations[result.ticker].model}</span><p>{aiExplanations[result.ticker].text}</p><small>Resposta baseada nos dados desta leitura; não é recomendação financeira personalizada.</small></div>}</div>}
            <div className="decision-grid"><DecisionCard title="Longo prazo" guidance={result.decision_guidance?.long_term} /><DecisionCard title="Curto prazo" guidance={result.decision_guidance?.intraday} /></div>
            {result.guidance.length > 0 && <div className="guidance-box"><span className="eyebrow">como interpretar</span><ul>{result.guidance.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
            <p className="data-line">{result.observations} observações · {result.source} · atualizado até {formatDate(result.last_date)}</p>
            {result.data_warnings.length > 0 && <p className="warning-line">Atenção: {result.data_warnings[0]}</p>}
          </article>)}
        </div>
        {payload.ranking && payload.ranking.entries.length > 0 && <div className="ranking-result"><div><span className="eyebrow">comparação</span><h2>Ranking dos ativos analisados</h2></div><div className="ranking-list">{payload.ranking.entries.map((entry) => <div className="ranking-row" key={entry.ticker}><span className="ranking-position">{entry.rank}</span><strong className="asset-context-target" onContextMenu={(event) => openAssetContextMenu(event, entry.ticker)}>{entry.ticker}</strong><span>{entry.score.toFixed(1)} pontos</span><span className={`classification ${entry.classification}`}>{entry.classification}</span></div>)}</div><p className="field-help">O ranking compara apenas os ativos desta consulta com base em histórico, risco e consistência. Não é recomendação personalizada.</p></div>}
        {payload.portfolio && <div className="portfolio-result"><div><span className="eyebrow">minha carteira</span><h2>Valor atual: R$ {payload.portfolio.total_value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</h2></div>{monitoringAlerts.length > 0 && <div className="monitoring-alerts"><span className="eyebrow">mudanças desde a última leitura</span>{monitoringAlerts.map((alert) => <p className={alert.severity === "atenção" ? "alert-attention" : "alert-info"} key={`${alert.ticker}-${alert.message}`}><strong>{alert.ticker}</strong> · {alert.message}</p>)}</div>}<div className="holding-list"><div className="holding-row holding-header"><span>Ativo</span><span>Qtd.</span><span>Preço médio</span><span>Preço atual</span><span>Resultado</span><span>Alocação</span></div>{payload.portfolio.holdings.map((holding) => <div className="holding-row" key={holding.ticker}><strong>{holding.ticker}</strong><span>{holding.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}</span><span>R$ {holding.average_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span><span>R$ {holding.current_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span><span className={holding.return_pct >= 0 ? "positive-value" : "negative-value"}>{holding.return_pct.toFixed(1)}%</span><span className={holding.concentration_warning ? "concentration-value" : ""}>{holding.allocation_pct.toFixed(1)}%{holding.concentration_warning ? " · atenção" : ""}</span></div>)}</div><p className="field-help">Atenção de concentração aparece quando um ativo supera 40% da carteira; isso não é uma recomendação automática.</p>{payload.portfolio.errors && Object.keys(payload.portfolio.errors).length > 0 && <div className="portfolio-errors"><strong>Ativos sem cotação</strong><ul>{Object.entries(payload.portfolio.errors).map(([ticker, message]) => <li key={ticker}><strong>{ticker}</strong>: {message}</li>)}</ul></div>}{payload.portfolio_review && payload.portfolio_review.points.length > 0 && <div className="review-box"><span className="eyebrow">pontos para revisar</span>{payload.portfolio_review.points.map((point) => <div className="review-point" key={point.ticker}><strong>{point.ticker}</strong><span className={`review-severity ${point.severity}`}>{point.severity}</span><p>{point.reasons.join("; ")}</p></div>)}<p className="field-help">{payload.portfolio_review.note}</p></div>}</div>}
        {Object.keys(payload.analysis.errors).length > 0 && <div className="warning-line results-warning"><strong>Ativos não analisados</strong><p>Confira os códigos e a fonte dos dados:</p><ul>{Object.entries(payload.analysis.errors).map(([ticker, message]) => <li key={ticker}><strong>{ticker}</strong>: {message}</li>)}</ul></div>}
      </section>}

      {activePage === "analysis" && payload && payload.analysis.results.length > 0 && !payload.portfolio && <section className="ai-study-panel" aria-label="Pergunta educativa sobre ativo"><span className="eyebrow">tutor de IA</span><h3>Tem uma pergunta sobre o ativo?</h3><div className="ai-question-row"><label>Ativo<select value={aiQuestionTicker || payload.analysis.results[0].ticker} onChange={(event) => setAiQuestionTicker(event.target.value)}>{payload.analysis.results.map((result) => <option key={result.ticker} value={result.ticker}>{result.ticker}</option>)}</select></label><label className="ai-question-field">Pergunta<input value={aiQuestion} onChange={(event) => setAiQuestion(event.target.value)} maxLength={500} placeholder="Ex.: quais dados devo estudar primeiro?" /></label><button type="button" className="primary-small-button" onClick={() => void askAboutAsset()} disabled={!aiQuestion.trim() || aiLoadingTicker === `question:${aiQuestionTicker || payload.analysis.results[0].ticker}`}>{aiLoadingTicker === `question:${aiQuestionTicker || payload.analysis.results[0].ticker}` ? "IA respondendo…" : "Perguntar"}</button></div>{(() => { const key = `question:${aiQuestionTicker || payload.analysis.results[0].ticker}`; return <>{aiErrors[key] && <p className="ai-explanation-error">{aiErrors[key]}</p>}{aiExplanations[key] && <div className="ai-explanation"><span className="eyebrow">resposta educativa · {aiExplanations[key].model}</span><p>{aiExplanations[key].text}</p><small>Resposta baseada nos dados desta leitura; não é recomendação financeira personalizada.</small></div>}</>; })()}</section>}

      {activePage === "analysis" && Object.values(aiExplanations ?? {}).some((explanation) => (explanation.sources ?? []).length > 0) && <section className="ai-sources-panel" aria-label="Fontes usadas pela IA"><span className="eyebrow">rastreabilidade</span><h3>Fontes entregues ao tutor</h3>{Object.values(aiExplanations ?? {}).flatMap((explanation) => explanation.sources ?? []).map((source, index) => <a href={source.link} target="_blank" rel="noreferrer" key={`${source.link}-${index}`}><strong>{source.title}</strong><span>{source.source}</span></a>)}<small>A IA recebeu somente estas referências de contexto; confirme o conteúdo original antes de estudar o ativo.</small></section>}

      {activePage === "analysis" && aiHistory.length > 0 && <section className="ai-history-panel" aria-label="Histórico do tutor de IA"><div className="ai-history-heading"><div><span className="eyebrow">memória local</span><h3>Últimas conversas com o tutor</h3></div><button type="button" className="text-button" onClick={() => setAiHistory([])}>Limpar histórico</button></div>{aiHistory.slice(0, 5).map((item) => <details key={item.id}><summary><strong>{item.ticker}</strong> · {item.question}</summary><p>{item.text}</p><small>{new Date(item.created_at).toLocaleString("pt-BR")} · resposta educativa</small></details>)}</section>}

      {payload?.portfolio && <section className="portfolio-chart-panel" aria-label="Distribuição visual da carteira"><div><span className="eyebrow">visão visual</span><h2>Como sua carteira está distribuída</h2></div><AllocationChart holdings={payload.portfolio.holdings} /></section>}

      {activePage === "intraday" && <section ref={paperPanelRef} className="paper-panel" aria-label="Paper trading"><div><span className="eyebrow">simulação local</span><h3>Paper trading</h3><p className="field-help">Registre compras e vendas fictícias usando o último preço do estudo intraday. Nenhuma ordem é enviada para corretora.</p></div>{authUser && paperSession && <SessionDisciplinePanel session={paperSession} dataReady={dayTradeDataReady} />}{!authUser ? <p className="field-help">Entre na conta para salvar a conta simulada.</p> : !paperAccount ? <div className="paper-setup"><label>Capital inicial<input type="number" min="1" step="0.01" value={paperCapital} onChange={(event) => setPaperCapital(event.target.value)} /></label><button type="button" className="primary-small-button" onClick={() => void resetPaperAccount()} disabled={paperLoading}>{paperLoading ? "Criando…" : "Iniciar conta simulada"}</button></div> : <><div className="paper-metrics"><span>Caixa<strong>R$ {paperAccount.cash.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>P/L realizado<strong className={paperAccount.realized_pnl >= 0 ? "positive-value" : "negative-value"}>R$ {paperAccount.realized_pnl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>Taxas<strong>R$ {paperAccount.total_fees.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></span><span>Operações<strong>{paperAccount.trades.length}</strong></span></div>{dayTrade && paperValuation && <PaperTradeChecklist dataReady={dayTradeDataReady} hasPlan={dayTradePlanReady} hasThesis={dayTradeThesisReady} preflightReady={dayTradePreflight?.ready ?? false} acknowledged={paperChecklistAccepted} onAcknowledgeChange={setPaperChecklistAccepted} />}<label className="paper-risk-override"><input type="checkbox" checked={paperRiskOverride} onChange={(event) => setPaperRiskOverride(event.target.checked)} /> Permitir esta simulação fora do limite de risco, somente para estudo</label><div className="paper-order-form"><label>Quantidade<input type="number" min="0.0001" step="0.0001" value={paperQuantity} onChange={(event) => setPaperQuantity(event.target.value)} /></label><label className="paper-entry-reason">Motivo da entrada<input value={paperEntryReason} onChange={(event) => setPaperEntryReason(event.target.value)} maxLength={500} placeholder="Ex.: rompimento confirmado com volume" /></label><div className="paper-order-actions">{dayTradeMatchingPlan?.side !== "venda" && <button type="button" className="paper-buy-button" onClick={() => void executePaperOrder("buy")} disabled={paperLoading || !dayTrade || (!paperChecklistAccepted && !paperRiskOverride)} title="Comprar pelo último preço">Comprar</button>}{dayTradeMatchingPlan?.side !== "compra" && <button type="button" className="paper-sell-button" onClick={() => void executePaperOrder("sell")} disabled={paperLoading || !dayTrade || (!paperChecklistAccepted && !paperRiskOverride)} title="Vender pelo último preço">Vender</button>}</div></div>{dayTrade && paperValuation && <PaperOrderPreflight side="buy" quantity={Number(paperQuantity.replace(",", "."))} price={dayTrade.snapshot.last_price} cash={paperAccount.cash} maxOrderValue={paperValuation.max_order_value} dailyLossRemaining={paperValuation.daily_loss_remaining} plannedMaxLoss={dayTradeMatchingPlan?.max_loss ?? null} />}{Object.values(paperAccount.positions).length > 0 && <div className="paper-positions">{Object.values(paperAccount.positions).map((position) => <span key={position.ticker}><strong>{position.ticker}</strong> · {position.quantity} unidade(s) · médio R$ {position.average_price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>)}</div>}<button type="button" className="text-button" onClick={() => void resetPaperAccount()} disabled={paperLoading}>Reiniciar conta simulada</button></>}{paperMessage && <p className="field-help" role="status">{paperMessage}</p>}<ExecutionLifecycle order={lastPaperOrder} onOpenDiary={() => setActivePage("diary")} /></section>}
      {activePage === "intraday" && paperAccount && <section className="paper-import-dock" aria-label="Importar operações"><div><span className="eyebrow">dados externos</span><strong>Importar histórico de operações</strong><small>CSV compatível com o paper trading</small></div><label className="secondary-button">Escolher CSV<input type="file" accept=".csv,text/csv" onChange={(event) => void importPaperHistory(event)} /></label></section>}
      {activePage === "intraday" && replayEntryCandidate && <section className="replay-entry-candidate" aria-live="polite"><strong>Entrada paper identificada</strong><span>{replayEntryCandidate.side} · {dayTrade?.ticker} · R$ {replayEntryCandidate.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} · {formatIntradayDate(replayEntryCandidate.timestamp)}</span><small>{replayEntryCandidate.reason} O replay foi pausado; revise o plano e confirme manualmente.</small></section>}
      {activePage === "intraday" && dayTrade && <DayTradeBrief dataTrust={dayTrade.data_trust} scenarios={dayTrade.brief.scenarios} structure={dayTrade.brief.structure} support={dayTrade.brief.support} resistance={dayTrade.brief.resistance} explanation={dayTrade.snapshot.explanation} setup={dayTrade.snapshot.setup} signal={dayTrade.snapshot.signal} onScenarioSelected={selectDayTradeScenario} />}
      {activePage === "intraday" && dayTrade && <TradePlanner ticker={dayTrade.ticker} lastPrice={dayTrade.snapshot.last_price} atr={dayTrade.snapshot.atr} capital={Number(dayTradeCapital.replace(",", "."))} riskPct={Number(dayTradeRiskPct)} costPct={Number(dayTradeCostPct)} dailyLossPct={Number(dayTradeDailyLossPct)} instrument={dayTrade.instrument ?? null} prefill={dayTradeScenarioPrefill} onDraftChanged={() => setPreparedTradePlan(null)} onPlanConfirmed={prepareIntradayPaperTrade} />}
      {activePage === "diary" && diary && (diary.filtered_trades ?? diary.trades)?.some((trade) => trade.plan) && <section className="diary-plan-review" aria-label="Revisão do plano versus execução"><span className="eyebrow">revisão do plano</span><h3>Plano versus execução</h3><p className="field-help">Os desvios e perdas acima do risco aparecem primeiro para orientar sua revisão. Operações antigas sem plano ficam fora desta lista.</p>{prioritizePlanReviews((diary.filtered_trades ?? diary.trades ?? []).filter((trade) => trade.plan)).slice(0, 8).map((trade) => { const review = reviewPlanAdherence(trade); return <div className="diary-plan-row" key={trade.id}><strong>{trade.ticker}</strong><span className={`diary-plan-review-label diary-plan-review-${review.label === "dentro do plano" ? "ok" : review.label === "perda acima do risco" ? "critical" : "attention"}`}>{review.label}</span><button type="button" className="text-button diary-plan-review-action" onClick={() => startTradeNote(trade.id)}>Anotar revisão</button><span>{trade.side === "buy" ? "Compra" : "Venda"} · {trade.quantity} unidade(s) a {formatMoney(trade.price)}</span><span>Risco planejado: {trade.plan?.max_loss === undefined ? "n/d" : formatMoney(trade.plan.max_loss)}</span><span>Resultado: <b className={trade.realized_pnl >= 0 ? "positive-value" : "negative-value"}>{formatMoney(trade.realized_pnl)}</b></span><span>Ordem: {executionStatusLabel(trade.order_status)}</span>{trade.market_context && <small className="diary-market-context">Dados usados: {trade.market_context.quality} · {trade.market_context.freshness ? `frescor ${trade.market_context.freshness} · ` : ""}{trade.market_context.timestamp_precision} · {trade.market_context.candle_count} candle(s){trade.market_context.source ? ` · ${trade.market_context.source}` : ""}{trade.market_context.flow_classification ? ` · fluxo ${trade.market_context.flow_classification}` : ""}</small>}</div>; })}</section>}
      {activePage === "diary" && diary && (diary.filtered_trades ?? diary.trades ?? []).some((trade) => trade.entry_reason || trade.plan_id) && <section className="diary-discipline-review" aria-label="Revisão de disciplina"><span className="eyebrow">revisão de disciplina</span><h3>Intenção versus execução</h3><p className="field-help">Use o motivo registrado para comparar a intenção com o resultado. Esta revisão é educativa e não altera o resultado da operação.</p><div className="diary-discipline-list">{(diary.filtered_trades ?? diary.trades ?? []).filter((trade) => trade.entry_reason || trade.plan_id).slice().reverse().slice(0, 8).map((trade) => <article key={`discipline-${trade.id}`}><div><strong>{trade.ticker}</strong><span>{trade.side === "buy" ? "Compra" : "Venda"} · {formatMoney(trade.realized_pnl)}</span></div><span>{trade.plan_id ? "Plano vinculado" : "Sem plano vinculado"}</span><p>{trade.entry_reason || "Motivo não registrado."}</p></article>)}</div></section>}
      {activePage === "diary" && diary?.trades?.some((trade) => trade.order_id) && <section className="diary-execution-panel" aria-label="Histórico do ciclo das ordens"><span className="eyebrow">execução simulada</span><h3>Ciclo das ordens</h3><p className="field-help">O Diário preserva o identificador e o status de cada ordem para você revisar o que aconteceu.</p><div className="diary-execution-list">{diary.trades.filter((trade) => trade.order_id).slice().reverse().slice(0, 8).map((trade) => <div className="diary-execution-row" key={`order-${trade.id}`}><strong>{trade.ticker}</strong><span>{trade.order_id}</span><b>{executionStatusLabel(trade.order_status)}</b><small>{(trade.order_events ?? []).map((event) => executionStatusLabel(event.status)).join(" → ") || "ciclo não informado"}</small></div>)}</div></section>}
      {activePage === "cockpit" && paperAccount && paperValuation && cockpitMarket?.last_price && <section className="cockpit-preflight-dock" aria-label="Revisão de risco do ticket"><PaperOrderPreflight side={cockpitOrderSide} quantity={Number(cockpitOrderQuantity.replace(",", "."))} price={cockpitMarket.last_price} cash={paperAccount.cash} maxOrderValue={paperValuation.max_order_value} dailyLossRemaining={paperValuation.daily_loss_remaining} plannedMaxLoss={cockpitMatchingPlan?.max_loss ?? null} plannedSide={cockpitMatchingPlan?.side} plannedQuantity={cockpitMatchingPlan?.quantity} plannedEntryPrice={cockpitMatchingPlan?.entry_price} plannedStopPrice={cockpitMatchingPlan?.stop_price} plannedTargetPrice={cockpitMatchingPlan?.target_price} tickSize={cockpitMarket.instrument?.tick_size} positionQuantity={paperAccount.positions[cockpitSelectedTicker]?.quantity ?? 0} /></section>}
      {activePage === "cockpit" && paperAccount && paperValuation && cockpitMarket && <section className="cockpit-preflight-dock" aria-label="Checklist antes da simulação"><PaperTradeChecklist dataReady={cockpitDataReady} hasPlan={cockpitPlanReady} hasThesis={cockpitThesisReady} preflightReady={cockpitPreflight?.ready ?? false} acknowledged={paperChecklistAccepted} onAcknowledgeChange={setPaperChecklistAccepted} /></section>}
      {activePage === "cockpit" && cockpitRecoveryMessage && <p className="cockpit-recovery-message" role="status"><span>{cockpitRecoveryMessage}</span>{localStorage.getItem(`${COCKPIT_LAYOUT_KEY}${workspaceSuffix}:recovery`) && <button type="button" className="text-button" onClick={restoreCockpitRecovery}>Restaurar backup</button>}</p>}
      <footer><span>Ações com clareza</span><span>Dados para estudar. Decisões são suas.</span><button type="button" className="text-button" onClick={resetUiPreferences}>Restaurar padrões</button></footer>

      {activePage === "cockpit" && authUser && <BinanceTestnetPanel />}
      {activePage === "cockpit" && paperValuation && <PaperPositionTracker positions={paperPositionsWithSide(paperValuation.positions)} onClose={(position) => void closeTrackedPaperPosition(position)} />}
      {activePage === "cockpit" && <section className="cockpit-paper-ticket" aria-label="Ticket de paper trading"><div><span className="eyebrow">simulação educativa</span><h3>Ticket de operação</h3><p className="field-help">Use este espaço para estudar uma execução. Nenhuma ordem é enviada para corretora.</p></div>{!authUser ? <button type="button" className="primary-small-button" onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>Entrar para simular</button> : !paperAccount ? <div className="cockpit-ticket-setup"><span>Capital da conta simulada ainda não iniciado.</span><button type="button" className="secondary-button" onClick={() => void resetPaperAccount()}>Iniciar com R$ {Number(paperCapital.replace(",", ".")).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</button></div> : <><div className="cockpit-ticket-form"><label>Operação<select value={cockpitOrderSide} onChange={(event) => setCockpitOrderSide(event.target.value as "buy" | "sell")}><option value="buy">Compra simulada</option><option value="sell">Venda simulada</option></select></label><label>Quantidade<input type="number" min="0.0001" step="0.0001" value={cockpitOrderQuantity} onChange={(event) => setCockpitOrderQuantity(event.target.value)} /></label><div><span>Ativo</span><strong>{cockpitSelectedTicker || "n/d"}</strong></div><div><span>Preço referência</span><strong>{formatMoney(cockpitMarket?.last_price)}</strong></div><div><span>Valor estimado</span><strong>{formatMoney((cockpitMarket?.last_price ?? 0) * Number(cockpitOrderQuantity.replace(",", ".")))}</strong></div><button type="button" className="primary-small-button" onClick={() => void executeCockpitPaperOrder()} disabled={paperLoading || !cockpitPaperReady} title={cockpitPaperReady ? "Confirmar simulação educativa" : `Simulação indisponível: ${cockpitPaperBlockReason ?? "revise o checklist"}`}>{paperLoading ? "Registrando…" : cockpitPaperReady ? "Confirmar simulação" : "Simulação indisponível"}</button></div>{!cockpitPaperReady && <p className="field-help cockpit-ticket-blocked" role="status">Próximo passo: {cockpitPaperBlockReason}.</p>}<ClearOrderPreview ticker={cockpitSelectedTicker} side={cockpitOrderSide} quantity={Number(cockpitOrderQuantity.replace(",", "."))} price={cockpitMarket?.last_price ?? 0} />{paperValuation && <div className="cockpit-risk-summary"><span>Disponível hoje <strong>{formatMoney(paperValuation.daily_loss_remaining)}</strong></span><span>Máximo por ordem <strong>{formatMoney(paperValuation.max_order_value)}</strong></span><span>Caixa <strong>{formatMoney(paperAccount.cash)}</strong></span></div>}</>}{cockpitOrderMessage && <p className="field-help" role="status">{cockpitOrderMessage}</p>}<ExecutionLifecycle order={lastPaperOrder} onOpenDiary={() => setActivePage("diary")} /></section>}
      {activePage === "cockpit" && authUser && <LazyPanelBoundary><PaperMonitorPanel /></LazyPanelBoundary>}
      {activePage === "cockpit" && <section className="cockpit-context-grid" aria-label="Contexto e aprendizado"><section className="cockpit-context-panel">{(cockpitContextLoading || cockpitContextError || (cockpitNews?.items.length ?? 0) > 0) && <><div className="cockpit-section-heading"><div><span className="eyebrow">contexto oficial</span><h3>O que pode mudar o cenário</h3></div><button type="button" className="secondary-button" onClick={() => { setTickers(cockpitSelectedTicker); setMode("analysis"); setActivePage("analysis"); }}>Abrir análise completa</button></div>{cockpitContextLoading && <p className="cockpit-status">Consultando notícias relacionadas…</p>}{cockpitContextError && <p className="field-help">{cockpitContextError}</p>}{cockpitNews?.items.slice(0, 6).map((item) => <a className="cockpit-news-row" href={item.link} target="_blank" rel="noreferrer" key={`${item.source}-${item.link}`}><div><strong>{item.title}</strong><span>{item.source} · {item.classification.impact}</span></div></a>)}</>}</section><aside className="cockpit-alerts-panel"><div className="cockpit-section-heading"><div><span className="eyebrow">alertas educativos</span><h3>Antes de agir</h3></div></div><ul className="cockpit-alert-list"><li>Confirme a data e a qualidade do último dado antes de interpretar o gráfico.</li>{cockpitMarket?.quality !== "usable" && <li>O histórico disponível é insuficiente; evite tratar a leitura como sinal.</li>}{paperValuation && paperValuation.daily_loss_remaining <= 0 && <li>O limite diário da simulação já foi atingido.</li>}{paperAccount && Object.keys(paperAccount.positions).length > 0 && <li>Revise a exposição atual no Diário antes de abrir outra operação.</li>}</ul><div className="cockpit-action-links"><button type="button" className="text-button" onClick={() => sendAssetTo(cockpitSelectedTicker, "intraday")}>Estudar no intraday →</button><button type="button" className="text-button" onClick={() => setActivePage("diary")}>Abrir Diário →</button></div></aside></section>}
      {activePage === "cockpit" && <section className="cockpit-workspace-area" aria-label="Workspace modular do Cockpit"><div className="cockpit-workspace-heading"><div><span className="eyebrow">workspace modular</span><h2>Monte sua tela de estudo</h2></div><div className="cockpit-workspace-actions"><button type="button" className="secondary-button" disabled={!cockpitSelectedTicker} onClick={() => addPinnedMarketCard("market")}>{cockpitSelectedTicker ? `Adicionar card de ${cockpitSelectedTicker}` : "Selecione um ativo para adicionar um card"}</button><button type="button" className="secondary-button" disabled={!cockpitSelectedTicker} onClick={() => addPinnedMarketCard("chart")}>Adicionar gráfico</button>{clearStatus && <details className="cockpit-broker-status"><summary><i className={`status-dot ${clearStatus.integration_ready && clearHealth?.status === "ok" ? "online" : ""}`} />Clear · somente leitura</summary><div><strong>{clearStatus.simulation_only && clearStatus.official_orders_blocked ? "Paper trading ativo" : "Modo de integração"}</strong><span>Cotações, saldo e custódia: {Object.entries(clearStatus.capabilities).filter(([key, value]) => key !== "official_orders" && value).length}/4 disponíveis</span><span>Saúde da conexão: {!clearStatus.integration_ready ? "aguardando cliente" : clearHealth?.status === "ok" ? "ok" : clearHealth?.status === "not_supported" ? "adaptador sem health check" : clearHealth?.status === "error" ? "erro" : "verificando…"}</span><span>Ordens oficiais: bloqueadas nesta etapa</span>{!clearStatus.integration_ready && <small>{clearStatus.next_step}</small>}</div></details>}</div></div><div className="cockpit-workspace-controls"><span className={`cockpit-sync-status cockpit-sync-${cockpitSyncState}`} role="status">{cockpitSyncState === "synced" ? "Preferências sincronizadas" : cockpitSyncState === "saving" ? "Salvando preferências…" : cockpitSyncState === "loading" ? "Carregando preferências…" : cockpitSyncState === "error" ? "Salvas localmente; sincronização indisponível" : "Salvas neste navegador"}</span>
        <label>Workspace<select value={workspaceId} onChange={(event) => switchCockpitWorkspace(event.target.value)}>
          {workspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
        </select></label>
        <label>Modo de leitura<select value={cockpitDisplayMode} onChange={(event) => changeCockpitDisplayMode(event.target.value as CockpitDisplayMode)} title={displayModes.find((mode) => mode.id === cockpitDisplayMode)?.description}>
          {displayModes.map((mode) => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
        </select></label>
        <form onSubmit={createCockpitWorkspace}>
          <label>Nome do novo workspace<input value={workspaceName} maxLength={60} onChange={(event) => setWorkspaceName(event.target.value)} /></label>
          <button className="primary-small-button cockpit-create-workspace" disabled={!workspaceName.trim()}>Criar workspace</button>
        </form>
      </div><div className="cockpit-workspace-grid" key={workspaceId} style={{ minHeight: cockpitGridMinHeight }}>{cockpitLayout.filter((panel) => panel.visible && loadedWorkspace === workspaceId && !isAuxiliaryPanelEmpty(panel.type, cockpitPanelAvailability)).map((panel) => <CockpitPanel key={panel.id} panel={panel} title={panel.type === "watchlist" ? "Acompanhamento" : panel.type === "market" ? (panel.ticker ?? "Mercado selecionado") : panel.type === "chart" && panel.ticker ? `Gráfico · ${panel.ticker}` : panel.id === "price" ? "Preço" : panel.id === "scanner" ? "Desempenho do dia" : panel.id === "volume" ? "Volume" : panel.id === "indicators" ? "Indicadores" : panel.id === "context" ? "Contexto" : "Risco"} eyebrow={panel.type === "chart" ? "gráfico principal" : "estudo"} onMove={(id, x, y) => updateCockpitPanel(id, (current) => current.x === x && current.y === y ? current : { ...current, x, y }, false)} onMoveEnd={(id, x, y) => updateCockpitPanel(id, (current) => ({ ...current, x, y }), true)} onResize={(id, bounds) => updateCockpitPanel(id, (current) => ({ ...current, ...bounds }))} onToggleVisibility={toggleCockpitPanelVisibility} onToggleMinimized={toggleCockpitPanelMinimized} onAssetContextMenu={openAssetContextMenu} onAssetSelect={selectCockpitAsset} selectedTicker={cockpitSelectedTicker}>
        {panel.type === "watchlist" && <aside className="cockpit-watchlist"><div className="cockpit-panel-heading"><div><span className="eyebrow">lista de acompanhamento</span><strong>{cockpitWatchlist.length}/30 ativos</strong></div><small>salva neste navegador</small></div><div className="cockpit-search"><label htmlFor="cockpit-asset">Adicionar ativo</label><input id="cockpit-asset" value={cockpitQuery} autoComplete="off" placeholder="PETR4 ou empresa" onChange={(event) => setCockpitQuery(event.target.value)} /><div className="cockpit-suggestions">{cockpitQuery.trim() && cockpitSuggestionGroups.map(([market, assets]) => <div className="asset-suggestion-group" key={market}><span className="asset-suggestion-market">{market}</span>{assets.map((asset) => <button type="button" key={asset.ticker} onClick={() => addCockpitAsset(asset)}><strong>{asset.ticker}</strong><span>{asset.name}</span></button>)}</div>)}{cockpitQuery.trim() && cockpitSuggestions.length === 0 && <small>Nenhum ativo encontrado.</small>}</div></div>{cockpitWatchlist.length === 0 ? <div className="cockpit-empty"><strong>Sua lista começa aqui</strong><span>Adicione ativos para montar seu painel de estudo.</span></div> : <div className="cockpit-watchlist-items">{cockpitWatchlist.map((item, index) => <div className={`cockpit-watchlist-row${item.ticker === cockpitSelectedTicker ? " selected" : ""}${draggedWatchlistTicker === item.ticker ? " is-dragging" : ""}${draggedWatchlistTicker && draggedWatchlistTicker !== item.ticker ? " is-drop-target" : ""}`} key={item.ticker}><button type="button" className="cockpit-watchlist-select asset-context-target" onClick={() => selectCockpitAsset(item.ticker)} onContextMenu={(event) => openAssetContextMenu(event, item.ticker)} title="Clique para selecionar; arraste para alterar a prioridade"><strong>{item.ticker}</strong><span>{item.name}</span></button><div className="cockpit-row-actions"><button type="button" title="Mover para cima" aria-label={`Mover ${item.ticker} para cima`} disabled={index === 0} onClick={() => moveCockpitAsset(item.ticker, -1)}>↑</button><button type="button" title="Mover para baixo" aria-label={`Mover ${item.ticker} para baixo`} disabled={index === cockpitWatchlist.length - 1} onClick={() => moveCockpitAsset(item.ticker, 1)}>↓</button><button type="button" title={`Remover ${item.ticker}`} aria-label={`Remover ${item.ticker}`} onClick={() => removeCockpitAsset(item.ticker)}>×</button></div></div>)}</div>}</aside>}
      {panel.type === "market" && (panel.ticker ? <PinnedMarketCard key={panel.ticker} ticker={panel.ticker} period={cockpitPeriod} interval={cockpitInterval} refreshSeconds={cockpitRefreshSeconds} onQuickOrder={openQuickOrder} onOpenAnalysis={() => sendAssetTo(panel.ticker ?? "", "analysis")} onRemove={() => toggleCockpitPanelVisibility(panel.id)} preferenceKey={`${cockpitSettingsKey}:plot:${panel.id}`} /> : <section className="cockpit-market-stage"><div className="cockpit-market-header"><div><span className="eyebrow">mercado selecionado</span><h2>{cockpitSelectedTicker || "Escolha um ativo"}</h2></div>{cockpitMarket?.last_price !== null && cockpitMarket?.last_price !== undefined && <strong className="cockpit-last-price">{formatMoney(cockpitMarket.last_price)}</strong>}</div>{cockpitLoading && <p className="cockpit-status" role="status">Carregando dados de mercado…</p>}{cockpitError && <div className="error-box" role="alert">{cockpitError}<div className="cockpit-recovery-actions"><button type="button" className="secondary-button" onClick={() => sendAssetTo(cockpitSelectedTicker, "analysis")}>Abrir análise histórica</button></div></div>}{!cockpitLoading && !cockpitError && !cockpitSelectedTicker && <div className="cockpit-empty cockpit-stage-empty"><strong>Selecione um ativo na lista</strong><span>O gráfico será carregado neste card.</span></div>}{!cockpitLoading && !cockpitError && cockpitMarket && <><div className="cockpit-market-meta"><span>Fonte: {cockpitMarket.source}</span><span>Qualidade: {cockpitMarket.quality}</span><span>Atualização: {cockpitMarket.last_timestamp ?? cockpitMarket.freshness}</span></div>{cockpitMarket.warnings.map((warning) => <p className="field-help" key={warning}>{warning}</p>)}<CockpitChartWorkspace market={cockpitMarket} period={cockpitPeriod} interval={cockpitInterval} refreshSeconds={cockpitRefreshSeconds} onPeriodChange={setCockpitPeriod} onIntervalChange={setCockpitInterval} onRefreshSecondsChange={setCockpitRefreshSeconds} onQuickOrder={openQuickOrder} preferenceKey={`${cockpitSettingsKey}:plot:${panel.id}`} tradePlan={preparedTradePlan} onPlanConfirmed={(plan) => { setPreparedTradePlan(plan); setCockpitStudyContext((current) => ({ ...current, planState: "ready", invalidationReason: null })); }} clearReadOnlyReady={clearStatus?.integration_ready ?? false} /></>}</section>)}
      {quickOrder && quickOrder.source !== "intraday" && <dialog ref={quickOrderDialog} className="cockpit-quick-order" aria-labelledby="quick-order-title" onClose={() => setQuickOrder(null)}>
        <header>
          <h3 id="quick-order-title">Operação simulada · {quickOrder.ticker}</h3>
          <button type="button" className="modal-close" aria-label="Fechar" onClick={() => quickOrderDialog.current?.close()}>×</button>
        </header>
        <p>Último fechamento de referência: <strong>{formatMoney(quickOrder.price)}</strong></p>
        <ClearOrderPreview ticker={quickOrder.ticker} side={cockpitOrderSide} quantity={Number(cockpitOrderQuantity.replace(",", "."))} price={quickOrder.price ?? 0} />
        {!authUser ? <button type="button" className="secondary-button" onClick={() => {
          quickOrderDialog.current?.close();
          setAuthMode("login");
          setAuthOpen(true);
        }}>Entrar para simular</button> : !paperAccount ? <p>Inicie uma conta simulada no ticket de operação do Cockpit.</p> :
          <>
            {paperValuation && <PaperOrderPreflight
              side={cockpitOrderSide}
              quantity={Number(cockpitOrderQuantity.replace(",", "."))}
              price={quickOrder.price ?? 0}
              cash={paperAccount.cash}
              maxOrderValue={paperValuation.max_order_value}
              dailyLossRemaining={paperValuation.daily_loss_remaining}
              plannedMaxLoss={preparedTradePlan?.ticker.toUpperCase() === quickOrder.ticker.toUpperCase() ? preparedTradePlan.max_loss : null}
              plannedSide={preparedTradePlan?.ticker.toUpperCase() === quickOrder.ticker.toUpperCase() ? preparedTradePlan.side : null}
              plannedQuantity={preparedTradePlan?.ticker.toUpperCase() === quickOrder.ticker.toUpperCase() ? preparedTradePlan.quantity : null}
              plannedEntryPrice={preparedTradePlan?.ticker.toUpperCase() === quickOrder.ticker.toUpperCase() ? preparedTradePlan.entry_price : null}
              plannedStopPrice={preparedTradePlan?.ticker.toUpperCase() === quickOrder.ticker.toUpperCase() ? preparedTradePlan.stop_price : null}
              plannedTargetPrice={preparedTradePlan?.ticker.toUpperCase() === quickOrder.ticker.toUpperCase() ? preparedTradePlan.target_price : null}
              tickSize={cockpitMarket?.ticker.toUpperCase() === quickOrder.ticker.toUpperCase() ? cockpitMarket.instrument?.tick_size : null}
              positionQuantity={paperAccount.positions[quickOrder.ticker]?.quantity ?? 0}
            />}
            <form onSubmit={(event) => { event.preventDefault(); if (!paperLoading) void executeCockpitPaperOrder(quickOrder); }}>
            <label>Operação<select value={cockpitOrderSide} onChange={(event) => setCockpitOrderSide(event.target.value as "buy" | "sell")}>
              <option value="buy">Compra simulada</option>
              <option value="sell">Venda simulada</option>
            </select></label>
            <label>Quantidade<input ref={cockpitOrderQuantityRef} required type="number" min="0.0001" step="0.0001" value={cockpitOrderQuantity} onChange={(event) => setCockpitOrderQuantity(event.target.value)} /></label>
            <label>Motivo da entrada<textarea required maxLength={500} value={cockpitOrderReason} onChange={(event) => setCockpitOrderReason(event.target.value)} placeholder="Ex.: rompimento confirmado com volume" /></label>
            <button className="primary-small-button" disabled={paperLoading || !quickOrder.price || !cockpitPaperReady}>{paperLoading ? "Registrando…" : "Confirmar simulação"}</button>
            </form>
          </>}
        {cockpitOrderMessage && <p role="status">{cockpitOrderMessage}</p>}
      </dialog>}
        {panel.type === "chart" && (panel.ticker ? <PinnedMarketCard ticker={panel.ticker} period={cockpitPeriod} interval={cockpitInterval} refreshSeconds={cockpitRefreshSeconds} onQuickOrder={openQuickOrder} preferenceKey={`${cockpitSettingsKey}:plot:${panel.id}`} /> : cockpitMarket ? <CockpitPricePlot key={cockpitMarket.ticker} ticker={cockpitMarket.ticker} period={cockpitPeriod} interval={cockpitInterval} prices={cockpitMarket.prices} timestamps={cockpitMarket.timestamps} onQuickOrder={openQuickOrder} preferenceKey={`${cockpitSettingsKey}:plot:${panel.id}`} /> : <p className="cockpit-empty">Selecione um ativo para carregar o gráfico.</p>)}{panel.type === "volume" && (cockpitMarket ? <CockpitVolumePanel prices={cockpitMarket.prices} volumes={cockpitMarket.volumes} source={cockpitMarket.source} quality={cockpitMarket.quality} lastTimestamp={cockpitMarket.last_timestamp} /> : <p className="cockpit-empty">Selecione um ativo para consultar o volume.</p>)}{panel.type === "indicator" && (cockpitMarket ? <CockpitIndicatorsPanel prices={cockpitMarket.prices} volumes={cockpitMarket.volumes} source={cockpitMarket.source} quality={cockpitMarket.quality} lastTimestamp={cockpitMarket.last_timestamp} /> : <p className="cockpit-empty">Selecione um ativo para calcular os indicadores.</p>)}{panel.type === "context" && <CockpitContextCard news={cockpitNews} loading={cockpitContextLoading} error={cockpitContextError} ticker={cockpitSelectedTicker} onRefresh={() => { if (!cockpitSelectedTicker) return; setCockpitContextLoading(true); fetch("/api/news", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tickers: [cockpitSelectedTicker], refresh: true }) }).then(async (response) => { const body = await response.text(); const data = (body.trim() ? JSON.parse(body) : {}) as Partial<NewsPayload> & { detail?: unknown }; if (!response.ok || !data.summary) throw new Error(readableDetail(data.detail) || `Falha ao atualizar contexto (HTTP ${response.status}).`); return data as NewsPayload; }).then(setCockpitNews).catch((requestError) => setCockpitContextError(requestError instanceof Error ? requestError.message : "Não foi possível atualizar o contexto.")).finally(() => setCockpitContextLoading(false)); }} onOpenAnalysis={() => { setTickers(cockpitSelectedTicker); setMode("analysis"); setActivePage("analysis"); }} />}{panel.type === "risk" && <div className="cockpit-risk-panel"><span className="eyebrow">simulação</span><strong>{paperValuation ? "Limites da conta paper" : "Conta paper não iniciada"}</strong>{paperValuation ? <div className="cockpit-risk-grid"><span>Perda diária restante<strong>{formatMoney(paperValuation.daily_loss_remaining)}</strong></span><span>Máximo por ordem<strong>{formatMoney(paperValuation.max_order_value)}</strong></span><span>Resultado total<strong className={paperValuation.total_pnl >= 0 ? "positive-value" : "negative-value"}>{formatMoney(paperValuation.total_pnl)}</strong></span><span>Plano preparado<strong>{preparedTradePlan ? `${preparedTradePlan.side} · ${preparedTradePlan.quantity} un.` : "não"}</strong></span></div> : <span>Inicie uma conta simulada no ticket de operação para acompanhar limites e exposição.</span>}</div>}</CockpitPanel>)}</div><div className="cockpit-panel-shelf"><span>Painéis do workspace</span>{cockpitLayout.filter((panel) => !panel.visible).map((panel) => <button type="button" key={panel.id} onClick={() => restoreCockpitPanel(panel.id)}>Reabrir {panel.type === "watchlist" ? "Acompanhamento" : panel.type === "market" ? (panel.ticker ?? "Mercado") : panelTypeLabel(panel.type as AuxiliaryPanelType)}</button>)}{AUXILIARY_PANEL_TYPES.filter((type) => !cockpitLayout.some((panel) => panel.type === type && panel.visible)).map((type) => <button type="button" className="cockpit-panel-add" key={`add-${type}`} onClick={() => addCockpitAuxiliaryPanel(type)}>+ {panelTypeLabel(type)}</button>)}</div></section>}
      {quickOrder?.source === "intraday" && <dialog ref={intradayQuickOrderDialog} className="cockpit-quick-order" aria-labelledby="intraday-quick-order-title" onClose={() => setQuickOrder(null)}>
        <header>
          <h3 id="intraday-quick-order-title">Operação simulada · {quickOrder.ticker}</h3>
          <button type="button" className="modal-close" aria-label="Fechar" onClick={() => intradayQuickOrderDialog.current?.close()}>×</button>
        </header>
        <p>Preço de referência: <strong>{formatMoney(quickOrder.price)}</strong></p>
        <ClearOrderPreview ticker={quickOrder.ticker} side={cockpitOrderSide} quantity={Number(cockpitOrderQuantity.replace(",", "."))} price={quickOrder.price ?? 0} />
        {!authUser ? <button type="button" className="secondary-button" onClick={() => { intradayQuickOrderDialog.current?.close(); setAuthMode("login"); setAuthOpen(true); }}>Entrar para simular</button> : !paperAccount ? <p>Inicie uma conta simulada no Diário para registrar esta operação.</p> : <>
          {paperValuation && <PaperOrderPreflight side={cockpitOrderSide} quantity={Number(cockpitOrderQuantity.replace(",", "."))} price={quickOrder.price ?? 0} cash={paperAccount.cash} maxOrderValue={paperValuation.max_order_value} dailyLossRemaining={paperValuation.daily_loss_remaining} plannedMaxLoss={dayTradeMatchingPlan?.max_loss ?? null} plannedSide={dayTradeMatchingPlan?.side ?? null} plannedQuantity={dayTradeMatchingPlan?.quantity ?? null} plannedEntryPrice={dayTradeMatchingPlan?.entry_price ?? null} plannedStopPrice={dayTradeMatchingPlan?.stop_price ?? null} plannedTargetPrice={dayTradeMatchingPlan?.target_price ?? null} tickSize={dayTrade?.instrument?.tick_size ?? null} positionQuantity={paperAccount.positions[quickOrder.ticker]?.quantity ?? 0} />}
          <form onSubmit={(event) => { event.preventDefault(); if (!paperLoading) void executeCockpitPaperOrder(quickOrder); }}>
            <label>Operação<select value={cockpitOrderSide} onChange={(event) => setCockpitOrderSide(event.target.value as "buy" | "sell")}><option value="buy">Compra simulada</option><option value="sell">Venda simulada</option></select></label>
            <label>Quantidade<input ref={intradayOrderQuantityRef} required type="number" min="0.0001" step="0.0001" value={cockpitOrderQuantity} onChange={(event) => setCockpitOrderQuantity(event.target.value)} /></label>
            <label>Motivo da entrada<textarea required maxLength={500} value={cockpitOrderReason} onChange={(event) => setCockpitOrderReason(event.target.value)} placeholder="Ex.: rompimento confirmado com volume" /></label>
            <button className="primary-small-button" disabled={paperLoading || !quickOrder.price || !(dayTradeDataReady && dayTradePlanReady && dayTradePreflight?.ready && paperChecklistAccepted)}>{paperLoading ? "Registrando…" : "Confirmar simulação"}</button>
          </form>
        </>}
        {cockpitOrderMessage && <p role="status">{cockpitOrderMessage}</p>}
      </dialog>}
      {activePage === "diary" && paperValuation && <DiaryGuardrailsPanel valuation={paperValuation} />}
      {activePage === "diary" && diary && <DiarySessionSummary sessions={diary.summary.by_day} />}
      {activePage === "diary" && editingTradeNoteId !== null && <section className="trade-note-emotion-quick" aria-label="Estado emocional da operação"><span className="eyebrow">revisão rápida</span><label>Como você estava antes da saída?<select value={tradeNoteDraft.emotion} onChange={(event) => setTradeNoteDraft((current) => ({ ...current, emotion: event.target.value }))}><option value="">Não informado</option><option value="calmo">Calmo</option><option value="confiante">Confiante</option><option value="ansioso">Ansioso</option><option value="com medo">Com medo</option><option value="eufórico">Eufórico</option><option value="frustrado">Frustrado</option></select></label><small>Use apenas como registro pessoal; o agrupamento não prova que um estado causou o resultado.</small></section>}
      {activePage === "diary" && diary && <DiaryPositionArchivePanel exposure={diary.exposure} archivedExposure={diary.archived_exposure} actionTicker={diaryPositionActionTicker} onArchive={(position) => void archiveDiaryPosition(position)} onRestore={(position) => void restoreDiaryPosition(position)} />}
    </main>
  );
}

export default App;

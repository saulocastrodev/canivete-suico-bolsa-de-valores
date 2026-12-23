export type ReplayCandle = { timestamp?: string | null; [key: string]: unknown };

export type ReplaySession = {
  candles: ReplayCandle[];
  start_at: string;
  cursor: number;
};

function timestampValue(timestamp: string | null | undefined) {
  const value = timestamp ? Date.parse(timestamp) : Number.NaN;
  if (!Number.isFinite(value)) throw new Error("candle sem timestamp válido");
  return value;
}

function validateCandles(candles: ReplayCandle[]) {
  if (candles.length === 0) throw new Error("não há candles intraday disponíveis para o replay");
  for (let index = 0; index < candles.length; index += 1) {
    const current = timestampValue(candles[index]?.timestamp);
    if (index > 0 && current <= timestampValue(candles[index - 1]?.timestamp)) {
      throw new Error("candles intraday devem estar ordenados por horário");
    }
  }
}

export function createReplaySession(candles: ReplayCandle[], startAt: string): ReplaySession {
  validateCandles(candles);
  const cursor = candles.findIndex((candle) => candle.timestamp === startAt);
  if (cursor < 0) throw new Error("o horário inicial precisa corresponder a um candle disponível");
  return { candles: candles.slice(), start_at: startAt, cursor };
}

export function visibleReplayCandles(session: ReplaySession) {
  return session.candles.slice(0, session.cursor + 1);
}

export function advanceReplay(session: ReplaySession, steps = 1): ReplaySession {
  const safeSteps = Number.isFinite(steps) ? Math.max(0, Math.floor(steps)) : 0;
  return { ...session, cursor: Math.min(session.candles.length - 1, session.cursor + safeSteps) };
}

export function replayStatus(session: ReplaySession) {
  return {
    cursor: session.cursor,
    total: session.candles.length,
    current_at: session.candles[session.cursor]?.timestamp ?? null,
    is_finished: session.cursor >= session.candles.length - 1,
  };
}

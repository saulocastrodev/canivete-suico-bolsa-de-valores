export type IntradayWindow = "1d" | "5d" | "1mo" | "3mo" | "6mo";

const WINDOWS: IntradayWindow[] = ["1d", "5d", "1mo", "3mo", "6mo"];

export function normalizeIntradayWindow(period: string | undefined): IntradayWindow {
  return WINDOWS.includes(period as IntradayWindow) ? period as IntradayWindow : "5d";
}

export function nextIntradayWindow(period: IntradayWindow): IntradayWindow | null {
  const index = WINDOWS.indexOf(period);
  return index >= 0 && index < WINDOWS.length - 1 ? WINDOWS[index + 1] : null;
}

export const cockpitRefreshOptions = [5, 15, 30, 60] as const;
export type CockpitRefreshSeconds = typeof cockpitRefreshOptions[number];

export function normalizeCockpitRefreshSeconds(value: unknown): CockpitRefreshSeconds {
  const parsed = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return cockpitRefreshOptions.includes(parsed as CockpitRefreshSeconds)
    ? parsed as CockpitRefreshSeconds
    : 15;
}

export function cockpitRefreshLabel(seconds: CockpitRefreshSeconds): string {
  return seconds < 60 ? `a cada ${seconds}s` : "1 minuto";
}

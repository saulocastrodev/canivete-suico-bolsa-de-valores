export function formatChartTimestamp(value: string | null | undefined, locale = "pt-BR"): string {
  if (!value) return "data não informada";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const parsed = dateOnly ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(locale, dateOnly
    ? { dateStyle: "short" }
    : { dateStyle: "short", timeStyle: "medium" });
}

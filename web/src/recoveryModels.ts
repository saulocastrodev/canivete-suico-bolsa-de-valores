export function isSafeRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function safeRecordMap<T>(value: unknown): Record<string, T> {
  return isSafeRecord(value) ? value as Record<string, T> : {};
}

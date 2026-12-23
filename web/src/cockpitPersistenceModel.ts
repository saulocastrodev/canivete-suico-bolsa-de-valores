export type CockpitStorageRead = {
  value: unknown | null;
  recoveredRaw: string | null;
};

/**
 * The local layout contract is deliberately small: the persisted value is
 * the panel list itself. Keeping this check outside the layout normalizer
 * lets the UI preserve an incompatible value before falling back safely.
 */
export function isCockpitLayoutStorage(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function recoverCockpitLayout(raw: string | null): unknown[] | null {
  if (raw === null) return null;
  const parsed = readCockpitStorage(raw);
  return parsed.recoveredRaw === null && isCockpitLayoutStorage(parsed.value) ? parsed.value : null;
}

export function readCockpitStorage(raw: string | null): CockpitStorageRead {
  if (!raw) return { value: null, recoveredRaw: null };
  try {
    return { value: JSON.parse(raw) as unknown, recoveredRaw: null };
  } catch {
    return { value: null, recoveredRaw: raw };
  }
}

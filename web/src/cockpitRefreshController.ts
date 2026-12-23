export type PollingController<T> = {
  start: () => void;
  stop: () => void;
};

export function createPollingController<T>({
  intervalMs,
  load,
  onData,
  onError,
}: {
  intervalMs: number;
  load: () => Promise<T>;
  onData: (value: T) => void;
  onError?: (error: unknown) => void;
}): PollingController<T> {
  let timer: ReturnType<typeof setInterval> | null = null;
  let running = false;
  let inFlight = false;

  const run = async () => {
    if (!running || inFlight) return;
    inFlight = true;
    try {
      const value = await load();
      if (running) onData(value);
    } catch (error) {
      if (running) onError?.(error);
    } finally {
      inFlight = false;
    }
  };

  return {
    start() {
      if (running) return;
      running = true;
      void run();
      timer = setInterval(() => void run(), Math.max(1, intervalMs));
    },
    stop() {
      running = false;
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
  };
}

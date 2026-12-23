import { createPollingController } from "./cockpitRefreshController.ts";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const waitFor = async (condition: () => boolean, timeoutMs = 500) => {
  const started = Date.now();
  while (!condition() && Date.now() - started < timeoutMs) await new Promise((resolve) => setTimeout(resolve, 5));
  assert(condition(), "condição não foi observada a tempo");
};

let active = 0;
let maxActive = 0;
let completed: number[] = [];
const controller = createPollingController<number>({
  intervalMs: 5,
  load: async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    const value = completed.length + 1;
    await new Promise((resolve) => setTimeout(resolve, 20));
    active -= 1;
    return value;
  },
  onData: (value) => completed.push(value),
});

controller.start();
await waitFor(() => completed.length >= 2, 400);
controller.stop();
const completedAtStop = completed.length;
await new Promise((resolve) => setTimeout(resolve, 30));

assert(maxActive === 1, "não sobrepõe requisições lentas");
assert(completed.length === completedAtStop, "para o timer sem iniciar novas cargas após o stop");
console.log("cockpit refresh controller tests passed");

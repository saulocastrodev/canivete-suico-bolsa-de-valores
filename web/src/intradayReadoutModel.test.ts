import { buildIntradayReadout } from "./intradayReadoutModel.ts";

const assert = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };

const empty = buildIntradayReadout(null, 0, 12);
assert(!empty.active && empty.index === null, "mantém a leitura inativa sem candle selecionado");

const readout = buildIntradayReadout({ timestamp: "2026-12-05T13:45:00-03:00", open: 10, high: 12, low: 9, close: 11, volume: 500 }, 4, 12);
assert(readout.active && readout.index === 5 && readout.total === 12, "identifica a posição do candle");
assert(readout.values?.high === 12 && readout.values?.volume === 500, "preserva OHLC e volume");

console.log("intraday readout model tests passed");

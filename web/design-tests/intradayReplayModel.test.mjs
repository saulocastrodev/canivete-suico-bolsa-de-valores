import assert from "node:assert/strict";
import { advanceReplay, createReplaySession, replayStatus, visibleReplayCandles } from "../src/intradayReplayModel.ts";

const candles = [
  { timestamp: "2026-12-08T13:00:00-03:00", close: 10 },
  { timestamp: "2026-12-08T13:05:00-03:00", close: 11 },
  { timestamp: "2026-12-08T13:10:00-03:00", close: 12 },
];

const session = createReplaySession(candles, "2026-12-08T13:05:00-03:00");
assert.equal(session.cursor, 1);
assert.deepEqual(visibleReplayCandles(session), candles.slice(0, 2));
const finished = advanceReplay(session, 10);
assert.equal(finished.cursor, 2);
assert.deepEqual(visibleReplayCandles(finished), candles);
assert.equal(replayStatus(finished).is_finished, true);

assert.throws(() => createReplaySession(candles, "2026-12-08T12:00:00-03:00"), /candle/);
console.log("intraday replay model tests passed");

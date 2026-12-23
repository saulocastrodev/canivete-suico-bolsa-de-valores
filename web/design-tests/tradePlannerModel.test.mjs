import assert from "node:assert/strict";
import { buildTradePlannerDraftSignature } from "../src/tradePlannerModel.ts";

const draft = {
  side: "compra",
  entry: "40.63",
  stop: "40.54",
  target: "40.79",
  quantity: "",
  slippage: "0.05",
  entryReason: "replay",
  invalidation: "perda da VWAP",
};

assert.equal(
  buildTradePlannerDraftSignature(draft),
  buildTradePlannerDraftSignature({ ...draft }),
  "the same draft must keep one stable signature across renders",
);
assert.notEqual(
  buildTradePlannerDraftSignature(draft),
  buildTradePlannerDraftSignature({ ...draft, entry: "40.64" }),
  "a real draft change must produce a new signature",
);
console.log("trade planner model tests passed");

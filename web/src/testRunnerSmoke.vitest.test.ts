import { describe, expect, it } from "vitest";
import { normalizeAssetTicker } from "./assetContextMenu";

describe("frontend test runner", () => {
  it("executes TypeScript model tests", () => {
    expect(normalizeAssetTicker("PETR4")).toBe("PETR4");
  });
});

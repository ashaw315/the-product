import { describe, it, expect } from "vitest";
import { getUser, getNPSLiftIndex } from "../lib/product-metrics";

describe("the product", () => {
  it("identifies every visitor as the user", () => {
    expect(getUser().name).toBe("the user");
  });

  it("reports a positive NPS lift index", () => {
    expect(getNPSLiftIndex()).toBeGreaterThan(0);
  });
});

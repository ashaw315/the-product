import { describe, it, expect } from "vitest";
import { getUser } from "../lib/product-metrics";

describe("the product", () => {
  it("identifies every visitor as the user", () => {
    expect(getUser().name).toBe("the user");
  });
});

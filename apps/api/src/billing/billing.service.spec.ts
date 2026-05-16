/**
 * Unit tests for BillingService — overage calculation.
 * These test the pure math functions that determine billing costs.
 */

import {
  calculateOverageCents,
  OVERAGE_THRESHOLD_TOKENS,
  OVERAGE_RATE_CENTS_PER_1K,
} from "../billing/billing.service";

describe("calculateOverageCents", () => {
  it("returns 0 when tokens are below threshold", () => {
    expect(calculateOverageCents(0)).toBe(0);
    expect(calculateOverageCents(1000)).toBe(0);
    expect(calculateOverageCents(49_999)).toBe(0);
  });

  it("returns 0 when tokens equal the threshold exactly", () => {
    expect(calculateOverageCents(OVERAGE_THRESHOLD_TOKENS)).toBe(0);
  });

  it("calculates overage for tokens above threshold", () => {
    // 1,000 tokens over threshold → 1 * 0.2 = 0.2, ceil = 1
    expect(calculateOverageCents(OVERAGE_THRESHOLD_TOKENS + 1_000)).toBe(
      Math.ceil(1 * OVERAGE_RATE_CENTS_PER_1K),
    );
  });

  it("calculates overage for large token counts", () => {
    // 100,000 tokens over threshold → 100 * 0.2 = 20
    expect(calculateOverageCents(OVERAGE_THRESHOLD_TOKENS + 100_000)).toBe(
      Math.ceil(100 * OVERAGE_RATE_CENTS_PER_1K),
    );
  });

  it("calculates overage for partial thousands (ceil rounding)", () => {
    // 500 tokens over → 0.5 * 0.2 = 0.1, ceil = 1
    expect(calculateOverageCents(OVERAGE_THRESHOLD_TOKENS + 500)).toBe(
      Math.ceil(0.5 * OVERAGE_RATE_CENTS_PER_1K),
    );
  });

  it("handles exactly 1 token over threshold", () => {
    const result = calculateOverageCents(OVERAGE_THRESHOLD_TOKENS + 1);
    expect(result).toBeGreaterThan(0);
    expect(result).toBe(Math.ceil((1 / 1000) * OVERAGE_RATE_CENTS_PER_1K));
  });
});

describe("Billing constants", () => {
  it("overage threshold is 50,000 tokens", () => {
    expect(OVERAGE_THRESHOLD_TOKENS).toBe(50_000);
  });

  it("overage rate is 0.2 cents per 1K tokens ($0.002)", () => {
    expect(OVERAGE_RATE_CENTS_PER_1K).toBe(0.2);
  });
});

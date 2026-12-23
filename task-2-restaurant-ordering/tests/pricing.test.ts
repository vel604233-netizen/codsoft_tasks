import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateOrderTotal, cashCollectionResult, cashMethodForOrder, remainingCapacity } from "../src/lib/pricing";

test("applies the fixed delivery charge only to delivery orders", () => {
  assert.equal(calculateOrderTotal(24500, 4000, true), 28500);
  assert.equal(calculateOrderTotal(24500, 4000, false), 24500);
});

test("capacity subtracts confirmed quantities and active holds, clamped at zero", () => {
  assert.equal(remainingCapacity(20, 8, 3), 9);
  assert.equal(remainingCapacity(20, 14, 8), 0);
});

test("money calculations reject fractional or negative paise", () => {
  assert.throws(() => calculateOrderTotal(10.5, 0, false), RangeError);
  assert.throws(() => calculateOrderTotal(100, -1, true), RangeError);
});

test("selects the applicable cash payment method", () => {
  assert.equal(cashMethodForOrder("DELIVERY"), "CASH_ON_DELIVERY");
  assert.equal(cashMethodForOrder("DINE_IN"), "CASH_AT_RESTAURANT");
  assert.equal(cashMethodForOrder("TAKEAWAY"), "CASH_AT_RESTAURANT");
});

test("prevents duplicate cash collection records", () => {
  assert.equal(cashCollectionResult("PENDING"), "COLLECT");
  assert.equal(cashCollectionResult("PAID"), "ALREADY_COLLECTED");
});

export function calculateOrderTotal(subtotalPaise: number, deliveryFeePaise: number, isDelivery: boolean) {
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise < 0) throw new RangeError("Subtotal must be a non-negative integer in paise.");
  if (!Number.isSafeInteger(deliveryFeePaise) || deliveryFeePaise < 0) throw new RangeError("Delivery fee must be a non-negative integer in paise.");
  return subtotalPaise + (isDelivery ? deliveryFeePaise : 0);
}

export function remainingCapacity(capacity: number, confirmed: number, held: number) {
  return Math.max(0, capacity - confirmed - held);
}

export function cashMethodForOrder(orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY") {
  return orderType === "DELIVERY" ? "CASH_ON_DELIVERY" : "CASH_AT_RESTAURANT";
}

export function cashCollectionResult(currentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED") {
  return currentStatus === "PENDING" ? "COLLECT" : "ALREADY_COLLECTED";
}

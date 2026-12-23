"use server";

import { randomBytes } from "node:crypto";
import { OrderStatus, OrderType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const customerCashOrderSchema = z.object({
  lines: z.array(z.object({ id: z.string().min(1), quantity: z.coerce.number().int().min(1).max(30) })).min(1).max(30),
  type: z.nativeEnum(OrderType),
  tableLabel: z.string().max(20).optional(),
  address: z.string().max(400).optional(),
  postcode: z.string().max(12).optional(),
  instructions: z.string().max(500).optional(),
}).superRefine((data, context) => {
  if (new Set(data.lines.map((line) => line.id)).size !== data.lines.length) {
    context.addIssue({ code: "custom", message: "Duplicate dishes are not allowed.", path: ["lines"] });
  }
});

const cashierOrderSchema = z.object({
  lines: z.array(z.object({ id: z.string().min(1), quantity: z.coerce.number().int().min(1).max(30) })).min(1).max(30),
  type: z.nativeEnum(OrderType),
  tableLabel: z.string().max(20).optional(),
  address: z.string().max(400).optional(),
  postcode: z.string().max(12).optional(),
}).superRefine((data, context) => {
  if (new Set(data.lines.map((line) => line.id)).size !== data.lines.length) {
    context.addIssue({ code: "custom", message: "Duplicate dishes are not allowed.", path: ["lines"] });
  }
});

function indiaBusinessDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export async function expireCapacityHolds() {
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const holds = await tx.capacityHold.findMany({
      where: { expiresAt: { lte: now }, releasedAt: null, convertedAt: null },
      include: { items: true },
    });
    for (const hold of holds) {
      for (const held of hold.items) {
        await tx.dailyDishCapacity.update({
          where: { id: held.capacityId },
          data: { heldQuantity: { decrement: held.quantity } },
        });
      }
      await tx.capacityHold.update({ where: { id: hold.id }, data: { releasedAt: now } });
      await tx.order.updateMany({
        where: { id: hold.orderId, status: "PLACED" },
        data: { status: "CANCELLED" },
      });
    }
  });
}

export async function createCustomerCashOrder(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "CUSTOMER") redirect("/login?next=/checkout");
  let lines: unknown;
  try {
    lines = JSON.parse(String(formData.get("lines") ?? "[]"));
  } catch {
    redirect("/checkout?error=invalid-cart");
  }
  const parsed = customerCashOrderSchema.safeParse({
    lines,
    type: String(formData.get("type") ?? ""),
    tableLabel: String(formData.get("tableLabel") ?? "") || undefined,
    address: String(formData.get("address") ?? "") || undefined,
    postcode: String(formData.get("postcode") ?? "") || undefined,
    instructions: String(formData.get("instructions") ?? "") || undefined,
  });
  if (!parsed.success) redirect("/checkout?error=invalid-order");

  await expireCapacityHolds();
  const result = await prisma.$transaction(async (tx) => {
    const ids = [...new Set(parsed.data.lines.map((line) => line.id))];
    const menuItems = await tx.menuItem.findMany({ where: { id: { in: ids }, active: true } });
    if (menuItems.length !== ids.length) throw new Error("One or more dishes are unavailable.");
    const quantities = new Map(parsed.data.lines.map((line) => [line.id, line.quantity]));
    const date = indiaBusinessDate();
    const holdMinutes = Math.max(1, Number(process.env.PAYMENT_HOLD_MINUTES ?? 10));
    const items = [];
    const holdItems = [];
    let subtotalPaise = 0;
    for (const item of menuItems) {
      const quantity = quantities.get(item.id) ?? 0;
      const capacity = await tx.dailyDishCapacity.findUnique({
        where: { businessDate_menuItemId: { businessDate: date, menuItemId: item.id } },
      });
      if (!capacity || capacity.capacity - capacity.confirmedQuantity - capacity.heldQuantity < quantity) {
        throw new Error(`${item.name} is not available in that quantity.`);
      }
      const updated = await tx.dailyDishCapacity.updateMany({
        where: {
          id: capacity.id,
          capacity: capacity.capacity,
          confirmedQuantity: capacity.confirmedQuantity,
          heldQuantity: capacity.heldQuantity,
        },
        data: { heldQuantity: { increment: quantity } },
      });
      if (updated.count !== 1) throw new Error("Capacity changed during checkout. Please retry.");
      subtotalPaise += item.pricePaise * quantity;
      items.push({
        menuItemId: item.id,
        nameSnapshot: item.name,
        nameTaSnapshot: item.nameTa,
        unitPricePaise: item.pricePaise,
        quantity,
      });
      holdItems.push({ capacityId: capacity.id, quantity });
    }

    let deliveryPaise = 0;
    let deliveryAddress: string | null = null;
    let tableLabel: string | null = null;
    if (parsed.data.type === "DINE_IN") {
      tableLabel = parsed.data.tableLabel ?? null;
      if (!tableLabel) throw new Error("Choose a table for dine-in.");
      const table = await tx.diningTable.findFirst({ where: { label: tableLabel, active: true } });
      if (!table) throw new Error("Choose an available table.");
    }
    if (parsed.data.type === "DELIVERY") {
      if (!parsed.data.address || !parsed.data.postcode) throw new Error("Enter a delivery address and postcode.");
      const settings = await tx.restaurantSettings.findUnique({ where: { id: "restaurant" } });
      if (!settings?.servicePostcodes.split(",").map((value) => value.trim()).includes(parsed.data.postcode)) {
        throw new Error("That postcode is outside the delivery area.");
      }
      deliveryPaise = settings.deliveryFeePaise;
      deliveryAddress = `${parsed.data.address}, ${parsed.data.postcode}`;
    }

    const orderNumber = `DD-${Date.now().toString().slice(-8)}-${randomBytes(2).toString("hex").toUpperCase()}`;
    const paymentMethod = parsed.data.type === "DELIVERY" ? "CASH_ON_DELIVERY" : "CASH_AT_RESTAURANT";
    const order = await tx.order.create({
      data: {
        orderNumber,
        type: parsed.data.type,
        status: "PLACED",
        paymentStatus: "PENDING",
        cashMethod: paymentMethod,
        subtotalPaise,
        deliveryPaise,
        discountPaise: 0,
        totalPaise: subtotalPaise + deliveryPaise,
        tableLabel,
        deliveryAddress,
        instructions: parsed.data.instructions,
        customerId: user.id,
        items: { create: items },
        payment: {
          create: {
            amountPaise: subtotalPaise + deliveryPaise,
            status: "PENDING",
            method: paymentMethod,
            reference: `CASH-${orderNumber}`,
          },
        },
        hold: {
          create: {
            expiresAt: new Date(Date.now() + holdMinutes * 60 * 1000),
            items: { create: holdItems },
          },
        },
      },
    });
    await tx.notification.create({
      data: {
        userId: user.id,
        title: "Order placed",
        message: `${orderNumber} is awaiting restaurant confirmation.`,
        reference: order.id,
      },
    });
    await tx.auditLog.create({
      data: { actorId: user.id, action: "CASH_ORDER_PLACED", entity: "Order", entityId: order.id },
    });
    return order;
  });
  revalidatePath("/customer");
  revalidatePath("/admin");
  revalidatePath("/kitchen");
  revalidatePath("/cashier");
  redirect(`/order-confirmation/${result.id}`);
}

export async function createCashOrder(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "CASHIER") redirect("/login");
  let lines: unknown;
  try {
    lines = JSON.parse(String(formData.get("lines") ?? "[]"));
  } catch {
    redirect("/cashier?error=invalid-cart");
  }
  const parsed = cashierOrderSchema.safeParse({
    lines,
    type: String(formData.get("type") ?? ""),
    tableLabel: String(formData.get("tableLabel") ?? ""),
    address: String(formData.get("address") ?? ""),
    postcode: String(formData.get("postcode") ?? ""),
  });
  if (!parsed.success) redirect("/cashier?error=invalid-order");

  const result = await prisma.$transaction(async (tx) => {
    const ids = [...new Set(parsed.data.lines.map((line) => line.id))];
    const menuItems = await tx.menuItem.findMany({ where: { id: { in: ids }, active: true } });
    if (menuItems.length !== ids.length) throw new Error("One or more dishes are unavailable.");
    const quantities = new Map(parsed.data.lines.map((line) => [line.id, line.quantity]));
    const date = indiaBusinessDate();
    const items = [];
    let subtotalPaise = 0;
    for (const item of menuItems) {
      const quantity = quantities.get(item.id) ?? 0;
      const capacity = await tx.dailyDishCapacity.findUnique({
        where: { businessDate_menuItemId: { businessDate: date, menuItemId: item.id } },
      });
      if (!capacity || capacity.capacity - capacity.confirmedQuantity - capacity.heldQuantity < quantity) {
        throw new Error(`${item.name} is not available in that quantity.`);
      }
      const updated = await tx.dailyDishCapacity.updateMany({
        where: {
          id: capacity.id,
          capacity: capacity.capacity,
          confirmedQuantity: capacity.confirmedQuantity,
          heldQuantity: capacity.heldQuantity,
        },
        data: { confirmedQuantity: { increment: quantity } },
      });
      if (updated.count !== 1) throw new Error("Capacity changed during checkout. Please retry.");
      subtotalPaise += item.pricePaise * quantity;
      items.push({
        menuItemId: item.id,
        nameSnapshot: item.name,
        nameTaSnapshot: item.nameTa,
        unitPricePaise: item.pricePaise,
        quantity,
      });
    }

    let deliveryPaise = 0;
    if (parsed.data.type === "DINE_IN" && !parsed.data.tableLabel) throw new Error("Choose a table for dine-in.");
    if (parsed.data.type === "DELIVERY") {
      if (!parsed.data.address || !parsed.data.postcode) throw new Error("Enter a delivery address and postcode.");
      const settings = await tx.restaurantSettings.findUnique({ where: { id: "restaurant" } });
      if (!settings?.servicePostcodes.split(",").map((value) => value.trim()).includes(parsed.data.postcode)) {
        throw new Error("That postcode is outside the delivery area.");
      }
      deliveryPaise = settings.deliveryFeePaise;
    }
    if (parsed.data.type === "DINE_IN") {
      const table = await tx.diningTable.findFirst({ where: { label: parsed.data.tableLabel, active: true } });
      if (!table) throw new Error("Choose an available table.");
    }

    const orderNumber = `DD-${Date.now().toString().slice(-8)}-${randomBytes(2).toString("hex").toUpperCase()}`;
    const order = await tx.order.create({
      data: {
        orderNumber,
        type: parsed.data.type,
        status: "CONFIRMED",
        paymentStatus: "PENDING",
        cashMethod: parsed.data.type === "DELIVERY" ? "CASH_ON_DELIVERY" : "CASH_AT_RESTAURANT",
        subtotalPaise,
        deliveryPaise,
        totalPaise: subtotalPaise + deliveryPaise,
        tableLabel: parsed.data.tableLabel || null,
        deliveryAddress: parsed.data.type === "DELIVERY" ? `${parsed.data.address}, ${parsed.data.postcode}` : null,
        items: { create: items },
        payment: {
          create: {
            amountPaise: subtotalPaise + deliveryPaise,
            status: "PENDING",
            method: parsed.data.type === "DELIVERY" ? "CASH_ON_DELIVERY" : "CASH_AT_RESTAURANT",
            reference: `CASH-${orderNumber}`,
          },
        },
      },
    });
    await tx.auditLog.create({
      data: { actorId: user.id, action: "CASH_ORDER_CREATED", entity: "Order", entityId: order.id },
    });
    return order.orderNumber;
  });
  revalidatePath("/admin");
  revalidatePath("/kitchen");
  revalidatePath("/cashier");
  redirect(`/cashier?created=${encodeURIComponent(result)}`);
}

const transitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED"],
};

export async function advanceOrder(orderId: string, nextStatus: OrderStatus) {
  const user = await getCurrentUser();
  if (!user || !["ADMIN", "KITCHEN", "CASHIER"].includes(user.role)) return { error: "Not authorized." };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !transitions[order.status]?.includes(nextStatus)) return { error: "This status change is not allowed." };
  if (user.role === "KITCHEN" && !["PREPARING", "READY"].includes(nextStatus)) return { error: "Kitchen cannot make that change." };
  if (user.role === "CASHIER" && nextStatus !== "COMPLETED") return { error: "Cashier can only complete ready orders." };

  await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: nextStatus } });
    if (updated.count !== 1) throw new Error("Order status changed. Refresh and try again.");
    await tx.auditLog.create({
      data: { actorId: user.id, action: `ORDER_${nextStatus}`, entity: "Order", entityId: orderId },
    });
    if (nextStatus === "CONFIRMED") {
      const hold = await tx.capacityHold.findUnique({ where: { orderId }, include: { items: true } });
      if (hold && !hold.releasedAt && !hold.convertedAt) {
        for (const held of hold.items) {
          await tx.dailyDishCapacity.update({
            where: { id: held.capacityId },
            data: {
              heldQuantity: { decrement: held.quantity },
              confirmedQuantity: { increment: held.quantity },
            },
          });
        }
        await tx.capacityHold.update({ where: { id: hold.id }, data: { convertedAt: new Date() } });
      }
    }
    if (nextStatus === "CANCELLED" && order.status !== "CANCELLED") {
      const hold = await tx.capacityHold.findUnique({ where: { orderId }, include: { items: true } });
      if (hold && !hold.releasedAt && !hold.convertedAt) {
        for (const held of hold.items) {
          await tx.dailyDishCapacity.update({ where: { id: held.capacityId }, data: { heldQuantity: { decrement: held.quantity } } });
        }
        await tx.capacityHold.update({ where: { id: hold.id }, data: { releasedAt: new Date() } });
      }
    }
  });
  revalidatePath(`/${user.role.toLowerCase()}`);
  return { success: true };
}

export async function setDailyDishCapacity(menuItemId: string, capacity: number) {
  const user = await getCurrentUser();
  if (!user || user.role !== "KITCHEN") return { error: "Not authorized." };
  const parsed = z.number().int().min(0).max(500).safeParse(capacity);
  if (!parsed.success) return { error: "Capacity must be a whole number between 0 and 500." };
  const date = indiaBusinessDate();
  const result = await prisma.$transaction(async (tx) => {
    const item = await tx.menuItem.findFirst({ where: { id: menuItemId, active: true }, select: { id: true } });
    if (!item) return { error: "This menu item is not active." };
    const current = await tx.dailyDishCapacity.findUnique({
      where: { businessDate_menuItemId: { businessDate: date, menuItemId } },
    });
    if (current && parsed.data < current.confirmedQuantity + current.heldQuantity) {
      return { error: "Capacity cannot be lower than confirmed orders and active holds." };
    }
    if (!current) {
      await tx.dailyDishCapacity.create({ data: { businessDate: date, menuItemId, capacity: parsed.data } });
    } else {
      const updated = await tx.dailyDishCapacity.updateMany({
        where: {
          id: current.id,
          confirmedQuantity: current.confirmedQuantity,
          heldQuantity: current.heldQuantity,
        },
        data: { capacity: parsed.data },
      });
      if (updated.count !== 1) return { error: "Capacity changed during this update. Refresh and retry." };
    }
    return { success: true };
  });
  if (result.success) {
    revalidatePath("/kitchen");
    revalidatePath("/admin");
  }
  return result;
}

export async function confirmCashCollection(orderId: string) {
  const user = await getCurrentUser();
  if (!user || !["CASHIER", "ADMIN"].includes(user.role)) return { error: "Not authorized." };

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });
    if (!order?.payment) return { error: "Payment record was not found." };
    if (order.payment.status === "PAID") return { error: "This payment has already been collected.", alreadyPaid: true };

    const receiptNumber = `RC-${order.orderNumber.replace(/^DD-/, "")}`;
    await tx.payment.update({
      where: { id: order.payment.id },
      data: {
        status: "PAID",
        collectedAt: new Date(),
        collectedById: user.id,
        receiptNumber,
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: "PAID" },
    });
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "CASH_COLLECTED",
        entity: "Order",
        entityId: order.id,
        metadata: JSON.stringify({ amountPaise: order.payment.amountPaise, receiptNumber }),
      },
    });
    return { success: true, receiptNumber };
  });
  revalidatePath("/cashier");
  revalidatePath("/admin");
  revalidatePath("/customer");
  return result;
}

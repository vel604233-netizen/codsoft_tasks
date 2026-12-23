import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OperationsPortal } from "@/components/operations-portal";

function businessDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export default async function KitchenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/kitchen");
  if (user.role !== "KITCHEN") redirect(`/${user.role.toLowerCase()}`);
  const [orders, products, capacities] = await Promise.all([
    prisma.order.findMany({
      where: { status: { in: ["PLACED", "CONFIRMED", "PREPARING", "READY", "COMPLETED"] } },
      include: { items: true, payment: true, customer: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
      take: 80,
    }),
    prisma.menuItem.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.dailyDishCapacity.findMany({ where: { businessDate: businessDate() } }),
  ]);
  return <OperationsPortal role="KITCHEN" name={user.name} orders={orders.map((order) => ({ ...order, createdAt: order.createdAt.toISOString(), payment: order.payment ? { ...order.payment, collectedAt: order.payment.collectedAt?.toISOString() ?? null } : null }))} products={products} capacities={capacities} />;
}

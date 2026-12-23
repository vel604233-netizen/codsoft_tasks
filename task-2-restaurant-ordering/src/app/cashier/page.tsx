import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OperationsPortal } from "@/components/operations-portal";

export default async function CashierPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/cashier");
  if (user.role !== "CASHIER") redirect(`/${user.role.toLowerCase()}`);
  const [{ created }, orders, products] = await Promise.all([
    searchParams,
    prisma.order.findMany({ include: { items: true, payment: true, customer: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.menuItem.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  return <OperationsPortal role="CASHIER" name={user.name} orders={orders.map((order) => ({ ...order, createdAt: order.createdAt.toISOString(), payment: order.payment ? { ...order.payment, collectedAt: order.payment.collectedAt?.toISOString() ?? null } : null }))} products={products} notice={created ? `Cash order ${created} placed with pending payment.` : undefined} />;
}

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerCheckout } from "@/components/customer-checkout";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");
  if (user.role !== "CUSTOMER") redirect(`/${user.role.toLowerCase()}`);
  const [items, settings] = await Promise.all([
    prisma.menuItem.findMany({ where: { active: true }, select: { id: true, name: true, nameTa: true, pricePaise: true } }),
    prisma.restaurantSettings.findUnique({ where: { id: "restaurant" } }),
  ]);
  return <>
    <div className="checkout-brand shell"><Link href="/"><Image className="brand" src="/brand/dinedesk-logo.svg" alt="DineDesk" width={340} height={92} /></Link></div>
    <CustomerCheckout name={user.name} items={items} deliveryFeePaise={settings?.deliveryFeePaise ?? 4000} />
  </>;
}

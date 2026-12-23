import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function CustomerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/customer");
  if (user.role !== "CUSTOMER") redirect(`/${user.role.toLowerCase()}`);
  const orders = await prisma.order.findMany({ where: { customerId: user.id }, include: { items: true, payment: true }, orderBy: { createdAt: "desc" }, take: 20 });
  return <main className="customer-account">
    <header className="topbar shell"><Link href="/"><Image className="brand" src="/brand/dinedesk-logo.svg" alt="DineDesk" width={340} height={92} /></Link><nav className="top-links"><Link href="/#menu">Menu</Link><span>Hi, {user.name.split(" ")[0]}</span><form action={async () => { "use server"; const { signOut } = await import("@/lib/auth-actions"); await signOut(); }}><button className="button small">Sign out</button></form></nav></header>
    <div className="shell account-content"><div className="eyebrow">Your DineDesk account</div><h1 className="serif">Welcome back, {user.name.split(" ")[0]}.</h1><p>See where your latest order is and find your favourites again.</p><div className="panel"><div className="panel-head"><h2>Your orders</h2><Link className="text-link" href="/#menu">Order something good ↗</Link></div>
      {orders.length === 0 ? <div className="empty">Your table is waiting. Your first order will show up here.<br /><Link className="button small account-order" href="/#menu">Explore the menu</Link></div> : <div className="panel-body table-scroll"><table className="table"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Order status</th><th>Payment</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><Link className="text-link" href={`/customer/orders/${order.id}`}><strong>{order.orderNumber}</strong></Link></td><td>{order.createdAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</td><td>{order.items.map((item) => `${item.quantity} × ${item.nameSnapshot}`).join(", ")}</td><td>₹{(order.totalPaise / 100).toFixed(0)}</td><td><span className="badge">{order.status}</span></td><td><span className={`badge ${order.paymentStatus === "PAID" ? "green" : ""}`}>{order.paymentStatus}</span><br /><span className="muted">{order.cashMethod === "CASH_ON_DELIVERY" ? "Cash on Delivery" : "Cash at Restaurant"}</span></td></tr>)}</tbody></table></div>}
    </div></div>
  </main>;
}

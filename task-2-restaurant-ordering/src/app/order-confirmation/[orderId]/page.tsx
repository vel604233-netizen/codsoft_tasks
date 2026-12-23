import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function OrderConfirmationPage({ params }: { params: Promise<{ orderId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { orderId } = await params;
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId: user.id },
    include: { items: true, payment: true },
  });
  if (!order) redirect("/customer");
  const cod = order.cashMethod === "CASH_ON_DELIVERY";
  return <main className="confirmation-page"><div className="confirmation-card">
    <div className="eyebrow">Order placed</div>
    <div className="confirmation-mark">✓</div>
    <h1 className="serif">We’ve received your order.</h1>
    <p className="confirmation-number"><span>Order number</span><strong>{order.orderNumber}</strong></p>
    <div className="confirmation-grid"><div><span>Order status</span><strong>{order.status}</strong></div><div><span>Payment</span><strong>PENDING</strong></div><div><span>Amount payable</span><strong>₹{(order.totalPaise / 100).toFixed(0)}</strong></div></div>
    <div className="notice"><strong>{cod ? "Pay cash on Delivery" : "Pay cash at the restaurant"}</strong><br />{cod ? "Keep the exact amount ready for the delivery person. Cash is collected only after delivery handover." : order.type === "DINE_IN" ? "Pay at the restaurant counter after your meal. The cashier will confirm your cash payment." : "Pay at the restaurant counter when collecting your takeaway."}</div>
    <div className="confirmation-actions"><Link className="button" href="/customer">Track my order</Link><Link className="text-link" href="/#menu">Back to menu</Link></div>
  </div></main>;
}

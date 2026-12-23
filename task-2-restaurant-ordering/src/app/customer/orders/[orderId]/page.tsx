import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function CustomerOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { orderId } = await params;
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId: user.id },
    include: { items: true, payment: true },
  });
  if (!order) redirect("/customer");
  const method = order.cashMethod === "CASH_ON_DELIVERY" ? "Cash on Delivery" : "Cash at Restaurant";
  return <main className="order-detail-page shell"><Link className="back-menu" href="/customer">← Your orders</Link><div className="eyebrow">Order detail</div><h1 className="serif">{order.orderNumber}</h1>
    <div className="order-detail-grid"><section className="panel"><div className="panel-head"><h2>Status</h2></div><div className="panel-body"><div className="summary-line"><span>Order status</span><strong>{order.status}</strong></div><div className="summary-line"><span>Payment method</span><strong>{method}</strong></div><div className="summary-line"><span>Payment status</span><strong>{order.paymentStatus}</strong></div><div className="summary-line"><span>Amount payable</span><strong>₹{(order.totalPaise / 100).toFixed(0)}</strong></div><div className="notice">{order.paymentStatus === "PAID" ? "Cash was collected and recorded by authorized restaurant staff." : method === "Cash on Delivery" ? "Pay the delivery person when the order arrives." : "Pay at the restaurant counter. The cashier will confirm receipt."}</div></div></section>
    <section className="panel"><div className="panel-head"><h2>Your dishes</h2></div><div className="panel-body">{order.items.map((item) => <div className="checkout-line" key={item.id}><div><strong>{item.nameSnapshot}</strong><div className="tamil">{item.nameTaSnapshot}</div></div><strong>{item.quantity} × ₹{(item.unitPricePaise / 100).toFixed(0)}</strong></div>)}</div></section></div>
  </main>;
}

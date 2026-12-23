import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ReceiptPage({ params }: { params: Promise<{ orderId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { orderId } = await params;
  const order = await prisma.order.findFirst({
    where: { id: orderId, ...(user.role === "CUSTOMER" ? { customerId: user.id } : {}) },
    include: { items: true, payment: true, customer: true },
  });
  if (!order || order.paymentStatus !== "PAID" || !order.payment?.receiptNumber) redirect(user.role === "CUSTOMER" ? "/customer" : `/${user.role.toLowerCase()}`);
  return <main className="receipt-page"><div className="receipt">
    <div className="receipt-brand">DineDesk</div><div className="eyebrow">Cash receipt</div>
    <h1>{order.payment.receiptNumber}</h1>
    <div className="receipt-meta"><span>Order {order.orderNumber}</span><span>{order.payment.collectedAt?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span></div>
    <table><tbody>{order.items.map((item) => <tr key={item.id}><td>{item.quantity} × {item.nameSnapshot}</td><td>₹{(item.unitPricePaise * item.quantity / 100).toFixed(0)}</td></tr>)}</tbody></table>
    <div className="receipt-total"><span>Cash collected</span><strong>₹{(order.payment.amountPaise / 100).toFixed(0)}</strong></div>
    <div className="receipt-footer">Payment reference: {order.payment.reference}<br />Paid in cash by authorized restaurant staff.</div>
    <span className="receipt-print-note">Use your browser’s Print / Save as PDF option.</span>
    <Link className="text-link" href={`/${user.role.toLowerCase()}`}>Back</Link>
  </div></main>;
}

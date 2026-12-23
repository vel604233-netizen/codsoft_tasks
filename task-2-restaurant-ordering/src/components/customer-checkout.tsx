"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { createCustomerCashOrder } from "@/lib/order-actions";

type CheckoutItem = { id: string; name: string; nameTa: string; pricePaise: number };

export function CustomerCheckout({ name, items, deliveryFeePaise }: {
  name: string;
  items: CheckoutItem[];
  deliveryFeePaise: number;
}) {
  const [cart, updateCart] = useCart();
  const [orderType, setOrderType] = useState("DINE_IN");
  const [address, setAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [tableLabel, setTableLabel] = useState("");
  const [instructions, setInstructions] = useState("");

  const details = useMemo(() => cart.flatMap((line) => {
    const item = items.find((entry) => entry.id === line.id);
    return item ? [{ ...item, quantity: line.quantity }] : [];
  }), [cart, items]);
  const subtotalPaise = details.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0);
  const delivery = orderType === "DELIVERY" ? deliveryFeePaise : 0;

  function updateQuantity(id: string, amount: number) {
    updateCart((current) => {
      const updated = current.flatMap((line) => line.id !== id ? [line] : line.quantity + amount > 0 ? [{ ...line, quantity: line.quantity + amount }] : []);
      return updated;
    });
  }

  return <main className="checkout-page">
    <header className="checkout-top shell"><Link href="/" className="back-menu">← Back to menu</Link><span className="eyebrow">DineDesk checkout</span><span className="checkout-user">Hello, {name.split(" ")[0]}</span></header>
    <div className="shell checkout-layout">
      <section>
        <div className="eyebrow">Almost at the table</div><h1 className="serif">Review your order</h1>
        <p className="checkout-lede">Choose how you’d like to enjoy your meal. Your cart is saved on this device.</p>
        <div className="panel">
          <div className="panel-head"><h2>Your dishes</h2><Link className="text-link" href="/#menu">Add more</Link></div>
          {details.length === 0 ? <div className="empty">Your cart is empty. <Link className="text-link" href="/#menu">Explore the menu.</Link></div> : <div className="panel-body">{details.map((item) => <div className="checkout-line" key={item.id}><div><strong>{item.name}</strong><div className="tamil">{item.nameTa}</div><span className="muted">₹{(item.pricePaise / 100).toFixed(0)} each</span></div><div className="qty-control"><button aria-label={`Remove one ${item.name}`} onClick={() => updateQuantity(item.id, -1)}>−</button><strong>{item.quantity}</strong><button aria-label={`Add one ${item.name}`} onClick={() => updateQuantity(item.id, 1)}>+</button></div><strong>₹{(item.pricePaise * item.quantity / 100).toFixed(0)}</strong></div>)}</div>}
        </div>
        <div className="panel fulfillment"><div className="panel-head"><h2>How are you dining?</h2></div><div className="panel-body">
          <label className="field"><span>Order type</span><select className="search" value={orderType} onChange={(event) => setOrderType(event.target.value)}><option value="DINE_IN">Dine-in</option><option value="TAKEAWAY">Takeaway</option><option value="DELIVERY">Delivery</option></select></label>
          {orderType === "DINE_IN" && <label className="field"><span>Table number</span><input value={tableLabel} onChange={(event) => setTableLabel(event.target.value)} placeholder="e.g. T4" required /></label>}
          {orderType === "TAKEAWAY" && <div className="notice">Pickup details and collection timing will be confirmed by the restaurant.</div>}
          {orderType === "DELIVERY" && <div className="address-grid"><label className="field"><span>Delivery address</span><input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, area, Chennai" /></label><label className="field"><span>Postcode</span><input value={postcode} onChange={(event) => setPostcode(event.target.value)} placeholder="6-digit postcode" inputMode="numeric" /></label><p>Delivery fee: ₹{(deliveryFeePaise / 100).toFixed(0)}. Serviceability is checked when ordering is enabled.</p></div>}
        </div></div>
      </section>
      <aside className="panel checkout-summary"><div className="panel-head"><h2>Order summary</h2></div><div className="panel-body"><div className="summary-line"><span>Subtotal</span><span>₹{(subtotalPaise / 100).toFixed(0)}</span></div>      <div className="summary-line"><span>Discount</span><span>₹0</span></div>
      <div className="summary-line"><span>Delivery</span><span>{delivery ? `₹${(delivery / 100).toFixed(0)}` : "—"}</span></div><div className="cart-total"><strong>Total payable</strong><strong>₹{((subtotalPaise + delivery) / 100).toFixed(0)}</strong></div>
      <fieldset className="payment-method"><legend>Payment method</legend>
        {orderType === "DELIVERY"
          ? <label><input type="radio" name="customer-payment-method" checked readOnly /> <span><strong>Cash on Delivery</strong><small>Pay the delivery person when the order arrives. Your payment will remain pending until cash is collected.</small></span></label>
          : <label><input type="radio" name="customer-payment-method" checked readOnly /> <span><strong>Cash at Restaurant</strong><small>{orderType === "DINE_IN" ? "Pay at the restaurant counter after dining." : "Pay at the restaurant counter when collecting your takeaway."} The cashier confirms cash receipt.</small></span></label>}
      </fieldset>
      <label className="field"><span>Special instructions</span><input name="instructions" form="customer-cash-order" value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Optional" /></label>
      <form action={createCustomerCashOrder} id="customer-cash-order">
        <input type="hidden" name="lines" value={JSON.stringify(cart.map((line) => ({ id: line.id, quantity: line.quantity })))} />
        <input type="hidden" name="type" value={orderType} />
        <input type="hidden" name="tableLabel" value={tableLabel} />
        <input type="hidden" name="address" value={address} />
        <input type="hidden" name="postcode" value={postcode} />
        <input type="hidden" name="instructions" value={instructions} />
        <button className="button checkout-button" type="submit" disabled={details.length === 0 || (orderType === "DELIVERY" ? !address || !postcode : orderType === "DINE_IN" ? !tableLabel : false)}>Confirm cash order</button>
      </form>
      </div></aside>
    </div>
  </main>;
}

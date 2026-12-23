"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { advanceOrder, confirmCashCollection, createCashOrder, setDailyDishCapacity } from "@/lib/order-actions";
import { signOut } from "@/lib/auth-actions";

type PortalRole = "ADMIN" | "KITCHEN" | "CASHIER";
type PortalOrder = {
  id: string;
  orderNumber: string;
  type: string;
  status: string;
  paymentStatus: string;
  cashMethod: string | null;
  payment: { status: string; method: string; reference: string; receiptNumber: string | null; collectedAt: string | null; collectedById: string | null } | null;
  totalPaise: number;
  createdAt: string;
  tableLabel: string | null;
  deliveryAddress: string | null;
  customer: { name: string; email: string } | null;
  items: { nameSnapshot: string; quantity: number; unitPricePaise: number }[];
};
type Product = { id: string; name: string; pricePaise: number; imageUrl: string | null; isVegetarian: boolean };
type Capacity = { menuItemId: string; capacity: number; confirmedQuantity: number; heldQuantity: number };

const roleInfo: Record<PortalRole, { title: string; label: string; nav: string[] }> = {
  ADMIN: { title: "Good morning", label: "Restaurant admin", nav: ["Overview", "Orders", "Menu snapshot", "Sales"] },
  KITCHEN: { title: "Kitchen display", label: "Kitchen team", nav: ["New & confirmed", "Preparing", "Ready"] },
  CASHIER: { title: "Point of sale", label: "Front of house", nav: ["New order", "Transactions"] },
};
const navTargets: Record<PortalRole, string[]> = {
  ADMIN: ["#overview", "#orders", "#menu-snapshot", "#sales"],
  KITCHEN: ["#queue-new", "#queue-preparing", "#queue-ready"],
  CASHIER: ["#new-order", "#transactions"],
};

function money(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function OperationsPortal({ role, name, orders, products, capacities = [], notice }: {
  role: PortalRole;
  name: string;
  orders: PortalOrder[];
  products: Product[];
  capacities?: Capacity[];
  notice?: string;
}) {
  const router = useRouter();
  const info = roleInfo[role];
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderType, setOrderType] = useState("DINE_IN");
  const [pending, setPending] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  async function changeStatus(orderId: string, status: "PREPARING" | "READY" | "COMPLETED") {
    setPending(orderId);
    setActionError("");
    const result = await advanceOrder(orderId, status);
    setPending(null);
    if (result.error) setActionError(result.error);
    else router.refresh();
  }

  async function changeCapacity(menuItemId: string, capacity: number) {
    setActionError("");
    const result = await setDailyDishCapacity(menuItemId, capacity);
    if (result.error) setActionError(result.error);
    else router.refresh();
    return result;
  }

  async function collectCash(orderId: string) {
    setPending(orderId);
    setActionError("");
    const result = await confirmCashCollection(orderId);
    setPending(null);
    if (result.error) setActionError(result.error);
    else router.refresh();
  }

  const cartLines = Object.entries(cart).filter(([, quantity]) => quantity > 0);
  const cartTotal = cartLines.reduce((sum, [id, quantity]) => {
    const item = products.find((product) => product.id === id);
    return sum + (item?.pricePaise ?? 0) * quantity;
  }, 0);

  return <div className={`portal role-${role.toLowerCase()}`}>
    <aside className="sidebar">
      <Link href="/"><Image className="brand" src="/brand/dinedesk-logo-light.svg" alt="DineDesk" width={340} height={92} /></Link>
      <div className="side-label">Workspace</div>
      {info.nav.map((label, index) => <a className={`side-link ${index === 0 ? "selected" : ""}`} href={navTargets[role][index]} key={label}><span className="side-indicator">{String(index + 1).padStart(2, "0")}</span>{label}</a>)}
      <div className="side-bottom"><form action={signOut}><button className="signout" type="submit">Sign out</button></form></div>
    </aside>

    <div className="workspace">
      <header className="portal-top"><div className="eyebrow">DineDesk / {info.label}</div><div className="right"><span>{new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span><div className="avatar" title={name}>{name.slice(0, 1).toUpperCase()}</div></div></header>
      <main className="content" id="workspace">
        {notice && <div className="notice success-notice" role="status">{notice}</div>}
        {actionError && <div className="notice" role="alert">{actionError}</div>}
        {role === "KITCHEN" ? <KitchenView orders={orders} products={products} capacities={capacities} pending={pending} onChange={changeStatus} onCapacity={changeCapacity} /> :
          role === "CASHIER" ? <CashierView products={products} orders={orders} setCart={setCart} cartLines={cartLines} cartTotal={cartTotal} orderType={orderType} setOrderType={setOrderType} onCollect={collectCash} pending={pending} /> :
            <AdminView name={name} orders={orders} products={products} />}
      </main>
    </div>
  </div>;
}

function AdminView({ name, orders, products }: { name: string; orders: PortalOrder[]; products: Product[] }) {
  const businessDate = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
  const today = businessDate(new Date());
  const todaysOrders = orders.filter((order) => businessDate(new Date(order.createdAt)) === today);
  const sales = todaysOrders.filter((order) => order.paymentStatus === "PAID").reduce((total, order) => total + order.totalPaise, 0);
  const pendingCash = todaysOrders.filter((order) => order.paymentStatus === "PENDING").reduce((total, order) => total + order.totalPaise, 0);
  const codPending = todaysOrders.filter((order) => order.paymentStatus === "PENDING" && (order.cashMethod === "CASH_ON_DELIVERY" || order.payment?.method === "CASH_ON_DELIVERY")).reduce((total, order) => total + order.totalPaise, 0);
  const restaurantCash = todaysOrders.filter((order) => order.paymentStatus === "PAID" && (order.cashMethod === "CASH_AT_RESTAURANT" || order.payment?.method === "CASH_AT_RESTAURANT")).reduce((total, order) => total + order.totalPaise, 0);
  return <>
    <div className="page-title" id="overview"><div><div className="eyebrow">Daily service · Chennai</div><h1>{roleInfo.ADMIN.title}, {name.split(" ")[0]}.</h1><p>Here’s the service picture from your restaurant today.</p></div><span className="badge green">Service overview</span></div>
    <div className="stats">
      <div className="stat"><label>Orders today</label><strong>{todaysOrders.length}</strong><small>From recorded orders</small></div>
      <div className="stat" id="sales"><label>Cash collected today</label><strong>{money(sales)}</strong><small>Confirmed cash only</small></div>
      <div className="stat"><label>Pending cash</label><strong>{money(pendingCash)}</strong><small>Not yet collected</small></div>
      <div className="stat"><label>Cash on Delivery pending</label><strong>{money(codPending)}</strong><small>Cash at restaurant: {money(restaurantCash)}</small></div>
    </div>
    <div className="panel" id="orders"><div className="panel-head"><h2>Recent orders</h2><span className="badge">{orders.length} total records</span></div>
      {orders.length === 0 ? <div className="empty">Orders will appear here as customers and cashiers place them.</div> : <div className="panel-body table-scroll"><table className="table"><thead><tr><th>Order</th><th>Type</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong><br /><span className="muted">{new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}</span></td><td>{order.type.replace("_", " ")}</td><td>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</td><td>{money(order.totalPaise)}</td><td><span className={`badge ${order.paymentStatus === "PAID" ? "green" : ""}`}>{order.paymentStatus}</span></td><td><span className="badge">{order.status}</span></td></tr>)}</tbody></table></div>}
    </div>
    <div className="portal-grid" id="menu-snapshot"><div className="portal-link"><strong>Menu snapshot</strong><p>{products.length} active items · pricing in INR</p></div><div className="portal-link"><strong>Kitchen handoff</strong><p>{orders.filter((order) => order.status === "READY").length} orders ready for collection.</p></div><div className="portal-link"><strong>Payment records</strong><p>{orders.filter((order) => order.paymentStatus === "PAID").length} paid orders in the latest records.</p></div></div>
  </>;
}

function KitchenView({ orders, products, capacities, pending, onChange, onCapacity }: {
  orders: PortalOrder[];
  products: Product[];
  capacities: Capacity[];
  pending: string | null;
  onChange: (id: string, status: "PREPARING" | "READY" | "COMPLETED") => void;
  onCapacity: (menuItemId: string, capacity: number) => Promise<{ error?: string; success?: boolean }>;
}) {
  const columns: { status: string; next: "PREPARING" | "READY" | null; title: string; style: string }[] = [
    { status: "PLACED,CONFIRMED", next: "PREPARING", title: "New & confirmed", style: "" },
    { status: "PREPARING", next: "READY", title: "Preparing", style: "preparing" },
    { status: "READY", next: null, title: "Ready to hand over", style: "ready" },
  ];
  return <>
    <div className="page-title"><div><div className="eyebrow">Live service · Chennai</div><h1>Kitchen display</h1><p>Move each ticket forward as the kitchen works through service.</p></div><span className="badge green">{orders.filter((order) => ["PLACED", "CONFIRMED", "PREPARING"].includes(order.status)).length} active tickets</span></div>
    {columns.map((column) => {
      const statuses = column.status.split(",");
      const columnOrders = orders.filter((order) => statuses.includes(order.status));
      return <section className="kitchen-column" id={column.title === "New & confirmed" ? "queue-new" : column.title === "Preparing" ? "queue-preparing" : "queue-ready"} key={column.status}><div className="column-title"><h2>{column.title}</h2><span className="badge">{columnOrders.length}</span></div><div className="queue">
        {columnOrders.length === 0 && <div className="empty">No tickets in this queue.</div>}
        {columnOrders.map((order) => <article className={`ticket ${column.style}`} key={order.id}>
          <div className="ticket-head"><div><strong>{order.orderNumber}</strong><div className="muted">{order.type.replace("_", " ")}{order.tableLabel ? ` · Table ${order.tableLabel}` : ""}</div></div><span className="ticket-age">{new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}</span></div>
          <div className="ticket-items">{order.items.map((item) => <div key={item.nameSnapshot}><strong>{item.quantity} ×</strong> {item.nameSnapshot}</div>)}{order.deliveryAddress && <div className="muted">{order.deliveryAddress}</div>}</div>
          {column.next && <button className="button small" disabled={pending === order.id} onClick={() => onChange(order.id, column.next!)}>{pending === order.id ? "Updating…" : column.next === "PREPARING" ? "Start preparation" : column.next === "READY" ? "Mark ready" : "Handed over"}</button>}
        </article>)}
      </div></section>;
    })}
    <section className="panel completed-queue"><div className="panel-head"><h2>Recently completed</h2><span className="badge">{orders.filter((order) => order.status === "COMPLETED").length} records</span></div>
      {orders.filter((order) => order.status === "COMPLETED").length === 0
        ? <div className="empty">Completed orders will appear here.</div>
        : <div className="panel-body table-scroll"><table className="table"><thead><tr><th>Order</th><th>Type</th><th>Items</th><th>Completed</th></tr></thead><tbody>{orders.filter((order) => order.status === "COMPLETED").map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong></td><td>{order.type.replace("_", " ")}</td><td>{order.items.map((item) => `${item.quantity} × ${item.nameSnapshot}`).join(", ")}</td><td>{new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}</td></tr>)}</tbody></table></div>}
    </section>
    <section className="panel capacity-panel"><div className="panel-head"><h2>Today’s dish capacity</h2><span className="muted">Asia/Kolkata business date</span></div>
      {products.length === 0 ? <div className="empty">No active menu items to configure.</div> : <div className="panel-body table-scroll"><table className="table"><thead><tr><th>Dish</th><th>Daily capacity</th><th>Confirmed</th><th>On hold</th><th>Available</th><th>Update</th></tr></thead><tbody>{products.map((product) => {
        const capacity = capacities.find((entry) => entry.menuItemId === product.id) ?? { capacity: 0, confirmedQuantity: 0, heldQuantity: 0, menuItemId: product.id };
        const available = Math.max(0, capacity.capacity - capacity.confirmedQuantity - capacity.heldQuantity);
        return <CapacityRow key={product.id} product={product} capacity={capacity} available={available} onSave={onCapacity} />;
      })}</tbody></table></div>}
    </section>
  </>;
}

function CapacityRow({ product, capacity, available, onSave }: {
  product: Product;
  capacity: Capacity;
  available: number;
  onSave: (menuItemId: string, capacity: number) => Promise<{ error?: string; success?: boolean }>;
}) {
  const [value, setValue] = useState(String(capacity.capacity));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const result = await onSave(product.id, Number(value));
    setSaving(false);
    setError(result.error ?? "");
  }
  return <tr><td><strong>{product.name}</strong></td><td><input aria-label={`${product.name} daily capacity`} type="number" min="0" max="500" step="1" value={value} onChange={(event) => setValue(event.target.value)} /></td><td>{capacity.confirmedQuantity}</td><td>{capacity.heldQuantity}</td><td><strong>{available}</strong></td><td><form className="capacity-form" onSubmit={save}><button className="button small" type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</button>{error && <div className="inline-error" role="alert">{error}</div>}</form></td></tr>;
}

function CashierView({ products, orders, setCart, cartLines, cartTotal, orderType, setOrderType, onCollect, pending }: {
  products: Product[];
  orders: PortalOrder[];
  setCart: (value: Record<string, number> | ((current: Record<string, number>) => Record<string, number>)) => void;
  cartLines: [string, number][];
  cartTotal: number;
  orderType: string;
  setOrderType: (value: string) => void;
  onCollect: (orderId: string) => Promise<void>;
  pending: string | null;
}) {
  return <>
    <div className="page-title"><div><div className="eyebrow">Front of house</div><h1>Point of sale</h1><p>Build the order, check the bill, and record cash payments.</p></div><span className="badge green">Cash payments</span></div>
    <div className="pos-layout">
      <section className="panel" id="new-order"><div className="panel-head"><h2>Menu</h2><span className="muted">Live prices</span></div><div className="panel-body"><input className="search" placeholder="Search dishes" aria-label="Search dishes" onChange={(event) => document.querySelectorAll<HTMLElement>(".pos-item").forEach((node) => { node.hidden = !node.innerText.toLowerCase().includes(event.target.value.toLowerCase()); })} />
        <div className="pos-grid">{products.map((product) => <button className="pos-item" key={product.id} onClick={() => setCart((current) => ({ ...current, [product.id]: (current[product.id] ?? 0) + 1 }))}>{product.imageUrl && <Image src={product.imageUrl} alt="" width={400} height={240} /> }<span><strong>{product.name}</strong><br />{money(product.pricePaise)}</span></button>)}</div>
      </div></section>
      <aside className="panel"><div className="panel-head"><h2>Current bill</h2><span className="badge">{cartLines.reduce((sum, [, qty]) => sum + qty, 0)} items</span></div><div className="panel-body">
        {cartLines.length === 0 ? <div className="empty">Select dishes to start an order.</div> : cartLines.map(([id, quantity]) => {
          const product = products.find((item) => item.id === id)!;
          return <div className="cart-line" key={id}><div><strong>{product.name}</strong><div className="muted">{money(product.pricePaise)} each</div></div><div className="qty-control"><button aria-label={`Remove one ${product.name}`} onClick={() => setCart((current) => ({ ...current, [id]: Math.max(0, current[id] - 1) }))}>−</button><strong>{quantity}</strong><button aria-label={`Add one ${product.name}`} onClick={() => setCart((current) => ({ ...current, [id]: current[id] + 1 }))}>+</button></div></div>;
        })}
        <label className="field"><span>Order type</span><select className="search" value={orderType} onChange={(event) => setOrderType(event.target.value)}><option value="DINE_IN">Dine-in</option><option value="TAKEAWAY">Takeaway</option><option value="DELIVERY">Delivery</option></select></label>
        {orderType === "DINE_IN" && <label className="field"><span>Table number</span><input name="tableLabel" form="cash-order-form" placeholder="e.g. T4" required /></label>}
        {orderType === "DELIVERY" && <><label className="field"><span>Delivery address</span><input name="address" form="cash-order-form" required /></label><label className="field"><span>Postcode</span><input name="postcode" form="cash-order-form" required /></label></>}
        <div className="cart-total"><span>Subtotal</span><strong>{money(cartTotal)}</strong></div>
        {orderType === "DELIVERY" && <div className="muted">Delivery fee confirmed by server at checkout.</div>}
        <form action={createCashOrder} id="cash-order-form"><input type="hidden" name="lines" value={JSON.stringify(cartLines.map(([id, quantity]) => ({ id, quantity })))} /><input type="hidden" name="type" value={orderType} /><button className="button checkout-button" type="submit" disabled={!cartLines.length}>Place pending cash order</button></form>
      </div></aside>
    </div>
    <section className="panel pending-cash"><div className="panel-head"><h2>Pending cash collection</h2><span className="badge">{orders.filter((order) => order.paymentStatus === "PENDING").length} awaiting</span></div>
      {orders.filter((order) => order.paymentStatus === "PENDING").length === 0 ? <div className="empty">No pending cash payments.</div> : <div className="panel-body table-scroll"><table className="table"><thead><tr><th>Order</th><th>Method</th><th>Amount</th><th>Customer / service</th><th>Action</th></tr></thead>      <tbody>{orders.filter((order) => order.paymentStatus === "PENDING").map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong></td><td><span className="badge">{order.cashMethod === "CASH_ON_DELIVERY" || order.payment?.method === "CASH_ON_DELIVERY" ? "Cash on Delivery" : "Cash at Restaurant"}</span></td><td>{money(order.totalPaise)}</td><td>{order.customer?.name ?? "Walk-in"}{order.customer?.email ? ` · ${order.customer.email}` : ""}{order.tableLabel ? ` · Table ${order.tableLabel}` : ""}</td><td><button className="button small" disabled={pending === order.id} onClick={() => onCollect(order.id)}>{pending === order.id ? "Recording…" : "Confirm cash received"}</button></td></tr>)}</tbody></table></div>}
    </section>
    <section className="panel transactions" id="transactions"><div className="panel-head"><h2>Payment history</h2><span className="badge">{orders.filter((order) => order.paymentStatus === "PAID").length} collected</span></div>{orders.length === 0 ? <div className="empty">Recorded payments will appear here.</div> : <div className="panel-body table-scroll"><table className="table"><thead><tr><th>Order</th><th>Collected</th><th>Amount</th><th>Method</th><th>Receipt</th></tr></thead><tbody>{orders.filter((order) => order.paymentStatus === "PAID").map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong></td><td>{order.payment?.collectedAt ? new Date(order.payment.collectedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "—"}</td><td>{money(order.totalPaise)}</td><td>{order.cashMethod === "CASH_ON_DELIVERY" || order.payment?.method === "CASH_ON_DELIVERY" ? "Cash on Delivery" : "Cash at Restaurant"}</td><td>{order.payment?.receiptNumber ? <Link className="text-link" href={`/receipt/${order.id}`}>{order.payment.receiptNumber}</Link> : "—"}</td></tr>)}</tbody></table></div>}</section>
  </>;
}

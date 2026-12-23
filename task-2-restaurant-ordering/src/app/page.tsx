"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Clock3, Leaf, MapPin, Search, ShoppingBag, Star } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { calculateSubtotal, categories, menu, type MenuItem } from "@/lib/menu";

export default function HomePage() {
  const [active, setActive] = useState("All");
  const [query, setQuery] = useState("");
  const [cartLines, updateCart] = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const cart = useMemo(() => cartLines.flatMap((line) => {
    const item = menu.find((dish) => dish.id === line.id);
    return item ? [{ ...item, quantity: line.quantity }] : [];
  }), [cartLines]);
  const items = useMemo(() => menu.filter((dish) =>
    (active === "All" || dish.category === active) &&
    `${dish.name} ${dish.tamil}`.toLowerCase().includes(query.toLowerCase())
  ), [active, query]);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = calculateSubtotal(cart);

  function add(item: MenuItem) {
    updateCart((current) => {
      const existing = current.find((line) => line.id === item.id);
      return existing
        ? current.map((line) => line.id === item.id ? { ...line, quantity: Math.min(line.quantity + 1, 30) } : line)
        : [...current, { id: item.id, quantity: 1 }];
    });
  }

  return (
    <>
      <header className="topbar shell">
        <Link href="/" aria-label="DineDesk home"><Image className="brand" src="/brand/dinedesk-logo.svg" alt="DineDesk — Order, Dine, Enjoy" width={340} height={92} priority /></Link>
        <nav className="top-links" aria-label="Main navigation">
          <a href="#menu">Our menu</a><a href="#story">Our kitchen</a><Link href="/login">Sign in</Link>
          <a className="button small" href="#menu">Order now</a>
        </nav>
      </header>

      <main>
        <section className="shell hero">
          <div>
            <div className="eyebrow">A table worth gathering around</div>
            <h1>Rooted in Tamil Nadu. Made for your table.</h1>
            <p>From the first pour of filter coffee to the last spoon of payasam, find the familiar flavours of home, made fresh to order.</p>
            <div className="hero-actions"><a className="button" href="#menu">Explore the menu <ArrowRight size={15} style={{ verticalAlign: "middle", marginLeft: 8 }} /></a><a className="text-link" href="#story">Our story&nbsp; ↗</a></div>
            <div className="trustline"><span>Freshly prepared</span><span>Local ingredients</span><span>Made with care</span></div>
          </div>
          <div className="hero-photo">
            <Image src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=90" alt="A South Indian meal served with colourful accompaniments" width={1200} height={900} priority />
            <div className="photo-label"><strong>The lunch worth slowing down for</strong><span>Our much-loved South Indian meals</span></div>
          </div>
        </section>

        <section className="section shell" id="menu">
          <div className="section-head">
            <div><div className="eyebrow">Cooked to order, served with care</div><h2>From our kitchen</h2></div>
            <div className="search-wrap"><Search size={16} /><input aria-label="Search dishes" placeholder="Search the menu" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
          </div>
          <div className="filters" role="group" aria-label="Filter menu by category">
            {categories.map((category) => <button key={category} className={`filter ${active === category ? "active" : ""}`} onClick={() => setActive(category)}>{category}</button>)}
          </div>
          <div className="menu-grid">
            {items.map((dish) => <article className="dish" key={dish.id}>
              <div className="dish-image">
                <Image src={dish.image} alt={dish.name} width={720} height={480} />
                {dish.featured && <span className="dish-ribbon"><Star size={11} fill="currentColor" /> House favourite</span>}
              </div>
              <div className="dish-body">
                <div className="dish-meta"><span><i className={`dot ${dish.vegetarian ? "" : "nonveg"}`} />{dish.vegetarian ? "Vegetarian" : "Non-vegetarian"}</span><span><Clock3 size={12} /> {dish.minutes} min</span></div>
                <h3>{dish.name}</h3><div className="tamil">{dish.tamil}</div>
                <p className="dish-description">{dish.description}</p>
                <div className="dish-foot"><span className="price">₹{dish.price}</span><button className="add-btn" aria-label={`Add ${dish.name} to cart`} onClick={() => add(dish)}>+</button></div>
              </div>
            </article>)}
          </div>
          {items.length === 0 && <div className="empty">No dishes match that search. Try another name or category.</div>}
        </section>

        <section className="banner" id="story"><div className="shell banner-inner"><div><div className="eyebrow" style={{ color: "#d8b56e" }}>Good food, good company</div><h2>Make room for one more.</h2><p>Bring your people and enjoy a little more time around the table.</p></div><Link className="button gold" href="/register">Create your account <ArrowRight size={15} style={{ verticalAlign: "middle", marginLeft: 8 }} /></Link></div></section>
        <section className="shell location-row"><div><MapPin size={17} /><strong>Find us</strong><span>Chennai, Tamil Nadu</span></div><div><Leaf size={17} /><strong>Made fresh</strong><span>Every dish, every day</span></div><div><ShoppingBag size={17} /><strong>Order your way</strong><span>Dine-in · Takeaway · Delivery</span></div></section>
      </main>

      <footer className="footer"><div className="shell footer-inner"><Image className="brand" src="/brand/dinedesk-logo-light.svg" alt="DineDesk" width={340} height={92} /><span>Thoughtful food. Warm welcomes. Chennai, Tamil Nadu.</span><span>© 2026 DineDesk</span></div></footer>
      {cartCount > 0 && <button className="cart-pill" onClick={() => setCartOpen(true)}><ShoppingBag size={16} style={{ verticalAlign: "middle", marginRight: 8 }} />{cartCount} items · ₹{subtotal} · View cart</button>}
      {cartOpen && <div className="overlay" role="presentation" onClick={() => setCartOpen(false)}><aside className="cart-drawer" aria-label="Your cart" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-head"><div><div className="eyebrow">Your order</div><h2 className="serif">A little something good</h2></div><button className="close" aria-label="Close cart" onClick={() => setCartOpen(false)}>×</button></div>
        {cart.length === 0 ? <div className="empty">Your cart is empty.</div> : cart.map((item) => <div className="cart-line" key={item.id}><div><strong>{item.name}</strong><div className="tamil">{item.quantity} × ₹{item.price}</div></div><div><strong>₹{item.quantity * item.price}</strong><button className="remove-link" onClick={() => updateCart((current) => current.filter((line) => line.id !== item.id))}>Remove</button></div></div>)}
        <div className="cart-total"><span>Subtotal</span><strong>₹{subtotal}</strong></div>
        <p className="cart-note">Delivery charges, if applicable, are shown at checkout.</p>
        <Link href="/login?next=/checkout" className="button checkout-button">Continue to checkout <ArrowRight size={15} /></Link>
        <button className="continue-link" onClick={() => setCartOpen(false)}>Continue exploring</button>
      </aside></div>}
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, KEY, ls, useStore } from "../store";
import { INDIAN_STATES, isEmail, lineDetails, money } from "../format";
import { ProductArt } from "../components/Product";
import { useTitle } from "../components/Layout";

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = "https://checkout.razorpay.com/v1/checkout.js";
    sc.onload = resolve;
    sc.onerror = () => reject(new Error("Couldn't load Razorpay. Please check your connection and try again."));
    document.head.appendChild(sc);
  });
}

/* An order is waiting for payment: retry or check again */
function PendingPanel({ view, onRetry, onRecheck }) {
  const { pending, msg, isError } = view;
  const o = pending.order;
  const [busy, setBusy] = useState(false);
  useEffect(() => setBusy(false), [view]);
  return (
    <div className="panel" style={{ maxWidth: 640 }}>
      <h2>Complete your payment</h2>
      <p>Order <b>{o.id}</b> · {money(o.total)} · {pending.method === "sabpaisa" ? "SabPaisa" : "Razorpay"}</p>
      {msg && <p className={`notice ${isError ? "notice-err" : ""}`} style={{ marginTop: 12 }}>{msg}</p>}
      <div className="hero-actions" style={{ marginTop: 16 }}>
        <button className="btn btn-accent" id="retry" disabled={busy} onClick={() => { setBusy(true); onRetry(); }}>Pay {money(o.total)}</button>
        {pending.method === "sabpaisa" && <button className="btn btn-ghost" id="recheck" onClick={onRecheck}>I've already paid — check again</button>}
        <Link className="btn btn-ghost" to={`/track-order.html?order=${encodeURIComponent(o.id)}&email=${encodeURIComponent(o.customer.email)}`}>View order</Link>
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>Unpaid orders are cancelled automatically after 2 hours.</p>
    </div>
  );
}

export default function Checkout() {
  const Store = useStore();
  const s = Store.settings();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  useTitle("Checkout | Banca Services");

  // mode: loading | form | pending | message | redirect
  const [mode, setMode] = useState("loading");
  const [pendingView, setPendingView] = useState(null);
  const [message, setMessage] = useState("");
  const [f, setF] = useState({});
  const [pay, setPayMethod] = useState("");
  const [err, setErr] = useState("");
  const [placing, setPlacing] = useState(false);
  const started = useRef(false);

  const done = (o) => {
    Store.setPending(null);
    setMode("redirect");
    navigate(`/track-order.html?order=${encodeURIComponent(o.id)}&email=${encodeURIComponent(o.customer.email)}&new=1`);
  };
  const showPending = (pending, msg = "", isError = false) => { setPendingView({ pending, msg, isError }); setMode("pending"); };

  /* ---------- online payment ---------- */
  async function payNow(pending) {
    const o = pending.order;
    if (pending.method === "sabpaisa") {
      const r = await Store.startSabPaisa(o.id, o.customer.email);
      if (r.paid) return done(r.order);
      window.location.href = r.redirectUrl;
      return;
    }
    await loadRazorpay();
    const rp = pending.razorpay;
    const rzp = new window.Razorpay({
      key: rp.keyId,
      order_id: rp.orderId,
      amount: rp.amount,
      currency: rp.currency,
      name: rp.name || s.storeName,
      description: `Order ${o.id}`,
      image: window.location.origin + "/assets/img/icon.svg",
      prefill: { name: o.customer.name, email: o.customer.email, contact: o.customer.phone },
      theme: { color: "#184C3E" },
      handler: async (resp) => {
        showPending(pending, "Confirming your payment…");
        try { const r = await Store.verifyRazorpay(o.id, resp); done(r.order); }
        catch (e) { showPending(pending, e.message, true); }
      },
      modal: { ondismiss: () => showPending(pending, "The payment window was closed before paying.", true) },
    });
    rzp.on("payment.failed", (r) => showPending(pending, r?.error?.description || "The payment failed.", true));
    rzp.open();
  }
  const retry = async () => {
    const pending = pendingView.pending;
    try { await payNow(pending); } catch (e) { showPending(pending, e.message, true); }
  };
  const recheck = async () => {
    const pending = pendingView.pending;
    try {
      const r = await Store.recheckSabPaisa(pending.order.id, pending.order.customer.email);
      if (r.order.paymentStatus === "paid") return done(r.order);
      showPending(pending, "We haven't received the payment yet.", true);
    } catch (e) { showPending(pending, e.message, true); }
  };

  /* ---------- first load ---------- */
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      /* back from SabPaisa: ?sp=success|failed|pending&order=..&email=.. */
      const sp = params.get("sp"), no = params.get("order"), em = params.get("email");
      if (sp && no && em) {
        try {
          const r = await Store.recheckSabPaisa(no, em);
          if (r.order.paymentStatus === "paid") return done(r.order);
          return showPending({ order: r.order, method: "sabpaisa" },
            sp === "failed" ? "The payment didn't go through." : "We're waiting for SabPaisa to confirm the payment.", sp === "failed");
        } catch (e) { setMessage(e.message); return setMode("message"); }
      }
      const t0 = Store.totals();
      const pending = Store.pending();
      if (!t0.lines.length && pending) return showPending(pending);
      if (!t0.lines.length) return setMode("form"); // renders the empty state

      const saved = ls.get(KEY("customer"), {});
      // Use secure account details when available; guest checkout still works.
      if (!s.previewMode) {
        try {
          const r = await api("/account/me");
          if (r.customer) { saved.name = r.customer.name; saved.email = r.customer.email; saved.phone = r.customer.phone || saved.phone; }
          const a = await api("/account/addresses");
          if (a.addresses?.length) {
            const first = a.addresses[0];
            Object.assign(saved, { address: first.address, landmark: first.landmark, city: first.city, state: first.state, pin: first.pin });
          }
        } catch (_) {} // guest buyer; do not block checkout
      }
      setF(saved);
      setMode("form");
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const t = Store.totals();
  const methods = [
    s.previewMode && { v: "demo", t: "Preview order — no payment", d: "For testing with fictional details only. No money, email or delivery." },
    s.razorpayEnabled && { v: "razorpay", t: "Pay online — Razorpay", d: "UPI, cards, net banking, wallets" },
    s.sabpaisaEnabled && { v: "sabpaisa", t: "Pay online — SabPaisa", d: "UPI, cards, net banking" },
    s.codEnabled && { v: "cod", t: "Cash on delivery", d: "Printed items only" },
  ].filter(Boolean);
  const cod = methods.find((m) => m.v === "cod");
  const usable = methods.filter((m) => m.v !== "cod" || !t.hasDigital);
  const method = usable.some((m) => m.v === pay) ? pay : usable[0]?.v || "";

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const v = (k) => f[k] || "";

  async function submit(e) {
    e.preventDefault();
    const val = (k) => String(f[k] || "").trim();
    const customer = { name: val("name"), email: val("email"), phone: val("phone").replace(/[^\d+]/g, "") };
    if (t.needsShipping) Object.assign(customer, { address: val("address"), landmark: val("landmark"), city: val("city"), state: val("state"), pin: val("pin") });
    const fail = (msg, id) => { setErr(msg); if (id) document.getElementById(`c-${id}`)?.focus(); };
    if (!customer.name) return fail("Please enter your name.", "name");
    if (!isEmail(customer.email)) return fail("Please enter a valid email.", "email");
    if (!/^(\+?91)?[6-9]\d{9}$/.test(customer.phone)) return fail("Please enter a valid 10-digit mobile number.", "phone");
    if (t.needsShipping) {
      if (!customer.address) return fail("Please enter your address.", "address");
      if (!customer.city) return fail("Please enter your city.", "city");
      if (!customer.state) return fail("Please choose your state.", "state");
      if (!/^[1-9]\d{5}$/.test(customer.pin)) return fail("PIN code must be 6 digits.", "pin");
    }
    if (!method) return fail("Please choose a payment method.");
    setErr("");
    ls.set(KEY("customer"), customer);
    setPlacing(true);
    let r;
    try {
      r = await Store.placeOrder({ customer, paymentMethod: method });
    } catch (e2) {
      setPlacing(false);
      return fail(e2.message);
    }
    if (method === "cod" || method === "demo") { Store.finishCheckout(); return done(r.order); }
    const pending = { order: r.order, method, razorpay: r.razorpay };
    Store.setPending(pending);
    showPending(pending, "Opening the payment page…");
    Store.finishCheckout();
    try { await payNow(pending); } catch (e3) { showPending(pending, e3.message, true); }
  }

  let content;
  if (mode === "loading" || mode === "redirect") content = <p className="loading">{params.get("sp") ? "Checking your payment…" : "Loading…"}</p>;
  else if (mode === "message") content = <p className="notice notice-err">{message}</p>;
  else if (mode === "pending") content = <PendingPanel view={pendingView} onRetry={retry} onRecheck={recheck} />;
  else if (!t.lines.length) {
    content = <div className="panel empty"><i className="fa-solid fa-cart-shopping"></i><p>Your cart is empty.</p><Link to="/gift-cards" className="btn">Shop gift cards</Link></div>;
  } else {
    content = (
      <form className="cart-layout" id="co" noValidate onSubmit={submit}>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <section className="panel">
            <h2>Your details</h2>
            <p className="small muted" style={{ marginBottom: 14 }}>Already have an account? <Link className="link" to="/account.html">Sign in</Link> to save details and see your orders.</p>
            {s.previewMode && <p className="notice" style={{ marginBottom: 12 }}>This is a demo. Use invented contact and address details; no payment, email, or delivery takes place.</p>}
            <div className="form-grid">
              <label className="field full">Full name<input id="c-name" autoComplete="name" maxLength={120} value={v("name")} onChange={set("name")} required /></label>
              <label className="field">Email <small>(order updates{t.hasDigital ? " and digital cards" : ""})</small><input id="c-email" type="email" autoComplete="email" maxLength={190} value={v("email")} onChange={set("email")} required /></label>
              <label className="field">Mobile number<input id="c-phone" type="tel" autoComplete="tel" inputMode="numeric" maxLength={13} placeholder="10-digit mobile" value={v("phone")} onChange={set("phone")} required /></label>
            </div>
          </section>
          {t.needsShipping && (
            <section className="panel">
              <h2>Delivery address</h2>
              <div className="form-grid">
                <label className="field full">Address<input id="c-address" autoComplete="street-address" maxLength={255} value={v("address")} onChange={set("address")} required /></label>
                <label className="field full">Landmark <small>(optional)</small><input id="c-landmark" maxLength={190} value={v("landmark")} onChange={set("landmark")} /></label>
                <label className="field">City<input id="c-city" autoComplete="address-level2" maxLength={100} value={v("city")} onChange={set("city")} required /></label>
                <label className="field">State
                  <select id="c-state" value={v("state")} onChange={set("state")} required>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </label>
                <label className="field">PIN code<input id="c-pin" autoComplete="postal-code" inputMode="numeric" maxLength={6} value={v("pin")} onChange={set("pin")} required /></label>
              </div>
            </section>
          )}
          <section className="panel">
            <h2>Payment</h2>
            {usable.length ? (
              <div className="pay-options">
                {usable.map((m) => (
                  <label key={m.v}><input type="radio" name="pay" value={m.v} checked={method === m.v} onChange={() => setPayMethod(m.v)} /><span>{m.t}<small>{m.d}</small></span></label>
                ))}
              </div>
            ) : <p className="notice notice-err">Online payment isn't set up yet. Please contact us to complete your order.</p>}
            {cod && t.hasDigital && <p className="small muted" style={{ marginTop: 10 }}>Cash on delivery isn't available because your cart has digital cards.</p>}
          </section>
        </div>
        <aside className="panel summary">
          <h2>Order summary</h2>
          {t.lines.map((l) => (
            <div className="mini-line" key={l.key}>
              <ProductArt p={l.product} cls="art-sm" />
              <span><b>{l.product.name}</b> × {l.qty}<br /><span className="muted small">{lineDetails(l)}</span></span>
              <b>{money(l.lineTotal)}</b>
            </div>
          ))}
          <hr style={{ border: 0, borderTop: "1px solid var(--line)", width: "100%" }} />
          <div className="row-between"><span>Subtotal</span><b>{money(t.subtotal)}</b></div>
          {t.discount > 0 && <div className="row-between ok-text"><span>Coupon {t.coupon.code}</span><b>−{money(t.discount)}</b></div>}
          {t.needsShipping && <div className="row-between"><span>Shipping</span><b>{t.shipping ? money(t.shipping) : "Free"}</b></div>}
          {t.tax > 0 && <div className="row-between"><span>Tax ({s.taxPercent}%)</span><b>{money(t.tax)}</b></div>}
          <div className="row-between grand"><span>Total</span><span>{money(t.total)}</span></div>
          {t.couponError && <p className="err-text">{t.couponError}</p>}
          <p className="form-error" id="co-err" role="alert">{err}</p>
          <button className="btn btn-accent btn-block" type="submit" id="place" disabled={!usable.length || placing}>
            {placing ? "Placing order…" : `Place order · ${money(t.total)}`}
          </button>
          <p className="small muted">By placing the order you agree to our <Link className="link" to="/policies/terms-and-conditions">Terms</Link>, <Link className="link" to="/policies/return-refund-policy">Refund Policy</Link> and <Link className="link" to="/policies/privacy-policy">Privacy Policy</Link>.</p>
        </aside>
      </form>
    );
  }

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs"><Link to="/">Home</Link> / <Link to="/cart.html">Cart</Link> / Checkout</p>
        <h1 className="page-title">Checkout</h1>
      </div>
      <div id="checkout">{content}</div>
    </main>
  );
}

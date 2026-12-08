import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_URL, useStore } from "../store";
import { isEmail, money, todayISO } from "../format";
import { useTitle } from "../components/Layout";

const Pill = ({ kind = "", children }) => <span className={`status-pill ${kind}`}>{children}</span>;
const PAY_LABEL = { cod: "Cash on delivery", razorpay: "Razorpay", sabpaisa: "SabPaisa", demo: "Preview order (no payment)" };

function itemStatus(i) {
  if (i.delivery === "digital") {
    if (i.deliveryStatus === "sent") return <Pill kind="ok">Emailed</Pill>;
    if (i.sendOn && i.sendOn > todayISO()) return <Pill>Scheduled for {i.sendOn}</Pill>;
    return <Pill>Preparing</Pill>;
  }
  if (i.deliveryStatus === "delivered") return <Pill kind="ok">Delivered</Pill>;
  if (i.deliveryStatus === "shipped") return <Pill>Shipped</Pill>;
  return <Pill>Preparing</Pill>;
}

function OrderView({ o, isNew }) {
  const Store = useStore();
  const onlyDigital = !o.needsShipping;
  const steps = o.paymentMethod === "demo" ? ["Created", "Preview", "No payment", "No delivery"]
    : o.paymentMethod === "cod" ? ["Placed", "Processing", "Shipped", "Delivered"]
    : onlyDigital ? ["Placed", "Paid", "Sending", "Delivered"]
    : ["Placed", "Paid", "Shipped", "Delivered"];
  const reached = o.status === "Cancelled" ? 0 : o.status === "Delivered" ? 4 : o.status === "Shipped" ? 3
    : o.status === "Processing" || o.status === "Paid" ? 2 : 1;
  const invoice = `${API_URL}/orders/${encodeURIComponent(o.id)}/invoice?email=${encodeURIComponent(o.customer.email)}`;

  return (
    <>
      {isNew && (
        <div className="notice notice-ok" style={{ marginBottom: 16 }}>
          <b>Thank you! Your order has been placed.</b>{" "}
          {o.paymentStatus === "paid" ? "Payment received — " : ""}
          {Store.settings().previewMode ? "This demo order was created locally. Nothing was paid, emailed or dispatched." : `we've emailed the details to ${o.customer.email}.`}
        </div>
      )}
      <div className="panel" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div className="row-between" style={{ flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>Order {o.id}</h2>
          {o.status === "Cancelled" ? <Pill kind="bad">Cancelled</Pill> : <Pill kind={o.status === "Delivered" ? "ok" : ""}>{o.status}</Pill>}
        </div>
        {o.status !== "Cancelled" && (
          <div className="steps">{steps.map((st, i) => <div key={st} className={`step ${i < reached ? "done" : ""}`}>{st}</div>)}</div>
        )}
        {o.paymentMethod !== "cod" && o.paymentMethod !== "demo" && o.paymentStatus !== "paid" && o.status !== "Cancelled" && (
          <p className="notice">Payment not received yet. <Link className="link" to="/checkout.html">Complete payment</Link></p>
        )}
        <div className="order-meta">
          <div><span className="muted small">Placed on</span><b>{new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</b></div>
          <div><span className="muted small">Payment</span><b>{PAY_LABEL[o.paymentMethod] || o.paymentMethod} · {o.paymentStatus}</b></div>
          {o.refundStatus && o.refundStatus !== "none" && <div><span className="muted small">Refund</span><b>{o.refundStatus}</b></div>}
          {(o.courierName || o.trackingNo) && (
            <>
              <div><span className="muted small">Courier</span><b>{o.courierName || "—"}</b></div>
              <div><span className="muted small">Tracking number</span><b>{o.trackingNo || "—"}</b></div>
            </>
          )}
          {o.needsShipping && <div><span className="muted small">Ship to</span><b>{[o.customer.address, o.customer.city, o.customer.state, o.customer.pin].filter(Boolean).join(", ")}</b></div>}
        </div>
        <div>
          {o.items.map((i, n) => (
            <div key={n} className="row-between" style={{ padding: "12px 0", borderTop: "1px solid var(--line)", flexWrap: "wrap" }}>
              <span><b>{i.name}</b> × {i.qty}<br />
                <span className="small muted">{i.amount ? `Value ${money(i.amount)} · ` : ""}{i.delivery === "digital" ? `By email${i.recipientEmail ? ` to ${i.recipientName || i.recipientEmail}` : ""}` : "Shipped"}</span>
              </span>
              <span style={{ display: "flex", gap: 12, alignItems: "center" }}>{itemStatus(i)}<b>{money(i.price * i.qty)}</b></span>
            </div>
          ))}
        </div>
        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 6, maxWidth: 340, marginLeft: "auto", width: "100%" }}>
          <div className="row-between"><span>Subtotal</span><b>{money(o.subtotal)}</b></div>
          {o.discount > 0 && <div className="row-between ok-text"><span>Discount{o.coupon ? ` (${o.coupon})` : ""}</span><b>−{money(o.discount)}</b></div>}
          {o.needsShipping && <div className="row-between"><span>Shipping</span><b>{o.shipping ? money(o.shipping) : "Free"}</b></div>}
          {o.tax > 0 && <div className="row-between"><span>Tax</span><b>{money(o.tax)}</b></div>}
          <div className="row-between grand" style={{ fontSize: 18, fontWeight: 800 }}><span>Total</span><span>{money(o.total)}</span></div>
        </div>
        <div className="hero-actions">
          <a className="btn btn-ghost" href={invoice} target="_blank" rel="noopener noreferrer"><i className="fa-solid fa-file-invoice"></i>{o.paymentMethod === "demo" ? "Preview receipt" : "Invoice"}</a>
          <Link className="btn btn-ghost" to="/contact.html">Need help?</Link>
        </div>
      </div>
    </>
  );
}

export default function TrackOrder() {
  const Store = useStore();
  const [params, setParams] = useSearchParams();
  const isNew = params.get("new") === "1";
  const [no, setNo] = useState(params.get("order") || "");
  const [email, setEmail] = useState(params.get("email") || "");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  useTitle(isNew && order ? "Order placed | Banca Services" : "Track your order | Banca Services");

  async function lookup(n, e) {
    setErr(""); setOrder(null); setLoading(true);
    try { setOrder(await Store.trackOrder(n, e)); }
    catch (x) { setErr(x.message); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    const n = params.get("order"), e = params.get("email");
    if (n && e) { setNo(n); setEmail(e); lookup(n, e); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => {
    e.preventDefault();
    const n = no.trim().toUpperCase(), em = email.trim();
    if (!n || !isEmail(em)) return setErr("Enter your order number and the email you used.");
    setParams({ order: n, email: em }, { replace: true });
    lookup(n, em);
  };

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs"><Link to="/">Home</Link> / Track order</p>
        <h1 className="page-title" id="title">{isNew && order ? "Order placed" : "Track your order"}</h1>
      </div>
      <form className="panel track-form" id="track" noValidate onSubmit={submit}>
        <label className="field">Order number<input id="t-no" placeholder="e.g. BS123456789" maxLength={20} required value={no} onChange={(e) => setNo(e.target.value)} /></label>
        <label className="field">Email used for the order<input id="t-email" type="email" maxLength={190} required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="btn" type="submit">Track order</button>
      </form>
      <p className="form-error" id="t-err" role="alert" style={{ marginTop: 10 }}>{err}</p>
      <div id="result" style={{ marginTop: 16 }}>
        {loading && <p className="loading">Looking up your order…</p>}
        {order && <OrderView o={order} isNew={isNew} />}
      </div>
    </main>
  );
}

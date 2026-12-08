import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { lineDetails, money, productUrl } from "../format";
import { ProductArt, QtyStepper } from "../components/Product";
import { useTitle } from "../components/Layout";

function Summary() {
  const Store = useStore();
  const t = Store.totals();
  const s = Store.settings();
  const c = Store.coupon();
  const [code, setCode] = useState(c?.code || "");
  const [msg, setMsg] = useState(null); // { text, error }
  useEffect(() => { setMsg(null); }, [t.discount, t.couponError]);

  const apply = async (e) => {
    e.preventDefault();
    try {
      const r = await Store.applyCoupon(code);
      if (!r.valid && r.error) setMsg({ text: r.error, error: true });
      else setMsg(null);
    } catch (err) {
      setMsg({ text: err.message, error: true });
    }
  };
  const status = msg || (t.couponError ? { text: t.couponError, error: true } : t.discount ? { text: "Coupon applied.", error: false } : { text: "", error: false });

  return (
    <aside className="panel summary">
      <h2>Order summary</h2>
      <div className="row-between"><span>Subtotal</span><b>{money(t.subtotal)}</b></div>
      {t.discount > 0 && <div className="row-between ok-text"><span>Coupon {t.coupon.code}</span><b>−{money(t.discount)}</b></div>}
      {t.needsShipping && <div className="row-between"><span>Shipping</span><b>{t.shipping ? money(t.shipping) : "Free"}</b></div>}
      {t.tax > 0 && <div className="row-between"><span>Tax ({s.taxPercent}%)</span><b>{money(t.tax)}</b></div>}
      <div className="row-between grand"><span>Total</span><span>{money(t.total)}</span></div>
      {t.needsShipping && t.shipping > 0 && <p className="small muted">Free shipping on printed items above {money(s.freeShippingAbove)}.</p>}
      <form className="coupon-row" id="coupon-form" onSubmit={apply}>
        <label htmlFor="coupon" className="sr-only">Coupon code</label>
        <input id="coupon" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} />
        <button className="btn btn-ghost" type="submit">Apply</button>
      </form>
      <p id="coupon-msg" className={status.error ? "err-text" : "ok-text"}>{status.text}</p>
      <Link to="/checkout.html" className="btn btn-accent btn-block">Proceed to checkout</Link>
      <Link to="/gift-cards" className="btn btn-ghost btn-block">Continue shopping</Link>
    </aside>
  );
}

export default function Cart() {
  const Store = useStore();
  const t = Store.totals();
  useTitle("Your cart | Banca Services");

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs"><Link to="/">Home</Link> / Cart</p>
        <h1 className="page-title">Your cart</h1>
      </div>
      <div id="cart">
        {!t.lines.length ? (
          <div className="panel empty">
            <i className="fa-solid fa-cart-shopping"></i><p>Your cart is empty.</p>
            <div className="hero-actions" style={{ justifyContent: "center" }}>
              <Link to="/gift-cards" className="btn">Shop gift cards</Link>
              <Link to="/greeting-cards" className="btn btn-ghost">Shop greeting cards</Link>
            </div>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="panel cart-lines">
              {t.lines.map((l) => (
                <div className="line" key={l.key}>
                  <Link to={productUrl(l.product)} className="line-img"><ProductArt p={l.product} cls="art-sm" /></Link>
                  <div className="line-info">
                    <Link to={productUrl(l.product)} className="line-name">{l.product.name}</Link>
                    <p className="muted small">{lineDetails(l)}{l.opts?.recipientEmail ? ` · ${l.opts.recipientEmail}` : ""}</p>
                    {l.opts?.message && <p className="small" style={{ marginTop: 4 }}>“{l.opts.message}”</p>}
                    <QtyStepper line={l} />
                  </div>
                  <div className="line-end">
                    <b>{money(l.lineTotal)}</b>
                    {l.unit * l.qty < (l.amount || 0) * l.qty && <s className="small muted">{money(l.amount * l.qty)}</s>}
                    <button className="link-btn" onClick={() => Store.removeFromCart(l.key)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
            <Summary />
          </div>
        )}
      </div>
    </main>
  );
}

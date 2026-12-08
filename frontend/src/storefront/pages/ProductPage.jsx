import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { useUI } from "../ui";
import { deliveryLabel, isEmail, money, pctOff, todayISO } from "../format";
import { ProductArt, ProductCard } from "../components/Product";
import { useTitle } from "../components/Layout";

const nl2br = (text) => String(text).split("\n").map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>);

function BuyForm({ p }) {
  const Store = useStore();
  const { toast, openDrawer } = useUI();
  const navigate = useNavigate();
  const isGift = p.type === "giftcard";
  const today = todayISO();
  const values = p.denominations?.length ? p.denominations : [];
  const custom = !!(p.minAmount && p.maxAmount);
  const off = pctOff(p);
  const canEcard = !isGift && (p.delivery === "digital" || p.delivery === "both");
  const canPrint = !isGift && (p.delivery === "physical" || p.delivery === "both");

  const [amount, setAmount] = useState(isGift ? (values.includes(1000) ? 1000 : values[0] || p.minAmount) : null);
  const [customVal, setCustomVal] = useState("");
  const [qty, setQty] = useState(1);
  const [delivery, setDelivery] = useState(canEcard ? "ecard" : "printed");
  const [sendTo, setSendTo] = useState("other");
  const [rName, setRName] = useState("");
  const [rEmail, setREmail] = useState("");
  const [rDate, setRDate] = useState(today);
  const [rName2, setRName2] = useState("");
  const [rMsg, setRMsg] = useState("");
  const [err, setErr] = useState("");

  const showRecipientBox = (isGift && p.delivery === "digital") || canEcard;
  const emailedNow = isGift || delivery === "ecard";
  const focus = (id) => document.getElementById(id)?.focus();

  const add = () => {
    setErr("");
    if (isGift && !Store.validAmount(p, amount)) {
      setErr(custom ? `Choose an amount between ${money(p.minAmount)} and ${money(p.maxAmount)}.` : "Choose a value.");
      return false;
    }
    const opts = {};
    const emailed = (isGift && p.delivery === "digital") || (!isGift && delivery === "ecard" && canEcard);
    if (!isGift && canEcard && canPrint) opts.delivery = delivery;
    if (!isGift && canEcard && !canPrint) opts.delivery = "ecard";
    if (emailed) {
      if (sendTo !== "me") {
        if (!rName.trim()) { setErr("Please add the recipient's name."); focus("r-name"); return false; }
        if (!isEmail(rEmail)) { setErr("Please enter a valid email for the recipient."); focus("r-email"); return false; }
        opts.recipientName = rName.trim();
        opts.recipientEmail = rEmail.trim();
      }
      opts.sendOn = rDate || today;
    } else if (rName2.trim()) {
      opts.recipientName = rName2.trim();
    }
    if (rMsg.trim()) opts.message = rMsg.trim();
    const r = Store.addToCart(p.id, { qty, amount: isGift ? amount : null, opts });
    if (!r.ok) { setErr(r.error); return false; }
    return true;
  };

  const pay = isGift ? Store.unitPrice(p, amount) : p.price;

  return (
    <form className="pdp-info" id="buy" noValidate onSubmit={(e) => { e.preventDefault(); if (add()) { toast("Added to cart"); openDrawer(); } }}>
      <div>
        <h1>{p.name}</h1>
        <div className="badges" style={{ marginTop: 10 }}>
          <span className="chip"><i className={`fa-solid ${isGift ? (p.delivery === "digital" ? "fa-envelope" : "fa-truck") : "fa-pen-nib"}`}></i>{deliveryLabel(p)}</span>
          {p.personalisable && <span className="chip"><i className="fa-solid fa-heart"></i>Personalise</span>}
          {p.stock <= 0 ? <span className="chip" style={{ background: "#FDECEA", color: "#B42318" }}>Sold out</span>
            : p.stock < 10 ? <span className="chip">Only {p.stock} left</span> : null}
        </div>
      </div>

      <div className="pdp-price" id="price">
        {isGift ? (
          <>
            <b>{money(pay * qty)}</b>
            {pay < amount && <><s>{money(amount * qty)}</s><span className="tag tag-off">{off}% OFF</span></>}
            <span className="muted small">for {qty} × {money(amount)} card{qty > 1 ? "s" : ""}</span>
          </>
        ) : (
          <>
            <b>{money(p.price)}</b>
            {p.mrp > p.price && <><s>{money(p.mrp)}</s><span className="tag tag-off">{off}% OFF</span></>}
          </>
        )}
      </div>

      {isGift && (
        <fieldset className="opt-group" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="opt-title" style={{ marginBottom: 10 }}>Gift card value</legend>
          {values.length > 0 && (
            <div className="amounts">
              {values.map((v) => <button type="button" key={v} aria-pressed={!customVal && v === amount} onClick={() => { setAmount(v); setCustomVal(""); }}>{money(v)}</button>)}
            </div>
          )}
          {custom && (
            <label className="field">{values.length ? "Or enter an amount" : "Enter an amount"} <small>({money(p.minAmount)} – {money(p.maxAmount)})</small>
              <input type="number" id="custom" inputMode="numeric" min={p.minAmount} max={p.maxAmount} step="1" placeholder={`e.g. ${p.minAmount * 3}`}
                value={customVal} onChange={(e) => { setCustomVal(e.target.value); const v = Number(e.target.value); if (v) setAmount(v); }} />
            </label>
          )}
        </fieldset>
      )}

      {canEcard && canPrint && (
        <div className="opt-group"><span className="opt-title">How should we send it?</span>
          <div className="seg">
            <label><input type="radio" name="delivery" value="ecard" checked={delivery === "ecard"} onChange={() => setDelivery("ecard")} /><span>E-card by email<small>Arrives on the date you pick</small></span></label>
            <label><input type="radio" name="delivery" value="printed" checked={delivery === "printed"} onChange={() => setDelivery("printed")} /><span>Printed &amp; shipped<small>Shipping may apply</small></span></label>
          </div>
        </div>
      )}

      {showRecipientBox && (
        <div className="opt-group" id="recipient-box" hidden={!emailedNow}>
          <span className="opt-title">Who is it for?</span>
          <div className="seg">
            <label><input type="radio" name="sendto" value="other" checked={sendTo === "other"} onChange={() => setSendTo("other")} /><span>Send to someone</span></label>
            <label><input type="radio" name="sendto" value="me" checked={sendTo === "me"} onChange={() => setSendTo("me")} /><span>Send to me</span></label>
          </div>
          <div className="field-row" id="rcpt-fields" hidden={sendTo === "me"}>
            <label className="field">Recipient's name<input id="r-name" type="text" maxLength={120} autoComplete="off" value={rName} onChange={(e) => setRName(e.target.value)} /></label>
            <label className="field">Recipient's email<input id="r-email" type="email" maxLength={190} autoComplete="off" value={rEmail} onChange={(e) => setREmail(e.target.value)} /></label>
          </div>
          <label className="field" id="sendon-wrap">Send on<input id="r-date" type="date" min={today} value={rDate} onChange={(e) => setRDate(e.target.value)} /></label>
        </div>
      )}

      {(p.personalisable || (isGift && p.delivery === "digital")) && (
        <div className="opt-group">
          {!isGift && !canEcard && (
            <label className="field">Name inside the card <small>(optional)</small><input id="r-name2" type="text" maxLength={120} value={rName2} onChange={(e) => setRName2(e.target.value)} /></label>
          )}
          <label className="field">Your message <small>(optional{isGift ? "" : " — printed or shown inside the card"})</small>
            <textarea id="r-msg" rows={3} maxLength={300} value={rMsg} onChange={(e) => setRMsg(e.target.value)}
              placeholder={isGift ? "Happy birthday! Treat yourself to something you love." : "Wishing you a wonderful day!"} />
          </label>
        </div>
      )}

      <p className="form-error" id="err" role="alert">{err}</p>
      <div className="buy-row">
        <div className="qty" aria-label="Quantity">
          <button type="button" onClick={() => setQty((q) => Math.max(1, Math.min(10, p.stock, q - 1)))} aria-label="Decrease quantity">−</button>
          <span id="qty">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.max(1, Math.min(10, p.stock, q + 1)))} aria-label="Increase quantity">+</button>
        </div>
        <button type="submit" className="btn btn-accent" disabled={p.stock <= 0}>Add to cart</button>
        <button type="button" className="btn" id="buy-now" disabled={p.stock <= 0} onClick={() => { if (add()) navigate("/checkout.html"); }}>Buy now</button>
      </div>

      <div className="pdp-details">
        {p.description && <div><h3>About this {isGift ? "gift card" : "card"}</h3><p>{nl2br(p.description)}</p></div>}
        {p.validity && <div><h3>Validity</h3><p>{p.validity}</p></div>}
        {p.usage && <div><h3>How to use</h3><p>{nl2br(p.usage)}</p></div>}
        <div><h3>Delivery</h3><p>{
          isGift
            ? p.delivery === "digital"
              ? "The code is emailed after payment is confirmed, or on the date you choose."
              : "Printed and shipped to your address. See our Shipping & Delivery Policy."
            : "E-cards are emailed on the date you choose. Printed cards are shipped to your address."
        }</p></div>
        <p className="small muted">See <Link className="link" to={`/policies/${isGift ? "gift-card-terms" : "greeting-card-purchase-policy"}`}>{isGift ? "Gift Card Terms" : "Greeting Card Purchase Policy"}</Link> and <Link className="link" to="/policies/return-refund-policy">Return &amp; Refund Policy</Link>.</p>
      </div>
    </form>
  );
}

export default function ProductPage() {
  const Store = useStore();
  const { slug } = useParams();
  const [params] = useSearchParams();
  const p = Store.productBySlug(slug) || Store.product(params.get("id"));
  useTitle(p ? `${p.name} | Banca Services` : "Not found | Banca Services");

  if (!p) {
    return (
      <main id="main" className="container">
        <div className="page-head"><p className="crumbs"><Link to="/">Home</Link></p></div>
        <div className="not-found"><b>404</b><p>This product isn't available any more.</p><Link className="btn" to="/gift-cards">Shop gift cards</Link></div>
      </main>
    );
  }
  const isGift = p.type === "giftcard";
  const base = isGift ? "/gift-cards" : "/greeting-cards";
  const cat = Store.category(p.category);
  const related = Store.products()
    .filter((x) => x.type === p.type && x.id !== p.id && x.stock > 0)
    .sort((a, b) => (b.category === p.category) - (a.category === p.category))
    .slice(0, 4);

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs" id="crumbs">
          <Link to="/">Home</Link> / <Link to={base}>{isGift ? "Gift Cards" : "Greeting Cards"}</Link>
          {cat && <> / <Link to={`${base}?cat=${encodeURIComponent(cat.id)}`}>{cat.name}</Link></>}
        </p>
      </div>
      <div id="product">
        <div className="pdp">
          <div className="pdp-media"><ProductArt p={p} /></div>
          <BuyForm key={p.id} p={p} />
        </div>
      </div>
      {related.length > 0 && (
        <section className="section" id="related-wrap">
          <div className="section-head"><h2 className="h2">You may also like</h2></div>
          <div className={`grid${isGift ? "" : " grid-greet"}`} id="related">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div>
        </section>
      )}
    </main>
  );
}

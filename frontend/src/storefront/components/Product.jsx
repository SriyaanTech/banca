/* Product art, price label and product card.
   Uses the uploaded image when there is one, otherwise draws the card. */
import { Fragment } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { useUI } from "../ui";
import { deliveryLabel, money, pctOff, productUrl } from "../format";

export function ProductArt({ p, cls = "" }) {
  if (p.image) {
    return <img src={p.image} alt={p.name} className={`art-img ${p.type === "greeting" ? "art-img-greet" : ""} ${cls}`} loading="lazy" decoding="async" />;
  }
  if (p.type === "giftcard") {
    return (
      <div className={`art art-gift ${cls}`} style={{ "--bg": p.color || "#1E2A78" }} role="img" aria-label={p.name}>
        <span className="art-brand">{p.artText || p.name}</span><span className="art-chip" aria-hidden="true"></span>
      </div>
    );
  }
  const lines = String(p.artText || p.name).split("\n");
  return (
    <div className={`art art-greet ${cls}`} style={{ "--bg": p.color || "#FEF3DC", "--ink": p.ink || "#121A52" }} role="img" aria-label={p.name}>
      <span>{lines.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{l}</Fragment>)}</span>
    </div>
  );
}

export function PriceLabel({ p }) {
  const Store = useStore();
  if (p.type === "giftcard") {
    const from = p.denominations?.length ? p.denominations[0] : p.minAmount;
    const pay = Store.unitPrice(p, from);
    return <span className="price"><b>From {money(pay)}</b>{pay < from && <s>{money(from)}</s>}</span>;
  }
  return <span className="price"><b>{money(p.price)}</b>{p.mrp > p.price && <s>{money(p.mrp)}</s>}</span>;
}

export function ProductCard({ p }) {
  const Store = useStore();
  const { toast, openDrawer } = useUI();
  const off = pctOff(p);
  const badge = p.stock <= 0 ? <span className="tag tag-dark">Sold out</span>
    : off > 0 ? <span className="tag tag-off">{off}% OFF</span>
    : p.tags?.includes("new") ? <span className="tag">NEW</span> : null;
  const url = productUrl(p);
  const direct = p.type === "greeting" && !p.personalisable && p.delivery !== "both";
  const add = (e) => {
    e.preventDefault();
    const r = Store.addToCart(p.id);
    if (r.ok) { toast("Added to cart"); openDrawer(); } else toast(r.error, "fa-circle-exclamation");
  };
  const cta = p.stock <= 0 ? <button className="btn btn-block" disabled>Sold out</button>
    : direct ? <button className="btn btn-accent btn-block" onClick={add}>Add to cart</button>
    : <Link to={url} className="btn btn-accent btn-block">{p.type === "giftcard" ? "View gift card" : p.personalisable ? "Personalise" : "Choose"}</Link>;
  return (
    <article className={`card ${p.type === "greeting" ? "card-greet" : ""}`}>
      <Link to={url} className="card-media" tabIndex={-1} aria-hidden="true"><ProductArt p={p} />{badge}</Link>
      <div className="card-body">
        <h3 className="card-title"><Link to={url}>{p.name}</Link></h3>
        <p className="card-sub">{deliveryLabel(p)}{p.type === "greeting" && p.personalisable ? " · Personalise" : ""}</p>
        <PriceLabel p={p} />
      </div>
      {cta}
    </article>
  );
}

/** Quantity stepper used in the drawer and cart page */
export function QtyStepper({ line, small = false }) {
  const Store = useStore();
  return (
    <div className={`qty${small ? " sm" : ""}`}>
      <button type="button" onClick={() => Store.updateQty(line.key, line.qty - 1)} aria-label="Decrease quantity">−</button>
      <span>{line.qty}</span>
      <button type="button" onClick={() => Store.updateQty(line.key, line.qty + 1)} aria-label="Increase quantity">+</button>
    </div>
  );
}

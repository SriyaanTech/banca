import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { useUI } from "../ui";
import { isEmail, money, todayISO } from "../format";
import { ProductCard } from "../components/Product";
import { useTitle } from "../components/Layout";
import SmartLink from "../components/SmartLink";

/* home-page e-gift card form — the product tagged "quick" (or the first digital card) */
function QuickGift() {
  const Store = useStore();
  const { toast, openDrawer } = useUI();
  const digital = Store.giftCards().filter((p) => p.delivery === "digital" && p.stock > 0);
  const gc = digital.find((p) => p.tags?.includes("quick")) || digital[0];
  const today = todayISO();
  const values = gc ? (gc.denominations?.length ? gc.denominations : [gc.minAmount]) : [];
  const [amount, setAmount] = useState(values.includes(1000) ? 1000 : values[0]);
  const [custom, setCustom] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("Happy birthday! Treat yourself to something you love.");
  const [date, setDate] = useState(today);
  const [err, setErr] = useState("");

  if (!gc) {
    return (
      <form className="quick-gift" id="quick-gift" onSubmit={(e) => e.preventDefault()}>
        <div className="quick-empty"><h2>Looking for the perfect gift?</h2><p>Our digital gift selection is being prepared. Browse our greeting cards or contact us for available gifting options.</p><Link to="/greeting-cards" className="btn btn-accent">Browse greetings</Link></div>
      </form>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    if (!Store.validAmount(gc, amount)) return setErr(`Choose an amount between ${money(gc.minAmount)} and ${money(gc.maxAmount)}.`);
    if (!name.trim()) { setErr("Please add the recipient's name."); return document.getElementById("qg-name")?.focus(); }
    if (!isEmail(email)) { setErr("Please enter a valid email for the recipient."); return document.getElementById("qg-email")?.focus(); }
    setErr("");
    const r = Store.addToCart(gc.id, { amount, opts: { recipientName: name.trim(), recipientEmail: email.trim(), message: msg.trim(), sendOn: date || today } });
    if (!r.ok) return setErr(r.error);
    toast("E-gift card added to cart");
    openDrawer();
    setName(""); setEmail("");
  };

  return (
    <form className="quick-gift" id="quick-gift" noValidate aria-labelledby="qg-title" onSubmit={submit}>
      <div className="row-between"><h2 id="qg-title">Make someone smile</h2><span className="chip-ok">E-gift option</span></div>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        <legend className="field" style={{ marginBottom: 8 }}>Choose an amount</legend>
        <div className="amounts">
          {values.map((v) => (
            <button type="button" key={v} aria-pressed={!custom && v === amount} onClick={() => { setAmount(v); setCustom(""); }}>{money(v)}</button>
          ))}
        </div>
        <label className="field">Or enter an amount <small>({money(gc.minAmount)} – {money(gc.maxAmount)})</small>
          <input type="number" id="qg-custom" inputMode="numeric" min={gc.minAmount} max={gc.maxAmount} step="1" placeholder="e.g. 1500"
            value={custom} onChange={(e) => { setCustom(e.target.value); const v = Number(e.target.value); if (v) setAmount(v); }} />
        </label>
      </fieldset>
      <div className="field-row">
        <label className="field">Recipient's name<input id="qg-name" type="text" maxLength={80} autoComplete="off" placeholder="Priya" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Recipient's email<input id="qg-email" type="email" maxLength={190} autoComplete="off" placeholder="priya@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      </div>
      <label className="field">Message <small>(optional)</small><textarea id="qg-msg" rows={2} maxLength={300} value={msg} onChange={(e) => setMsg(e.target.value)} /></label>
      <label className="field">Send on<input id="qg-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <p className="form-error" role="alert">{err}</p>
      <button type="submit" className="btn btn-block" id="qg-submit">
        Add to cart · {money(Store.unitPrice(gc, amount))}{gc.discountPercent ? <> <s style={{ opacity: 0.7, fontWeight: 500 }}>{money(amount)}</s></> : null}
      </button>
    </form>
  );
}

export default function Home() {
  const Store = useStore();
  const s = Store.settings();
  const banners = Store.banners();
  useTitle("Banca Services — Gift Cards, Greeting Cards & Utility Services");

  const pick = (list, tag, n) => {
    const tagged = list.filter((p) => p.tags?.includes(tag));
    return tagged.concat(list.filter((p) => !tagged.includes(p))).slice(0, n);
  };

  return (
    <main id="main">
      {/* Banca Services — editorial hero */}
      <section className="hero banca-hero" aria-labelledby="hero-title">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">GIFT • GREET • CELEBRATE</p>
            <h1 id="hero-title" className="display">
              {s.heroTitle ? s.heroTitle : <>Gift cards, greeting cards<br /><em>&amp; meaningful moments.</em></>}
            </h1>
            <p id="hero-sub" className="lead">
              {s.heroSubtitle || "Discover gift cards, personalised greetings and useful everyday guides — all in one simple place."}
            </p>
            <div className="hero-actions">
              <Link to="/gift-cards" className="btn btn-accent">Shop gift cards <i className="fa-solid fa-arrow-right" aria-hidden="true"></i></Link>
              <Link to="/greeting-cards" className="btn btn-ghost">Explore greeting cards</Link>
            </div>
            <div className="hero-qualities">
              <span><i className="fa-regular fa-heart" aria-hidden="true"></i> Thoughtful gifts for every occasion</span>
              <span><i className="fa-solid fa-gift" aria-hidden="true"></i> Easy-to-explore collections</span>
            </div>
          </div>
          <div className="hero-visual" role="img" aria-label="A collection of elegant Banca gift cards and greetings with a warm ribbon and floral details">
            <div className="hero-bloom hero-bloom-a"></div>
            <div className="hero-bloom hero-bloom-b"></div>
            <div className="hero-card hero-card-back">
              <span className="hero-card-eyebrow">FOR SOMEONE SPECIAL</span>
              <span className="hero-daisy">✳</span>
              <span className="hero-card-writing">a little joy</span>
            </div>
            <div className="hero-card hero-card-front">
              <span className="hero-card-top">THE BANCA EDIT <span>✦</span></span>
              <span className="hero-gift-ribbon"></span>
              <strong>Send a little<br />happiness.</strong>
              <span className="hero-card-bottom">made to make you smile</span>
            </div>
            <div className="hero-sticker">It’s the little things <span>✶</span></div>
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="section benefits-strip">
        <div className="container">
          <div className="trust" id="trust">
            <div><i className="fa-solid fa-gift"></i><span><b>Wide selection</b><span>Cards for every special occasion</span></span></div>
            <div><i className="fa-solid fa-envelope-open-text"></i><span><b>Create a thoughtful message</b><span>Personalise where available</span></span></div>
            <div><i className="fa-solid fa-truck-fast"></i><span><b>Digital &amp; physical options</b><span>Check each product for details</span></span></div>
            <div><i className="fa-solid fa-headset"></i><span><b>Need assistance?</b><span>{s.supportHours || "Get in touch with our team"}</span></span></div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">DISCOVER OUR COLLECTION</span>
              <h2 className="h2">Something for every occasion</h2>
              <p className="section-lead">Find the perfect gift, a card that says it best, or a simple way to celebrate someone special.</p>
            </div>
          </div>
          <div className="cats" id="cats">
            {Store.categories().map((c) => (
              <Link key={c.id} to={`/${c.type === "giftcard" ? "gift-cards" : "greeting-cards"}?cat=${encodeURIComponent(c.id)}`} className={`cat ${c.type === "giftcard" ? "cat-gift" : ""}`}>
                <span className="cat-ico"><i className={`fa-solid ${c.icon || "fa-tag"}`}></i></span>{c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* QUICK DIGITAL GIFT */}
      <section className="section quick-section">
        <div className="container quick-layout">
          <div className="quick-story">
            <span className="eyebrow">GIFTS, WITHOUT THE GUESSWORK</span>
            <h2 className="display">A thoughtful gift,<br /><em>just a few clicks away.</em></h2>
            <p>Choose a gift-card amount, add a personal note and select a recipient. Availability, delivery options and redemption instructions depend on the specific product.</p>
            <div className="quick-perks">
              <span><i className="fa-regular fa-envelope"></i> A message from you</span>
              <span><i className="fa-solid fa-gift"></i> Their choice, your thoughtful gesture</span>
            </div>
            <Link to="/gift-cards" className="text-link">Browse all gift cards <i className="fa-solid fa-arrow-right"></i></Link>
          </div>
          <QuickGift />
        </div>
      </section>

      {/* BESTSELLING GIFT CARDS */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">GIVE THEM THE CHOICE</span><h2 className="h2">Gift cards worth sharing</h2></div>
            <Link to="/gift-cards" className="link">View all →</Link>
          </div>
          <div className="grid" id="gift-grid">{pick(Store.giftCards(), "bestseller", 5).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      </section>

      {/* PROMO TILES (Admin → Content → Banners) */}
      {banners.length > 0 && (
        <section className="section">
          <div className="container promos" id="promos">
            {banners.map((b, i) => (
              <SmartLink key={i} to={b.linkUrl || "/gift-cards"} className={`promo promo-${b.style}`}>
                {b.label && <small>{b.label}</small>}<strong>{b.title}</strong>{b.linkText && <span>{b.linkText}</span>}
              </SmartLink>
            ))}
          </div>
        </section>
      )}

      {/* TRENDING GREETING CARDS */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">SAY IT BEAUTIFULLY</span><h2 className="h2">Cards that say more</h2></div>
            <Link to="/greeting-cards" className="link">View all →</Link>
          </div>
          <div className="grid grid-greet" id="greet-grid">{pick(Store.greetingCards(), "trending", 6).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      </section>

      {/* How it works */}
      <section className="section steps-section">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">THE SIMPLE JOY OF GIVING</span><h2 className="h2">A simpler way to show you care.</h2></div></div>
          <div className="journey-grid">
            <div className="journey-card">
              <span className="journey-num">01</span><span className="journey-icon"><i className="fa-solid fa-magnifying-glass-heart" aria-hidden="true"></i></span>
              <h3>Find their perfect pick</h3><p>Browse digital gift choices and beautiful greetings for every kind of celebration.</p>
            </div>
            <div className="journey-card">
              <span className="journey-num">02</span><span className="journey-icon"><i className="fa-solid fa-pen-fancy" aria-hidden="true"></i></span>
              <h3>Add a personal touch</h3><p>Choose the amount or card style and add a message when the product supports it.</p>
            </div>
            <div className="journey-card">
              <span className="journey-num">03</span><span className="journey-icon"><i className="fa-solid fa-paper-plane" aria-hidden="true"></i></span>
              <h3>Complete the moment</h3><p>Review the product terms at checkout and follow the available delivery options.</p>
            </div>
          </div>
        </div>
      </section>

      {/* UTILITY SERVICES (information only) */}
      <section className="section">
        <div className="container">
          <div className="utility">
            <div>
              <span className="eyebrow eyebrow-light">EVERYDAY ESSENTIALS</span>
              <h2>Helpful guides, simpler days.</h2>
              <p className="muted small">Explore clear, practical guides to electricity, water and gas bills, and mobile recharges. <strong>Payments and recharges take place on external authorised channels—not on this website.</strong></p>
            </div>
            <div className="utility-links">
              <Link to="/bill-payment#electricity"><i className="fa-solid fa-bolt"></i>Electricity</Link>
              <Link to="/bill-payment#water"><i className="fa-solid fa-droplet"></i>Water</Link>
              <Link to="/bill-payment#gas"><i className="fa-solid fa-fire-flame-simple"></i>Gas</Link>
              <Link to="/prepaid-recharge"><i className="fa-solid fa-mobile-screen"></i>Mobile recharge</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ENQUIRY CTA */}
      <section className="section">
        <div className="container">
          <div className="cta">
            <div>
              <span className="eyebrow eyebrow-light">WE ARE HERE FOR YOU</span>
              <h2>Need a hand? We’re here.</h2>
              <p>Questions about gift options, an order, or a special request? Our team would love to hear from you.</p>
            </div>
            <div className="hero-actions">
              <Link to="/contact.html" className="btn btn-accent">Send an enquiry</Link>
              <Link to="/track-order.html" className="btn btn-ghost">Track an order</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
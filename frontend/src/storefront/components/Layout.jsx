/* Header, footer, cart drawer and the page shell */
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { useUI } from "../ui";
import { lineDetails, money, productUrl } from "../format";
import { ProductArt, QtyStepper } from "./Product";

/* Main menu = the website structure in the project scope */
const NAV = [
  { href: "/", label: "Home", page: "home" },
  { href: "/gift-cards", label: "Gift Cards", page: "giftcard" },
  { href: "/greeting-cards", label: "Greeting Cards", page: "greeting" },
  // { href: "/utility-services", label: "Utility Services", page: "utility", children: [
  //   { href: "/bill-payment", label: "Bill Payment" },
  //   { href: "/prepaid-recharge", label: "Prepaid Recharge" },
  // ] },
  { href: "/about-us", label: "About Us", page: "about" },
  { href: "/contact.html", label: "Contact Us", page: "contact" },
  { href: "/account.html", label: "My Account", page: "account" },
];

export const POLICIES = [
  ["privacy-policy", "Privacy Policy"], ["terms-and-conditions", "Terms & Conditions"],
  ["cookie-policy", "Cookie Policy"], ["disclaimer", "Disclaimer"],
  ["shipping-delivery-policy", "Shipping & Delivery"], ["cancellation-policy", "Cancellation Policy"],
  ["return-refund-policy", "Return & Refund"], ["payment-policy", "Payment Policy"],
  ["gift-card-terms", "Gift Card Terms"], ["greeting-card-purchase-policy", "Greeting Card Policy"],
  ["grievance-redressal", "Grievance Redressal"],
];

function pageFor(path) {
  if (path === "/") return "home";
  if (path.startsWith("/gift-cards")) return "giftcard";
  if (path.startsWith("/greeting-cards")) return "greeting";
  if (["/utility-services", "/bill-payment", "/prepaid-recharge"].includes(path)) return "utility";
  if (path === "/about-us") return "about";
  if (path.startsWith("/contact")) return "contact";
  if (path.startsWith("/account")) return "account";
  return "";
}

const Logo = ({ white = false }) => (
  <img src={`/assets/img/${white ? "logo-white.svg" : "logo.svg"}`} alt="Banca Services" width="206" height="58" />
);

/* ==========================================================================
   HEADER
   ========================================================================== */
function Header() {
  const Store = useStore();
  const { openDrawer, navOpen, setNavOpen } = useUI();
  const s = Store.settings();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const page = pageFor(pathname);
  const [q, setQ] = useState(params.get("q") || "");
  useEffect(() => { setQ(params.get("q") || ""); }, [params]);
  const count = Store.cartCount();

  const onSearch = (e) => {
    navigate(`/search.html?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      {s.previewMode && <div className="announce"><div className="container">DESIGN PREVIEW · NO REAL PAYMENTS, EMAIL OR DELIVERY</div></div>}
      <div className="banca-utility-top">
        <div className="container baca-top-inner">
          {/* <span><i className="fa-solid fa-gift" aria-hidden="true"></i> {s.announcement || "Thoughtful gifting for every occasion"}</span> */}
          <span><i className="fa-solid fa-gift" aria-hidden="true"></i> Thoughtful gifts · Beautiful greetings</span>
          <span className="baca-top-actions">
            <Link to="/track-order.html"><i className="fa-solid fa-truck-fast" aria-hidden="true"></i> Track Order</Link>
            <Link to="/contact.html"><i className="fa-regular fa-circle-question" aria-hidden="true"></i> Help</Link>
            <Link to="/account.html"><i className="fa-regular fa-user" aria-hidden="true"></i> My Account</Link>
          </span>
        </div>
      </div>
      <header className="site-header" id="header">
        <div className="container header-top">
          <button className="icon-btn only-mobile" id="menu-open" aria-label="Open menu" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>
            <i className="fa-solid fa-bars"></i>
          </button>
          <Link to="/" className="logo" aria-label={`${s.storeName || "Banca Services"} home`}><Logo /></Link>
          <form className="search" role="search" id="site-search-form" onSubmit={onSearch}>
            <label htmlFor="site-search" className="sr-only">Search gift cards and greeting cards</label>
            <input id="site-search" name="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search gifts and greeting cards" />
            <button type="submit" className="search-btn" aria-label="Search"><i className="fa-solid fa-magnifying-glass"></i><span className="hide-mobile">Search</span></button>
          </form>
          <button className="cart-btn" id="cart-open" aria-label="Open cart" onClick={openDrawer}>
            <i className="fa-solid fa-bag-shopping"></i><span className="hide-mobile">Cart</span>
            <b className={`badge${count > 0 ? " show" : ""}`}>{count || ""}</b>
          </button>
        </div>
        <nav className="mainnav" id="mainnav" aria-label="Main">
          <div className="container mainnav-inner">
            {NAV.map((n) => n.children ? (
              <div className="has-sub" key={n.href}>
                <Link to={n.href} className={page === n.page ? "on" : ""}>{n.label} <i className="fa-solid fa-chevron-down"></i></Link>
                <div className="sub">{n.children.map((c) => <Link key={c.href} to={c.href}>{c.label}</Link>)}</div>
              </div>
            ) : (
              <Link key={n.href} to={n.href} className={page === n.page ? "on" : ""}>{n.label}</Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}

/* ==========================================================================
   CART DRAWER
   ========================================================================== */
function CartDrawer() {
  const Store = useStore();
  const { drawerOpen, closeDrawer } = useUI();
  const t = Store.totals();
  const s = Store.settings();
  const remaining = s.freeShippingAbove - t.physicalSubtotal;

  return (
    <div className="drawer" id="drawer" aria-hidden={!drawerOpen}>
      <div className="drawer-scrim" onClick={closeDrawer}></div>
      <aside className="drawer-panel" role="dialog" aria-label="Your cart">
        <div className="drawer-head"><h3>Your cart</h3><button className="icon-btn" onClick={closeDrawer} aria-label="Close cart"><i className="fa-solid fa-xmark"></i></button></div>
        <div className="drawer-body" id="drawer-body">
          {!t.lines.length ? (
            <div className="empty"><i className="fa-solid fa-cart-shopping"></i><p>Your cart is empty</p><Link to="/gift-cards" className="btn" onClick={closeDrawer}>Shop gift cards</Link></div>
          ) : (
            <>
              {t.needsShipping && (
                <p className="ship-note">{remaining > 0 ? <>Add <b>{money(remaining)}</b> more of printed items for free shipping</> : <><b>Free shipping unlocked</b> on printed items</>}</p>
              )}
              {t.lines.map((l) => (
                <div className="line" key={l.key}>
                  <Link to={productUrl(l.product)} className="line-img" onClick={closeDrawer}><ProductArt p={l.product} cls="art-sm" /></Link>
                  <div className="line-info">
                    <Link to={productUrl(l.product)} className="line-name" onClick={closeDrawer}>{l.product.name}</Link>
                    <p className="muted small">{lineDetails(l)}</p>
                    <QtyStepper line={l} small />
                  </div>
                  <div className="line-end"><b>{money(l.lineTotal)}</b><button className="link-btn" onClick={() => Store.removeFromCart(l.key)}>Remove</button></div>
                </div>
              ))}
            </>
          )}
        </div>
        <div className="drawer-foot" id="drawer-foot">
          {t.lines.length > 0 && (
            <>
              <div className="row-between"><span>Subtotal</span><b>{money(t.subtotal)}</b></div>
              <p className="muted small">Shipping and coupons are applied at checkout.</p>
              <Link to="/checkout.html" className="btn btn-accent btn-block" onClick={closeDrawer}>Checkout · {money(t.subtotal)}</Link>
              <Link to="/cart.html" className="btn btn-ghost btn-block" onClick={closeDrawer}>View cart</Link>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/* ==========================================================================
   FOOTER
   ========================================================================== */
function Footer() {
  const Store = useStore();
  const s = Store.settings();
  const social = [["facebook", "fa-facebook-f", "Facebook"], ["instagram", "fa-instagram", "Instagram"], ["x", "fa-x-twitter", "X"], ["youtube", "fa-youtube", "YouTube"]]
    .filter(([k]) => s.social?.[k]);
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo white />
          <p className="footer-tagline">Thoughtful gifts. Brighter days.<br />Digital gift cards, greetings, and helpful everyday guides.</p>
          {s.legalName && <p><b>{s.legalName}</b></p>}
          {s.address && <p>{s.address}</p>}
          <p>{[s.phone, s.email].filter(Boolean).join(" · ")}</p>
          {s.gstin && <p>GSTIN: {s.gstin}</p>}
          {social.length > 0 && (
            <div className="social">
              {social.map(([k, icon, label]) => <a key={k} href={s.social[k]} target="_blank" rel="noopener noreferrer" aria-label={label}><i className={`fa-brands ${icon}`}></i></a>)}
            </div>
          )}
        </div>
        <div><h4>Shop</h4>
          <Link to="/gift-cards">Gift Cards</Link>
          <Link to="/greeting-cards">Greeting Cards</Link>
          <Link to="/track-order.html">Track Order</Link>
          <Link to="/cart.html">Cart</Link>
          <Link to="/account.html">My Orders</Link>
        </div>
        <div><h4>Company</h4>
          <Link to="/account.html">My Account</Link>
          <Link to="/about-us">About Us</Link>
          {/* <Link to="/utility-services">Utility Services</Link> 
          <Link to="/bill-payment">Bill Payment</Link>   */}
          {/* <Link to="/prepaid-recharge">Prepaid Recharge</Link> */}
          <Link to="/contact.html">Contact Us</Link>
        </div>
        <div className="footer-policies"><h4>Policies</h4>
          {POLICIES.map(([slug, label]) => <Link key={slug} to={`/policies/${slug}`}>{label}</Link>)}
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {s.legalName || s.storeName}. All rights reserved.{s.gstin ? ` · GSTIN ${s.gstin}` : ""}</span>
        <span>Gifting made personal · Utility pages are informational only</span>
      </div>
    </footer>
  );
}

/* Google Analytics 4 — only when an ID is set in Admin → Settings */
function useAnalytics(id) {
  useEffect(() => {
    if (!id || !/^G-[A-Z0-9]+$/.test(id) || window.gtag) return;
    const sc = document.createElement("script");
    sc.async = true;
    sc.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(sc);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id);
  }, [id]);
}

/* Scroll to top on page change, or to #anchor when the link has one */
function ScrollManager() {
  const { pathname, hash, search } = useLocation();
  const { closeDrawer } = useUI();
  useEffect(() => {
    closeDrawer();
    if (!hash) { window.scrollTo(0, 0); return; }
    let tries = 0;
    const id = decodeURIComponent(hash.slice(1));
    const timer = setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 20) { clearInterval(timer); el?.scrollIntoView(); }
    }, 100);
    return () => clearInterval(timer);
  }, [pathname, hash, search, closeDrawer]);
  return null;
}

/* GA page views for client-side navigation */
function PageViews() {
  const loc = useLocation();
  useEffect(() => { window.gtag?.("event", "page_view", { page_path: loc.pathname + loc.search }); }, [loc.pathname, loc.search]);
  return null;
}

export default function Layout() {
  const Store = useStore();
  useAnalytics(Store.settings().ga4Id);
  return (
    <>
      <ScrollManager />
      <PageViews />
      <Header />
      <CartDrawer />
      <Outlet />
      <Footer />
    </>
  );
}

/** Set the browser tab title */
export function useTitle(title) {
  useEffect(() => { if (title) document.title = title; }, [title]);
}


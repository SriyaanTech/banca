/* Listing for /gift-cards and /greeting-cards
   Filters in the URL: ?cat=birthday  ?q=text  ?personal=1  ?max=99  ?delivery=digital|physical  ?sort=price-asc */
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { money } from "../format";
import { ProductCard } from "../components/Product";
import { useTitle } from "../components/Layout";

export default function Shop({ type: typeProp }) {
  const Store = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const TYPE = typeProp || (params.get("type") === "greeting" ? "greeting" : "giftcard");
  const base = TYPE === "giftcard" ? "/gift-cards" : "/greeting-cards";
  const label = TYPE === "giftcard" ? "Gift Cards" : "Greeting Cards";
  const state = {
    cat: params.get("cat") || "",
    q: params.get("q") || "",
    personal: params.get("personal") === "1",
    max: Number(params.get("max")) || 0,
    delivery: params.get("delivery") || "",
    sort: params.get("sort") || "popular",
  };
  const cat = Store.category(state.cat);
  const title = cat ? cat.name : state.q ? `Results for “${state.q}”` : state.personal ? "Personalised Greeting Cards" : label;
  useTitle(`${title} | ${Store.settings().storeName || "Banca Services"}`);

  const go = (changes) => {
    const p = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    p.delete("type");
    navigate(`${base}${p.toString() ? "?" + p : ""}`);
  };

  /* active filter chips */
  const chips = [];
  if (state.q) chips.push(["q", `Search: ${state.q}`]);
  if (cat) chips.push(["cat", cat.name]);
  if (state.personal) chips.push(["personal", "Personalisable"]);
  if (state.max) chips.push(["max", `Under ${money(state.max + 1)}`]);
  if (state.delivery) chips.push(["delivery", state.delivery === "digital" ? "By email" : "Printed"]);

  /* filter + sort */
  const fromPrice = (p) => (p.type === "giftcard" ? Store.unitPrice(p, p.denominations?.[0] || p.minAmount) : p.price);
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  let list = Store.products().filter((p) => p.type === TYPE || (state.q && !state.cat));
  if (state.cat) list = list.filter((p) => p.category === state.cat);
  if (state.personal) list = list.filter((p) => p.personalisable);
  if (state.max) list = list.filter((p) => fromPrice(p) <= state.max);
  if (state.delivery) list = list.filter((p) => p.delivery === state.delivery || p.delivery === "both");
  if (words.length) {
    list = list.filter((p) => {
      const hay = `${p.name} ${p.description} ${p.category || ""} ${Store.category(p.category)?.name || ""} ${(p.tags || []).join(" ")}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }
  const rank = (p) => (p.tags?.includes("bestseller") || p.tags?.includes("trending") ? 0 : 1) + (p.stock > 0 ? 0 : 2);
  const sorters = {
    popular: (a, b) => rank(a) - rank(b),
    "price-asc": (a, b) => fromPrice(a) - fromPrice(b),
    "price-desc": (a, b) => fromPrice(b) - fromPrice(a),
    new: (a, b) => Number(b.id) - Number(a.id),
  };
  list = [...list].sort(sorters[state.sort] || sorters.popular);

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs">
          <Link to="/">Home</Link> / {cat || state.q ? <><Link to={base}>{label}</Link> / {title}</> : label}
        </p>
        <h1 className="page-title" id="title">{title}</h1>
        <p className="page-lead" id="lead">
          {TYPE === "giftcard"
            ? "Choose an amount and explore delivery options. Availability and terms vary by card."
            : "Cards for every occasion — add the recipient's name and your own message, and send it as an e-card or printed."}
        </p>
      </div>
      <div className="shop">
        <aside className="filters" aria-label="Filters">
          <div>
            <h3>Category</h3>
            <nav className="filter-list" id="f-cats">
              <Link to={base} className={!state.cat ? "on" : ""}>All {label.toLowerCase()}</Link>
              {Store.categories(TYPE).map((c) => (
                <Link key={c.id} to={`${base}?cat=${encodeURIComponent(c.id)}`} className={state.cat === c.id ? "on" : ""}>
                  <i className={`fa-solid ${c.icon || "fa-tag"}`}></i>{c.name}
                </Link>
              ))}
            </nav>
          </div>
          <div id="f-extra">
            {TYPE === "greeting" ? (
              <>
                <h3>Options</h3>
                <div className="filter-list">
                  <label><input type="checkbox" checked={state.personal} onChange={(e) => go({ personal: e.target.checked ? "1" : "" })} /> Personalisable</label>
                  <label><input type="checkbox" checked={state.max === 99} onChange={(e) => go({ max: e.target.checked ? "99" : "" })} /> Under ₹99</label>
                </div>
              </>
            ) : (
              <>
                <h3>Delivery</h3>
                <div className="filter-list">
                  {[["", "Any"], ["digital", "By email"], ["physical", "Printed & shipped"]].map(([v, t]) => (
                    <label key={v}><input type="radio" name="dl" value={v} checked={state.delivery === v} onChange={() => go({ delivery: v })} /> {t}</label>
                  ))}
                </div>
              </>
            )}
          </div>
        </aside>
        <section>
          <div className="toolbar">
            <div className="chips" id="chips">
              {chips.map(([k, t]) => (
                <button key={k} className="chip" onClick={() => go({ [k]: "" })}>{t} <i className="fa-solid fa-xmark"></i></button>
              ))}
            </div>
            <label className="small muted">Sort by{" "}
              <select id="sort" aria-label="Sort products" value={state.sort} onChange={(e) => go({ sort: e.target.value === "popular" ? "" : e.target.value })}>
                <option value="popular">Popular</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="new">Newest</option>
              </select>
            </label>
          </div>
          <div className={`grid${TYPE === "greeting" ? " grid-greet" : ""}`} id="grid">
            {list.length ? list.map((p) => <ProductCard key={p.id} p={p} />) : (
              <div className="empty" style={{ gridColumn: "1/-1" }}>
                <i className="fa-solid fa-magnifying-glass"></i><p>Nothing matches those filters.</p>
                <Link to={base} className="btn">See all {label.toLowerCase()}</Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

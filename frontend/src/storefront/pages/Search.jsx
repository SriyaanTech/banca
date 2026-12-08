import { Link, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { ProductCard } from "../components/Product";
import { useTitle } from "../components/Layout";

export default function Search() {
  const Store = useStore();
  const [params] = useSearchParams();
  const q = String(params.get("q") || "").trim();
  const items = Store.products().filter((p) => !q || [p.name, p.description, p.type, p.category].some((x) => String(x || "").toLowerCase().includes(q.toLowerCase())));
  useTitle((q ? "Search: " + q : "Shop all gifts") + " | Banca Services");

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs"><Link to="/">Home</Link> / Search</p>
        <h1 className="page-title" id="q-title">{q ? `Results for “${q}”` : "Explore all gifts"}</h1>
        <p className="page-lead" id="q-count">{items.length} {items.length === 1 ? "product" : "products"} across gift cards and greeting cards</p>
      </div>
      <div className="grid" id="results" style={{ marginTop: 32, minHeight: items.length ? 250 : 0 }}>
        {items.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      {!items.length && (
        <div id="no-results" className="panel" style={{ maxWidth: 550, marginTop: 28 }}>
          <h2>No matching products</h2>
          <p className="muted" style={{ margin: "12px 0" }}>Try another keyword, or browse our collections.</p>
          <div className="hero-actions">
            <Link className="btn btn-accent" to="/gift-cards">Gift cards</Link>
            <Link className="btn btn-ghost" to="/greeting-cards">Greeting cards</Link>
          </div>
        </div>
      )}
    </main>
  );
}

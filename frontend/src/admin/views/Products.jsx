import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Loaded, Pill, Thumb, api, money, useAct, useAdmin, useLoad, useSessionState, useTitle } from "../lib";
import { useRowClick } from "./Dashboard";

const TAGS = ["bestseller", "trending", "new", "featured", "quick"];

export function Products() {
  useTitle("Products");
  const act = useAct();
  const { toast } = useAdmin();
  const row = useRowClick();
  const [type, setType] = useSessionState("p_type", "giftcard");
  const state = useLoad(() => api("/admin/products"));

  const toggle = (p, checked) =>
    act(() => api(`/admin/products/${p.id}`, { method: "PATCH", body: { active: checked } }), checked ? "Product shown on site" : "Product hidden")
      .then(state.reload, state.reload);
  const del = async (p) => {
    if (!window.confirm("Delete this product? (Products that were ordered are hidden instead.)")) return;
    const r = await act(() => api(`/admin/products/${p.id}`, { method: "DELETE" })).catch(() => null);
    if (r) toast(r.deactivated ? "Product has orders — hidden instead" : "Product deleted");
    state.reload();
  };

  return (
    <>
      <div className="spread">
        <div className="tabs">
          <a href="#" className={type === "giftcard" ? "on" : ""} onClick={(e) => { e.preventDefault(); setType("giftcard"); }}>Gift cards</a>
          <a href="#" className={type === "greeting" ? "on" : ""} onClick={(e) => { e.preventDefault(); setType("greeting"); }}>Greeting cards</a>
        </div>
        <Link className="btn btn-accent" to="/products/new"><i className="fa-solid fa-plus"></i>Add product</Link>
      </div>
      <Loaded state={state}>{(all) => {
        const list = all.filter((p) => p.type === type);
        return (
          <div className="card"><div className="table-wrap"><table>
            <thead><tr><th></th><th>Name</th><th>Category</th><th>{type === "giftcard" ? "Values" : "Price"}</th><th>Delivery</th><th className="r">Stock</th>{type === "giftcard" && <th className="r">Codes left</th>}<th>Active</th><th></th></tr></thead>
            <tbody>
              {list.length ? list.map((p) => (
                <tr key={p.id} className="click" onClick={row(`/products/${p.id}`)}>
                  <td><Thumb p={p} /></td>
                  <td><b>{p.name}</b><br /><span className="muted small">{(p.tags || []).join(", ")}</span></td>
                  <td>{p.category || "—"}</td>
                  <td>{p.type === "giftcard" ? (
                    <>
                      {(p.denominations || []).map(money).join(", ")}
                      {p.minAmount ? <><br /><span className="muted small">custom {money(p.minAmount)}–{money(p.maxAmount)}</span></> : null}
                      {p.discountPercent ? <><br /><Pill kind="ok">{p.discountPercent}% off</Pill></> : null}
                    </>
                  ) : <>{money(p.price)}{p.mrp > p.price && <> <s className="muted">{money(p.mrp)}</s></>}</>}</td>
                  <td>{p.delivery}{p.personalisable && <><br /><Pill>personalise</Pill></>}</td>
                  <td className="r">{p.stock}</td>
                  {type === "giftcard" && <td className="r">{p.delivery === "digital" ? (p.codesAvailable < 5 ? <Pill kind="warn">{p.codesAvailable}</Pill> : p.codesAvailable) : "—"}</td>}
                  <td><label className="check"><input type="checkbox" checked={!!p.active} onChange={(e) => toggle(p, e.target.checked)} /></label></td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => del(p)}>Delete</button></td>
                </tr>
              )) : <tr><td colSpan={9} className="empty">No products yet.</td></tr>}
            </tbody>
          </table></div></div>
        );
      }}</Loaded>
    </>
  );
}

function Form({ initial, isNew, cats }) {
  const navigate = useNavigate();
  const act = useAct();
  const { toast } = useAdmin();
  const [p, setP] = useState(() => ({
    ...initial,
    denominationsText: (initial.denominations || []).join(", "),
    mrpText: initial.mrp && initial.mrp !== initial.price ? initial.mrp : "",
  }));
  const [err, setErr] = useState("");
  const gift = p.type === "giftcard";
  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const toggleTag = (t) => setP((x) => ({ ...x, tags: x.tags?.includes(t) ? x.tags.filter((y) => y !== t) : [...(x.tags || []), t] }));
  const s = (v) => (v == null ? "" : String(v));

  const upload = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("image", f);
    const r = await act(() => api("/admin/upload", { method: "POST", body: fd }), "Image uploaded").catch(() => null);
    if (r) setP((x) => ({ ...x, image: r.url }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const t = (v) => String(v ?? "").trim();
    const body = {
      type: p.type, name: t(p.name), slug: t(p.slug), category: t(p.category), sku: t(p.sku), stock: t(p.stock),
      description: t(p.description), image: t(p.image), color: t(p.color), ink: gift ? null : t(p.ink || "#121A52"),
      artText: t(p.artText), tags: p.tags || [], active: !!p.active, delivery: p.delivery,
    };
    if (gift) Object.assign(body, {
      denominations: t(p.denominationsText), minAmount: t(p.minAmount), maxAmount: t(p.maxAmount), discountPercent: t(p.discountPercent),
      supplier: t(p.supplier), validity: t(p.validity), usage: t(p.usage),
    });
    else Object.assign(body, { price: t(p.price), mrp: t(p.mrpText), personalisable: !!p.personalisable });
    try {
      const saved = await api(isNew ? "/admin/products" : `/admin/products/${p.id}`, { method: isNew ? "POST" : "PUT", body });
      toast(isNew ? "Product created" : "Saved");
      sessionStorage.setItem("p_type", p.type);
      navigate(isNew ? `/products/${saved.id}` : "/products");
    } catch (x) { setErr(x.message); }
  };

  return (
    <>
      <div className="row">
        <Link className="btn btn-ghost btn-sm" to="/products">← All products</Link>
        {!isNew && p.url && <a className="btn btn-ghost btn-sm" href={p.url} target="_blank" rel="noopener noreferrer">View on site</a>}
      </div>
      <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div className="grid3">
          <label className="field">Type
            <select value={p.type} disabled={!isNew} onChange={(e) => { const type = e.target.value; setP((x) => ({ ...x, type, category: "", delivery: type === "giftcard" ? "digital" : "both" })); }}>
              <option value="giftcard">Gift card</option><option value="greeting">Greeting card</option>
            </select>
          </label>
          <label className="field">Name<input value={s(p.name)} onChange={set("name")} required maxLength={190} /></label>
          <label className="field">Category
            <select value={s(p.category)} onChange={set("category")}>
              <option value="">— none —</option>
              {cats.filter((c) => c.type === p.type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field">Link name (slug) <small>blank = from name</small><input value={s(p.slug)} onChange={set("slug")} maxLength={150} /></label>
          <label className="field">SKU <small>(optional)</small><input value={s(p.sku)} onChange={set("sku")} maxLength={40} /></label>
          <label className="field">Stock<input type="number" min="0" value={s(p.stock ?? 0)} onChange={set("stock")} /></label>
          <label className="field full">Description<textarea rows={3} maxLength={5000} value={s(p.description)} onChange={set("description")} /></label>
        </div>

        {gift ? (
          <>
            <h3>Gift card values &amp; delivery</h3>
            <div className="grid3">
              <label className="field">Fixed values <small>comma separated</small><input value={s(p.denominationsText)} onChange={set("denominationsText")} placeholder="500, 1000, 2000" /></label>
              <label className="field">Custom amount — minimum <small>blank = fixed values only</small><input type="number" min="0" value={s(p.minAmount || "")} onChange={set("minAmount")} /></label>
              <label className="field">Custom amount — maximum<input type="number" min="0" value={s(p.maxAmount || "")} onChange={set("maxAmount")} /></label>
              <label className="field">Discount % <small>customer pays value minus this</small><input type="number" min="0" max="90" step="0.5" value={s(p.discountPercent || 0)} onChange={set("discountPercent")} /></label>
              <label className="field">Delivery
                <select value={p.delivery === "physical" ? "physical" : "digital"} onChange={set("delivery")}>
                  <option value="digital">Digital — code by email</option><option value="physical">Physical — shipped</option>
                </select>
              </label>
              <label className="field">Supplier <small>(optional)</small><input value={s(p.supplier)} onChange={set("supplier")} maxLength={190} /></label>
              <label className="field full">Validity<input value={s(p.validity)} onChange={set("validity")} maxLength={190} placeholder="Valid for 12 months from the date of issue" /></label>
              <label className="field full">How to use<textarea rows={2} maxLength={3000} value={s(p.usage)} onChange={set("usage")} /></label>
            </div>
          </>
        ) : (
          <>
            <h3>Price &amp; delivery</h3>
            <div className="grid3">
              <label className="field">Price (₹)<input type="number" min="1" value={s(p.price || "")} onChange={set("price")} /></label>
              <label className="field">MRP (₹) <small>shows a strike-through if higher</small><input type="number" min="0" value={s(p.mrpText)} onChange={set("mrpText")} /></label>
              <label className="field">Delivery
                <select value={["both", "digital", "physical"].includes(p.delivery) ? p.delivery : "both"} onChange={set("delivery")}>
                  <option value="both">Customer chooses: e-card or printed</option>
                  <option value="digital">E-card by email only</option>
                  <option value="physical">Printed &amp; shipped only</option>
                </select>
              </label>
              <label className="check full"><input type="checkbox" checked={!!p.personalisable} onChange={set("personalisable")} /> Personalisable (recipient name + custom message)</label>
            </div>
          </>
        )}

        <h3>Picture</h3>
        <div className="grid3">
          <label className="field">Upload image <small>JPG/PNG/WebP, max 5 MB</small><input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} /></label>
          <label className="field">Image link<input value={s(p.image)} onChange={set("image")} placeholder="/uploads/… (blank = drawn card)" /></label>
          <div><Thumb p={p} /></div>
          <label className="field">Card colour<input type="color" value={p.color || (gift ? "#1E2A78" : "#FEF3DC")} onChange={set("color")} /></label>
          {!gift && <label className="field">Text colour<input type="color" value={p.ink || "#121A52"} onChange={set("ink")} /></label>}
          <label className="field">Text on card <small>{gift ? "" : "new line = Enter"}</small>
            {gift ? <input value={s(p.artText)} onChange={set("artText")} maxLength={80} /> : <textarea rows={2} maxLength={80} value={s(p.artText)} onChange={set("artText")} />}
          </label>
        </div>
        <p className="hint small">Without an uploaded image, the website draws the card using the colour and text above.</p>

        <h3>Show on site</h3>
        <div className="row">
          {TAGS.map((t) => <label key={t} className="check"><input type="checkbox" checked={!!p.tags?.includes(t)} onChange={() => toggleTag(t)} /> {t}</label>)}
          <label className="check" style={{ marginLeft: "auto" }}><input type="checkbox" checked={!!p.active} onChange={set("active")} /> Active (visible)</label>
        </div>
        <p className="small muted">bestseller = home page gift cards · trending = home page greeting cards · quick = the gift card in the home page "Send an e-gift card" form</p>
        <p className="err">{err}</p>
        <div className="row"><button className="btn" type="submit">{isNew ? "Create product" : "Save changes"}</button><Link className="btn btn-ghost" to="/products">Cancel</Link></div>
      </form>
    </>
  );
}

export function ProductForm() {
  const { id } = useParams();
  const isNew = id === "new";
  const state = useLoad(async () => {
    const cats = await api("/admin/categories");
    const p = isNew
      ? { type: sessionStorage.getItem("p_type") || "giftcard", tags: [], active: true, delivery: "digital", denominations: [500, 1000, 2000], stock: 999, color: "#1E2A78" }
      : await api(`/admin/products/${id}`);
    if (isNew && p.type === "greeting") Object.assign(p, { delivery: "both", denominations: [], color: "#FEF3DC" });
    return { cats, p };
  }, [id]);
  useTitle(isNew ? "Add product" : state.data ? `Edit: ${state.data.p.name}` : "Products");
  return <Loaded state={state}>{({ cats, p }) => <Form key={id} initial={p} isNew={isNew} cats={cats} />}</Loaded>;
}

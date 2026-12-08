/* Content: pages + homepage banners */
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Loaded, Pill, api, date, useAct, useAdmin, useLoad, useTitle } from "../lib";
import { useRowClick } from "./Dashboard";

// const PAGE_URL = (slug) => (["about-us", "utility-services", "bill-payment", "prepaid-recharge"].includes(slug) ? `/${slug}` : `/policies/${slug}`);
const PAGE_URL = (slug) =>
  slug === "about-us"
    ? `/${slug}`
    : `/policies/${slug}`;
    
function Tabs({ on }) {
  return (
    <div className="tabs">
      <Link to="/content" className={on === "pages" ? "on" : ""}>Pages</Link>
      <Link to="/content/banners" className={on === "banners" ? "on" : ""}>Homepage banners</Link>
    </div>
  );
}

export function Content() {
  useTitle("Content");
  const row = useRowClick();
  const state = useLoad(() => api("/admin/pages"));
  return (
    <>
      <div className="spread"><Tabs on="pages" /><Link className="btn btn-ghost" to="/settings">Homepage title &amp; contact details → Settings</Link></div>
      <Loaded state={state}>{(pages) => (
        <div className="card"><div className="table-wrap"><table>
          <thead><tr><th>Page</th><th>Link</th><th>Last updated</th><th></th></tr></thead>
          <tbody>
            {
              pages
  .filter((p) =>
    !["utility-services", "bill-payment", "prepaid-recharge"]
      .includes(p.slug)
  ).map((p) => (
              <tr key={p.slug} className="click" onClick={row(`/content/${encodeURIComponent(p.slug)}`)}>
                <td><b>{p.title}</b></td>
                <td><a href={PAGE_URL(p.slug)} target="_blank" rel="noopener noreferrer">{PAGE_URL(p.slug)}</a></td>
                <td>{date(p.updatedAt)}</td>
                <td className="r"><Link className="btn btn-ghost btn-sm" to={`/content/${encodeURIComponent(p.slug)}`}>Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
      )}</Loaded>
    </>
  );
}

function PageEditor({ p }) {
  const act = useAct();
  const [title, setTitle] = useState(p.title || "");
  const [meta, setMeta] = useState(p.metaDescription || "");
  const [body, setBody] = useState(p.body || "");
  const [preview, setPreview] = useState(null);
  const submit = (e) => {
    e.preventDefault();
    act(() => api(`/admin/pages/${encodeURIComponent(p.slug)}`, { method: "PUT", body: { title: title.trim(), metaDescription: meta.trim(), body } }), "Page saved").catch(() => {});
  };
  return (
    <>
      <div className="row">
        <Link className="btn btn-ghost btn-sm" to="/content">← All pages</Link>
        <a className="btn btn-ghost btn-sm" href={PAGE_URL(p.slug)} target="_blank" rel="noopener noreferrer">View on site</a>
      </div>
      <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="grid2">
          <label className="field">Title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={190} /></label>
          <label className="field">Search engine description <small>~155 characters</small><input value={meta} onChange={(e) => setMeta(e.target.value)} maxLength={300} /></label>
        </div>
        <label className="field">Content <small>HTML: &lt;h2&gt; headings, &lt;p&gt; paragraphs, &lt;ul&gt;&lt;li&gt; lists, &lt;a href&gt; links, &lt;details&gt;&lt;summary&gt; FAQs</small>
          <textarea rows={18} className="code" value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <p className="small muted">Placeholders filled in from Settings on the website: {"{{LEGAL_NAME}} {{GSTIN}} {{ADDRESS}} {{EMAIL}} {{PHONE}} {{SUPPORT_HOURS}} {{STORE_NAME}} {{SHIPPING_FEE}} {{FREE_SHIPPING_ABOVE}}"}</p>
        <div className="row"><button className="btn" type="submit">Save page</button><button className="btn btn-ghost" type="button" onClick={() => setPreview(body)}>Preview</button></div>
        {preview !== null && <div className="preview" dangerouslySetInnerHTML={{ __html: preview }} />}
      </form>
    </>
  );
}

export function PageForm() {
  const { slug } = useParams();
  const state = useLoad(async () => {
    const pages = await api("/admin/pages");
    const p = pages.find((x) => x.slug === slug);
    if (!p) throw new Error("Page not found.");
    return p;
  }, [slug]);
  useTitle(state.data ? `Edit page: ${state.data.title}` : "Content");
  return <Loaded state={state}>{(p) => <PageEditor key={p.slug} p={p} />}</Loaded>;
}

const EMPTY_BANNER = { id: "", label: "", title: "", linkText: "", linkUrl: "", style: "saffron", sortOrder: 0, active: true };

export function Banners() {
  useTitle("Homepage banners");
  const act = useAct();
  const { toast } = useAdmin();
  const state = useLoad(() => api("/admin/banners"));
  const [f, setF] = useState(EMPTY_BANNER);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const del = async (b) => {
    if (!window.confirm("Delete this banner?")) return;
    await act(() => api(`/admin/banners/${b.id}`, { method: "DELETE" }), "Deleted").catch(() => {});
    state.reload();
  };
  const submit = async (e) => {
    e.preventDefault();
    const t = (v) => String(v ?? "").trim();
    const body = { label: t(f.label), title: t(f.title), linkText: t(f.linkText), linkUrl: t(f.linkUrl), style: f.style, sortOrder: t(f.sortOrder), active: !!f.active };
    try {
      await api(f.id ? `/admin/banners/${f.id}` : "/admin/banners", { method: f.id ? "PUT" : "POST", body });
      toast("Saved"); setErr(""); setF(EMPTY_BANNER); state.reload();
    } catch (x) { setErr(x.message); }
  };

  return (
    <>
      <div className="spread"><Tabs on="banners" /></div>
      <div className="two">
        <div className="card">
          <Loaded state={state}>{(list) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Label</th><th>Title</th><th>Link</th><th>Style</th><th>Order</th><th>Active</th><th></th></tr></thead>
              <tbody>
                {list.length ? list.map((b) => (
                  <tr key={b.id}>
                    <td>{b.label || ""}</td><td><b>{b.title}</b></td><td className="small">{b.linkUrl || ""}</td><td>{b.style}</td><td>{b.sortOrder}</td>
                    <td>{b.active ? <Pill kind="ok">yes</Pill> : <Pill kind="grey">no</Pill>}</td>
                    <td className="r">
                      <button className="btn btn-ghost btn-sm" onClick={() => setF({ ...EMPTY_BANNER, ...b, label: b.label || "", linkText: b.linkText || "", linkUrl: b.linkUrl || "", sortOrder: b.sortOrder || 0 })}>Edit</button>{" "}
                      <button className="btn btn-danger btn-sm" onClick={() => del(b)}>Delete</button>
                    </td>
                  </tr>
                )) : <tr><td colSpan={7} className="empty">No banners.</td></tr>}
              </tbody>
            </table></div>
          )}</Loaded>
        </div>
        <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ margin: 0 }}>{f.id ? "Edit banner" : "Add banner"}</h2>
          <label className="field">Small label<input maxLength={60} placeholder="FESTIVAL SPECIALS" value={f.label} onChange={set("label")} /></label>
          <label className="field">Title<input maxLength={190} value={f.title} onChange={set("title")} /></label>
          <div className="grid2">
            <label className="field">Link text<input maxLength={60} placeholder="Shop now →" value={f.linkText} onChange={set("linkText")} /></label>
            <label className="field">Link<input maxLength={300} placeholder="/greeting-cards?cat=festival" value={f.linkUrl} onChange={set("linkUrl")} /></label>
          </div>
          <div className="grid2">
            <label className="field">Style<select value={f.style} onChange={set("style")}><option value="saffron">Saffron</option><option value="dark">Dark indigo</option><option value="light">White</option></select></label>
            <label className="field">Order<input type="number" value={f.sortOrder} onChange={set("sortOrder")} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={!!f.active} onChange={set("active")} /> Active</label>
          <p className="err">{err}</p>
          <div className="row"><button className="btn" type="submit">Save</button><button className="btn btn-ghost" type="button" onClick={() => { setF(EMPTY_BANNER); setErr(""); }}>Clear</button></div>
        </form>
      </div>
    </>
  );
}

import { useState } from "react";
import { Loaded, api, useAct, useAdmin, useLoad, useTitle } from "../lib";

const EMPTY = { dbId: "", type: "giftcard", name: "", id: "", icon: "", sortOrder: 0 };

export default function Categories() {
  useTitle("Categories");
  const act = useAct();
  const { toast } = useAdmin();
  const state = useLoad(() => api("/admin/categories"));
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const del = async (c) => {
    if (!window.confirm("Delete this category? Its products stay, without a category.")) return;
    await act(() => api(`/admin/categories/${c.dbId}`, { method: "DELETE" }), "Deleted").catch(() => {});
    state.reload();
  };
  const submit = async (e) => {
    e.preventDefault();
    const body = { type: f.type, name: String(f.name).trim(), slug: String(f.id).trim(), icon: String(f.icon).trim(), sortOrder: String(f.sortOrder) };
    try {
      await api(f.dbId ? `/admin/categories/${f.dbId}` : "/admin/categories", { method: f.dbId ? "PUT" : "POST", body });
      toast("Saved"); setErr(""); setF(EMPTY); state.reload();
    } catch (x) { setErr(x.message); }
  };

  return (
    <div className="two">
      <div className="card">
        <Loaded state={state}>{(cats) => (
          <div className="table-wrap"><table>
            <thead><tr><th></th><th>Name</th><th>Type</th><th>Order</th><th>Products</th><th></th></tr></thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.dbId}>
                  <td><i className={`fa-solid ${c.icon || "fa-tag"}`}></i></td>
                  <td><b>{c.name}</b><br /><span className="muted small">{c.id}</span></td>
                  <td>{c.type === "giftcard" ? "Gift card" : "Greeting card"}</td>
                  <td>{c.sortOrder}</td><td>{c.products}</td>
                  <td className="r">
                    <button className="btn btn-ghost btn-sm" onClick={() => setF({ ...EMPTY, ...c, icon: c.icon || "", sortOrder: c.sortOrder || 0 })}>Edit</button>{" "}
                    <button className="btn btn-danger btn-sm" onClick={() => del(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}</Loaded>
      </div>
      <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ margin: 0 }}>{f.dbId ? "Edit category" : "Add category"}</h2>
        <label className="field">Type<select value={f.type} onChange={set("type")}><option value="giftcard">Gift card</option><option value="greeting">Greeting card</option></select></label>
        <label className="field">Name<input maxLength={120} required value={f.name} onChange={set("name")} /></label>
        <label className="field">Link name (slug) <small>blank = from name</small><input maxLength={80} value={f.id} onChange={set("id")} /></label>
        <label className="field">Icon <small>Font Awesome name, e.g. fa-cake-candles</small><input maxLength={60} placeholder="fa-tag" value={f.icon} onChange={set("icon")} /></label>
        <label className="field">Sort order<input type="number" value={f.sortOrder} onChange={set("sortOrder")} /></label>
        <p className="err">{err}</p>
        <div className="row"><button className="btn" type="submit">Save</button><button className="btn btn-ghost" type="button" onClick={() => { setF(EMPTY); setErr(""); }}>Clear</button></div>
      </form>
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { Loaded, Pill, api, money, useAct, useAdmin, useLoad, useSessionState, useTitle } from "../lib";

function AddCodes({ products, onAdded }) {
  const { toast } = useAdmin();
  const digital = products.filter((p) => p.delivery === "digital");
  const [f, setF] = useState({ productId: digital[0]?.id || "", amount: "", expiresOn: "", codes: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await api("/admin/codes", { method: "POST", body: { productId: String(f.productId), amount: f.amount.trim(), expiresOn: f.expiresOn, codes: f.codes } });
      toast(`${r.added} code(s) added${r.skipped ? `, ${r.skipped} duplicate(s) skipped` : ""}`);
      setErr(""); setF({ ...f, codes: "" }); onAdded();
    } catch (x) { setErr(x.message); }
  };
  return (
    <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <h2 style={{ margin: 0 }}>Add codes</h2>
      <label className="field">Gift card<select required value={f.productId} onChange={set("productId")}>{digital.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <div className="grid2">
        <label className="field">Value (₹) <small>blank = any</small><input type="number" min="1" value={f.amount} onChange={set("amount")} /></label>
        <label className="field">Expires on <small>(optional)</small><input type="date" value={f.expiresOn} onChange={set("expiresOn")} /></label>
      </div>
      <label className="field">Codes <small>one per line: CODE or CODE,PIN</small><textarea rows={7} className="code" placeholder="ABCD-1234-EFGH,123456" value={f.codes} onChange={set("codes")} /></label>
      <p className="err">{err}</p>
      <button className="btn" type="submit">Upload codes</button>
    </form>
  );
}

export default function Codes() {
  useTitle("Gift Codes");
  const act = useAct();
  const [pf, setPf] = useSessionState("c_prod", "");
  const [sf, setSf] = useSessionState("c_status", "");
  const [filter, setFilter] = useState({ pf, sf });
  const state = useLoad(async () => {
    const [products, d] = await Promise.all([api("/admin/products"), api(`/admin/codes?product=${encodeURIComponent(pf)}&status=${encodeURIComponent(sf)}`)]);
    return { products: products.filter((p) => p.type === "giftcard"), d };
  }, [pf, sf]);

  const setStatus = async (c, to) => { await act(() => api(`/admin/codes/${c.id}`, { method: "PATCH", body: { status: to } }), "Updated").catch(() => {}); state.reload(); };
  const del = async (c) => {
    if (!window.confirm("Delete this code?")) return;
    await act(() => api(`/admin/codes/${c.id}`, { method: "DELETE" }), "Deleted").catch(() => {});
    state.reload();
  };

  return (
    <Loaded state={state}>{({ products, d }) => (
      <>
        <div className="hint">Digital gift cards are sent from these codes after payment. Each code is used once. Upload codes you get from the supplier; leave "value" blank for codes that work for any amount.</div>
        <div className="two">
          <div className="card"><h2>Stock of codes</h2><div className="table-wrap"><table>
            <thead><tr><th>Gift card</th><th>Value</th><th className="r">Available</th><th className="r">Sent</th></tr></thead>
            <tbody>
              {d.summary.length ? d.summary.map((s, i) => (
                <tr key={i}><td>{s.product}</td><td>{s.amount ? money(s.amount) : "Any value"}</td><td className="r">{s.available < 5 ? <Pill kind="warn">{s.available}</Pill> : s.available}</td><td className="r">{s.assigned}</td></tr>
              )) : <tr><td colSpan={4} className="empty">No codes yet.</td></tr>}
            </tbody>
          </table></div></div>
          <AddCodes products={products} onAdded={state.reload} />
        </div>
        <div className="card">
          <form className="toolbar" style={{ marginBottom: 12 }} onSubmit={(e) => { e.preventDefault(); setPf(filter.pf); setSf(filter.sf); }}>
            <label className="field">Gift card<select value={filter.pf} onChange={(e) => setFilter({ ...filter, pf: e.target.value })}><option value="">All</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="field">Status<select value={filter.sf} onChange={(e) => setFilter({ ...filter, sf: e.target.value })}><option value="">All</option>{["available", "assigned", "void"].map((s) => <option key={s}>{s}</option>)}</select></label>
            <button className="btn btn-ghost">Filter</button>
          </form>
          <div className="table-wrap"><table>
            <thead><tr><th>Gift card</th><th>Value</th><th>Code</th><th>PIN</th><th>Expires</th><th>Status</th><th>Order</th><th></th></tr></thead>
            <tbody>
              {d.codes.length ? d.codes.map((c) => (
                <tr key={c.id}>
                  <td>{c.product}</td><td>{c.amount ? money(c.amount) : "Any"}</td><td className="code">{c.code}</td><td className="code">{c.pin || ""}</td><td>{c.expiresOn || "—"}</td>
                  <td><Pill kind={{ available: "ok", assigned: "", void: "grey" }[c.status]}>{c.status}</Pill></td>
                  <td>{c.orderNo && <Link to={`/orders/${encodeURIComponent(c.orderNo)}`}>{c.orderNo}</Link>}</td>
                  <td className="r">{c.status !== "assigned" && (
                    <>
                      <button className="btn btn-ghost btn-sm" onClick={() => setStatus(c, c.status === "void" ? "available" : "void")}>{c.status === "void" ? "Restore" : "Void"}</button>{" "}
                      <button className="btn btn-danger btn-sm" onClick={() => del(c)}>Delete</button>
                    </>
                  )}</td>
                </tr>
              )) : <tr><td colSpan={8} className="empty">No codes.</td></tr>}
            </tbody>
          </table></div>
          <p className="small muted">Showing the latest 500.</p>
        </div>
      </>
    )}</Loaded>
  );
}

import { useState } from "react";
import { Loaded, api, money, useAct, useAdmin, useLoad, useTitle } from "../lib";

const EMPTY = { code: "", type: "percent", value: "", minOrder: "0" };

export default function Coupons() {
  useTitle("Coupons");
  const act = useAct();
  const { toast } = useAdmin();
  const state = useLoad(() => api("/admin/coupons"));
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const toggle = (c, active) => act(() => api(`/admin/coupons/${c.id}`, { method: "PATCH", body: { active } }), "Updated").then(state.reload, state.reload);
  const del = async (c) => {
    if (!window.confirm("Delete this coupon?")) return;
    await act(() => api(`/admin/coupons/${c.id}`, { method: "DELETE" }), "Deleted").catch(() => {});
    state.reload();
  };
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/admin/coupons", { method: "POST", body: { code: f.code.trim(), type: f.type, value: f.value.trim(), minOrder: String(f.minOrder).trim() } });
      toast("Coupon created"); setErr(""); setF(EMPTY); state.reload();
    } catch (x) { setErr(x.message); }
  };

  return (
    <div className="two">
      <div className="card">
        <Loaded state={state}>{(list) => (
          <div className="table-wrap"><table>
            <thead><tr><th>Code</th><th>Discount</th><th>Min. order</th><th className="r">Used</th><th>Active</th><th></th></tr></thead>
            <tbody>
              {list.length ? list.map((c) => (
                <tr key={c.id}>
                  <td className="code"><b>{c.code}</b></td>
                  <td>{c.type === "percent" ? `${c.value}%` : money(c.value)}</td>
                  <td>{money(c.minOrder)}</td>
                  <td className="r">{c.used}</td>
                  <td><label className="check"><input type="checkbox" checked={!!c.active} onChange={(e) => toggle(c, e.target.checked)} /></label></td>
                  <td className="r"><button className="btn btn-danger btn-sm" onClick={() => del(c)}>Delete</button></td>
                </tr>
              )) : <tr><td colSpan={6} className="empty">No coupons.</td></tr>}
            </tbody>
          </table></div>
        )}</Loaded>
      </div>
      <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ margin: 0 }}>New coupon</h2>
        <label className="field">Code<input maxLength={40} placeholder="DIWALI10" style={{ textTransform: "uppercase" }} value={f.code} onChange={set("code")} /></label>
        <div className="grid2">
          <label className="field">Type<select value={f.type} onChange={set("type")}><option value="percent">Percent off</option><option value="flat">Flat ₹ off</option></select></label>
          <label className="field">Value<input type="number" min="1" value={f.value} onChange={set("value")} /></label>
        </div>
        <label className="field">Minimum order (₹)<input type="number" min="0" value={f.minOrder} onChange={set("minOrder")} /></label>
        <p className="err">{err}</p>
        <button className="btn" type="submit">Create coupon</button>
      </form>
    </div>
  );
}

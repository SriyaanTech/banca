import { useState } from "react";
import { Loaded, Pill, api, date, useAct, useAdmin, useLoad, useTitle } from "../lib";

const EMPTY = { name: "", email: "", password: "", role: "staff" };

export function Admins() {
  useTitle("Admin Users");
  const act = useAct();
  const { me, toast } = useAdmin();
  const state = useLoad(() => api("/admin/admins"));
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const del = async (a) => {
    if (!window.confirm("Remove this admin?")) return;
    await act(() => api(`/admin/admins/${a.id}`, { method: "DELETE" }), "Removed").catch(() => {});
    state.reload();
  };
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/admin/admins", { method: "POST", body: { name: f.name.trim(), email: f.email.trim(), password: f.password, role: f.role } });
      toast("Admin added"); setErr(""); setF(EMPTY); state.reload();
    } catch (x) { setErr(x.message); }
  };

  return (
    <div className="two">
      <div className="card">
        <Loaded state={state}>{(list) => (
          <div className="table-wrap"><table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Added</th><th></th></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.name}</b></td><td>{a.email}</td><td><Pill>{a.role}</Pill></td><td>{date(a.createdAt, false)}</td>
                  <td className="r">{a.id !== me.id ? <button className="btn btn-danger btn-sm" onClick={() => del(a)}>Remove</button> : <span className="muted small">you</span>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}</Loaded>
        <p className="small muted">superadmin: everything · admin: everything except admin users · staff: orders, customers and enquiries</p>
      </div>
      <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ margin: 0 }}>Add admin</h2>
        <label className="field">Name<input maxLength={120} value={f.name} onChange={set("name")} /></label>
        <label className="field">Email<input type="email" maxLength={190} value={f.email} onChange={set("email")} /></label>
        <label className="field">Password <small>min 8 characters</small><input type="password" autoComplete="new-password" value={f.password} onChange={set("password")} /></label>
        <label className="field">Role<select value={f.role} onChange={set("role")}><option value="staff">Staff</option><option value="admin">Admin</option><option value="superadmin">Super admin</option></select></label>
        <p className="err">{err}</p>
        <button className="btn" type="submit">Add admin</button>
      </form>
    </div>
  );
}

export function MyAccount() {
  useTitle("My Account");
  const { me, toast } = useAdmin();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/admin/me/password", { method: "PUT", body: { current: cur, next } });
      toast("Password updated"); setErr(""); setCur(""); setNext("");
    } catch (x) { setErr(x.message); }
  };
  return (
    <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 440 }}>
      <h2 style={{ margin: 0 }}>Change password</h2>
      <p className="muted" style={{ margin: 0 }}>{me.name} · {me.email} · {me.role}</p>
      <label className="field">Current password<input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></label>
      <label className="field">New password <small>min 8 characters</small><input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></label>
      <p className="err">{err}</p>
      <button className="btn" type="submit">Update password</button>
    </form>
  );
}

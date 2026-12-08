import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loaded, api, date, money, useLoad, useSessionState, useTitle } from "../lib";

export default function Customers() {
  useTitle("Customers");
  const navigate = useNavigate();
  const [q, setQ] = useSessionState("cu_q", "");
  const [input, setInput] = useState(q);
  const state = useLoad(async () => {
    const [list, accounts] = await Promise.all([api(`/admin/customers?q=${encodeURIComponent(q)}`), api("/admin/customer-accounts")]);
    return { list, accounts };
  }, [q]);

  /* open this customer's orders */
  const openOrders = (email) => {
    sessionStorage.setItem("o_q", email);
    sessionStorage.setItem("o_status", "");
    sessionStorage.setItem("o_pay", "");
    sessionStorage.setItem("o_page", 1);
    navigate("/orders");
  };

  return (
    <>
      <div className="card">
        <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setQ(input.trim()); }}>
          <label className="field">Search<input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Name, email or phone" /></label>
          <button className="btn">Search</button>
        </form>
      </div>
      <Loaded state={state}>{({ list, accounts }) => (
        <>
          <div className="card">
            <p className="small muted" style={{ marginTop: 0 }}>Order customers (including guest checkout). Registered accounts are listed below.</p>
            <div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th className="r">Orders</th><th className="r">Paid total</th><th>Last order</th></tr></thead>
              <tbody>
                {list.length ? list.map((c) => (
                  <tr key={c.email} className="click" onClick={() => openOrders(c.email)}>
                    <td><b>{c.name}</b></td><td>{c.email}</td><td>{c.phone}</td><td>{c.city || "—"}</td>
                    <td className="r">{c.orders}</td><td className="r">{money(c.spent)}</td><td>{date(c.lastOrder, false)}</td>
                  </tr>
                )) : <tr><td colSpan={7} className="empty">No customers yet.</td></tr>}
              </tbody>
            </table></div>
          </div>
          <div className="card" style={{ marginTop: 24 }}>
            <h2>Registered customer accounts</h2>
            <p className="small muted">Customers can sign in, save addresses and see orders placed from their account. Deactivation stops future sign-in.</p>
            <div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Status</th></tr></thead>
              <tbody>
                {accounts.length ? accounts.map((c) => (
                  <tr key={c.id ?? c.email}><td>{c.name}</td><td>{c.email}</td><td>{c.phone || "—"}</td><td>{date(c.createdAt, false)}</td><td>{c.active ? "Active" : "Disabled"}</td></tr>
                )) : <tr><td colSpan={5}>No registered customer accounts yet.</td></tr>}
              </tbody>
            </table></div>
          </div>
        </>
      )}</Loaded>
    </>
  );
}

import { Link, useNavigate } from "react-router-dom";
import { Loaded, PayPill, StatusPill, api, date, money, useAdmin, useLoad, useTitle } from "../lib";

/* clicking a row opens the order (but not when clicking a link/button inside it) */
export function useRowClick() {
  const navigate = useNavigate();
  return (to) => (e) => { if (!e.target.closest("a,button,input,select,label")) navigate(to); };
}

export function OrdersTable({ list }) {
  const row = useRowClick();
  if (!list.length) return <p className="empty">No orders yet.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Status</th><th className="r">Total</th></tr></thead>
        <tbody>
          {list.map((o) => (
            <tr key={o.id} className="click" onClick={row(`/orders/${encodeURIComponent(o.id)}`)}>
              <td><b>{o.id}</b></td>
              <td>{o.name}{o.email && <><br /><span className="muted small">{o.email}</span></>}</td>
              <td>{date(o.createdAt)}</td>
              <td><PayPill s={o.paymentStatus} /> <span className="muted small">{o.paymentMethod}</span></td>
              <td><StatusPill s={o.status} /></td>
              <td className="r"><b>{money(o.total)}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  useTitle("Dashboard");
  const { setCounts } = useAdmin();
  const state = useLoad(async () => {
    const d = await api("/admin/dashboard");
    setCounts({ messages: d.unreadMessages, orders: d.waitingDelivery || 0 });
    return d;
  });

  return (
    <Loaded state={state}>{(d) => {
      const max = Math.max(1, ...d.daily.map((x) => x.total));
      const days = [];
      for (let i = 13; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const key = dt.toISOString().slice(0, 10);
        const hit = d.daily.find((x) => String(x.date).slice(0, 10) === key);
        days.push({ key, label: dt.getDate(), total: hit ? hit.total : 0 });
      }
      const alerts = [];
      if (d.waitingDelivery) alerts.push(<div className="alert" key="w"><i className="fa-solid fa-envelope-circle-check"></i>{d.waitingDelivery} paid digital card(s) waiting to be emailed (usually missing gift codes).<Link className="btn btn-sm btn-ghost" to="/codes">Add codes</Link></div>);
      d.lowCodes.forEach((p, i) => alerts.push(<div className="alert" key={"l" + i}><i className="fa-solid fa-key"></i>{p.name}: only {p.available} gift code(s) left.<Link className="btn btn-sm btn-ghost" to="/codes">Add codes</Link></div>));
      if (d.unreadMessages) alerts.push(<div className="alert" key="m"><i className="fa-solid fa-envelope"></i>{d.unreadMessages} unread enquiry(ies).<Link className="btn btn-sm btn-ghost" to="/messages">Open</Link></div>);

      return (
        <>
          <div className="stats">
            <div className="stat hl"><span>Total sales (paid)</span><b>{money(d.sales)}</b></div>
            <div className="stat"><span>Sales · last 30 days</span><b>{money(d.sales30)}</b></div>
            <div className="stat"><span>Total orders</span><b>{d.orders}</b></div>
            <div className="stat"><span>Pending orders</span><b>{d.pending}</b></div>
            <div className="stat"><span>Completed orders</span><b>{d.completed}</b></div>
            <div className="stat"><span>Cancelled orders</span><b>{d.cancelled}</b></div>
            <div className="stat"><span>Total customers</span><b>{d.customers}</b></div>
            <div className="stat"><span>Total products</span><b>{d.products} <small className="muted" style={{ fontSize: 13 }}>({d.activeProducts} active)</small></b></div>
          </div>
          {alerts.length > 0 && <div className="alerts">{alerts}</div>}
          <div className="two">
            <div className="card"><h2>Recent orders</h2><OrdersTable list={d.recent} /></div>
            <div className="card"><h2>Paid sales · last 14 days</h2>
              <div className="chart">
                {days.map((x) => <div key={x.key} title={money(x.total)}><i style={{ height: `${Math.round((x.total / max) * 100)}%` }}></i>{x.label}</div>)}
              </div>
            </div>
          </div>
        </>
      );
    }}</Loaded>
  );
}

import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Loaded, PayPill, Pill, StatusPill, api, date, money, useAct, useAdmin, useLoad, useSessionState, useTitle } from "../lib";
import { OrdersTable } from "./Dashboard";

const STATUSES = ["Pending", "Paid", "Processing", "Shipped", "Delivered", "Cancelled"];

export function Orders() {
  useTitle("Orders");
  const [q, setQ] = useSessionState("o_q", "");
  const [st, setSt] = useSessionState("o_status", "");
  const [pay, setPay] = useSessionState("o_pay", "");
  const [page, setPage] = useSessionState("o_page", 1);
  const [form, setForm] = useState({ q, st, pay });
  const state = useLoad(
    () => api(`/admin/orders?status=${encodeURIComponent(st)}&payment=${encodeURIComponent(pay)}&q=${encodeURIComponent(q)}&page=${page}`),
    [q, st, pay, page],
  );
  const submit = (e) => { e.preventDefault(); setQ(form.q.trim()); setSt(form.st); setPay(form.pay); setPage(1); };

  return (
    <>
      <div className="card">
        <form className="toolbar" onSubmit={submit}>
          <label className="field">Search<input value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} placeholder="Order no, name, email, phone" /></label>
          <label className="field">Status<select value={form.st} onChange={(e) => setForm({ ...form, st: e.target.value })}><option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="field">Payment<select value={form.pay} onChange={(e) => setForm({ ...form, pay: e.target.value })}><option value="">All</option>{["unpaid", "paid", "failed", "refunded"].map((s) => <option key={s}>{s}</option>)}</select></label>
          <button className="btn" type="submit">Filter</button>
        </form>
      </div>
      <Loaded state={state}>{(d) => (
        <div className="card">
          <div className="spread" style={{ marginBottom: 10 }}><h2 style={{ margin: 0 }}>{d.total} order(s)</h2></div>
          <OrdersTable list={d.orders} />
          <div className="pager">
            {d.page > 1 && <button className="btn btn-ghost btn-sm" onClick={() => setPage(d.page - 1)}>← Prev</button>}
            <span className="muted">Page {d.page} of {d.pages}</span>
            {d.page < d.pages && <button className="btn btn-ghost btn-sm" onClick={() => setPage(d.page + 1)}>Next →</button>}
          </div>
        </div>
      )}</Loaded>
    </>
  );
}

function UpdateForm({ o, onSaved }) {
  const act = useAct();
  const [f, setF] = useState({ status: o.status, courierName: o.courierName || "", trackingNo: o.trackingNo || "", refundStatus: o.refundStatus, adminNote: o.adminNote || "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const body = { status: f.status, refundStatus: f.refundStatus, adminNote: f.adminNote.trim() };
    if (o.needsShipping) { body.courierName = f.courierName.trim(); body.trackingNo = f.trackingNo.trim(); }
    if (body.status === "Cancelled" && o.status !== "Cancelled" && !window.confirm("Cancel this order? Stock will be put back.")) return;
    await act(() => api(`/admin/orders/${encodeURIComponent(o.id)}`, { method: "PATCH", body }), "Order updated").catch(() => {});
    onSaved();
  };
  return (
    <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 style={{ margin: 0 }}>Update order</h2>
      <label className="field">Order status<select value={f.status} onChange={set("status")}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
      {o.needsShipping && (
        <>
          <label className="field">Courier<input value={f.courierName} onChange={set("courierName")} placeholder="e.g. India Post, Delhivery" /></label>
          <label className="field">Tracking number<input value={f.trackingNo} onChange={set("trackingNo")} /></label>
        </>
      )}
      <label className="field">Refund status<select value={f.refundStatus} onChange={set("refundStatus")}>{["none", "requested", "processing", "refunded"].map((s) => <option key={s}>{s}</option>)}</select>
        <small>Refund the money in the Razorpay/SabPaisa dashboard, then set "refunded" here.</small></label>
      <label className="field">Internal note<textarea rows={3} maxLength={500} value={f.adminNote} onChange={set("adminNote")} /></label>
      <p className="small muted">Changing the status emails the customer. Cancelling puts the stock back.</p>
      <button className="btn" type="submit">Save changes</button>
    </form>
  );
}

export function OrderDetail() {
  const { no } = useParams();
  const { can } = useAdmin();
  const act = useAct();
  const state = useLoad(() => api(`/admin/orders/${encodeURIComponent(no)}`), [no]);
  useTitle(state.data ? `Order ${state.data.id}` : "Orders");

  return (
    <Loaded state={state}>{(o) => {
      const c = o.customer;
      const digitalPending = o.items.some((i) => i.delivery === "digital" && i.deliveryStatus === "pending");
      const base = `/admin/orders/${encodeURIComponent(o.id)}`;
      const invoice = async () => {
        const res = await act(() => api(`${base}/invoice`, { raw: true }));
        const url = URL.createObjectURL(new Blob([await res.text()], { type: "text/html" }));
        window.open(url, "_blank");
      };
      const deliver = async (itemId) => {
        await act(() => api(`${base}/deliver`, { method: "POST", body: itemId ? { itemId } : {} }), itemId ? "Email sent" : "Delivery run finished").catch(() => {});
        state.reload();
      };
      const markPaid = async () => {
        if (!window.confirm("Mark this order as paid? Only do this if you've received the money.")) return;
        await act(() => api(`${base}/mark-paid`, { method: "POST" }), "Marked as paid").catch(() => {});
        state.reload();
      };
      return (
        <>
          <div className="row">
            <Link className="btn btn-ghost btn-sm" to="/orders">← All orders</Link>
            <button className="btn btn-ghost btn-sm" onClick={() => invoice().catch(() => {})}><i className="fa-solid fa-file-invoice"></i>Invoice</button>
            {o.paymentStatus === "paid" && digitalPending && <button className="btn btn-accent btn-sm" onClick={() => deliver()}><i className="fa-solid fa-paper-plane"></i>Send digital items now</button>}
            {can("admin") && o.paymentStatus !== "paid" && o.status !== "Cancelled" && <button className="btn btn-ghost btn-sm" onClick={markPaid}>Mark as paid</button>}
          </div>
          <div className="two">
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div className="card">
                <div className="spread" style={{ marginBottom: 12 }}><h2 style={{ margin: 0 }}>Items</h2><span><StatusPill s={o.status} /> <PayPill s={o.paymentStatus} /></span></div>
                <div className="table-wrap"><table>
                  <thead><tr><th>Item</th><th>Delivery</th><th className="r">Qty</th><th className="r">Amount</th></tr></thead>
                  <tbody>
                    {o.items.map((i) => (
                      <tr key={i.itemId}>
                        <td><b>{i.name}</b>{i.amount ? <><br /><span className="muted small">Value {money(i.amount)}</span></> : null}
                          {(i.recipientName || i.recipientEmail) && <><br /><span className="small">To: {i.recipientName || ""} {i.recipientEmail ? `<${i.recipientEmail}>` : ""}</span></>}
                          {i.message && <><br /><span className="small muted">“{i.message}”</span></>}
                          {i.codes?.length > 0 && (
                            <div className="codes-box">{i.codes.map((k, n) => <div className="code" key={n}>{k.code}{k.pin ? ` · PIN ${k.pin}` : ""}{k.expiresOn ? ` · exp ${k.expiresOn}` : ""}</div>)}</div>
                          )}
                        </td>
                        <td>{i.delivery === "digital" ? "Email" : "Shipped"}<br />
                          <Pill kind={{ sent: "ok", delivered: "ok", pending: "warn" }[i.deliveryStatus] || ""}>{i.deliveryStatus}</Pill>
                          {i.sendOn && <><br /><span className="small muted">Send on {i.sendOn}</span></>}
                          {i.sentAt && <><br /><span className="small muted">Sent {date(i.sentAt)}</span></>}
                          {i.delivery === "digital" && o.paymentStatus === "paid" && <><br /><button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={() => deliver(Number(i.itemId))}>{i.deliveryStatus === "sent" ? "Resend" : "Send now"}</button></>}
                        </td>
                        <td className="r">{i.qty}</td><td className="r">{money(i.price * i.qty)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
                <dl className="kv" style={{ marginTop: 14, maxWidth: 340, marginLeft: "auto" }}>
                  <dt>Subtotal</dt><dd>{money(o.subtotal)}</dd>
                  {o.discount > 0 && <><dt>Discount {o.coupon || ""}</dt><dd>−{money(o.discount)}</dd></>}
                  <dt>Shipping</dt><dd>{money(o.shipping)}</dd>
                  {o.tax > 0 && <><dt>Tax</dt><dd>{money(o.tax)}</dd></>}
                  <dt>Total</dt><dd style={{ fontSize: 17 }}>{money(o.total)}</dd>
                </dl>
              </div>
              <div className="card"><h2>Customer</h2>
                <dl className="kv">
                  <dt>Name</dt><dd>{c.name}</dd>
                  <dt>Email</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd>
                  <dt>Phone</dt><dd><a href={`tel:${c.phone}`}>{c.phone}</a></dd>
                  {o.needsShipping && <><dt>Address</dt><dd>{[c.address, c.landmark, c.city, c.state, c.pin].filter(Boolean).join(", ")}</dd></>}
                  <dt>Placed</dt><dd>{date(o.createdAt)}</dd>
                  <dt>Payment</dt><dd>{o.paymentMethod} {o.paymentRef && <>· <span className="code">{o.paymentRef}</span></>}</dd>
                </dl>
              </div>
            </div>
            <UpdateForm key={o.status + o.refundStatus + (o.adminNote || "")} o={o} onSaved={state.reload} />
          </div>
        </>
      );
    }}</Loaded>
  );
}

import { Loaded, api, date, useAct, useAdmin, useLoad, useTitle } from "../lib";

export default function Messages() {
  useTitle("Enquiries");
  const act = useAct();
  const { can, refreshCounts } = useAdmin();
  const state = useLoad(() => api("/admin/messages"));

  const markRead = async (m) => {
    await act(() => api(`/admin/messages/${m.id}`, { method: "PATCH", body: { read: !m.read } })).catch(() => {});
    await refreshCounts();
    state.reload();
  };
  const del = async (m) => {
    if (!window.confirm("Delete this enquiry?")) return;
    await act(() => api(`/admin/messages/${m.id}`, { method: "DELETE" }), "Deleted").catch(() => {});
    refreshCounts();
    state.reload();
  };

  return (
    <Loaded state={state}>{(list) => (
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {list.length ? list.map((m) => {
          const reply = `mailto:${m.email}?subject=${encodeURIComponent("Re: " + (m.subject || "Your enquiry"))}`;
          return (
            <div key={m.id} className={`msg ${m.read ? "" : "unread"}`}>
              <div className="spread"><b>{m.subject || "(no subject)"}</b><span className="muted small">{date(m.createdAt)}</span></div>
              <span>{m.name} · <a href={reply}>{m.email}</a>{m.phone && <> · <a href={`tel:${m.phone}`}>{m.phone}</a></>}</span>
              <p>{m.message}</p>
              <div className="row">
                <a className="btn btn-sm" href={reply}>Reply by email</a>
                <button className="btn btn-ghost btn-sm" onClick={() => markRead(m)}>{m.read ? "Mark unread" : "Mark read"}</button>
                {can("admin") && <button className="btn btn-danger btn-sm" onClick={() => del(m)}>Delete</button>}
              </div>
            </div>
          );
        }) : <p className="empty">No enquiries yet.</p>}
      </div>
    )}</Loaded>
  );
}

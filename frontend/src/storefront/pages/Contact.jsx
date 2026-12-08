import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { isEmail } from "../format";
import { useTitle } from "../components/Layout";

export default function Contact() {
  const Store = useStore();
  const s = Store.settings();
  useTitle("Contact us | Banca Services");
  const [m, setM] = useState({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null);
  const set = (k) => (e) => setM((x) => ({ ...x, [k]: e.target.value }));
  const focus = (id) => document.getElementById(id)?.focus();

  const submit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(Object.entries(m).map(([k, x]) => [k, k === "website" ? x : x.trim()]));
    if (!v.name) { setErr("Please enter your name."); return focus("m-name"); }
    if (!isEmail(v.email)) { setErr("Please enter a valid email."); return focus("m-email"); }
    if (v.message.length < 5) { setErr("Please write your message."); return focus("m-message"); }
    setErr("");
    setSending(true);
    try { await Store.addMessage(v); setSent(v); }
    catch (e2) { setErr(e2.message); setSending(false); }
  };

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs"><Link to="/">Home</Link> / Contact Us</p>
        <h1 className="page-title">Contact us</h1>
        <p className="page-lead">Questions about an order, bulk gift cards or our services? Send us a message and we'll get back to you.</p>
      </div>
      <div className="contact-layout">
        <form className="panel" id="contact" noValidate onSubmit={submit}>
          {sent ? (
            <>
              <h2>Thank you, {sent.name}!</h2>
              <p className="notice notice-ok">Your message has been sent. We'll reply to {sent.email} soon.</p>
            </>
          ) : (
            <>
              <h2>Send an enquiry</h2>
              <div className="form-grid">
                <label className="field">Your name<input id="m-name" autoComplete="name" maxLength={120} required value={m.name} onChange={set("name")} /></label>
                <label className="field">Email<input id="m-email" type="email" autoComplete="email" maxLength={190} required value={m.email} onChange={set("email")} /></label>
                <label className="field">Mobile number <small>(optional)</small><input id="m-phone" type="tel" autoComplete="tel" maxLength={20} value={m.phone} onChange={set("phone")} /></label>
                <label className="field">Subject<input id="m-subject" maxLength={190} value={m.subject} onChange={set("subject")} /></label>
                <label className="field full">Message<textarea id="m-message" rows={6} maxLength={5000} required value={m.message} onChange={set("message")} /></label>
                {/* spam trap: real people never see or fill this */}
                <label className="hp" aria-hidden="true">Website<input id="m-website" tabIndex={-1} autoComplete="off" value={m.website} onChange={set("website")} /></label>
              </div>
              <p className="form-error" id="m-err" role="alert" style={{ margin: "12px 0" }}>{err}</p>
              <button className="btn btn-accent" type="submit" id="m-send" disabled={sending}>Send message</button>
            </>
          )}
        </form>
        <aside className="panel">
          <h2>Customer support</h2>
          <div className="info-list" id="info">
            {s.legalName && <div><i className="fa-solid fa-building"></i><span><b>Registered business</b><br />{s.legalName}{s.gstin && <><br />GSTIN: {s.gstin}</>}</span></div>}
            {s.address && <div><i className="fa-solid fa-location-dot"></i><span><b>Address</b><br />{s.address}</span></div>}
            {s.phone && <div><i className="fa-solid fa-phone"></i><span><b>Phone</b><br /><a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></span></div>}
            {s.email && <div><i className="fa-solid fa-envelope"></i><span><b>Email</b><br /><a href={`mailto:${s.email}`}>{s.email}</a></span></div>}
            {s.supportHours && <div><i className="fa-solid fa-clock"></i><span><b>Support hours</b><br />{s.supportHours}</span></div>}
            <div><i className="fa-solid fa-box"></i><span><b>Order questions</b><br /><Link className="link" to="/track-order.html">Track your order</Link> · <Link className="link" to="/policies/grievance-redressal">Grievance redressal</Link></span></div>
          </div>
          {s.mapEmbedUrl && (
            <div id="map"><iframe className="map" src={s.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Our location on Google Maps"></iframe></div>
          )}
        </aside>
      </div>
    </main>
  );
}

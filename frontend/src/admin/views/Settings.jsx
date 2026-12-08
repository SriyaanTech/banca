import { useState } from "react";
import { Loaded, api, useAdmin, useLoad, useTitle } from "../lib";

const TEXT_KEYS = ["storeName", "supportHours", "phone", "email", "address", "mapEmbedUrl", "announcement", "heroTitle", "heroSubtitle",
  "facebookUrl", "instagramUrl", "xUrl", "youtubeUrl", "ga4Id", "shippingFee", "freeShippingAbove", "taxPercent", "razorpayKeyId", "legalName", "gstin"];
const BOOL_KEYS = ["codEnabled", "razorpayEnabled", "sabpaisaEnabled"];

function SettingsForm({ s, onSaved }) {
  const { toast } = useAdmin();
  const [f, setF] = useState(() => {
    const x = {};
    TEXT_KEYS.forEach((k) => (x[k] = s[k] ?? ""));
    BOOL_KEYS.forEach((k) => (x[k] = !!s[k]));
    x.razorpayKeySecret = "";
    return x;
  });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const Inp = (k, label, extra = {}) => <label className="field">{label}<input value={f[k]} onChange={set(k)} {...extra} /></label>;
  const origin = window.location.origin;

  const submit = async (e) => {
    e.preventDefault();
    const body = {};
    TEXT_KEYS.forEach((k) => (body[k] = String(f[k] ?? "").trim()));
    BOOL_KEYS.forEach((k) => (body[k] = f[k]));
    if (f.razorpayKeySecret.trim()) body.razorpayKeySecret = f.razorpayKeySecret.trim();
    try { await api("/admin/settings", { method: "PUT", body }); toast("Settings saved"); setErr(""); onSaved(); }
    catch (x) { setErr(x.message); }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card"><h2>Store details</h2><div className="grid2">
        {Inp("storeName", "Store name", { maxLength: 120 })}
        {Inp("supportHours", "Support hours", { maxLength: 120, placeholder: "Mon–Sat, 10am–7pm" })}
        {Inp("legalName", <>Registered company name <small>as on the GST certificate</small></>, { maxLength: 190, placeholder: "Banca Services Private Limited" })}
        {Inp("gstin", <>GSTIN <small>shown in the footer, contact page, invoices and policies</small></>, { maxLength: 15, placeholder: "27AALCB6040P1Z7", style: { textTransform: "uppercase" } })}
        {Inp("phone", "Phone", { maxLength: 40 })}
        {Inp("email", "Email", { maxLength: 190 })}
        <label className="field full">Address<textarea rows={2} maxLength={400} value={f.address} onChange={set("address")} /></label>
        <label className="field full">Google Maps embed link <small>Google Maps → Share → Embed a map → copy only the src="…" link</small>
          <input value={f.mapEmbedUrl} onChange={set("mapEmbedUrl")} maxLength={1000} placeholder="https://www.google.com/maps/embed?pb=…" /></label>
      </div></div>

      <div className="card"><h2>Homepage</h2><div className="grid2">
        <label className="field full">Top announcement bar <small>blank = hidden</small><input value={f.announcement} onChange={set("announcement")} maxLength={255} /></label>
        {Inp("heroTitle", "Main banner title", { maxLength: 190 })}
        {Inp("heroSubtitle", "Main banner text", { maxLength: 400 })}
      </div><p className="small muted">Promo tiles are under Content → Homepage banners.</p></div>

      <div className="card"><h2>Social media &amp; analytics</h2><div className="grid2">
        {Inp("facebookUrl", "Facebook link")}
        {Inp("instagramUrl", "Instagram link")}
        {Inp("xUrl", "X (Twitter) link")}
        {Inp("youtubeUrl", "YouTube link")}
        {Inp("ga4Id", <>Google Analytics 4 ID <small>e.g. G-XXXXXXX</small></>, { maxLength: 40 })}
      </div></div>

      <div className="card"><h2>Shipping &amp; tax <small className="muted">(printed items only)</small></h2><div className="grid3">
        {Inp("shippingFee", "Shipping fee (₹)", { type: "number", min: 0 })}
        {Inp("freeShippingAbove", "Free shipping above (₹)", { type: "number", min: 0 })}
        {Inp("taxPercent", <>Tax % added at checkout <small>0 if prices include tax</small></>, { type: "number", min: 0, max: 50, step: "0.01" })}
      </div></div>

      <div className="card"><h2>Payments</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <label className="check"><input type="checkbox" checked={f.codEnabled} onChange={set("codEnabled")} /> Cash on delivery <span className="muted small">(only offered when every item is printed/shipped)</span></label>
          <div>
            <label className="check"><input type="checkbox" checked={f.razorpayEnabled} onChange={set("razorpayEnabled")} /> Razorpay</label>
            <div className="grid2" style={{ marginTop: 8 }}>
              {Inp("razorpayKeyId", <>Key ID <small>{s.razorpayEnvKeys ? "blank = use key from .env" : ""}</small></>, { maxLength: 64, placeholder: "rzp_live_…" })}
              <label className="field">Key secret <small>{s.razorpaySecretSet ? "saved — leave blank to keep" : "not set"}</small>
                <input type="password" autoComplete="new-password" maxLength={128} value={f.razorpayKeySecret} onChange={set("razorpayKeySecret")} /></label>
            </div>
            <p className="small muted">Webhook URL for the Razorpay dashboard: <span className="code">{origin}/api/payments/razorpay/webhook</span> (events: payment.captured, payment.failed). Webhook secret goes in backend/.env.</p>
          </div>
          <div>
            <label className="check"><input type="checkbox" checked={f.sabpaisaEnabled} onChange={set("sabpaisaEnabled")} /> SabPaisa</label>
            <p className="small muted">{s.sabpaisaConfigured ? `Keys found in backend/.env (${s.sabpaisaMode} mode).` : "Add SABPAISA_* keys to backend/.env first, then restart the server."} Webhook URL: <span className="code">{origin}/api/payments/sabpaisa/webhook</span></p>
          </div>
          <p className={`small ${s.smtpConfigured ? "muted" : "err"}`}>{s.smtpConfigured ? "Email (SMTP) is configured." : "Email isn't configured — set SMTP_* in backend/.env so customers receive order emails and gift card codes."}</p>
        </div>
      </div>
      <p className="err">{err}</p>
      <div><button className="btn" type="submit">Save settings</button></div>
    </form>
  );
}

export default function Settings() {
  useTitle("Settings");
  const state = useLoad(() => api("/admin/settings"));
  const [ver, setVer] = useState(0);
  return <Loaded state={state}>{(s) => <SettingsForm key={ver} s={s} onSaved={() => state.reload().then(() => setVer((v) => v + 1))} />}</Loaded>;
}

/* Banca customer account: API-backed, HttpOnly cookie sessions. */
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, useStore } from "../store";
import { money } from "../format";
import { useTitle } from "../components/Layout";

const req = (path, opts = {}) => api("/account" + path, opts);
const formValues = (form) => Object.fromEntries(new FormData(form).entries());

function Field({ name, label, type = "text", value, required = true, ...rest }) {
  return <label className="field">{label}<input name={name} type={type} defaultValue={value ?? ""} required={required} {...rest} /></label>;
}
function Msg({ m }) {
  if (!m) return <p role="status"></p>;
  return <p className={m.error ? "form-error" : "ok-text"} role="status">{m.text}</p>;
}

/* ---------- signed out: sign in / register / forgot / reset ---------- */
function SignIn({ initial = "login", onSignedIn }) {
  const [tab, setTab] = useState(initial);
  const [params, setParams] = useSearchParams();
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setMsg(null); setError(""); setBusy(false); }, [tab]);

  if (tab === "forgot") {
    return (
      <div className="account-card" style={{ maxWidth: 590 }}>
        <h2>Forgot your password?</h2>
        <p>Enter the email address on your Banca account. We’ll send a one-time reset link.</p>
        <form className="account-form" onSubmit={async (e) => {
          e.preventDefault();
          try { const r = await req("/password/forgot", { method: "POST", body: formValues(e.currentTarget) }); setMsg({ text: r.message }); }
          catch (x) { setMsg({ text: x.message, error: true }); }
        }}>
          <Field name="email" label="Email address" type="email" />
          <Msg m={msg} />
          <button className="btn btn-accent" type="submit">Email reset link</button>
        </form>
        <button className="link-btn" type="button" style={{ marginTop: 18 }} onClick={() => setTab("login")}>Back to sign in</button>
      </div>
    );
  }

  if (tab === "reset") {
    const token = params.get("reset") || "";
    return (
      <div className="account-card" style={{ maxWidth: 590 }}>
        <h2>Set a new password</h2>
        <form className="account-form" onSubmit={async (e) => {
          e.preventDefault();
          try {
            await req("/password/reset", { method: "POST", body: { token, password: new FormData(e.currentTarget).get("password") } });
            setParams({}, { replace: true });
            setMsg({ text: "Password reset. You can sign in now." });
          } catch (x) { setMsg({ text: x.message, error: true }); }
        }}>
          <Field name="password" label="New password (at least 10 characters)" type="password" />
          <Msg m={msg} />
          <button className="btn btn-accent" type="submit">Reset password</button>
        </form>
        {msg && !msg.error && <button className="link-btn" type="button" style={{ marginTop: 18 }} onClick={() => setTab("login")}>Go to sign in</button>}
      </div>
    );
  }

  const register = tab === "register";
  return (
    <div className="account-layout">
      <section className="account-card">
        <div className="account-tabs">
          <button type="button" className={!register ? "active" : ""} onClick={() => setTab("login")}>Sign in</button>
          <button type="button" className={register ? "active" : ""} onClick={() => setTab("register")}>Create account</button>
        </div>
        <h2>{register ? "Join Banca Services" : "Welcome back"}</h2>
        <p>{register ? "Create an account to save addresses and see orders placed while signed in." : "Sign in to see your saved addresses and order history."}</p>
        <form className="account-form" noValidate key={tab} onSubmit={async (e) => {
          e.preventDefault();
          setError(""); setBusy(true);
          try { await req(register ? "/register" : "/login", { method: "POST", body: formValues(e.currentTarget) }); await onSignedIn(); }
          catch (ex) { setError(ex.message); setBusy(false); }
        }}>
          {register && <><Field name="name" label="Full name" /><Field name="phone" label="Mobile number (optional)" type="tel" required={false} /></>}
          <Field name="email" label="Email address" type="email" autoComplete="email" />
          <Field name="password" label="Password" type="password" {...(register ? { autoComplete: "new-password", minLength: 10 } : { autoComplete: "current-password" })} />
          <button type="button" className="link-btn" onClick={() => setTab("forgot")}>Forgot password?</button>
          <div className="form-error" role="alert">{error}</div>
          <button className="btn btn-accent btn-block" type="submit" disabled={busy}>{register ? "Create account" : "Sign in"}</button>
        </form>
      </section>
      <aside className="account-card">
        <span className="eyebrow">MORE REASONS TO LOVE BANCA</span>
        <h2>All your gifting, organised.</h2>
        <p>Keep delivery addresses in one place, update your profile and check order history without searching for emails.</p>
        <div className="journey-card" style={{ padding: 22, marginTop: 18 }}>
          <i className="fa-solid fa-shield-halved" aria-hidden="true"></i><b> Secure account access</b>
          <p style={{ marginTop: 8 }}>Your password is stored as a secure hash and your session uses an HttpOnly cookie.</p>
        </div>
        <p className="small muted">Guest checkout and order tracking remain available without creating an account.</p>
        <Link to="/track-order.html" className="text-link">Track a guest order →</Link>
      </aside>
    </div>
  );
}

/* ---------- signed in ---------- */
function Dashboard({ customer, onSignedOut, onProfile }) {
  const [addresses, setAddresses] = useState(null);
  const [orders, setOrders] = useState([]);
  const [profileMsg, setProfileMsg] = useState(null);
  const [pwMsg, setPwMsg] = useState(null);
  const [addrMsg, setAddrMsg] = useState(null);
  const [addrKey, setAddrKey] = useState(0);

  const load = async () => {
    const [as, os] = await Promise.all([req("/addresses"), req("/orders")]);
    setAddresses(as.addresses || []);
    setOrders(os.orders || []);
  };
  useEffect(() => { load().catch(() => setAddresses([])); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (addresses === null) return <p className="loading">Loading your account…</p>;

  return (
    <div className="account-layout">
      <section className="account-card">
        <div className="row-between" style={{ alignItems: "start" }}>
          <div><span className="eyebrow">YOUR ACCOUNT</span><h2>Hello, {customer.name}!</h2><p>{customer.email}</p></div>
          <button className="btn btn-ghost" type="button" onClick={async () => { await req("/logout", { method: "POST" }); onSignedOut(); }}>Sign out</button>
        </div>
        <h3 style={{ margin: "22px 0 16px" }}>Profile information</h3>
        <form className="account-form" onSubmit={async (e) => {
          e.preventDefault();
          const v = formValues(e.currentTarget);
          try { await req("/me", { method: "PUT", body: v }); setProfileMsg({ text: "Profile saved." }); onProfile({ ...customer, ...v }); }
          catch (x) { setProfileMsg({ text: x.message, error: true }); }
        }}>
          <Field name="name" label="Full name" value={customer.name} />
          <Field name="phone" label="Mobile number (optional)" type="tel" value={customer.phone} required={false} />
          <Msg m={profileMsg} />
          <button className="btn" type="submit">Save changes</button>
        </form>
        <h3 style={{ margin: "32px 0 12px" }}>Change password</h3>
        <form className="account-form" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          try { await req("/password", { method: "PUT", body: formValues(form) }); setPwMsg({ text: "Password updated." }); form.reset(); }
          catch (x) { setPwMsg({ text: x.message, error: true }); }
        }}>
          <Field name="current" label="Current password" type="password" />
          <Field name="next" label="New password (at least 10 characters)" type="password" />
          <Msg m={pwMsg} />
          <button className="btn btn-ghost" type="submit">Update password</button>
        </form>
      </section>

      <div style={{ display: "flex", flexDirection: "column", gap: 25 }}>
        <section className="account-card">
          <h2>Saved delivery addresses</h2>
          <div id="addr-list">
            {addresses.length ? addresses.map((a) => (
              <div className="account-order" key={a.id}>
                <div className="row-between"><b>{a.label}</b>
                  <button className="link-btn" onClick={async () => {
                    if (!window.confirm("Remove this saved address?")) return;
                    try { await req("/addresses/" + encodeURIComponent(a.id), { method: "DELETE" }); await load(); } catch (x) { alert(x.message); }
                  }}>Remove</button>
                </div>
                <p style={{ margin: "7px 0" }}>{a.recipient_name} · {a.phone}</p>
                <p>{a.address}, {a.city}, {a.state} – {a.pin}</p>
              </div>
            )) : <p>No saved addresses yet.</p>}
          </div>
          <h3 style={{ margin: "24px 0 15px" }}>Add an address</h3>
          <form className="account-form" key={addrKey} onSubmit={async (e) => {
            e.preventDefault();
            try { await req("/addresses", { method: "POST", body: formValues(e.currentTarget) }); setAddrMsg(null); setAddrKey((k) => k + 1); await load(); }
            catch (x) { setAddrMsg({ text: x.message, error: true }); }
          }}>
            <Field name="label" label="Label (Home / Office)" />
            <Field name="recipient_name" label="Recipient name" />
            <Field name="phone" label="Mobile number" type="tel" />
            <Field name="address" label="Street address" />
            <Field name="city" label="City" />
            <Field name="state" label="State" />
            <Field name="pin" label="PIN code" />
            <Field name="landmark" label="Landmark (optional)" required={false} />
            <Msg m={addrMsg} />
            <button className="btn" type="submit">Save address</button>
          </form>
        </section>

        <section className="account-card">
          <h2>My orders</h2>
          {orders.length ? orders.map((o) => (
            <div className="account-order" key={o.id}>
              <div className="row-between"><b>{o.id}</b><span>{money(o.total)}</span></div>
              <p>{o.status} · {o.paymentStatus} · {new Date(o.createdAt).toLocaleDateString("en-IN")}</p>
              <Link to={`/track-order.html?order=${encodeURIComponent(o.id)}&email=${encodeURIComponent(customer.email)}`}>View order →</Link>
            </div>
          )) : <p>No orders have been placed while signed in yet.</p>}
          <p className="small muted">Previous guest orders can still be located using your order number and email.</p>
          <Link className="text-link" to="/track-order.html">Track guest order →</Link>
        </section>
      </div>
    </div>
  );
}

export default function Account() {
  const Store = useStore();
  const [params] = useSearchParams();
  const [state, setState] = useState({ loading: true, customer: null });
  useTitle("My Account | Banca Services");
  const preview = Store.settings().previewMode;
  const resetting = params.has("reset");

  const load = async () => {
    try { const r = await req("/me"); setState({ loading: false, customer: r.customer }); }
    catch (_) { setState({ loading: false, customer: null }); }
  };
  useEffect(() => {
    if (preview || resetting) setState({ loading: false, customer: null });
    else load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  let body;
  if (preview) {
    body = (
      <div className="account-card" style={{ maxWidth: 740 }}>
        <span className="eyebrow">PREVIEW MODE</span>
        <h2>Account registration is disabled in the preview.</h2>
        <p>The live site includes login, registration, saved addresses, profile editing and order history. Configure MySQL and the strong JWT secret in <code>backend/.env</code> to test these features.</p>
        <Link to="/gift-cards" className="btn">Browse the preview store</Link>
      </div>
    );
  } else if (state.loading) body = <p className="loading">Loading your account…</p>;
  else if (state.customer) {
    body = <Dashboard customer={state.customer} onSignedOut={() => setState({ loading: false, customer: null })} onProfile={(c) => setState({ loading: false, customer: c })} />;
  } else body = <SignIn initial={resetting ? "reset" : "login"} onSignedIn={load} />;

  return (
    <main className="container" id="main">
      <div className="page-head">
        <p className="crumbs"><Link to="/">Home</Link> / My Account</p>
        <h1 className="page-title">My Account</h1>
        <p className="page-lead">Manage your details, delivery addresses and recent orders.</p>
      </div>
      <div id="account-area" aria-live="polite" style={{ minHeight: 290, marginTop: 16 }}>{body}</div>
    </main>
  );
}

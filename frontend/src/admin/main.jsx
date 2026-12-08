/* ==========================================================================
   Banca Services — admin panel (React). Hash routes like #/orders/BS123
   ========================================================================== */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import "../styles/admin.css";
import "../styles/banca-admin-theme.css";
import { AdminCtx, LOGOUT_EVENT, TOKEN_KEY, api, canFor } from "./lib";
import Dashboard from "./views/Dashboard";
import { OrderDetail, Orders } from "./views/Orders";
import { ProductForm, Products } from "./views/Products";
import Categories from "./views/Categories";
import Codes from "./views/Codes";
import Customers from "./views/Customers";
import Coupons from "./views/Coupons";
import Messages from "./views/Messages";
import { Banners, Content, PageForm } from "./views/Content";
import Settings from "./views/Settings";
import { Admins, MyAccount } from "./views/Admins";

/* [route, label, icon, minimum role] */
const NAV = [
  ["dashboard", "Dashboard", "fa-gauge", "staff"],
  ["orders", "Orders", "fa-receipt", "staff"],
  ["products", "Products", "fa-tags", "admin"],
  ["categories", "Categories", "fa-folder-tree", "admin"],
  ["codes", "Gift Codes", "fa-key", "admin"],
  ["customers", "Customers", "fa-users", "staff"],
  ["coupons", "Coupons", "fa-ticket", "admin"],
  ["messages", "Enquiries", "fa-envelope", "staff"],
  ["content", "Content", "fa-file-lines", "admin"],
  ["settings", "Settings", "fa-gear", "admin"],
  ["admins", "Admin Users", "fa-user-shield", "superadmin"],
  ["account", "My Account", "fa-user", "staff"],
];

function Login({ onSignedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const r = await api("/admin/login", { method: "POST", body: { email: email.trim(), password } });
      localStorage.setItem(TOKEN_KEY, r.token);
      setPassword("");
      await onSignedIn();
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="login" id="login">
      <form className="login-box" noValidate onSubmit={submit}>
        <img src="/assets/img/logo.svg" alt="Banca Services" width="150" height="50" />
        <h1>Admin sign in</h1>
        <label className="field">Email<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field">Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <p className="err" role="alert">{err}</p>
        <button className="btn btn-block" type="submit" disabled={busy}>Sign in</button>
      </form>
    </div>
  );
}

/* Only show a route when the admin's role allows it */
function Guard({ need, children }) {
  const { can } = React.useContext(AdminCtx);
  return can(need) ? children : <Navigate to="/dashboard" replace />;
}

function Shell({ me, onLogout }) {
  const { can, counts, title } = React.useContext(AdminCtx);
  const loc = useLocation();
  const active = loc.pathname.split("/")[1] || "dashboard";
  useEffect(() => { document.body.classList.remove("side-open"); }, [loc.pathname]);
  const need = Object.fromEntries(NAV.map(([k, , , r]) => [k, r]));
  const G = (k, el) => <Guard need={need[k]}>{el}</Guard>;

  return (
    <div className="app" id="app">
      <aside className="side" id="side">
        <Link to="/dashboard" className="side-logo"><img src="/assets/img/logo-white.svg" alt="Banca Services" width="185" height="56" /></Link>
        <nav id="side-nav">
          {NAV.filter(([, , , r]) => can(r)).map(([k, label, icon]) => (
            <Link key={k} to={`/${k}`} className={active === k ? "on" : ""}>
              <i className={`fa-solid ${icon}`}></i>{label}{counts[k] ? <span className="count">{counts[k]}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="side-foot"><a href="/" target="_blank" rel="noopener noreferrer"><i className="fa-solid fa-arrow-up-right-from-square"></i>View website</a></div>
      </aside>
      <div className="main">
        <header className="top">
          <button className="icon-btn only-mobile" aria-label="Menu" onClick={() => document.body.classList.toggle("side-open")}><i className="fa-solid fa-bars"></i></button>
          <h1 id="page-title">{title}</h1>
          <div className="who"><span>{me.name} · {me.role}</span><button className="btn btn-ghost btn-sm" onClick={onLogout}>Sign out</button></div>
        </header>
        <section className="view" id="view">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/orders" element={G("orders", <Orders />)} />
            <Route path="/orders/:no" element={G("orders", <OrderDetail />)} />
            <Route path="/products" element={G("products", <Products />)} />
            <Route path="/products/:id" element={G("products", <ProductForm />)} />
            <Route path="/categories" element={G("categories", <Categories />)} />
            <Route path="/codes" element={G("codes", <Codes />)} />
            <Route path="/customers" element={G("customers", <Customers />)} />
            <Route path="/coupons" element={G("coupons", <Coupons />)} />
            <Route path="/messages" element={G("messages", <Messages />)} />
            <Route path="/content" element={G("content", <Content />)} />
            <Route path="/content/banners" element={G("content", <Banners />)} />
            <Route path="/content/:slug" element={G("content", <PageForm />)} />
            <Route path="/settings" element={G("settings", <Settings />)} />
            <Route path="/admins" element={G("admins", <Admins />)} />
            <Route path="/account" element={<MyAccount />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </section>
      </div>
    </div>
  );
}

function AdminApp() {
  const [me, setMe] = useState(undefined); // undefined = checking, null = signed out
  const [toasts, setToasts] = useState([]);
  const [counts, setCounts] = useState({});
  const [title, setTitle] = useState("Dashboard");
  const tid = useRef(0);

  const toast = useCallback((msg, bad = false) => {
    const id = ++tid.current;
    setToasts((l) => [...l, { id, msg, bad }]);
    setTimeout(() => setToasts((l) => l.filter((t) => t.id !== id)), 3500);
  }, []);
  const refreshCounts = useCallback(async () => {
    try { const d = await api("/admin/dashboard"); setCounts({ messages: d.unreadMessages, orders: d.waitingDelivery || 0 }); } catch (e) { /* ignore */ }
  }, []);
  const logout = useCallback(() => { localStorage.removeItem(TOKEN_KEY); setMe(null); }, []);
  const start = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return logout();
    try { setMe((await api("/admin/me")).admin); } catch (e) { return logout(); }
    refreshCounts();
  }, [logout, refreshCounts]);

  useEffect(() => { start(); }, [start]);
  useEffect(() => {
    window.addEventListener(LOGOUT_EVENT, logout);
    return () => window.removeEventListener(LOGOUT_EVENT, logout);
  }, [logout]);

  const ctx = { me, can: canFor(me), toast, counts, setCounts, refreshCounts, title, setTitle };
  return (
    <AdminCtx.Provider value={ctx}>
      {me === null && <Login onSignedIn={start} />}
      {me && <Shell me={me} onLogout={logout} />}
      <div className="toasts" id="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={"toast" + (t.bad ? " bad" : "")}>{t.msg}</div>)}
      </div>
    </AdminCtx.Provider>
  );
}

/* old-style links (#orders/BS123) still work */
if (/^#[a-z]/i.test(window.location.hash)) window.location.replace("#/" + window.location.hash.slice(1));

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HashRouter>
      <AdminApp />
    </HashRouter>
  </React.StrictMode>
);

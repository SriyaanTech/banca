/* Admin panel helpers: API client, formatting, small shared components */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export const API_URL = import.meta.env.VITE_API_URL || "/api";
export const TOKEN_KEY = "banca_admin_token";

/* fired when the server says the session is gone; the app listens and shows the sign-in screen */
export const LOGOUT_EVENT = "banca-admin-logout";

export async function api(path, { method = "GET", body, raw = false } = {}) {
  const headers = { Authorization: "Bearer " + (localStorage.getItem(TOKEN_KEY) || "") };
  let payload = body;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(API_URL + path, { method, headers, body: payload });
  } catch (e) {
    throw new Error("Can't reach the server.");
  }
  if (res.status === 401 && !path.endsWith("/login")) {
    window.dispatchEvent(new Event(LOGOUT_EVENT));
    throw new Error("Please sign in again.");
  }
  if (raw) {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
export const date = (d, time = true) =>
  d ? new Date(d).toLocaleString("en-IN", time ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }) : "—";

/* sessionStorage-backed state, so list filters survive moving between pages (like the old panel) */
export function useSessionState(key, initial) {
  const [v, setV] = useState(() => {
    const s = sessionStorage.getItem(key);
    return s === null ? initial : typeof initial === "number" ? Number(s) : s;
  });
  const set = useCallback((x) => { sessionStorage.setItem(key, x); setV(x); }, [key]);
  return [v, set];
}

/* load data for a view; reload() runs it again */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const run = useCallback(async () => {
    try { const data = await fnRef.current(); setState({ data, error: null, loading: false }); }
    catch (e) { setState((s) => ({ ...s, error: e, loading: false })); }
  }, []);
  useEffect(() => { setState((s) => ({ ...s, loading: true })); run(); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: run };
}

/* ---------- app context: signed-in admin, toasts, nav counts, page title ---------- */
export const AdminCtx = createContext(null);
export const useAdmin = () => useContext(AdminCtx);
const LEVEL = { staff: 1, admin: 2, superadmin: 3 };
export const canFor = (me) => (need) => LEVEL[me?.role] >= LEVEL[need];

/** Run an action with error handling + optional success toast */
export function useAct() {
  const { toast } = useAdmin();
  return useCallback(async (fn, okMsg) => {
    try {
      const r = await fn();
      if (okMsg) toast(okMsg);
      return r;
    } catch (e) {
      toast(e.message, true);
      throw e;
    }
  }, [toast]);
}

export function useTitle(title) {
  const { setTitle } = useAdmin();
  useEffect(() => { setTitle(title); }, [title, setTitle]);
}

/* ---------- small shared components ---------- */
export const Pill = ({ kind = "", children }) => <span className={`pill ${kind}`}>{children}</span>;
export const StatusPill = ({ s }) => <Pill kind={{ Delivered: "ok", Cancelled: "bad", Pending: "warn", Shipped: "", Paid: "ok", Processing: "" }[s] || ""}>{s}</Pill>;
export const PayPill = ({ s }) => <Pill kind={{ paid: "ok", failed: "bad", refunded: "grey", unpaid: "warn" }[s] || ""}>{s}</Pill>;

export function Thumb({ p }) {
  if (p.image) return <span className={`thumb ${p.type === "greeting" ? "greet" : ""}`}><img src={p.image} alt="" /></span>;
  return p.type === "greeting"
    ? <span className="thumb greet" style={{ background: p.color || "#FEF3DC", color: p.ink || "#121A52" }}>{(p.artText || "").split("\n")[0]}</span>
    : <span className="thumb" style={{ background: p.color || "#1E2A78" }}>{p.artText || ""}</span>;
}

/** Shows Loading / error, otherwise renders children(data) */
export function Loaded({ state, children }) {
  if (state.error && !state.data) return <div className="card"><p className="err">{state.error.message}</p></div>;
  if (!state.data) return <p className="muted">Loading…</p>;
  return children(state.data);
}

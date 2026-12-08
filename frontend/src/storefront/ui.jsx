/* Toasts + cart drawer + mobile menu state, shared by every page */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const UICtx = createContext(null);
export const useUI = () => useContext(UICtx);

function Toast({ t, onDone }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShow(true));
    const a = setTimeout(() => setShow(false), 2800);
    const b = setTimeout(onDone, 3100);
    return () => { cancelAnimationFrame(raf); clearTimeout(a); clearTimeout(b); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`toast${show ? " show" : ""}`}>
      <i className={`fa-solid ${t.icon}`}></i><span>{t.msg}</span>
    </div>
  );
}

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const idRef = useRef(0);

  const toast = useCallback((msg, icon = "fa-check") => {
    const id = ++idRef.current;
    setToasts((l) => [...l, { id, msg, icon }]);
  }, []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => { setDrawerOpen(false); setNavOpen(false); }, []);

  /* the stylesheet drives the drawer and mobile menu from body classes */
  useEffect(() => { document.body.classList.toggle("drawer-open", drawerOpen); }, [drawerOpen]);
  useEffect(() => { document.body.classList.toggle("nav-open", navOpen); }, [navOpen]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeDrawer(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeDrawer]);

  return (
    <UICtx.Provider value={{ toast, drawerOpen, openDrawer, closeDrawer, navOpen, setNavOpen }}>
      {children}
      <div className="toasts" id="toasts" aria-live="polite">
        {toasts.map((t) => <Toast key={t.id} t={t} onDone={() => setToasts((l) => l.filter((x) => x.id !== t.id))} />)}
      </div>
    </UICtx.Provider>
  );
}

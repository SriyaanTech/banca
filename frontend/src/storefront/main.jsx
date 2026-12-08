import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "../styles/style.css";
import "../styles/banca-nova.css";
import { Store } from "./store";
import { UIProvider } from "./ui";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductPage from "./pages/ProductPage";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import TrackOrder from "./pages/TrackOrder";
import Contact from "./pages/Contact";
import Search from "./pages/Search";
import Account from "./pages/Account";
import ContentPage from "./pages/ContentPage";
import NotFound from "./pages/NotFound";

/* Same addresses as the old site, so emails, payment returns and saved links keep working.
   The short versions (/cart, /contact …) work too. */
function App() {
  const [state, setState] = useState({ ready: false, error: null });
  const load = () => {
    setState({ ready: false, error: null });
    Store.init().then(() => setState({ ready: true, error: null })).catch((err) => { console.error(err); setState({ ready: false, error: err }); });
  };
  useEffect(load, []);

  if (state.error) {
    return (
      <div className="fatal"><div><h2>We'll be right back.</h2><p>{state.error.message}</p><button onClick={load} className="btn">Try again</button></div></div>
    );
  }
  if (!state.ready) return <p className="loading" style={{ padding: 40, textAlign: "center" }}>Loading…</p>;

  const alias = (paths, element) => paths.map((p) => <Route key={p} path={p} element={element} />);
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/index.html" element={<Home />} />
        <Route path="/gift-cards" element={<Shop type="giftcard" />} />
        <Route path="/greeting-cards" element={<Shop type="greeting" />} />
        <Route path="/shop.html" element={<Shop />} />
        <Route path="/gift-cards/:slug" element={<ProductPage type="giftcard" />} />
        <Route path="/greeting-cards/:slug" element={<ProductPage type="greeting" />} />
        {alias(["/cart.html", "/cart"], <Cart />)}
        {alias(["/checkout.html", "/checkout"], <Checkout />)}
        {alias(["/track-order.html", "/track-order"], <TrackOrder />)}
        {alias(["/contact.html", "/contact"], <Contact />)}
        {alias(["/search.html", "/search"], <Search />)}
        {alias(["/account.html", "/account"], <Account />)}
        <Route path="/about-us" element={<ContentPage slug="about-us" />} />
        <Route path="/utility-services" element={<ContentPage slug="utility-services" />} />
        <Route path="/bill-payment" element={<ContentPage slug="bill-payment" />} />
        <Route path="/prepaid-recharge" element={<ContentPage slug="prepaid-recharge" />} />
        <Route path="/policies/:slug" element={<ContentPage policy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <UIProvider>
        <App />
      </UIProvider>
    </BrowserRouter>
  </React.StrictMode>
);

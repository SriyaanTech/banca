/* ==========================================================================
   Banca Services — data layer (React port of the old assets/js/data.js)
   --------------------------------------------------------------------------
   Products, categories, settings, orders, coupons → backend API
   Cart → this browser (localStorage)
   Components read it with the useStore() hook and re-render on change.
   ========================================================================== */
import { useSyncExternalStore } from "react";
import { money } from "./format";

export const API_URL = import.meta.env.VITE_API_URL || "/api";

export async function api(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error("Can't reach the server. Please check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/* ---------- browser storage ---------- */
export const KEY = (k) => `banca_${k}`;
export const ls = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    emit();
  },
};

/* ---------- subscription (drives useStore) ---------- */
let version = 0;
const listeners = new Set();
function emit() { version++; listeners.forEach((l) => l()); }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => { if (!e.key || e.key.startsWith("banca_")) emit(); });
}
/** Re-render whenever the cart, coupon or catalogue changes */
export function useStore() {
  useSyncExternalStore(subscribe, () => version);
  return Store;
}

let CATEGORIES = [];
const cache = { settings: null, products: [], banners: [], coupon: null, ready: false };

export const Store = {
  /* Load settings, categories, banners and products once */
  async init() {
    const [cfg, products] = await Promise.all([api("/store"), api("/products")]);
    cache.settings = cfg.settings;
    cache.banners = cfg.banners || [];
    cache.products = products;
    CATEGORIES = cfg.categories;
    const ids = new Set(products.map((p) => p.id));
    const cart = this.cart();
    if (cart.some((l) => !ids.has(l.id))) ls.set(KEY("cart"), cart.filter((l) => ids.has(l.id)));
    try { cache.coupon = JSON.parse(sessionStorage.getItem(KEY("coupon")) || "null"); } catch (e) {}
    cache.ready = true;
    emit();
  },
  ready() { return cache.ready; },

  /* ---------- catalogue ---------- */
  settings() { return cache.settings || {}; },
  banners() { return cache.banners; },
  products() { return cache.products; },
  product(id) { return cache.products.find((p) => p.id === String(id)); },
  productBySlug(slug) { return cache.products.find((p) => p.slug === slug); },
  giftCards() { return cache.products.filter((p) => p.type === "giftcard"); },
  greetingCards() { return cache.products.filter((p) => p.type === "greeting"); },
  categories(type) { return type ? CATEGORIES.filter((c) => c.type === type) : CATEGORIES; },
  category(id) { return CATEGORIES.find((c) => c.id === id); },

  /* Price for one unit — gift cards: chosen value minus the card's discount %; greeting cards: listed price */
  unitPrice(p, amount) {
    if (p.type === "giftcard") return Math.round(Number(amount) * (1 - (p.discountPercent || 0) / 100));
    return p.price;
  },
  /* digital (emailed) or physical (shipped) for this line */
  lineDelivery(p, opts = {}) {
    if (p.delivery === "both") return opts?.delivery === "ecard" ? "digital" : "physical";
    return p.delivery;
  },
  validAmount(p, amount) {
    const a = Number(amount);
    if (!Number.isInteger(a) || a <= 0) return false;
    if (p.denominations?.includes(a)) return true;
    return !!(p.minAmount && p.maxAmount) && a >= p.minAmount && a <= p.maxAmount;
  },

  /* ---------- cart (browser) ----------
     line = { key, id, qty, amount?, opts? }
     opts: recipientName, recipientEmail, message, sendOn, delivery ("ecard" | "printed") */
  cart() { return ls.get(KEY("cart"), []); },
  cartDetailed() {
    return this.cart().map((l) => {
      const product = this.product(l.id);
      if (!product) return null;
      const unit = this.unitPrice(product, l.amount);
      return { ...l, product, unit, lineTotal: unit * l.qty, delivery: this.lineDelivery(product, l.opts) };
    }).filter(Boolean);
  },
  cartCount() { return this.cart().reduce((n, l) => n + l.qty, 0); },

  addToCart(id, { qty = 1, amount = null, opts = null } = {}) {
    const p = this.product(id);
    if (!p || p.stock <= 0) return { ok: false, error: "This item is out of stock." };
    if (p.type === "giftcard" && !this.validAmount(p, amount)) {
      return { ok: false, error: p.minAmount && p.maxAmount ? `Choose an amount between ${money(p.minAmount)} and ${money(p.maxAmount)}.` : "Choose one of the listed values." };
    }
    const cart = this.cart();
    const hasOpts = opts && Object.values(opts).some((v) => v);
    const same = (l) => l.id === p.id && (l.amount || null) === (amount ? Number(amount) : null) && JSON.stringify(l.opts || null) === JSON.stringify(hasOpts ? opts : null);
    const line = cart.find(same);
    const max = Math.min(10, p.stock);
    if (line) line.qty = Math.min(line.qty + qty, max);
    else cart.push({ key: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: p.id, qty: Math.min(qty, max), amount: amount ? Number(amount) : null, opts: hasOpts ? opts : null });
    ls.set(KEY("cart"), cart);
    return { ok: true };
  },
  updateQty(key, qty) {
    const cart = this.cart();
    const line = cart.find((l) => l.key === key);
    if (!line) return;
    line.qty = Math.max(1, Math.min(qty, Math.min(10, this.product(line.id)?.stock ?? 10)));
    ls.set(KEY("cart"), cart);
  },
  removeFromCart(key) { ls.set(KEY("cart"), this.cart().filter((l) => l.key !== key)); },
  clearCart() { ls.set(KEY("cart"), []); },

  /* ---------- coupons (validated by the server) ---------- */
  coupon() { return cache.coupon; },
  async applyCoupon(code) {
    code = String(code || "").trim().toUpperCase();
    if (!code) { this.removeCoupon(); return { valid: false, error: "" }; }
    const r = await api("/coupons/validate", { method: "POST", body: { code, subtotal: this.totals().subtotal } });
    if (r.coupon) { cache.coupon = r.coupon; sessionStorage.setItem(KEY("coupon"), JSON.stringify(r.coupon)); emit(); }
    else this.removeCoupon();
    return r;
  },
  removeCoupon() { cache.coupon = null; sessionStorage.removeItem(KEY("coupon")); emit(); },

  /* ---------- totals (display only — the server recalculates) ---------- */
  totals() {
    const s = this.settings();
    const lines = this.cartDetailed();
    const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
    const physicalSubtotal = lines.filter((l) => l.delivery === "physical").reduce((sum, l) => sum + l.lineTotal, 0);
    let discount = 0, couponError = "";
    const coupon = cache.coupon;
    if (coupon) {
      if (subtotal < coupon.minOrder) couponError = `Add ${money(coupon.minOrder - subtotal)} more to use ${coupon.code}.`;
      else discount = Math.min(subtotal, coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value);
    }
    const needsShipping = physicalSubtotal > 0;
    const hasDigital = lines.some((l) => l.delivery === "digital");
    const shipping = !needsShipping || physicalSubtotal >= s.freeShippingAbove ? 0 : s.shippingFee;
    const tax = Math.round(((subtotal - discount) * (s.taxPercent || 0)) / 100);
    return { lines, subtotal, physicalSubtotal, needsShipping, hasDigital, discount, coupon: discount ? coupon : null, couponError, shipping, tax, total: Math.max(0, subtotal - discount + shipping + tax) };
  },

  /* ---------- orders + payments ---------- */
  async placeOrder({ customer, paymentMethod }) {
    return api("/orders", {
      method: "POST",
      body: { customer, paymentMethod, couponCode: cache.coupon?.code || null, items: this.cart().map((l) => ({ id: l.id, qty: l.qty, amount: l.amount, opts: l.opts })) },
    }); // { order, razorpay }
  },
  verifyRazorpay(orderNo, resp) { return api("/payments/razorpay/verify", { method: "POST", body: { orderNo, ...resp } }); },
  startSabPaisa(orderNo, email) { return api("/payments/sabpaisa/init", { method: "POST", body: { orderNo, email } }); },
  recheckSabPaisa(orderNo, email) { return api("/payments/sabpaisa/recheck", { method: "POST", body: { orderNo, email } }); },
  finishCheckout() { this.clearCart(); this.removeCoupon(); },
  trackOrder(orderNo, email) { return api("/orders/track", { method: "POST", body: { orderNo, email } }); },

  /* an order waiting for payment (kept for this browser tab) */
  pending() { try { return JSON.parse(sessionStorage.getItem(KEY("pending")) || "null"); } catch (e) { return null; } },
  setPending(p) { p ? sessionStorage.setItem(KEY("pending"), JSON.stringify(p)) : sessionStorage.removeItem(KEY("pending")); },

  /* ---------- contact ---------- */
  addMessage(msg) { return api("/contact", { method: "POST", body: msg }); },
};

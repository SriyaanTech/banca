/* Shared helpers: errors, async wrapper, row mappers, price rules */

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Wrap async route handlers so thrown errors reach the error middleware */
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const PUBLIC_URL = () => (process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, "");

const splitList = (s) => (s ? String(s).split(",").map((x) => x.trim()).filter(Boolean) : []);
const numList = (s) => splitList(s).map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim());
const clean = (s, max = 255) => String(s ?? "").trim().slice(0, max);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const slugify = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150) || "item";

function orderNo() {
  return "BS" + Date.now().toString().slice(-7) + Math.floor(Math.random() * 100).toString().padStart(2, "0");
}

/* ---------- mappers ---------- */
function mapProduct(r) {
  const base = r.type === "giftcard" ? "gift-cards" : "greeting-cards";
  return {
    id: String(r.id),
    type: r.type,
    slug: r.slug,
    url: `/${base}/${r.slug}`,
    sku: r.sku,
    name: r.name,
    description: r.description || "",
    category: r.category_slug || null,
    categoryId: r.category_id,
    price: r.price,
    mrp: r.mrp || r.price,
    stock: r.stock,
    denominations: numList(r.denominations),
    minAmount: r.min_amount,
    maxAmount: r.max_amount,
    discountPercent: Number(r.discount_percent || 0),
    delivery: r.delivery,
    personalisable: !!r.personalisable,
    validity: r.validity_text || "",
    usage: r.usage_instructions || "",
    color: r.color,
    ink: r.ink,
    artText: r.art_text,
    image: r.image || null,
    tags: splitList(r.tags),
    active: !!r.is_active,
  };
}

function mapCategory(r) {
  return { id: r.slug, dbId: r.id, type: r.type, name: r.name, icon: r.icon, sortOrder: r.sort_order };
}

function mapSettingsPublic(s) {
  const { razorpayReady } = require("./payments");
  const sp = require("./sabpaisa");
  return {
    storeName: s.store_name,
    legalName: s.legal_name || "",
    gstin: s.gstin || "",
    announcement: s.announcement || "",
    heroTitle: s.hero_title || "",
    heroSubtitle: s.hero_subtitle || "",
    phone: s.phone || "",
    email: s.email || "",
    address: s.address || "",
    supportHours: s.support_hours || "",
    mapEmbedUrl: s.map_embed_url || "",
    social: { facebook: s.facebook_url || "", instagram: s.instagram_url || "", x: s.x_url || "", youtube: s.youtube_url || "" },
    ga4Id: s.ga4_id || "",
    currency: s.currency,
    freeShippingAbove: s.free_shipping_above,
    shippingFee: s.shipping_fee,
    taxPercent: Number(s.tax_percent),
    codEnabled: !!s.cod_enabled,
    razorpayEnabled: razorpayReady(s),
    razorpayKeyId: razorpayReady(s) ? require("./payments").keysFor(s).keyId : "",
    sabpaisaEnabled: !!s.sabpaisa_enabled && sp.sabpaisaReady(),
  };
}

function mapOrder(o, items = [], { admin = false, codes = [] } = {}) {
  const byItem = {};
  codes.forEach((c) => (byItem[c.order_item_id] = byItem[c.order_item_id] || []).push(c));
  return {
    id: o.order_no,
    dbId: admin ? o.id : undefined,
    createdAt: o.created_at,
    status: o.status,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    refundStatus: o.refund_status,
    paymentRef: o.razorpay_payment_id || o.sabpaisa_ref || null,
    needsShipping: !!o.needs_shipping,
    courierName: o.courier_name || "",
    trackingNo: o.tracking_no || "",
    adminNote: admin ? o.admin_note || "" : undefined,
    customer: { name: o.customer_name, email: o.email, phone: o.phone, address: o.address, city: o.city, state: o.state, pin: o.pin, landmark: o.landmark },
    items: items.map((i) => ({
      itemId: admin ? i.id : undefined,
      id: i.product_id ? String(i.product_id) : null,
      type: i.type, name: i.name, amount: i.amount, price: i.unit_price, qty: i.qty, delivery: i.delivery,
      recipientName: i.recipient_name, recipientEmail: i.recipient_email, message: i.message, sendOn: i.send_on,
      deliveryStatus: i.delivery_status, sentAt: i.sent_at,
      codes: admin ? (byItem[i.id] || []).map((c) => ({ code: c.code, pin: c.pin, expiresOn: c.expires_on })) : undefined,
      codesAssigned: (byItem[i.id] || []).length,
    })),
    subtotal: o.subtotal, discount: o.discount, coupon: o.coupon_code, shipping: o.shipping, tax: o.tax, total: o.total,
  };
}

/* ---------- price rules (the website shows the same numbers) ---------- */

/** Is this gift card value allowed? */
function validAmount(p, amount) {
  const a = Number(amount);
  if (!Number.isInteger(a) || a <= 0) return false;
  if (numList(p.denominations).includes(a)) return true;
  return a >= (p.min_amount || 0) && a <= (p.max_amount || 0);
}

/** Price for one unit */
function unitPrice(p, amount) {
  if (p.type === "giftcard") return Math.round(Number(amount) * (1 - Number(p.discount_percent || 0) / 100));
  return p.price;
}

/** Does this line ship physically? Greeting cards with delivery "both" let the customer choose. */
function lineDelivery(p, opts = {}) {
  if (p.delivery === "both") return opts.delivery === "ecard" ? "digital" : "physical";
  return p.delivery;
}

/** Coupon discount — returns { discount, error } */
function couponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.active) return { discount: 0, error: "That code isn't valid." };
  if (subtotal < coupon.min_order) return { discount: 0, error: `Add ${money(coupon.min_order - subtotal)} more to use ${coupon.code}.` };
  const d = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  return { discount: Math.min(d, subtotal), error: null };
}

/** Server-side totals — never trust prices from the browser.
    Shipping only applies to physical items. */
function computeTotals(settings, subtotal, physicalSubtotal, discount) {
  const shipping = physicalSubtotal === 0 || physicalSubtotal >= settings.free_shipping_above ? 0 : settings.shipping_fee;
  const tax = Math.round(((subtotal - discount) * Number(settings.tax_percent || 0)) / 100);
  return { shipping, tax, total: Math.max(0, subtotal - discount + shipping + tax) };
}

module.exports = {
  HttpError, ah, PUBLIC_URL, splitList, numList, isEmail, clean, esc, money, slugify, orderNo,
  mapProduct, mapCategory, mapSettingsPublic, mapOrder, validAmount, unitPrice, lineDelivery, couponDiscount, computeTotals,
};

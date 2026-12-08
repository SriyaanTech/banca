/* ==========================================================================
   Public website API (mounted at /api)
   GET  /store                    settings, categories, homepage banners
   GET  /products                 all active products
   GET  /products/:idOrSlug       one product
   GET  /pages/:slug              content page (About, utility pages, policies)
   POST /coupons/validate
   POST /orders                   place an order (COD / Razorpay / SabPaisa)
   POST /payments/razorpay/verify
   POST /orders/track             order status by order no + email
   GET  /orders/:no/invoice       printable invoice (?email=)
   POST /contact                  enquiry form
   ========================================================================== */
const express = require("express");
const rateLimit = require("express-rate-limit");
const { query, one, tx, getSettings } = require("../db");
const { razorpayReady, createRazorpayOrder, verifySignature, client: rzpClient } = require("../payments");
const sp = require("../sabpaisa");
const Mail = require("../mailer");
const { loadOrder, markPaid, restock } = require("../fulfil");
const { getCustomerId } = require("../middleware/customer");
const { renderInvoice } = require("../invoice");
const {
  HttpError, ah, mapProduct, mapCategory, mapSettingsPublic, couponDiscount, computeTotals,
  validAmount, unitPrice, lineDelivery, isEmail, clean, orderNo,
} = require("../utils");

const router = express.Router();
const writeLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

const PRODUCT_SELECT = "SELECT p.*, c.slug AS category_slug FROM products p LEFT JOIN categories c ON c.id = p.category_id";

/* ---------- catalogue ---------- */
router.get("/store", ah(async (req, res) => {
  const [s, cats, banners] = await Promise.all([
    getSettings(),
    query("SELECT * FROM categories ORDER BY sort_order, name"),
    query("SELECT label, title, link_text, link_url, style FROM banners WHERE active = 1 ORDER BY sort_order, id"),
  ]);
  res.set("Cache-Control", "no-store");
  res.json({
    settings: mapSettingsPublic(s),
    categories: cats.map(mapCategory),
    banners: banners.map((b) => ({ label: b.label, title: b.title, linkText: b.link_text, linkUrl: b.link_url, style: b.style })),
  });
}));

router.get("/products", ah(async (req, res) => {
  const rows = await query(`${PRODUCT_SELECT} WHERE p.is_active = 1 ORDER BY p.type, p.id DESC`);
  res.json(rows.map(mapProduct));
}));

router.get("/products/:key", ah(async (req, res) => {
  const k = clean(req.params.key, 160);
  const r = await one(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND (p.slug = ? OR p.id = ?)`, [k, /^\d+$/.test(k) ? Number(k) : 0]);
  if (!r) throw new HttpError(404, "Product not found.");
  res.json(mapProduct(r));
}));

router.get("/pages/:slug", ah(async (req, res) => {
  const p = await one("SELECT slug, title, meta_description, body, updated_at FROM pages WHERE slug = ?", [clean(req.params.slug, 80)]);
  if (!p) throw new HttpError(404, "Page not found.");
  res.json({ slug: p.slug, title: p.title, metaDescription: p.meta_description, body: p.body, updatedAt: p.updated_at });
}));

/* ---------- coupons ---------- */
router.post("/coupons/validate", writeLimiter, ah(async (req, res) => {
  const code = clean(req.body?.code, 40).toUpperCase();
  const subtotal = Math.max(0, parseInt(req.body?.subtotal, 10) || 0);
  const c = await one("SELECT * FROM coupons WHERE code = ? AND active = 1", [code]);
  if (!c) return res.json({ valid: false, error: "That code isn't valid." });
  const r = couponDiscount(c, subtotal);
  res.json({ valid: !r.error, error: r.error, coupon: { code: c.code, type: c.type, value: c.value, minOrder: c.min_order } });
}));

/* ---------- place an order ---------- */
router.post("/orders", writeLimiter, ah(async (req, res) => {
  const s = await getSettings();
  const b = req.body || {};
  const c = b.customer || {};
  const customer = {
    name: clean(c.name, 120), email: clean(c.email, 190).toLowerCase(), phone: clean(c.phone, 20).replace(/[^\d+]/g, ""),
    address: clean(c.address), city: clean(c.city, 100), state: clean(c.state, 100), pin: clean(c.pin, 10), landmark: clean(c.landmark, 190),
  };
  if (!customer.name) throw new HttpError(400, "Please enter your name.");
  if (!isEmail(customer.email)) throw new HttpError(400, "Please enter a valid email.");
  if (!/^(\+?91)?[6-9]\d{9}$/.test(customer.phone)) throw new HttpError(400, "Please enter a valid 10-digit mobile number.");

  const method = b.paymentMethod;
  if (!["razorpay", "sabpaisa", "cod"].includes(method)) throw new HttpError(400, "Please choose a payment method.");
  if (method === "razorpay" && !razorpayReady(s)) throw new HttpError(400, "Razorpay isn't available right now.");
  if (method === "sabpaisa" && !(s.sabpaisa_enabled && sp.sabpaisaReady())) throw new HttpError(400, "SabPaisa isn't available right now.");
  if (method === "cod" && !s.cod_enabled) throw new HttpError(400, "Cash on delivery isn't available.");

  const items = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
  if (!items.length) throw new HttpError(400, "Your cart is empty.");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const maxDate = new Date(today); maxDate.setFullYear(maxDate.getFullYear() + 1);

  const created = await tx(async (conn) => {
    const ids = [...new Set(items.map((i) => Number(i.id)).filter((n) => Number.isSafeInteger(n) && n > 0))];
    if (!ids.length) throw new HttpError(400, "Your cart is empty.");
    const [prods] = await conn.query("SELECT * FROM products WHERE is_active = 1 AND id IN (?) FOR UPDATE", [ids]);
    const byId = Object.fromEntries(prods.map((p) => [p.id, p]));
    const need = {};

    const lines = items.map((i) => {
      const p = byId[Number(i.id)];
      if (!p) throw new HttpError(400, "One item in your cart is no longer available.");
      const qty = Math.max(1, Math.min(10, parseInt(i.qty, 10) || 1));
      const o = i.opts || {};
      let amount = null;
      if (p.type === "giftcard") {
        amount = parseInt(i.amount, 10);
        if (!validAmount(p, amount)) throw new HttpError(400, `Please choose a valid value for ${p.name}.`);
      }
      const delivery = lineDelivery(p, o);
      const recipientEmail = clean(o.recipientEmail, 190).toLowerCase();
      if (recipientEmail && !isEmail(recipientEmail)) throw new HttpError(400, `Recipient email for ${p.name} isn't valid.`);
      let sendOn = null;
      if (delivery === "digital" && o.sendOn) {
        const d = new Date(String(o.sendOn) + "T00:00:00");
        if (Number.isNaN(d.getTime()) || d < today || d > maxDate) throw new HttpError(400, "Please choose a send date between today and one year from now.");
        sendOn = String(o.sendOn).slice(0, 10);
      }
      need[p.id] = (need[p.id] || 0) + qty;
      return {
        p, qty, amount, delivery, unit: unitPrice(p, amount),
        recipientName: clean(o.recipientName, 120) || null, recipientEmail: recipientEmail || null,
        message: clean(o.message, 500) || null, sendOn,
      };
    });

    for (const [pid, q] of Object.entries(need)) {
      if (byId[pid].stock < q) throw new HttpError(409, `Only ${byId[pid].stock} left of "${byId[pid].name}".`);
    }

    const needsShipping = lines.some((l) => l.delivery === "physical");
    if (needsShipping) {
      for (const f of ["address", "city", "state", "pin"]) if (!customer[f]) throw new HttpError(400, `Please fill in your delivery ${f}.`);
      if (!/^[1-9][0-9]{5}$/.test(customer.pin)) throw new HttpError(400, "PIN code must be 6 digits.");
    }
    if (method === "cod" && lines.some((l) => l.delivery === "digital")) {
      throw new HttpError(400, "Cash on delivery is only available for printed items. Please pay online for digital cards.");
    }

    const subtotal = lines.reduce((sum, l) => sum + l.unit * l.qty, 0);
    const physicalSubtotal = lines.filter((l) => l.delivery === "physical").reduce((sum, l) => sum + l.unit * l.qty, 0);
    let discount = 0, couponCode = null;
    if (b.couponCode) {
      const [[cp]] = await conn.query("SELECT * FROM coupons WHERE code = ? AND active = 1", [clean(b.couponCode, 40).toUpperCase()]);
      const r = couponDiscount(cp, subtotal);
      if (!r.error) { discount = r.discount; couponCode = cp.code; }
    }
    const { shipping, tax, total } = computeTotals(s, subtotal, physicalSubtotal, discount);
    if (!Number.isFinite(total) || total <= 0) throw new HttpError(400, "Order total must be more than zero.");

    const no = orderNo();
    const [ins] = await conn.query(
      `INSERT INTO orders (order_no, status, payment_method, payment_status, customer_name, email, phone, address, city, state, pin, landmark,
         needs_shipping, subtotal, discount, coupon_code, shipping, tax, total) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [no, "Pending", method, "unpaid", customer.name, customer.email, customer.phone,
        needsShipping ? customer.address : null, needsShipping ? customer.city : null, needsShipping ? customer.state : null,
        needsShipping ? customer.pin : null, needsShipping ? customer.landmark || null : null,
        needsShipping ? 1 : 0, subtotal, discount, couponCode, shipping, tax, total]
    );
    const customerId=getCustomerId(req);
    if(customerId) await conn.query("UPDATE orders SET customer_id=? WHERE id=?",[customerId,ins.insertId]);
    await conn.query(
      `INSERT INTO order_items (order_id, product_id, type, name, amount, unit_price, qty, delivery, recipient_name, recipient_email, message, send_on) VALUES ?`,
      [lines.map((l) => [ins.insertId, l.p.id, l.p.type, l.p.name, l.amount, l.unit, l.qty, l.delivery, l.recipientName, l.recipientEmail, l.message, l.sendOn])]
    );
    for (const [pid, q] of Object.entries(need)) await conn.query("UPDATE products SET stock = stock - ? WHERE id = ?", [q, pid]);
    return { id: ins.insertId, no, total };
  });

  /* Razorpay: create the gateway order now */
  let razorpay = null;
  if (method === "razorpay") {
    try {
      const { keyId, order } = await createRazorpayOrder(s, created.total, created.no);
      await query("UPDATE orders SET razorpay_order_id = ? WHERE id = ?", [order.id, created.id]);
      razorpay = { keyId, orderId: order.id, amount: order.amount, currency: order.currency, name: s.store_name };
    } catch (e) {
      console.error("[RAZORPAY] create order failed:", e?.error?.description || e.message);
      await tx(async (conn) => { await conn.query("UPDATE orders SET status = 'Cancelled' WHERE id = ?", [created.id]); await restock(conn, created.id); });
      throw new HttpError(502, "Couldn't start the online payment. Please try again or choose another payment method.");
    }
  }

  const order = await loadOrder(created.id);
  if (method === "cod") { Mail.orderConfirmation(order); Mail.newOrderAlert(order); }
  res.status(201).json({ order, razorpay });
}));

/* ---------- Razorpay: confirm payment from checkout ---------- */
router.post("/payments/razorpay/verify", writeLimiter, ah(async (req, res) => {
  const s = await getSettings();
  const orderNoIn = clean(req.body?.orderNo, 20).toUpperCase();
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  const o = await one("SELECT * FROM orders WHERE order_no = ?", [orderNoIn]);
  if (!o || o.payment_method !== "razorpay" || !o.razorpay_order_id || o.razorpay_order_id !== razorpay_order_id) throw new HttpError(404, "Payment order not found.");
  if (o.payment_status === "paid") return res.json({ ok: true, order: await loadOrder(o.id) });
  if (!razorpay_payment_id || !verifySignature(s, razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    throw new HttpError(400, "Payment signature verification failed.");
  }
  let payment;
  try { payment = await rzpClient(s).payments.fetch(razorpay_payment_id); }
  catch (e) { throw new HttpError(502, "Couldn't confirm the payment with Razorpay. Please check again shortly."); }
  if (payment.order_id !== o.razorpay_order_id || Number(payment.amount) !== Math.round(o.total * 100)) {
    throw new HttpError(400, "Payment details don't match this order.");
  }
  if (payment.status !== "captured") throw new HttpError(409, "Payment isn't captured yet. Please check again shortly.");
  await markPaid(o.id, { razorpay_payment_id });
  res.json({ ok: true, order: await loadOrder(o.id) });
}));

/* ---------- order tracking (order no + email) ---------- */
router.post("/orders/track", writeLimiter, ah(async (req, res) => {
  const email = clean(req.body?.email, 190).toLowerCase();
  const no = clean(req.body?.orderNo, 20).toUpperCase();
  if (!isEmail(email) || !no) throw new HttpError(400, "Enter your order number and the email used to order.");
  const o = await one("SELECT id FROM orders WHERE order_no = ? AND email = ?", [no, email]);
  if (!o) throw new HttpError(404, "We couldn't find an order with those details.");
  res.json(await loadOrder(o.id));
}));

router.get("/orders/:no/invoice", ah(async (req, res) => {
  const email = clean(req.query.email, 190).toLowerCase();
  const o = await one("SELECT id FROM orders WHERE order_no = ? AND email = ?", [clean(req.params.no, 20).toUpperCase(), email]);
  if (!o) throw new HttpError(404, "Invoice not found.");
  res.type("html").send(renderInvoice(await loadOrder(o.id), await getSettings()));
}));

/* ---------- contact form ---------- */
router.post("/contact", contactLimiter, ah(async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // honeypot: bots fill hidden fields
  const m = { name: clean(b.name, 120), email: clean(b.email, 190).toLowerCase(), phone: clean(b.phone, 20), subject: clean(b.subject, 190), message: clean(b.message, 5000) };
  if (!m.name || !isEmail(m.email) || m.message.length < 5) throw new HttpError(400, "Please fill in your name, a valid email and your message.");
  if (m.phone && !/^[+\d\s-]{7,20}$/.test(m.phone)) throw new HttpError(400, "Please enter a valid phone number.");
  await query("INSERT INTO messages (name, email, phone, subject, message) VALUES (?,?,?,?,?)", [m.name, m.email, m.phone || null, m.subject || null, m.message]);
  Mail.enquiry(m);
  res.status(201).json({ ok: true });
}));

module.exports = router;

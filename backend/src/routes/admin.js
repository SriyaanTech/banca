/* ==========================================================================
   Admin API (mounted at /api/admin) — everything needs a signed-in admin.
   staff: dashboard, orders, customers, enquiries
   admin: + products, categories, gift codes, coupons, content, settings
   superadmin: + admin users
   ========================================================================== */
const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const { query, one, tx, getSettings } = require("../db");
const { signToken, requireAdmin, allow } = require("../middleware/auth");
const { loadOrder, deliverDue, deliverItem, closeIfDone, markPaid, restock } = require("../fulfil");
const { renderInvoice } = require("../invoice");
const Mail = require("../mailer");
const { HttpError, ah, mapProduct, mapCategory, numList, isEmail, clean, slugify } = require("../utils");

const router = express.Router();
const STAFF = allow("superadmin", "admin", "staff");
const ADMIN = allow("superadmin", "admin");
const SUPER = allow("superadmin");

/* ---------- login ---------- */
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: "Too many attempts. Try again in 15 minutes." } });
const publicAdmin = (a) => ({ id: a.id, name: a.name, email: a.email, role: a.role });

router.post("/login", loginLimiter, ah(async (req, res) => {
  const email = clean(req.body?.email, 190).toLowerCase();
  const a = await one("SELECT * FROM admins WHERE email = ?", [email]);
  if (!a || !(await bcrypt.compare(String(req.body?.password || ""), a.password_hash))) throw new HttpError(401, "Wrong email or password.");
  res.json({ token: signToken(a), admin: publicAdmin(a) });
}));

router.use(requireAdmin);

router.get("/me", (req, res) => res.json({ admin: publicAdmin(req.admin) }));
router.put("/me/password", ah(async (req, res) => {
  const { current, next } = req.body || {};
  if (String(next || "").length < 8) throw new HttpError(400, "New password must be at least 8 characters.");
  const a = await one("SELECT * FROM admins WHERE id = ?", [req.admin.id]);
  if (!(await bcrypt.compare(String(current || ""), a.password_hash))) throw new HttpError(400, "Current password is wrong.");
  await query("UPDATE admins SET password_hash = ? WHERE id = ?", [await bcrypt.hash(String(next), 10), a.id]);
  res.json({ ok: true });
}));

/* ==========================================================================
   DASHBOARD
   ========================================================================== */
router.get("/dashboard", STAFF, ah(async (req, res) => {
  const [[counts], [sales], recent, daily, [waiting], [unread], lowCodes] = await Promise.all([
    query(`SELECT COUNT(*) total,
             SUM(status IN ('Pending','Paid','Processing','Shipped')) pending,
             SUM(status = 'Delivered') completed, SUM(status = 'Cancelled') cancelled,
             COUNT(DISTINCT email) customers FROM orders`),
    query("SELECT COALESCE(SUM(total),0) total, COALESCE(SUM(IF(created_at >= CURDATE() - INTERVAL 30 DAY, total, 0)),0) last30 FROM orders WHERE payment_status = 'paid'"),
    query("SELECT order_no, customer_name, total, status, payment_status, payment_method, created_at FROM orders ORDER BY id DESC LIMIT 8"),
    query(`SELECT DATE(created_at) d, SUM(total) total, COUNT(*) n FROM orders WHERE payment_status = 'paid' AND created_at >= CURDATE() - INTERVAL 13 DAY GROUP BY DATE(created_at) ORDER BY d`),
    query(`SELECT COUNT(*) n FROM order_items i JOIN orders o ON o.id = i.order_id WHERE i.delivery = 'digital' AND i.delivery_status = 'pending'
             AND o.payment_status = 'paid' AND o.status <> 'Cancelled' AND (i.send_on IS NULL OR i.send_on <= CURDATE())`),
    query("SELECT COUNT(*) n FROM messages WHERE is_read = 0"),
    query(`SELECT p.id, p.name, COUNT(c.id) available FROM products p LEFT JOIN gift_codes c ON c.product_id = p.id AND c.status = 'available'
             WHERE p.type = 'giftcard' AND p.delivery = 'digital' AND p.is_active = 1 GROUP BY p.id HAVING available < 5 ORDER BY available`),
  ]);
  const [products] = await query("SELECT COUNT(*) n, SUM(is_active) active FROM products");
  res.json({
    products: products.n, activeProducts: Number(products.active || 0), customers: counts.customers,
    orders: counts.total, pending: Number(counts.pending || 0), completed: Number(counts.completed || 0), cancelled: Number(counts.cancelled || 0),
    sales: Number(sales.total), sales30: Number(sales.last30), waitingDelivery: waiting.n, unreadMessages: unread.n,
    lowCodes, daily: daily.map((d) => ({ date: d.d, total: Number(d.total), orders: d.n })),
    recent: recent.map((o) => ({ id: o.order_no, name: o.customer_name, total: o.total, status: o.status, paymentStatus: o.payment_status, paymentMethod: o.payment_method, createdAt: o.created_at })),
  });
}));

/* ==========================================================================
   PRODUCTS
   ========================================================================== */
const PRODUCT_SELECT = `SELECT p.*, c.slug AS category_slug,
  (SELECT COUNT(*) FROM gift_codes g WHERE g.product_id = p.id AND g.status = 'available') AS codes_available
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;
const adminProduct = (r) => ({ ...mapProduct(r), codesAvailable: r.codes_available, supplier: r.supplier || "", createdAt: r.created_at });

router.get("/products", ADMIN, ah(async (req, res) => {
  res.json((await query(`${PRODUCT_SELECT} ORDER BY p.type, p.id DESC`)).map(adminProduct));
}));

router.get("/products/:id", ADMIN, ah(async (req, res) => {
  const r = await one(`${PRODUCT_SELECT} WHERE p.id = ?`, [req.params.id]);
  if (!r) throw new HttpError(404, "Product not found.");
  res.json(adminProduct(r));
}));

async function productFields(b, id = null) {
  const type = b.type === "greeting" ? "greeting" : "giftcard";
  const name = clean(b.name, 190);
  if (!name) throw new HttpError(400, "Name is required.");
  let slug = slugify(b.slug || name);
  const clash = await one("SELECT id FROM products WHERE slug = ? AND id <> ?", [slug, id || 0]);
  if (clash) slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
  let categoryId = null;
  if (b.category) {
    const c = await one("SELECT id, type FROM categories WHERE slug = ? OR id = ?", [String(b.category), Number(b.category) || 0]);
    if (!c) throw new HttpError(400, "Unknown category.");
    if (c.type !== type) throw new HttpError(400, "That category belongs to the other product type.");
    categoryId = c.id;
  }
  const int = (v, d = 0) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : d; };
  const f = {
    type, name, slug, category_id: categoryId, sku: clean(b.sku, 40) || null, description: clean(b.description, 5000) || null,
    stock: int(b.stock, 0), color: clean(b.color, 20) || null, ink: clean(b.ink, 20) || null, art_text: clean(b.artText, 80) || null,
    image: clean(b.image, 500) || null, tags: (Array.isArray(b.tags) ? b.tags : String(b.tags || "").split(",")).map((t) => clean(t, 30).toLowerCase()).filter(Boolean).join(",") || null,
    is_active: b.active === false || b.active === 0 || b.active === "0" ? 0 : 1,
    validity_text: clean(b.validity, 190) || null, usage_instructions: clean(b.usage, 3000) || null, supplier: clean(b.supplier, 190) || null,
  };
  if (type === "giftcard") {
    const denoms = numList(Array.isArray(b.denominations) ? b.denominations.join(",") : b.denominations);
    f.denominations = denoms.join(",") || null;
    f.min_amount = int(b.minAmount, denoms[0] || 0) || null;
    f.max_amount = int(b.maxAmount, denoms[denoms.length - 1] || 0) || null;
    if (!denoms.length && !(f.min_amount && f.max_amount)) throw new HttpError(400, "Add at least one value, or a minimum and maximum amount.");
    if (f.min_amount && f.max_amount && f.min_amount > f.max_amount) throw new HttpError(400, "Minimum amount is higher than maximum.");
    f.discount_percent = Math.min(90, Math.max(0, Number(b.discountPercent) || 0));
    f.delivery = b.delivery === "physical" ? "physical" : "digital";
    f.price = denoms[0] || f.min_amount || 0;
    f.mrp = null;
    f.personalisable = 0;
  } else {
    f.price = int(b.price, 0);
    if (!f.price) throw new HttpError(400, "Price is required.");
    f.mrp = int(b.mrp, 0) || null;
    if (f.mrp && f.mrp < f.price) throw new HttpError(400, "MRP can't be lower than the price.");
    f.delivery = ["digital", "physical", "both"].includes(b.delivery) ? b.delivery : "both";
    f.personalisable = b.personalisable ? 1 : 0;
    f.denominations = null; f.min_amount = null; f.max_amount = null; f.discount_percent = 0;
  }
  return f;
}

router.post("/products", ADMIN, ah(async (req, res) => {
  const f = await productFields(req.body || {});
  const r = await query("INSERT INTO products SET ?", [f]);
  res.status(201).json(adminProduct(await one(`${PRODUCT_SELECT} WHERE p.id = ?`, [r.insertId])));
}));

router.put("/products/:id", ADMIN, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await one("SELECT id FROM products WHERE id = ?", [id]))) throw new HttpError(404, "Product not found.");
  const f = await productFields(req.body || {}, id);
  await query("UPDATE products SET ? WHERE id = ?", [f, id]);
  res.json(adminProduct(await one(`${PRODUCT_SELECT} WHERE p.id = ?`, [id])));
}));

router.patch("/products/:id", ADMIN, ah(async (req, res) => {
  const b = req.body || {};
  const f = {};
  if (b.active !== undefined) f.is_active = b.active ? 1 : 0;
  if (b.stock !== undefined) f.stock = Math.max(0, parseInt(b.stock, 10) || 0);
  if (!Object.keys(f).length) throw new HttpError(400, "Nothing to change.");
  await query("UPDATE products SET ? WHERE id = ?", [f, req.params.id]);
  res.json({ ok: true });
}));

router.delete("/products/:id", ADMIN, ah(async (req, res) => {
  const used = await one("SELECT id FROM order_items WHERE product_id = ? LIMIT 1", [req.params.id]);
  if (used) {
    await query("UPDATE products SET is_active = 0 WHERE id = ?", [req.params.id]);
    return res.json({ ok: true, deactivated: true });
  }
  await query("DELETE FROM products WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
}));

/* ---------- image upload ---------- */
const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${{ "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" }[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(["image/jpeg", "image/png", "image/webp"].includes(file.mimetype) ? null : new HttpError(400, "Use a JPG, PNG or WebP image."), true),
});
router.post("/upload", ADMIN, upload.single("image"), (req, res) => {
  if (!req.file) throw new HttpError(400, "No image received.");
  res.json({ url: `/uploads/${req.file.filename}` });
});

/* ==========================================================================
   CATEGORIES
   ========================================================================== */
router.get("/categories", ADMIN, ah(async (req, res) => {
  const rows = await query("SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) products FROM categories c ORDER BY c.type, c.sort_order, c.name");
  res.json(rows.map((r) => ({ ...mapCategory(r), products: r.products })));
}));

async function categoryFields(b, id = 0) {
  const name = clean(b.name, 120);
  if (!name) throw new HttpError(400, "Name is required.");
  const slug = slugify(b.slug || name).slice(0, 80);
  if (await one("SELECT id FROM categories WHERE slug = ? AND id <> ?", [slug, id])) throw new HttpError(400, "Another category already uses that link name.");
  return { type: b.type === "greeting" ? "greeting" : "giftcard", name, slug, icon: clean(b.icon, 60) || null, sort_order: parseInt(b.sortOrder, 10) || 0 };
}
router.post("/categories", ADMIN, ah(async (req, res) => {
  const r = await query("INSERT INTO categories SET ?", [await categoryFields(req.body || {})]);
  res.status(201).json({ id: r.insertId });
}));
router.put("/categories/:id", ADMIN, ah(async (req, res) => {
  const id = Number(req.params.id);
  const f = await categoryFields(req.body || {}, id);
  const used = await one("SELECT id FROM products WHERE category_id = ? AND type <> ? LIMIT 1", [id, f.type]);
  if (used) throw new HttpError(400, "This category has products of the other type — move them first.");
  await query("UPDATE categories SET ? WHERE id = ?", [f, id]);
  res.json({ ok: true });
}));
router.delete("/categories/:id", ADMIN, ah(async (req, res) => {
  await query("DELETE FROM categories WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
}));

/* ==========================================================================
   GIFT CARD CODES
   ========================================================================== */
router.get("/codes", ADMIN, ah(async (req, res) => {
  const where = [], params = [];
  if (req.query.product) { where.push("g.product_id = ?"); params.push(Number(req.query.product)); }
  if (["available", "assigned", "void"].includes(req.query.status)) { where.push("g.status = ?"); params.push(req.query.status); }
  const rows = await query(
    `SELECT g.*, p.name product_name, o.order_no FROM gift_codes g JOIN products p ON p.id = g.product_id
       LEFT JOIN order_items i ON i.id = g.order_item_id LEFT JOIN orders o ON o.id = i.order_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY g.id DESC LIMIT 500`, params);
  const summary = await query(
    `SELECT p.id, p.name, g.amount, SUM(g.status = 'available') available, SUM(g.status = 'assigned') assigned
       FROM gift_codes g JOIN products p ON p.id = g.product_id GROUP BY p.id, g.amount ORDER BY p.name, g.amount`);
  res.json({
    codes: rows.map((g) => ({ id: g.id, productId: g.product_id, product: g.product_name, amount: g.amount, code: g.code, pin: g.pin, expiresOn: g.expires_on, status: g.status, orderNo: g.order_no, assignedAt: g.assigned_at })),
    summary: summary.map((s) => ({ productId: s.id, product: s.name, amount: s.amount, available: Number(s.available), assigned: Number(s.assigned) })),
  });
}));

/* Bulk add: one code per line, "CODE" or "CODE,PIN" */
router.post("/codes", ADMIN, ah(async (req, res) => {
  const b = req.body || {};
  const p = await one("SELECT id, type, delivery FROM products WHERE id = ?", [Number(b.productId)]);
  if (!p || p.type !== "giftcard") throw new HttpError(400, "Choose a gift card product.");
  const amount = b.amount ? parseInt(b.amount, 10) : null;
  const expires = /^\d{4}-\d{2}-\d{2}$/.test(String(b.expiresOn || "")) ? b.expiresOn : null;
  const lines = String(b.codes || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 2000);
  if (!lines.length) throw new HttpError(400, "Paste at least one code.");
  const rows = lines.map((l) => { const [code, pin] = l.split(/[,\t;]/).map((x) => clean(x, 120)); return [p.id, amount, code, pin || null, expires]; }).filter((r) => r[2]);
  const r = await query("INSERT IGNORE INTO gift_codes (product_id, amount, code, pin, expires_on) VALUES ?", [rows]);
  res.status(201).json({ added: r.affectedRows, skipped: rows.length - r.affectedRows });
}));

router.patch("/codes/:id", ADMIN, ah(async (req, res) => {
  const status = req.body?.status;
  if (!["available", "void"].includes(status)) throw new HttpError(400, "Unknown status.");
  const r = await query("UPDATE gift_codes SET status = ? WHERE id = ? AND status <> 'assigned'", [status, req.params.id]);
  if (!r.affectedRows) throw new HttpError(400, "Codes already sent to a customer can't be changed.");
  res.json({ ok: true });
}));
router.delete("/codes/:id", ADMIN, ah(async (req, res) => {
  const r = await query("DELETE FROM gift_codes WHERE id = ? AND status <> 'assigned'", [req.params.id]);
  if (!r.affectedRows) throw new HttpError(400, "Codes already sent to a customer can't be deleted.");
  res.json({ ok: true });
}));

/* ==========================================================================
   ORDERS
   ========================================================================== */
const STATUSES = ["Pending", "Paid", "Processing", "Shipped", "Delivered", "Cancelled"];

router.get("/orders", STAFF, ah(async (req, res) => {
  const where = [], params = [];
  if (STATUSES.includes(req.query.status)) { where.push("status = ?"); params.push(req.query.status); }
  if (["unpaid", "paid", "failed", "refunded"].includes(req.query.payment)) { where.push("payment_status = ?"); params.push(req.query.payment); }
  const q = clean(req.query.q, 100);
  if (q) { where.push("(order_no LIKE ? OR customer_name LIKE ? OR email LIKE ? OR phone LIKE ?)"); params.push(...Array(4).fill(`%${q}%`)); }
  const page = Math.max(1, parseInt(req.query.page, 10) || 1), per = 25;
  const W = where.length ? "WHERE " + where.join(" AND ") : "";
  const [[{ n }], rows] = await Promise.all([
    query(`SELECT COUNT(*) n FROM orders ${W}`, params),
    query(`SELECT o.*, (SELECT COUNT(*) FROM order_items i WHERE i.order_id = o.id) items FROM orders o ${W} ORDER BY o.id DESC LIMIT ? OFFSET ?`, [...params, per, (page - 1) * per]),
  ]);
  res.json({
    total: n, page, pages: Math.max(1, Math.ceil(n / per)),
    orders: rows.map((o) => ({ id: o.order_no, name: o.customer_name, email: o.email, phone: o.phone, items: o.items, total: o.total, status: o.status, paymentMethod: o.payment_method, paymentStatus: o.payment_status, refundStatus: o.refund_status, needsShipping: !!o.needs_shipping, createdAt: o.created_at })),
  });
}));

const findOrder = async (no) => {
  const o = await one("SELECT * FROM orders WHERE order_no = ?", [clean(no, 20).toUpperCase()]);
  if (!o) throw new HttpError(404, "Order not found.");
  return o;
};

router.get("/orders/:no", STAFF, ah(async (req, res) => {
  const o = await findOrder(req.params.no);
  res.json(await loadOrder(o.id, { admin: true }));
}));

router.get("/orders/:no/invoice", STAFF, ah(async (req, res) => {
  const o = await findOrder(req.params.no);
  res.type("html").send(renderInvoice(await loadOrder(o.id), await getSettings()));
}));

/* Update status / shipping / refund / note. Cancelling puts stock back; status changes email the customer. */
router.patch("/orders/:no", STAFF, ah(async (req, res) => {
  const b = req.body || {};
  const o = await findOrder(req.params.no);
  const f = {};
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) throw new HttpError(400, "Unknown status.");
    if (b.status !== o.status) {
      if (["Paid", "Processing", "Shipped", "Delivered"].includes(b.status) && o.payment_method !== "cod" && o.payment_status !== "paid") {
        throw new HttpError(400, "This online order isn't paid yet.");
      }
      f.status = b.status;
    }
  }
  if (b.courierName !== undefined) f.courier_name = clean(b.courierName, 120) || null;
  if (b.trackingNo !== undefined) f.tracking_no = clean(b.trackingNo, 120) || null;
  if (b.adminNote !== undefined) f.admin_note = clean(b.adminNote, 500) || null;
  if (b.refundStatus !== undefined) {
    if (!["none", "requested", "processing", "refunded"].includes(b.refundStatus)) throw new HttpError(400, "Unknown refund status.");
    f.refund_status = b.refundStatus;
    if (b.refundStatus === "refunded" && o.payment_status === "paid") f.payment_status = "refunded";
  }
  if (!Object.keys(f).length) return res.json(await loadOrder(o.id, { admin: true }));

  await tx(async (conn) => {
    if (f.status === "Cancelled") await restock(conn, o.id);
    else if (o.status === "Cancelled" && f.status) {
      const [items] = await conn.query("SELECT product_id, qty FROM order_items WHERE order_id = ?", [o.id]);
      for (const i of items) if (i.product_id) await conn.query("UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?", [i.qty, i.product_id]);
    }
    if (f.status === "Delivered" && o.payment_method === "cod") f.payment_status = "paid";
    if (f.status === "Shipped") await conn.query("UPDATE order_items SET delivery_status = 'shipped' WHERE order_id = ? AND delivery = 'physical'", [o.id]);
    if (f.status === "Delivered") await conn.query("UPDATE order_items SET delivery_status = 'delivered' WHERE order_id = ? AND delivery = 'physical'", [o.id]);
    await conn.query("UPDATE orders SET ? WHERE id = ?", [f, o.id]);
  });
  const updated = await loadOrder(o.id, { admin: true });
  if (f.status && f.status !== "Pending") Mail.statusUpdate(updated);
  res.json(updated);
}));

/* COD/offline: mark an order paid by hand (bank transfer, cash collected) */
router.post("/orders/:no/mark-paid", ADMIN, ah(async (req, res) => {
  const o = await findOrder(req.params.no);
  await markPaid(o.id);
  res.json(await loadOrder(o.id, { admin: true }));
}));

/* Send digital items now (e.g. after uploading missing codes), or resend one line */
router.post("/orders/:no/deliver", STAFF, ah(async (req, res) => {
  const o = await findOrder(req.params.no);
  if (o.payment_status !== "paid") throw new HttpError(400, "The order isn't paid yet.");
  if (req.body?.itemId) {
    const item = await one("SELECT * FROM order_items WHERE id = ? AND order_id = ?", [Number(req.body.itemId), o.id]);
    if (!item) throw new HttpError(404, "Item not found.");
    if (item.delivery !== "digital") throw new HttpError(400, "That item is shipped, not emailed.");
    const sent = await deliverItem(item, o, { resend: true });
    if (!sent) throw new HttpError(409, "No gift codes available for this card and value. Add codes first.");
    await closeIfDone(o.id);
  } else {
    await query("UPDATE order_items SET send_on = NULL WHERE order_id = ? AND delivery = 'digital' AND delivery_status = 'pending' AND send_on > CURDATE()", [o.id]);
    await deliverDue(o.id);
  }
  res.json(await loadOrder(o.id, { admin: true }));
}));

/* ==========================================================================
   CUSTOMERS (guest order customers + registered accounts)
   ========================================================================== */
router.get("/customer-accounts", STAFF, ah(async (req, res) => {
  const rows = await query("SELECT id,name,email,phone,active,created_at FROM customers ORDER BY id DESC LIMIT 500");
  res.json(rows.map(c => ({ id:c.id,name:c.name,email:c.email,phone:c.phone||"",active:!!c.active,createdAt:c.created_at })));
}));
router.patch("/customer-accounts/:id", ADMIN, ah(async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isInteger(id)||id<1) throw new HttpError(400,"Invalid customer account ID.");
  await query("UPDATE customers SET active=? WHERE id=?",[req.body?.active?1:0,id]);
  res.json({ok:true});
}));
router.get("/customers", STAFF, ah(async (req, res) => {
  const q = clean(req.query.q, 100);
  const rows = await query(
    `SELECT email, MAX(customer_name) name, MAX(phone) phone, MAX(city) city, COUNT(*) orders,
            SUM(IF(payment_status = 'paid', total, 0)) spent, MAX(created_at) last_order
       FROM orders ${q ? "WHERE email LIKE ? OR customer_name LIKE ? OR phone LIKE ?" : ""}
      GROUP BY email ORDER BY last_order DESC LIMIT 500`, q ? Array(3).fill(`%${q}%`) : []);
  res.json(rows.map((r) => ({ email: r.email, name: r.name, phone: r.phone, city: r.city, orders: r.orders, spent: Number(r.spent), lastOrder: r.last_order })));
}));

/* ==========================================================================
   COUPONS
   ========================================================================== */
router.get("/coupons", ADMIN, ah(async (req, res) => {
  const rows = await query("SELECT c.*, (SELECT COUNT(*) FROM orders o WHERE o.coupon_code = c.code) used FROM coupons c ORDER BY c.id DESC");
  res.json(rows.map((c) => ({ id: c.id, code: c.code, type: c.type, value: c.value, minOrder: c.min_order, active: !!c.active, used: c.used })));
}));
router.post("/coupons", ADMIN, ah(async (req, res) => {
  const b = req.body || {};
  const code = clean(b.code, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const value = parseInt(b.value, 10);
  const type = b.type === "flat" ? "flat" : "percent";
  if (!code || !(value > 0) || (type === "percent" && value > 90)) throw new HttpError(400, "Enter a code and a value (percent up to 90).");
  if (await one("SELECT id FROM coupons WHERE code = ?", [code])) throw new HttpError(400, "That code already exists.");
  await query("INSERT INTO coupons (code, type, value, min_order, active) VALUES (?,?,?,?,1)", [code, type, value, Math.max(0, parseInt(b.minOrder, 10) || 0)]);
  res.status(201).json({ ok: true });
}));
router.patch("/coupons/:id", ADMIN, ah(async (req, res) => {
  await query("UPDATE coupons SET active = ? WHERE id = ?", [req.body?.active ? 1 : 0, req.params.id]);
  res.json({ ok: true });
}));
router.delete("/coupons/:id", ADMIN, ah(async (req, res) => {
  await query("DELETE FROM coupons WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
}));

/* ==========================================================================
   ENQUIRIES
   ========================================================================== */
router.get("/messages", STAFF, ah(async (req, res) => {
  const rows = await query("SELECT * FROM messages ORDER BY id DESC LIMIT 500");
  res.json(rows.map((m) => ({ id: m.id, name: m.name, email: m.email, phone: m.phone, subject: m.subject, message: m.message, read: !!m.is_read, createdAt: m.created_at })));
}));
router.patch("/messages/:id", STAFF, ah(async (req, res) => {
  await query("UPDATE messages SET is_read = ? WHERE id = ?", [req.body?.read === false ? 0 : 1, req.params.id]);
  res.json({ ok: true });
}));
router.delete("/messages/:id", ADMIN, ah(async (req, res) => {
  await query("DELETE FROM messages WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
}));

/* ==========================================================================
   CONTENT: pages + homepage banners
   ========================================================================== */
router.get("/pages", ADMIN, ah(async (req, res) => {
  res.json(await query("SELECT slug, title, meta_description metaDescription, body, updated_at updatedAt FROM pages ORDER BY FIELD(slug,'about-us','utility-services','bill-payment','prepaid-recharge'), title"));
}));
router.put("/pages/:slug", ADMIN, ah(async (req, res) => {
  const b = req.body || {};
  const title = clean(b.title, 190);
  if (!title) throw new HttpError(400, "Title is required.");
  const r = await query("UPDATE pages SET title = ?, meta_description = ?, body = ? WHERE slug = ?", [title, clean(b.metaDescription, 300) || null, String(b.body || "").slice(0, 200000), req.params.slug]);
  if (!r.affectedRows) throw new HttpError(404, "Page not found.");
  res.json({ ok: true });
}));

router.get("/banners", ADMIN, ah(async (req, res) => {
  const rows = await query("SELECT * FROM banners ORDER BY sort_order, id");
  res.json(rows.map((b) => ({ id: b.id, label: b.label, title: b.title, linkText: b.link_text, linkUrl: b.link_url, style: b.style, sortOrder: b.sort_order, active: !!b.active })));
}));
const bannerFields = (b) => {
  const title = clean(b.title, 190);
  if (!title) throw new HttpError(400, "Title is required.");
  return { label: clean(b.label, 60) || null, title, link_text: clean(b.linkText, 60) || null, link_url: clean(b.linkUrl, 300) || null,
    style: ["saffron", "dark", "light"].includes(b.style) ? b.style : "saffron", sort_order: parseInt(b.sortOrder, 10) || 0, active: b.active === false ? 0 : 1 };
};
router.post("/banners", ADMIN, ah(async (req, res) => { await query("INSERT INTO banners SET ?", [bannerFields(req.body || {})]); res.status(201).json({ ok: true }); }));
router.put("/banners/:id", ADMIN, ah(async (req, res) => { await query("UPDATE banners SET ? WHERE id = ?", [bannerFields(req.body || {}), req.params.id]); res.json({ ok: true }); }));
router.delete("/banners/:id", ADMIN, ah(async (req, res) => { await query("DELETE FROM banners WHERE id = ?", [req.params.id]); res.json({ ok: true }); }));

/* ==========================================================================
   SETTINGS
   ========================================================================== */
const SETTING_FIELDS = {
  storeName: ["store_name", 120], announcement: ["announcement", 255], heroTitle: ["hero_title", 190], heroSubtitle: ["hero_subtitle", 400],
  phone: ["phone", 40], email: ["email", 190], address: ["address", 400], supportHours: ["support_hours", 120], mapEmbedUrl: ["map_embed_url", 1000],
  facebookUrl: ["facebook_url", 300], instagramUrl: ["instagram_url", 300], xUrl: ["x_url", 300], youtubeUrl: ["youtube_url", 300], ga4Id: ["ga4_id", 40],
  razorpayKeyId: ["razorpay_key_id", 64], legalName: ["legal_name", 190], gstin: ["gstin", 15],
};
router.get("/settings", ADMIN, ah(async (req, res) => {
  const s = await getSettings();
  const out = {};
  for (const [k, [col]] of Object.entries(SETTING_FIELDS)) out[k] = s[col] || "";
  Object.assign(out, {
    freeShippingAbove: s.free_shipping_above, shippingFee: s.shipping_fee, taxPercent: Number(s.tax_percent),
    codEnabled: !!s.cod_enabled, razorpayEnabled: !!s.razorpay_enabled, sabpaisaEnabled: !!s.sabpaisa_enabled,
    razorpaySecretSet: !!(s.razorpay_key_secret || process.env.RAZORPAY_KEY_SECRET), razorpayEnvKeys: !!process.env.RAZORPAY_KEY_ID,
    sabpaisaConfigured: require("../sabpaisa").sabpaisaReady(), sabpaisaMode: require("../sabpaisa").mode(),
    smtpConfigured: !!process.env.SMTP_HOST,
  });
  res.json(out);
}));
router.put("/settings", ADMIN, ah(async (req, res) => {
  const b = req.body || {};
  const f = {};
  for (const [k, [col, max]] of Object.entries(SETTING_FIELDS)) if (b[k] !== undefined) f[col] = clean(b[k], max) || null;
  if (f.store_name === null) delete f.store_name;
  if (b.mapEmbedUrl && !/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(b.mapEmbedUrl)) throw new HttpError(400, "Map link must be a Google Maps embed link (https://www.google.com/maps/embed?...).");
  if (f.gstin) {
    f.gstin = f.gstin.toUpperCase().replace(/\s+/g, "");
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(f.gstin)) throw new HttpError(400, "GSTIN should be 15 characters, e.g. 27AALCB6040P1Z7.");
  }
  if (b.razorpayKeySecret) f.razorpay_key_secret = clean(b.razorpayKeySecret, 128);
  const int = (v) => Math.max(0, parseInt(v, 10) || 0);
  if (b.freeShippingAbove !== undefined) f.free_shipping_above = int(b.freeShippingAbove);
  if (b.shippingFee !== undefined) f.shipping_fee = int(b.shippingFee);
  if (b.taxPercent !== undefined) f.tax_percent = Math.min(50, Math.max(0, Number(b.taxPercent) || 0));
  for (const [k, col] of [["codEnabled", "cod_enabled"], ["razorpayEnabled", "razorpay_enabled"], ["sabpaisaEnabled", "sabpaisa_enabled"]]) if (b[k] !== undefined) f[col] = b[k] ? 1 : 0;
  if (Object.keys(f).length) await query("UPDATE settings SET ? WHERE id = 1", [f]);
  res.json({ ok: true });
}));

/* ==========================================================================
   ADMIN USERS (super admin only)
   ========================================================================== */
router.get("/admins", SUPER, ah(async (req, res) => {
  res.json((await query("SELECT id, name, email, role, created_at createdAt FROM admins ORDER BY id")));
}));
router.post("/admins", SUPER, ah(async (req, res) => {
  const b = req.body || {};
  const email = clean(b.email, 190).toLowerCase();
  if (!clean(b.name, 120) || !isEmail(email)) throw new HttpError(400, "Enter a name and a valid email.");
  if (String(b.password || "").length < 8) throw new HttpError(400, "Password must be at least 8 characters.");
  if (await one("SELECT id FROM admins WHERE email = ?", [email])) throw new HttpError(400, "An admin with that email already exists.");
  const role = ["superadmin", "admin", "staff"].includes(b.role) ? b.role : "staff";
  await query("INSERT INTO admins (name, email, password_hash, role) VALUES (?,?,?,?)", [clean(b.name, 120), email, await bcrypt.hash(String(b.password), 10), role]);
  res.status(201).json({ ok: true });
}));
router.delete("/admins/:id", SUPER, ah(async (req, res) => {
  if (Number(req.params.id) === req.admin.id) throw new HttpError(400, "You can't remove yourself.");
  await query("DELETE FROM admins WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
}));

module.exports = router;

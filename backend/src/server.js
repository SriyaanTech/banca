/* ==========================================================================
   Banca Services backend — API + website + admin panel on one server
   ========================================================================== */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const express = require("express");
const cors = require("cors");
const { pool, query, one } = require("./db");
const { verifyWebhook } = require("./payments");
const { markPaid, markFailed, startScheduler } = require("./fulfil");
const { HttpError } = require("./utils");
const site = require("./routes/site");

const PREVIEW_MODE = process.env.PREVIEW_MODE === "true";
if (PREVIEW_MODE && process.env.NODE_ENV === "production") {
  throw new Error("PREVIEW_MODE cannot be used in production. Configure DB and payment services before deployment.");
}
const preview = PREVIEW_MODE ? require("./preview") : null;
const app = express();
const PORT = Number(process.env.PORT || 5000);
app.set("trust proxy", 1);
app.disable("x-powered-by");

/* ---------- CORS: only needed if the website is hosted somewhere else ---------- */
const origins = (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
app.use("/api", cors((req, cb) => {
  const origin = req.get("Origin");
  const ok = !origin || origin === `${req.protocol}://${req.get("host")}` || origins.includes(origin);
  cb(ok ? null : new HttpError(403, "Origin not allowed."), { origin: true, allowedHeaders: ["Content-Type", "Authorization"] });
}));

/* ---------- security headers ---------- */
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  });
  if (req.secure) res.set("Strict-Transport-Security", "max-age=31536000");
  next();
});

/* ---------- Razorpay webhook (raw body, before express.json) ---------- */
if (!PREVIEW_MODE) app.post("/api/payments/razorpay/webhook", express.raw({ type: "application/json", limit: "1mb" }), async (req, res) => {
  try {
    if (!verifyWebhook(req.body, req.get("X-Razorpay-Signature"))) return res.status(400).json({ error: "Bad signature" });
    const ev = JSON.parse(req.body.toString("utf8"));
    const pay = ev?.payload?.payment?.entity;
    if (pay?.order_id) {
      const o = await one("SELECT id, total FROM orders WHERE razorpay_order_id = ?", [pay.order_id]);
      if (o && (ev.event === "payment.captured" || ev.event === "order.paid") && Number(pay.amount) === Math.round(o.total * 100)) {
        await markPaid(o.id, { razorpay_payment_id: pay.id });
      } else if (o && ev.event === "payment.failed") {
        await markFailed(o.id);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    console.error("[RAZORPAY] webhook error", err.message);
    res.status(500).json({ error: "Webhook failed" });
  }
});

/* ---------- SabPaisa (its webhook also needs the raw body) ---------- */
if (!PREVIEW_MODE) app.use("/api/payments/sabpaisa", require("./routes/sabpaisa"));

app.use(express.json({ limit: "1mb" }));

/* ---------- API ---------- */
if (!PREVIEW_MODE) app.get("/api/health", async (req, res) => {
  try { await pool.query("SELECT 1"); res.json({ ok: true, db: "connected" }); }
  catch (e) { res.status(500).json({ ok: false, db: "error", error: e.code || e.message }); }
});
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads"), { maxAge: "7d", fallthrough: false }));
if (PREVIEW_MODE) {
  app.use("/api", preview.router);
} else {
  app.use("/api/account", require("./routes/account"));
  app.use("/api/admin", require("./routes/admin"));
  app.use("/api", require("./routes/public"));
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
}

/* ---------- website + admin panel ---------- */
app.use(site.router);
app.use((req, res) => site.notFound(res));

/* ---------- errors ---------- */
app.use((err, req, res, next) => {
  const status = err.status || (err.code === "LIMIT_FILE_SIZE" ? 413 : 500);
  if (status >= 500) console.error(err);
  const msg = status === 413 ? "Image is too large (max 5 MB)."
    : status >= 500 && process.env.NODE_ENV === "production" ? "Something went wrong." : err.message || "Something went wrong.";
  if (req.path.startsWith("/api")) return res.status(status).json({ error: msg });
  res.status(status).type("text/plain").send(msg);
});

app.listen(PORT, async () => {
  console.log(`\n  Banca Services running on http://localhost:${PORT}`);
  console.log(`  Admin panel:            http://localhost:${PORT}/admin`);
  if (PREVIEW_MODE) {
    console.log("  Read-only preview — no MySQL, admin login, SMTP or live payments.\n");
    return;
  }
  try {
    await query("SELECT 1 FROM settings LIMIT 1");
    console.log("  MySQL connected ✓\n");
    startScheduler();
  } catch (e) {
    console.error(`  ⚠ Database problem (${e.code || e.message}). Check DB_* in backend/.env and that schema.sql + seed.sql were imported.\n`);
  }
});

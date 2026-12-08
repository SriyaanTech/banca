/* ==========================================================================
   SabPaisa PG 3.0 — config, checksums/signatures and API calls
   (same approach as the Electrock integration, including the IPv4 fix)
   ========================================================================== */
const crypto = require("crypto");
const http = require("http");
const https = require("https");

const env = (k) => String(process.env[k] || "").trim();

function cfg() {
  return {
    baseUrl: (env("SABPAISA_BASE_URL") || "https://staging-sb-merchant-api.sabpaisa.in").replace(/\/+$/, ""),
    merchantId: env("SABPAISA_MERCHANT_ID") || env("SABPAISA_CLIENT_CODE"),
    apiKey: env("SABPAISA_API_KEY"),
    secretKey: env("SABPAISA_SECRET_KEY"),
    webhookSecret: env("SABPAISA_WEBHOOK_SECRET"),
  };
}

/** Keys present in .env (the on/off switch lives in Admin → Settings) */
function sabpaisaReady() {
  const c = cfg();
  return !!(c.merchantId && c.apiKey && c.secretKey);
}

const mode = () => (/staging|sandbox|uat/i.test(cfg().baseUrl) ? "sandbox" : "live");

const hmacHex = (key, msg) => crypto.createHmac("sha256", key).update(msg, "utf8").digest("hex");
const safeEq = (a, b) => {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};

/** Verify signed return parameters */
function verifyReturn(params) {
  const sig = String(params.signature || "").toLowerCase();
  const data = Object.keys(params).filter((k) => k !== "signature").sort().map((k) => `${k}=${params[k]}`).join("|");
  return safeEq(hmacHex(cfg().secretKey, data), sig);
}

/** Verify webhook signature header "timestamp.signature" */
function verifyWebhook(rawBody, header) {
  const c = cfg();
  if (!c.webhookSecret) return false;
  const h = String(header || ""), dot = h.indexOf(".");
  if (dot < 1) return false;
  const ts = h.slice(0, dot), sig = h.slice(dot + 1);
  if (!/^\d+$/.test(ts) || Math.abs(Date.now() - Number(ts)) > 300000) return false;
  const expect = crypto.createHmac("sha256", c.webhookSecret).update(`${ts}.`).update(rawBody).digest("base64");
  return safeEq(expect, sig);
}

/** POST JSON to SabPaisa (IPv4 only — avoids EHOSTUNREACH on IPv6) */
function call(path, body) {
  const c = cfg();
  const url = new URL(c.baseUrl + path);
  const lib = url.protocol === "http:" ? http : https;
  const data = JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const req = lib.request(url, {
      method: "POST", family: 4, timeout: 20000,
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-Api-Key": c.apiKey, "Content-Length": Buffer.byteLength(data) },
    }, (res) => {
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", (ch) => (raw += ch));
      res.on("error", reject);
      res.on("end", () => {
        let j = null;
        try { j = JSON.parse(raw); } catch { /* not JSON */ }
        if (res.statusCode >= 200 && res.statusCode < 300 && j && j.success !== false) return resolve(j);
        const err = new Error(j?.error?.message || j?.message || `SabPaisa HTTP ${res.statusCode}`);
        err.code = j?.error?.code || `HTTP_${res.statusCode}`;
        err.traceId = j?.traceId;
        reject(err);
      });
    });
    req.on("timeout", () => { const e = new Error("SabPaisa did not respond in time"); e.code = "SABPAISA_TIMEOUT"; req.destroy(e); });
    req.on("error", (e) => { console.error("[SABPAISA] request failed:", e.code || "", e.message); reject(e); });
    req.end(data);
  });
}

const cleanName = (s) => { const n = String(s || "").replace(/[^A-Za-z ]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100); return n.length >= 2 ? n : "Customer"; };
const cleanPhone = (s) => { const m = String(s || "").replace(/\D/g, "").slice(-10); return /^[6-9]\d{9}$/.test(m) ? m : ""; };

/** Create a payment session; returns { redirectUrl, paymentId } */
async function createPayment({ order, merchantTxnId, returnUrl, currency = "INR" }) {
  const c = cfg();
  const amount = Math.round(Number(order.total) * 100);
  const timestamp = Math.floor(Date.now() / 1000);
  const customerPhone = cleanPhone(order.phone);
  if (!customerPhone) {
    const e = new Error("Please enter a valid 10-digit Indian mobile number to pay with SabPaisa.");
    e.userFacing = true;
    throw e;
  }
  const r = await call("/api/v2/payments", {
    merchantId: c.merchantId, merchantTxnId, amount, currency, timestamp,
    checksum: hmacHex(c.secretKey, `${c.merchantId}|${merchantTxnId}|${amount}|${currency}|${timestamp}`),
    returnUrl, customerName: cleanName(order.customer_name), customerEmail: String(order.email || "").slice(0, 255),
    customerPhone, description: `Order ${order.order_no}`.slice(0, 500), udf1: String(order.order_no || "").slice(0, 255),
  });
  if (!r.checkoutUrl) throw new Error("SabPaisa did not return a checkout link");
  const sep = r.checkoutUrl.includes("?") ? "&" : "?";
  return { redirectUrl: r.clientSecret ? `${r.checkoutUrl}${sep}clientSecret=${encodeURIComponent(r.clientSecret)}` : r.checkoutUrl, paymentId: r.paymentId || null };
}

/** Transaction enquiry — the source of truth for payment status */
async function enquiry(merchantTxnId) {
  const r = await call("/api/v2/payments/enquiry", { clientCode: cfg().merchantId, merchantTxnId });
  return {
    status: String(r.status || "").toUpperCase(),
    amountPaise: r.amountPaise != null ? Number(r.amountPaise) : null,
    paidRupees: r.paidAmount != null ? Number(r.paidAmount) : null,
    ref: r.txnId || r.bankRrn || null,
    merchantTxnId: r.merchantTxnId || merchantTxnId,
  };
}

function outcome(status) {
  status = String(status || "").toUpperCase();
  if (status === "SUCCESS") return "paid";
  if (["FAILED", "EXPIRED", "TIMEOUT", "CANCELLED", "CANCELED"].includes(status)) return "failed";
  return "pending";
}

module.exports = { cfg, mode, sabpaisaReady, verifyReturn, verifyWebhook, createPayment, enquiry, outcome, cleanPhone };

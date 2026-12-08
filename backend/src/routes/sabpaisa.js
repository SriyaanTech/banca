/* ==========================================================================
   SabPaisa routes — mounted at /api/payments/sabpaisa
   (before express.json so the webhook can read the raw body)

   POST /init     start a payment for an order → { redirectUrl }
   GET  /return   customer comes back from SabPaisa → redirect to checkout
   POST /webhook  SabPaisa server → us
   POST /recheck  checkout asks again → { order }
   ========================================================================== */
const express = require("express");
const crypto = require("crypto");
const { query, one, getSettings } = require("../db");
const { HttpError, ah, clean, isEmail, PUBLIC_URL } = require("../utils");
const { loadOrder, markPaid, markFailed } = require("../fulfil");
const sp = require("../sabpaisa");

const router = express.Router();
const json = express.json({ limit: "100kb" });
const log = (...a) => console.log("[SABPAISA]", ...a);

async function findOrder(req) {
  const no = clean(req.body?.orderNo, 20).toUpperCase();
  const email = clean(req.body?.email, 190).toLowerCase();
  if (!no || !isEmail(email)) throw new HttpError(400, "Missing order details.");
  const o = await one("SELECT * FROM orders WHERE order_no = ? AND email = ?", [no, email]);
  if (!o) throw new HttpError(404, "Order not found.");
  if (o.payment_method !== "sabpaisa") throw new HttpError(400, "This order isn't a SabPaisa payment.");
  return o;
}

/** Apply a result to the order owning this merchantTxnId. Paid only on SUCCESS with the full amount. */
async function applyResult(r, via) {
  const txn = clean(r.merchantTxnId, 40);
  if (!txn) return { state: "unknown" };
  const o = await one("SELECT * FROM orders WHERE sabpaisa_txn_id = ? AND payment_method = 'sabpaisa'", [txn]);
  if (!o) { log("no order for", txn, "via", via); return { state: "unknown" }; }
  const state = sp.outcome(r.status);
  const ref = clean(r.ref, 64) || null;
  if (state === "paid") {
    const want = Math.round(Number(o.total) * 100);
    const got = r.amountPaise != null && Number.isFinite(r.amountPaise) ? Math.round(r.amountPaise)
      : r.paidRupees != null && Number.isFinite(r.paidRupees) ? Math.round(r.paidRupees * 100) : NaN;
    if (got !== want) { log("AMOUNT MISMATCH", o.order_no, want, got, via); return { state: "mismatch", order: o }; }
    await markPaid(o.id, ref ? { sabpaisa_ref: ref } : {});
    log("PAID", o.order_no, ref, via);
  } else if (state === "failed") {
    await markFailed(o.id, { sabpaisa_ref: ref });
    log("not completed", o.order_no, r.status, via);
  }
  return { state, order: o };
}

/** Enquiry API first; fall back to a result whose signature we verified */
async function settle(txn, signedResult, via) {
  try {
    const live = await sp.enquiry(txn);
    if (live.merchantTxnId && live.merchantTxnId !== txn) throw new Error("enquiry returned another transaction");
    return await applyResult({ ...live, merchantTxnId: txn }, `${via}+enquiry`);
  } catch (e) {
    log("enquiry failed:", e.code || "", e.message);
    if (signedResult) return applyResult(signedResult, `${via} (signed)`);
    return { state: "pending" };
  }
}

const enabled = async () => { const s = await getSettings(); return !!s.sabpaisa_enabled && sp.sabpaisaReady(); };

router.post("/init", json, ah(async (req, res) => {
  if (!(await enabled())) throw new HttpError(400, "SabPaisa isn't available right now.");
  const o = await findOrder(req);
  if (o.status === "Cancelled") throw new HttpError(400, "This order was cancelled. Please place a new order.");
  if (o.payment_status === "paid") return res.json({ paid: true, order: await loadOrder(o.id) });
  if (o.sabpaisa_txn_id) {
    const r = await settle(o.sabpaisa_txn_id, null, "init-precheck").catch(() => ({}));
    if (r.state === "paid") return res.json({ paid: true, order: await loadOrder(o.id) });
  }
  const txn = `${o.order_no}-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`.slice(0, 40);
  await query("UPDATE orders SET sabpaisa_txn_id = ?, payment_status = IF(payment_status = 'failed', 'unpaid', payment_status) WHERE id = ?", [txn, o.id]);
  try {
    const s = await sp.createPayment({ order: o, merchantTxnId: txn, returnUrl: `${PUBLIC_URL()}/api/payments/sabpaisa/return` });
    log("session", o.order_no, txn, s.paymentId, sp.mode());
    res.json({ paid: false, redirectUrl: s.redirectUrl });
  } catch (e) {
    log("create failed:", e.code || "", e.message, e.traceId || "");
    if (e.userFacing) throw new HttpError(400, e.message);
    throw new HttpError(502, "Couldn't start the SabPaisa payment. Please try again or choose another payment method.");
  }
}));

router.get("/return", async (req, res) => {
  let no = "", email = "", state = "pending";
  try {
    const q = Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));
    const txn = clean(q.merchant_txn_id, 40);
    if (!txn) throw new Error("no merchant_txn_id");
    const signed = q.signature && sp.verifyReturn(q);
    const signedResult = signed ? { merchantTxnId: txn, status: q.status, paidRupees: Number(q.paid_amount || q.amount), ref: q.transaction_id } : null;
    const r = await settle(txn, signedResult, "return");
    state = r.state;
    const o = r.order || (await one("SELECT order_no, email FROM orders WHERE sabpaisa_txn_id = ?", [txn]));
    no = o?.order_no || ""; email = o?.email || "";
  } catch (e) {
    log("return error:", e.message);
    state = "error";
  }
  const back = state === "paid" ? "success" : state === "failed" ? "failed" : "pending";
  res.redirect(303, `/checkout.html?sp=${back}${no ? `&order=${encodeURIComponent(no)}&email=${encodeURIComponent(email)}` : ""}`);
});

router.post("/webhook", express.raw({ type: "*/*", limit: "1mb" }), async (req, res) => {
  try {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
    const ev = JSON.parse(raw.toString("utf8") || "{}");
    const txn = clean(ev.merchant_txn_id, 40);
    const signed = sp.verifyWebhook(raw, req.get("X-SabPaisa-Signature"));
    if (txn) {
      const signedResult = signed ? { merchantTxnId: txn, status: ev.status, paidRupees: ev.paid_amount != null ? Number(ev.paid_amount) : null, ref: ev.txn_id } : null;
      await settle(txn, signedResult, "webhook");
    }
  } catch (e) {
    log("webhook error:", e.message);
  }
  res.status(200).json({ status: "received" });
});

router.post("/recheck", json, ah(async (req, res) => {
  const o = await findOrder(req);
  if (o.payment_status !== "paid" && o.sabpaisa_txn_id && sp.sabpaisaReady()) await settle(o.sabpaisa_txn_id, null, "recheck");
  res.json({ order: await loadOrder(o.id) });
}));

module.exports = router;

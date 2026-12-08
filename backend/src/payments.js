/* Razorpay helpers — keys from Admin → Settings, falling back to .env */
const crypto = require("crypto");
const Razorpay = require("razorpay");
const { HttpError } = require("./utils");

function keysFor(s) {
  return {
    keyId: s.razorpay_key_id || process.env.RAZORPAY_KEY_ID,
    keySecret: s.razorpay_key_secret || process.env.RAZORPAY_KEY_SECRET,
  };
}

function razorpayReady(s) {
  const { keyId, keySecret } = keysFor(s);
  return !!(s.razorpay_enabled && keyId && keySecret);
}

function client(s) {
  const { keyId, keySecret } = keysFor(s);
  if (!keyId || !keySecret) throw new HttpError(400, "Online payments aren't configured yet.");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

/** Create a Razorpay order (amount in rupees) */
async function createRazorpayOrder(s, amountRupees, receipt) {
  const order = await client(s).orders.create({ amount: Math.round(amountRupees * 100), currency: s.currency || "INR", receipt, payment_capture: 1 });
  return { keyId: keysFor(s).keyId, order };
}

const safeEq = (a, b) => {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};

/** Checkout signature: HMAC_SHA256(order_id|payment_id, key_secret) */
function verifySignature(s, orderId, paymentId, signature) {
  const { keySecret } = keysFor(s);
  if (!keySecret || !signature) return false;
  return safeEq(crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex"), signature);
}

/** Webhook body signature */
function verifyWebhook(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  return safeEq(crypto.createHmac("sha256", secret).update(rawBody).digest("hex"), signature);
}

module.exports = { keysFor, razorpayReady, client, createRazorpayOrder, verifySignature, verifyWebhook };

/* ==========================================================================
   Emails — SMTP via nodemailer.
   With no SMTP_HOST in .env (development) emails are printed in the terminal.
   ========================================================================== */
const nodemailer = require("nodemailer");
const { esc, money, PUBLIC_URL } = require("./utils");

let transport = null;
function getTransport() {
  if (transport || !process.env.SMTP_HOST) return transport;
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || "false") === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transport;
}

async function send(to, subject, html) {
  if (!to) return false;
  const t = getTransport();
  if (!t) {
    console.log(`\n[EMAIL — not sent, SMTP not configured]\n  To: ${to}\n  Subject: ${subject}\n`);
    return false;
  }
  try {
    await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html });
    return true;
  } catch (e) {
    console.error("[EMAIL] failed:", subject, "→", to, e.message);
    return false;
  }
}

/* ---------- layout ---------- */
const layout = (title, body) => `<!doctype html><html><body style="margin:0;background:#F7FAFE;font-family:Arial,Helvetica,sans-serif;color:#1F2937">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#F7FAFE;padding:24px 0"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#092B5C;padding:20px 28px;color:#fff;font-size:22px;font-weight:bold">Banca <span style="color:#FF5A13">Services</span></td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 16px;font-size:22px;color:#092B5C">${esc(title)}</h1>${body}</td></tr>
<tr><td style="padding:16px 28px;background:#F9FAFB;font-size:12px;color:#6B7280">You're receiving this because of an order or enquiry at <a href="${PUBLIC_URL()}" style="color:#092B5C">${PUBLIC_URL().replace(/^https?:\/\//, "")}</a>.</td></tr>
</table></td></tr></table></body></html>`;

const btn = (href, label) => `<p style="margin:24px 0"><a href="${href}" style="background:#FF5A13;color:#092B5C;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${esc(label)}</a></p>`;
const trackUrl = (o) => `${PUBLIC_URL()}/track-order.html?order=${encodeURIComponent(o.id)}&email=${encodeURIComponent(o.customer.email)}`;

function itemsTable(o) {
  const rows = o.items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${esc(i.name)}${i.amount ? ` — value ${money(i.amount)}` : ""}${i.recipientName ? `<br><small style="color:#6B7280">For ${esc(i.recipientName)}</small>` : ""}</td>
    <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${i.qty}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${money(i.price * i.qty)}</td></tr>`).join("");
  const line = (l, v) => `<tr><td colspan="2" style="padding:4px 0">${l}</td><td style="text-align:right;padding:4px 0">${v}</td></tr>`;
  return `<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${rows}
    ${line("Subtotal", money(o.subtotal))}${o.discount ? line(`Discount${o.coupon ? ` (${esc(o.coupon)})` : ""}`, "−" + money(o.discount)) : ""}
    ${o.shipping ? line("Shipping", money(o.shipping)) : ""}${o.tax ? line("Tax", money(o.tax)) : ""}
    <tr><td colspan="2" style="padding:8px 0;font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${money(o.total)}</td></tr></table>`;
}

/* ---------- templates ---------- */
const Mail = {
  passwordReset(email, url) {
    return send(email, "Reset your Banca Services password", layout("Reset your password",
      `<p>We received a request to reset your Banca Services account password. The link expires in 30 minutes.</p>${btn(url,"Reset password")}<p>If you did not request this, you can ignore this message.</p>`));
  },
  send,

  orderConfirmation(o) {
    const cod = o.paymentMethod === "cod";
    return send(o.customer.email, `Order ${o.id} confirmed`, layout(`Thank you, ${o.customer.name}!`,
      `<p>We've received your order <b>${esc(o.id)}</b>${cod ? " (cash on delivery)" : ""}.</p>${itemsTable(o)}${btn(trackUrl(o), "Track your order")}`));
  },

  paymentReceived(o) {
    return send(o.customer.email, `Payment received for order ${o.id}`, layout("Payment successful",
      `<p>We've received your payment of <b>${money(o.total)}</b> for order <b>${esc(o.id)}</b>. Digital delivery is initiated after confirmed payment and subject to available voucher stock, successful email delivery, and any scheduled send date.</p>${itemsTable(o)}${btn(trackUrl(o), "View your order")}`));
  },

  paymentFailed(o) {
    return send(o.customer.email, `Payment not completed for order ${o.id}`, layout("Your payment didn't go through",
      `<p>The payment for order <b>${esc(o.id)}</b> was not completed and you have not been charged by us. You can try again from your cart or contact us for help.</p>${btn(PUBLIC_URL() + "/cart.html", "Go to cart")}`));
  },

  statusUpdate(o) {
    const extra = o.status === "Shipped" && (o.courierName || o.trackingNo)
      ? `<p>Courier: <b>${esc(o.courierName || "—")}</b><br>Tracking number: <b>${esc(o.trackingNo || "—")}</b></p>` : "";
    return send(o.customer.email, `Order ${o.id}: ${o.status}`, layout(`Your order is ${o.status.toLowerCase()}`,
      `<p>Order <b>${esc(o.id)}</b> is now <b>${esc(o.status)}</b>.</p>${extra}${btn(trackUrl(o), "Track your order")}`));
  },

  giftCard({ order, item, codes, product }) {
    const to = item.recipient_email || order.email;
    const from = order.customer_name;
    const list = codes.map((c) => `<div style="border:2px dashed #092B5C;border-radius:10px;padding:16px;margin:12px 0;font-size:16px">
      Code: <b style="font-size:18px;letter-spacing:1px">${esc(c.code)}</b>${c.pin ? `<br>PIN: <b>${esc(c.pin)}</b>` : ""}${c.expires_on ? `<br><small>Valid until ${esc(c.expires_on)}</small>` : ""}</div>`).join("");
    return send(to, `${item.recipient_email ? `${from} sent you` : "Your"} ${item.name}`, layout(`${item.recipient_name ? `Hi ${item.recipient_name}, ` : ""}here's your gift card`,
      `<p>${item.recipient_email ? `<b>${esc(from)}</b> sent you a` : "Your"} <b>${esc(item.name)}</b> worth <b>${money(item.amount)}</b>.</p>
      ${item.message ? `<blockquote style="margin:16px 0;padding:12px 16px;background:#fce9df;border-radius:8px">${esc(item.message)}</blockquote>` : ""}
      ${list}${product?.validity_text ? `<p><b>Validity:</b> ${esc(product.validity_text)}</p>` : ""}${product?.usage_instructions ? `<p><b>How to use:</b> ${esc(product.usage_instructions)}</p>` : ""}
      <p style="font-size:12px;color:#6B7280">See our <a href="${PUBLIC_URL()}/policies/gift-card-terms">Gift Card Terms</a>.</p>`));
  },

  eCard({ order, item, product }) {
    const to = item.recipient_email || order.email;
    const bg = product?.color || "#fce9df", ink = product?.ink || "#092B5C";
    const art = esc(product?.art_text || item.name).replace(/\n/g, "<br>");
    return send(to, `${order.customer_name} sent you a card`, layout(`${item.recipient_name ? `Hi ${item.recipient_name}, ` : ""}you've got a card!`,
      `<div style="background:${esc(bg)};color:${esc(ink)};border-radius:12px;padding:48px 24px;text-align:center;font-size:32px;font-weight:bold;line-height:1.15">${art}</div>
      ${item.message ? `<p style="font-size:17px;line-height:1.6;margin:20px 0">${esc(item.message).replace(/\n/g, "<br>")}</p>` : ""}
      <p>— ${esc(order.customer_name)}</p>`));
  },

  enquiry(m) {
    return send(process.env.ADMIN_NOTIFY_EMAIL, `New enquiry: ${m.subject || "Website contact form"}`, layout("New enquiry from the website",
      `<p><b>${esc(m.name)}</b> &lt;${esc(m.email)}&gt;${m.phone ? ` · ${esc(m.phone)}` : ""}</p><p><b>Subject:</b> ${esc(m.subject || "—")}</p><p>${esc(m.message).replace(/\n/g, "<br>")}</p>`));
  },

  newOrderAlert(o) {
    return send(process.env.ADMIN_NOTIFY_EMAIL, `New order ${o.id} — ${money(o.total)}`, layout("New order",
      `<p>${esc(o.customer.name)} · ${esc(o.customer.email)} · ${esc(o.customer.phone)}</p><p>Payment: ${esc(o.paymentMethod)} (${esc(o.paymentStatus)})</p>${itemsTable(o)}`));
  },

  lowCodes(productName, amount) {
    return send(process.env.ADMIN_NOTIFY_EMAIL, `Gift codes needed: ${productName}`, layout("A gift card is waiting for codes",
      `<p>A paid order needs a code for <b>${esc(productName)}</b>${amount ? ` (${money(amount)})` : ""}, but none are available. Upload codes in Admin → Gift Codes, then press "Deliver now" on the order.</p>`));
  },
};

module.exports = Mail;

/* Printable HTML invoice (customer and admin). "Print → Save as PDF" makes a PDF. */
const { esc, money } = require("./utils");

function renderInvoice(o, s) {
  const date = new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const rows = o.items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.name)}${i.amount ? `<br><small>Gift card value ${money(i.amount)}</small>` : ""}${i.recipientName ? `<br><small>For ${esc(i.recipientName)}</small>` : ""}</td>
    <td>${i.delivery === "digital" ? "Digital" : "Physical"}</td><td class="r">${i.qty}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.price * i.qty)}</td></tr>`).join("");
  const c = o.customer;
  const addr = [c.address, c.landmark, c.city, c.state, c.pin].filter(Boolean).map(esc).join(", ");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Invoice ${esc(o.id)}</title>
<style>body{font-family:Arial,Helvetica,sans-serif;color:#1F2937;margin:0;padding:32px;font-size:14px}.wrap{max-width:800px;margin:auto}
h1{color:#1E2A78;margin:0}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:8px;border-bottom:1px solid #E5E7EB;text-align:left;vertical-align:top}
th{background:#F3F4F8}.r{text-align:right}.top{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap}.muted{color:#6B7280}
.tot td{border:0;padding:4px 8px}.grand td{font-weight:bold;font-size:16px;border-top:2px solid #1E2A78}button{margin-top:24px;padding:10px 18px;background:#1E2A78;color:#fff;border:0;border-radius:6px;cursor:pointer}
@media print{button{display:none}body{padding:0}}</style></head><body><div class="wrap">
<div class="top"><div><h1>${esc(s.store_name || "Banca Services")}</h1><p class="muted">${s.legal_name ? `${esc(s.legal_name)}<br>` : ""}${esc(s.address || "")}<br>${[s.phone, s.email].filter(Boolean).map(esc).join(" · ")}${s.gstin ? `<br><b>GSTIN: ${esc(s.gstin)}</b>` : ""}</p></div>
<div class="r"><h2 style="margin:0">Invoice</h2><p>No. <b>${esc(o.id)}</b><br>Date: ${date}<br>Payment: ${esc(o.paymentMethod.toUpperCase())} (${esc(o.paymentStatus)})${o.paymentRef ? `<br>Ref: ${esc(o.paymentRef)}` : ""}</p></div></div>
<p><b>Billed to</b><br>${esc(c.name)}<br>${esc(c.email)} · ${esc(c.phone)}${addr ? `<br>${addr}` : ""}</p>
<table><thead><tr><th>#</th><th>Item</th><th>Type</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<table class="tot" style="width:320px;margin-left:auto">
<tr><td>Subtotal</td><td class="r">${money(o.subtotal)}</td></tr>
${o.discount ? `<tr><td>Discount${o.coupon ? ` (${esc(o.coupon)})` : ""}</td><td class="r">−${money(o.discount)}</td></tr>` : ""}
<tr><td>Shipping</td><td class="r">${money(o.shipping)}</td></tr>
${o.tax ? `<tr><td>Tax</td><td class="r">${money(o.tax)}</td></tr>` : ""}
<tr class="grand"><td>Total</td><td class="r">${money(o.total)}</td></tr></table>
<p class="muted" style="margin-top:32px">Thank you for shopping with ${esc(s.store_name || "Banca Services")}.${s.gstin ? ` ${esc(s.legal_name || s.store_name || "Banca Services")} · GSTIN ${esc(s.gstin)}.` : ""}</p>
<button onclick="window.print()">Print / Save as PDF</button></div></body></html>`;
}

module.exports = { renderInvoice };

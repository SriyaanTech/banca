/* Small helpers shared by the storefront */
export function money(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }

export function pctOff(p) {
  if (p.type === "giftcard") return Math.round(p.discountPercent || 0);
  return p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
}

export function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim()); }

export function todayISO() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }

export const productUrl = (p) => p.url || `/${p.type === "giftcard" ? "gift-cards" : "greeting-cards"}/${p.slug}`;

export function deliveryLabel(p) {
  if (p.type === "giftcard") return p.delivery === "digital" ? "Digital delivery option" : "Physical card delivery";
  if (p.delivery === "digital") return "E-card by email";
  if (p.delivery === "physical") return "Printed card · shipped";
  return "E-card or printed";
}

/** "Value ₹500 · By email · For Priya" */
export function lineDetails(l) {
  const bits = [];
  if (l.amount) bits.push(`Value ${money(l.amount)}`);
  bits.push(l.delivery === "digital" ? "By email" : "Shipped");
  if (l.opts?.recipientName) bits.push(`For ${l.opts.recipientName}`);
  if (l.opts?.sendOn && l.delivery === "digital") bits.push(`Send on ${l.opts.sendOn}`);
  return bits.join(" · ");
}

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

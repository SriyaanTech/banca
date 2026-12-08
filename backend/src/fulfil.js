/* ==========================================================================
   Digital delivery
   - E-gift cards: take unused codes from gift_codes and email them
   - E-greeting cards: email the card to the recipient
   Runs right after payment, and every few minutes for cards scheduled
   for a later "send on" date.
   ========================================================================== */
const { query, one, tx } = require("./db");
const Mail = require("./mailer");
const { mapOrder } = require("./utils");

async function loadOrder(id, opts = {}) {
  const o = await one("SELECT * FROM orders WHERE id = ?", [id]);
  if (!o) return null;
  const items = await query("SELECT * FROM order_items WHERE order_id = ? ORDER BY id", [o.id]);
  const codes = items.length ? await query("SELECT * FROM gift_codes WHERE order_item_id IN (?)", [items.map((i) => i.id)]) : [];
  return mapOrder(o, items, { ...opts, codes });
}

/** Reserve `qty` codes for a gift card line. Returns the codes, or null if not enough. */
async function reserveCodes(item) {
  return tx(async (conn) => {
    const [have] = await conn.query("SELECT * FROM gift_codes WHERE order_item_id = ? FOR UPDATE", [item.id]);
    const need = item.qty - have.length;
    if (need <= 0) return have;
    const [free] = await conn.query(
      `SELECT * FROM gift_codes WHERE product_id = ? AND status = 'available' AND (amount = ? OR amount IS NULL)
         AND (expires_on IS NULL OR expires_on >= CURDATE())
       ORDER BY amount IS NULL, expires_on IS NULL, expires_on, id LIMIT ? FOR UPDATE`,
      [item.product_id, item.amount, need]
    );
    if (free.length < need) return null;
    await conn.query("UPDATE gift_codes SET status = 'assigned', order_item_id = ?, assigned_at = NOW() WHERE id IN (?)", [item.id, free.map((c) => c.id)]);
    return have.concat(free);
  });
}

/** Deliver one digital line. Returns true when sent. */
async function deliverItem(item, order, { resend = false } = {}) {
  if (item.delivery !== "digital") return false;
  if (item.delivery_status === "sent" && !resend) return true;
  const product = item.product_id ? await one("SELECT * FROM products WHERE id = ?", [item.product_id]) : null;

  if (item.type === "giftcard") {
    const codes = await reserveCodes(item);
    if (!codes) {
      console.warn(`[DELIVERY] no codes for item ${item.id} (${item.name} ${item.amount}) — order ${order.order_no}`);
      Mail.lowCodes(item.name, item.amount);
      return false;
    }
    if (!(await Mail.giftCard({ order, item, codes, product }))) return false;
  } else {
    if (!(await Mail.eCard({ order, item, product }))) return false;
  }
  await query("UPDATE order_items SET delivery_status = 'sent', sent_at = NOW() WHERE id = ?", [item.id]);
  return true;
}

/** If every line is digital and sent, the order is Delivered */
async function closeIfDone(orderId) {
  const items = await query("SELECT delivery, delivery_status FROM order_items WHERE order_id = ?", [orderId]);
  if (items.length && items.every((i) => i.delivery === "digital" && i.delivery_status === "sent")) {
    await query("UPDATE orders SET status = 'Delivered' WHERE id = ? AND status IN ('Paid','Processing')", [orderId]);
  }
}

/** Send every digital line that is paid and due (optionally for one order) */
async function deliverDue(orderId = null) {
  const rows = await query(
    `SELECT i.*, o.order_no, o.customer_name, o.email
       FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE i.delivery = 'digital' AND i.delivery_status = 'pending'
        AND o.payment_status = 'paid' AND o.status <> 'Cancelled'
        AND (i.send_on IS NULL OR i.send_on <= CURDATE())
        ${orderId ? "AND o.id = ?" : ""}
      ORDER BY i.id LIMIT 200`,
    orderId ? [orderId] : []
  );
  const touched = new Set();
  for (const item of rows) {
    try {
      await deliverItem(item, { order_no: item.order_no, customer_name: item.customer_name, email: item.email });
      touched.add(item.order_id);
    } catch (e) {
      console.error("[DELIVERY] failed item", item.id, e.message);
    }
  }
  for (const id of touched) await closeIfDone(id);
  return rows.length;
}

/** Called once when an order becomes paid (any payment method) */
async function onPaid(orderId) {
  const o = await loadOrder(orderId);
  if (!o) return;
  Mail.paymentReceived(o);
  Mail.newOrderAlert(o);
  await deliverDue(orderId);
}

/** Mark an order paid exactly once, then deliver + email.
    extra = columns to set too, e.g. { razorpay_payment_id: "pay_x" } */
async function markPaid(orderId, extra = {}) {
  const cols = Object.keys(extra).filter((k) => /^[a-z_]+$/.test(k));
  const r = await query(
    `UPDATE orders SET payment_status = 'paid', status = IF(status = 'Pending', 'Paid', status)${cols.map((c) => `, ${c} = ?`).join("")}
      WHERE id = ? AND payment_status <> 'paid' AND status <> 'Cancelled'`,
    [...cols.map((c) => extra[c]), orderId]
  );
  if (r.affectedRows === 1) await onPaid(orderId).catch((e) => console.error("[PAID] follow-up failed:", e.message));
  return r.affectedRows === 1;
}

/** Mark an unpaid online order as failed (once) and tell the customer */
async function markFailed(orderId, extra = {}) {
  const cols = Object.keys(extra).filter((k) => /^[a-z_]+$/.test(k));
  const r = await query(
    `UPDATE orders SET payment_status = 'failed'${cols.map((c) => `, ${c} = COALESCE(?, ${c})`).join("")} WHERE id = ? AND payment_status = 'unpaid'`,
    [...cols.map((c) => extra[c]), orderId]
  );
  if (r.affectedRows === 1) { const o = await loadOrder(orderId); if (o) Mail.paymentFailed(o); }
}

/** Put stock back for an order's lines */
async function restock(conn, orderId) {
  const [items] = await conn.query("SELECT product_id, qty FROM order_items WHERE order_id = ?", [orderId]);
  for (const i of items) if (i.product_id) await conn.query("UPDATE products SET stock = stock + ? WHERE id = ?", [i.qty, i.product_id]);
}

/** Online orders never paid within 2 hours are cancelled and their stock released */
async function expireUnpaid() {
  const rows = await query(
    `SELECT id FROM orders WHERE payment_method IN ('razorpay','sabpaisa') AND payment_status IN ('unpaid','failed')
       AND status = 'Pending' AND created_at < NOW() - INTERVAL 2 HOUR LIMIT 100`
  );
  for (const r of rows) {
    await tx(async (conn) => {
      const [res] = await conn.query("UPDATE orders SET status = 'Cancelled', admin_note = CONCAT_WS(' ', admin_note, '[auto] payment not completed') WHERE id = ? AND status = 'Pending' AND payment_status <> 'paid'", [r.id]);
      if (res.affectedRows === 1) await restock(conn, r.id);
    });
  }
}

function startScheduler() {
  const run = () => Promise.all([deliverDue(), expireUnpaid()]).catch((e) => console.error("[SCHEDULER]", e.code || e.message));
  setTimeout(run, 15 * 1000);
  setInterval(run, 10 * 60 * 1000);
}

module.exports = { loadOrder, deliverItem, deliverDue, onPaid, closeIfDone, markPaid, markFailed, restock, startScheduler };

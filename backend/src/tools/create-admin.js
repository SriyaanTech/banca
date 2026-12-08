/* Create (or reset) an admin login.
   Usage:  npm run create-admin -- you@example.com "Your Name" "a-strong-password" [superadmin|admin|staff]
   Running it again with the same email resets that admin's password and role. */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });
const bcrypt = require("bcryptjs");
const { pool } = require("../db");

(async () => {
  const [email, name, password, role = "superadmin"] = process.argv.slice(2);
  if (!email || !name || !password) {
    console.log('Usage: npm run create-admin -- you@example.com "Your Name" "a-strong-password" [superadmin|admin|staff]');
    process.exit(1);
  }
  if (password.length < 8) { console.log("Password must be at least 8 characters."); process.exit(1); }
  if (!["superadmin", "admin", "staff"].includes(role)) { console.log("Role must be superadmin, admin or staff."); process.exit(1); }
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    "INSERT INTO admins (name, email, password_hash, role) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = VALUES(role)",
    [name, email.toLowerCase(), hash, role]
  );
  console.log(`Admin ready: ${email.toLowerCase()} (${role}). Sign in at /admin`);
  await pool.end();
})().catch((e) => { console.error("Failed:", e.code || e.message); process.exit(1); });

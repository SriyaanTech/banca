/* Admin login tokens and role checks
   Roles: superadmin (everything) · admin (everything except admin users) · staff (orders + enquiries) */
const jwt = require("jsonwebtoken");
const { one } = require("../db");
const { HttpError } = require("../utils");

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16 || s === "change-me-to-a-long-random-string") throw new Error("JWT_SECRET is missing or too short — set it in backend/.env");
  return s;
};

function signToken(admin) {
  return jwt.sign({ sub: admin.id, role: admin.role }, secret(), { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
}

/** Requires: Authorization: Bearer <token> */
async function requireAdmin(req, res, next) {
  try {
    const h = req.get("Authorization") || "";
    const token = h.startsWith("Bearer ") ? h.slice(7) : null;
    if (!token) throw new HttpError(401, "Please sign in.");
    let payload;
    try { payload = jwt.verify(token, secret()); } catch (e) { throw new HttpError(401, "Session expired — please sign in again."); }
    const admin = await one("SELECT id, name, email, role FROM admins WHERE id = ?", [payload.sub]);
    if (!admin) throw new HttpError(401, "Account no longer exists.");
    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}

/** Allow only these roles */
const allow = (...roles) => (req, res, next) =>
  roles.includes(req.admin.role) ? next() : next(new HttpError(403, "You don't have permission to do that."));

module.exports = { signToken, requireAdmin, allow };

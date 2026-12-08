/* Create backend/.env from example with a unique random JWT signing key. */
const fs = require("fs"),
  path = require("path"),
  crypto = require("crypto");
const root = path.resolve(__dirname, "../..");
const dst = path.join(root, ".env");
if (fs.existsSync(dst)) {
  console.log("backend/.env already exists; no changes made.");
  process.exit(0);
}
let s = fs.readFileSync(path.join(root, ".env.example"), "utf8");
s = s.replace(
  "REPLACE_WITH_A_UNIQUE_RANDOM_SECRET_AT_LEAST_32_CHARACTERS",
  crypto.randomBytes(48).toString("hex"),
);
fs.writeFileSync(dst, s, { mode: 0o600 });
console.log(
  "Created backend/.env with a strong generated JWT secret. Edit DB_*, PUBLIC_URL, SMTP_* and payment settings before live operation.",
);

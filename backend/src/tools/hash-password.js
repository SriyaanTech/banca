/* Print a bcrypt hash for a password (for editing the admins table by hand).
   Usage: npm run hash-password -- "your-password" */
const bcrypt = require("bcryptjs");
const pw = process.argv[2];
if (!pw) { console.log('Usage: npm run hash-password -- "your-password"'); process.exit(1); }
bcrypt.hash(pw, 10).then((h) => console.log(h));

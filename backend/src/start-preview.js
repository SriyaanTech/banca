/* Read-only storefront preview: no DB, email or payments. */
process.env.PREVIEW_MODE = "true";
if (process.env.NODE_ENV === "production") { console.error("Preview mode is not allowed in production"); process.exit(1); }
require("./server");

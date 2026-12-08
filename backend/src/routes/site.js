/* ==========================================================================
   Website pages served by Node — React build (frontend/dist)
   - SEO-friendly links: /gift-cards, /greeting-cards, /gift-cards/<slug>, /about-us,
     /bill-payment, /prepaid-recharge, /utility-services, /policies/<slug>
   - Every page is the React app; for product and content pages the server fills in
     the <title>, description, canonical link and product JSON-LD (good for SEO)
   - /admin serves the React admin panel
   - /sitemap.xml and /robots.txt are generated
   ========================================================================== */
const express = require("express");
const fs = require("fs");
const path = require("path");
const { query, one } = require("../db");
const { esc, PUBLIC_URL, ah } = require("../utils");

const SITE_DIR = path.resolve(process.env.FRONTEND_DIR || path.join(__dirname, "..", "..", "..", "frontend", "dist"));
const ADMIN_DIR = path.join(SITE_DIR, "admin");
const router = express.Router();
const preview = process.env.PREVIEW_MODE === "true" ? require("../preview") : null;

const MISSING_BUILD = `<!doctype html><meta charset="utf-8"><title>Banca Services</title>
<body style="font:16px system-ui;padding:40px;max-width:640px">
<h1>Website not built yet</h1>
<p>The React website hasn't been built. Run these once (and again after changing the frontend):</p>
<pre style="background:#f3f4f6;padding:14px;border-radius:8px">cd frontend
npm install
npm run build</pre>
<p>Or, while developing, run <code>npm run dev</code> in <code>frontend</code> and open http://localhost:5173.</p>`;

/* ---------- the React page shell, with per-page SEO tags ---------- */
let shellCache = null;
function shell() {
  if (process.env.NODE_ENV === "production" && shellCache) return shellCache;
  try { shellCache = fs.readFileSync(path.join(SITE_DIR, "index.html"), "utf8"); }
  catch (e) { shellCache = null; return null; }
  return shellCache;
}

function seoBlock({ title, description, canonical, jsonld }) {
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    canonical && `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    canonical && `<meta property="og:url" content="${esc(canonical)}" />`,
    jsonld && `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>`,
  ].filter(Boolean).join("\n    ");
}

/** Send the React app. seo = optional { title, description, canonical, jsonld } */
function sendApp(res, { status = 200, seo = null } = {}) {
  const html = shell();
  if (!html) return res.status(503).type("html").send(MISSING_BUILD);
  const out = seo ? html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, `<!--seo-->\n    ${seoBlock(seo)}\n    <!--/seo-->`) : html;
  res.status(status).set("Cache-Control", "no-cache").type("html").send(out);
}

/* Unknown address: the React app shows its "page not found" screen, with a real 404 status */
function notFound(res) {
  sendApp(res, { status: 404, seo: { title: "Page not found | Banca Services", description: "This page could not be found." } });
}

/* ---------- pages handled entirely by React ---------- */
const APP_PAGES = [
  "/", "/index.html", "/gift-cards", "/greeting-cards", "/shop.html",
  "/cart.html", "/cart", "/checkout.html", "/checkout", "/track-order.html", "/track-order",
  "/contact.html", "/contact", "/search.html", "/search", "/account.html", "/account",
];
router.get(APP_PAGES, (req, res) => sendApp(res));

/* ---------- product pages ---------- */
router.get(["/gift-cards/:slug", "/greeting-cards/:slug"], ah(async (req, res) => {
  const type = req.path.startsWith("/gift-cards") ? "giftcard" : "greeting";
  const p = preview
    ? preview.products.find((v) => v.slug === req.params.slug && v.type === type)
    : await one("SELECT * FROM products WHERE slug = ? AND type = ? AND is_active = 1", [req.params.slug, type]);
  if (!p) return notFound(res);
  const url = `${PUBLIC_URL()}${req.path}`;
  const desc = (p.description || `${p.name} from Banca Services`).slice(0, 160);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: desc, sku: p.sku || String(p.id),
    brand: { "@type": "Brand", name: "Banca Services" }, ...(p.image ? { image: PUBLIC_URL() + p.image } : {}),
    offers: { "@type": "Offer", priceCurrency: "INR", price: String(p.price), availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url },
  };
  sendApp(res, { seo: { title: `${p.name} | Banca Services`, description: desc, canonical: url, jsonld: ld } });
}));

/* ---------- content pages from the database ---------- */
const PAGE_ROUTES = { "/about-us": "about-us", "/utility-services": "utility-services", "/bill-payment": "bill-payment", "/prepaid-recharge": "prepaid-recharge" };

async function renderPage(req, res, slug, base = "") {
  const p = preview ? preview.pages[slug] : await one("SELECT * FROM pages WHERE slug = ?", [slug]);
  if (!p) return notFound(res);
  sendApp(res, { seo: { title: `${p.title} | Banca Services`, description: p.meta_description || p.title, canonical: `${PUBLIC_URL()}${base}/${slug}` } });
}
router.get(Object.keys(PAGE_ROUTES), ah((req, res) => renderPage(req, res, PAGE_ROUTES[req.path])));
router.get("/policies/:slug", ah((req, res) => renderPage(req, res, String(req.params.slug).replace(/\.html$/, ""), "/policies")));
// old-style links still work
router.get(["/about.html", "/bill-payment.html", "/prepaid-recharge.html", "/utility-services.html"], (req, res) =>
  res.redirect(301, req.path.replace(".html", "").replace("/about", "/about-us")));

/* ---------- sitemap + robots ---------- */
router.get("/sitemap.xml", ah(async (req, res) => {
  const base = PUBLIC_URL();
  const [products, pages] = preview
    ? [preview.products, Object.values(preview.pages)]
    : await Promise.all([
      query("SELECT type, slug, updated_at FROM products WHERE is_active = 1"),
      query("SELECT slug, updated_at FROM pages"),
    ]);
  const policySlugs = new Set(Object.values(PAGE_ROUTES));
  const urls = [
    { loc: "/", pr: "1.0" }, { loc: "/gift-cards", pr: "0.9" }, { loc: "/greeting-cards", pr: "0.9" }, { loc: "/contact.html", pr: "0.5" }, { loc: "/track-order.html", pr: "0.3" },
    ...products.map((p) => ({ loc: `/${p.type === "giftcard" ? "gift-cards" : "greeting-cards"}/${p.slug}`, last: p.updated_at, pr: "0.8" })),
    ...pages.map((p) => ({ loc: policySlugs.has(p.slug) ? `/${p.slug}` : `/policies/${p.slug}`, last: p.updated_at, pr: policySlugs.has(p.slug) ? "0.6" : "0.3" })),
  ];
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(base + u.loc)}</loc>${u.last ? `<lastmod>${new Date(u.last).toISOString().slice(0, 10)}</lastmod>` : ""}<priority>${u.pr}</priority></url>`).join("\n")}
</urlset>`);
}));

router.get("/robots.txt", (req, res) => {
  res.type("text/plain").send(`User-agent: *\nDisallow: /admin\nDisallow: /admin-panel/\nDisallow: /api/\nDisallow: /cart.html\nDisallow: /checkout.html\n\nSitemap: ${PUBLIC_URL()}/sitemap.xml\n`);
});

/* old product links (?id=) go to the product's own address */
router.get("/product.html", ah(async (req, res) => {
  const p = preview
    ? preview.products.find(v => v.id === String(Number(req.query.id) || 0))
    : await one("SELECT type, slug FROM products WHERE id = ? AND is_active = 1", [Number(req.query.id) || 0]);
  if (!p) return notFound(res);
  res.redirect(301, `/${p.type === "giftcard" ? "gift-cards" : "greeting-cards"}/${p.slug}`);
}));
router.get(["/page.html", "/404.html"], (req, res) => notFound(res));

/* ---------- admin panel (React, hash routes) ---------- */
router.get(["/admin", "/admin/index.html"], (req, res) => {
  // Express treats /admin and /admin/ alike; the page needs the trailing slash
  if (!req.originalUrl.split("?")[0].endsWith("/") && !req.path.endsWith(".html")) return res.redirect(301, "/admin/");
  const file = path.join(ADMIN_DIR, "index.html");
  if (!fs.existsSync(file)) return res.status(503).type("html").send(MISSING_BUILD);
  res.set({ "Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow" }).sendFile(file);
});

/* ---------- static files (built JS/CSS, images) ---------- */
const prod = process.env.NODE_ENV === "production";
// Vite puts content-hashed files in /assets — they never change, so they can be cached for a long time
router.use("/assets", express.static(path.join(SITE_DIR, "assets"), {
  index: false,
  setHeaders(res, file) {
    const hashed = /-[A-Za-z0-9_-]{8}\.(js|css)$/.test(file);
    res.set("Cache-Control", hashed && prod ? "public, max-age=31536000, immutable" : prod ? "public, max-age=3600" : "no-cache");
  },
}));
router.use(express.static(SITE_DIR, { index: false, maxAge: prod ? "1h" : 0 }));

module.exports = { router, notFound, sendApp, SITE_DIR };

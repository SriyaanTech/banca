/* Local-only read-only showroom. No database, email or payment gateways. */
const express = require("express");
const fs = require("fs");
const path = require("path");
const seed = require("./preview-seed");
const pages = require("./preview-pages.json");
const router = express.Router();
const orders = new Map(); // ephemeral preview orders; cleared when Node restarts

function slugify(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
const categories = seed.categories.map(c => ({ ...c }));
const products = seed.products.map((p) => ({ ...p, slug: slugify(p.name), sku: "PREVIEW-"+p.id, image: null,
  tags: p.tags || [], category: p.category, denominations: p.denominations || [],
  ink: p.ink || "#f8f4e9", color: ({ "1":"#0A5FBF", "2":"#18509A", "3":"#FF7844", "4":"#284C89", "5":"#F98A34", "11":"#FCE6E1", "12":"#0A438F", "13":"#FBE8ED", "14":"#E6F1FC" })[p.id] || p.color }));
const settings = { ...seed.settings, previewMode: true, announcement: "A little joy for every occasion", heroTitle: "", heroSubtitle: "", ga4Id: "", codEnabled: false, razorpayEnabled: false, sabpaisaEnabled: false,
 legalName: "Banca Services Private Limited", gstin: "27AALCB6040P1Z7",
 phone: "+91 79772 28747", email: "bancaservices26@gmail.com",
 address: "1st, A/103, Charkop Hemavathi CHS Ltd, Plot 9, Sector 7, MHADA Layout, Charkop, Near Haryana Bhawan, Kandivali West, Mumbai, Maharashtra 400067",
 supportHours: "Mon–Sat, 10am–7pm" };
const banners = [
 { label:"PERSONAL MOMENTS",title:"A greeting for every occasion",linkText:"Explore cards",linkUrl:"/greeting-cards",style:"saffron" },
 { label:"GIFTING MADE EASY",title:"Give them the freedom to choose",linkText:"Discover gift cards",linkUrl:"/gift-cards",style:"dark" },
 { label:"YOUR WORDS MATTER",title:"Make it personal",linkText:"See the collection",linkUrl:"/greeting-cards?personal=1",style:"light" }
];
router.get("/health", (req,res)=>res.json({ok:true,mode:"read-only preview",db:"not connected",payments:"disabled"}));
router.get("/store", (req,res)=>res.json({settings,categories,banners}));
router.get("/products", (req,res)=>res.json(products));
router.get("/products/:key",(req,res)=>{const p=products.find(x=>x.id===req.params.key||x.slug===req.params.key); p?res.json(p):res.status(404).json({error:"Product not found"});});
router.get("/pages/:slug", (req,res)=>{const p=pages[req.params.slug];p?res.json(p):res.status(404).json({error:"Page not found"});});
router.post("/orders", (req,res) => {
  const body = req.body || {};
  if (body.paymentMethod !== "demo") return res.status(400).json({error:"Preview checkout does not take payments."});
  const c = body.customer || {}, items = Array.isArray(body.items) ? body.items.slice(0,30) : [];
  if (!String(c.name||"").trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(c.email||"")) || !/^(\+?91)?[6-9]\d{9}$/.test(String(c.phone||"")))
    return res.status(400).json({error:"Enter fictional test customer details, including a valid-format email and Indian mobile number."});
  if (!items.length) return res.status(400).json({error:"Cart is empty"});
  let subtotal = 0, physicalSubtotal = 0; const lines = [];
  for (const x of items) {
    const product = products.find(p => p.id === String(x.id));
    if (!product) return res.status(400).json({error:"Product unavailable"});
    const qty = Number(x.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10 || qty > product.stock) return res.status(400).json({error:"Invalid quantity"});
    let amount = null;
    if (product.type === "giftcard") {
      amount = Number(x.amount);
      if (!Number.isInteger(amount) || amount < product.minAmount || amount > product.maxAmount)
        return res.status(400).json({error:"Invalid gift card value"});
    }
    const options = x.opts || {};
    const delivery = product.delivery === "both" ? (options.delivery === "ecard" ? "digital" : "physical") : product.delivery;
    const price = product.type === "giftcard" ? Math.round(amount * (1 - product.discountPercent / 100)) : product.price;
    subtotal += price * qty;
    if (delivery === "physical") physicalSubtotal += price * qty;
    lines.push({id:product.id,type:product.type,name:product.name,qty,amount,price,delivery,
      recipientName:String(options.recipientName||"").slice(0,120),recipientEmail:String(options.recipientEmail||"").slice(0,190),
      message:String(options.message||"").slice(0,500),sendOn:options.sendOn||null,deliveryStatus:"pending"});
  }
  const needsShipping = physicalSubtotal > 0;
  if (needsShipping && (!String(c.address||"").trim() || !String(c.city||"").trim() || !String(c.state||"").trim() || !/^[1-9]\d{5}$/.test(String(c.pin||""))))
     return res.status(400).json({error:"Test shipping details are required for printed cards."});
  const shipping = physicalSubtotal && physicalSubtotal < settings.freeShippingAbove ? settings.shippingFee : 0;
  const now = new Date().toISOString();const id = "DEMO" + Math.floor(100000000 + Math.random()*899999999);
  const order = {id,createdAt:now,status:"Pending",paymentMethod:"demo",paymentStatus:"not-applicable",refundStatus:"none",needsShipping,
   customer:{name:String(c.name).trim(),email:String(c.email).toLowerCase(),phone:String(c.phone),address:c.address||"",city:c.city||"",state:c.state||"",pin:c.pin||""},
   items:lines,subtotal,discount:0,coupon:null,shipping,tax:0,total:subtotal+shipping};
  orders.set(id,order);
  res.status(201).json({order,razorpay:null});
});
router.post("/orders/track", (req,res)=>{
 const order=orders.get(String(req.body?.orderNo||""));
 if (!order || order.customer.email !== String(req.body?.email||"").toLowerCase()) return res.status(404).json({error:"No preview order found for these details."});
 res.json(order);
});
router.get("/orders/:id/invoice",(req,res)=>{
 const o=orders.get(req.params.id);
 if (!o || o.customer.email!==String(req.query.email||"").toLowerCase()) return res.status(404).send("Preview order not found");
 res.type("html").send(`<html><head><title>DEMO Receipt</title></head><body style="font:16px Arial;padding:50px"><h1>PREVIEW RECEIPT — NOT A TAX INVOICE</h1><p>No payment, shipment or email occurred.</p><p>Order ${o.id}</p><p>Demo total: INR ${o.total}</p></body></html>`);
});
router.use((req,res)=>res.status(503).json({error:"Preview only: checkout, enquiries, accounts, admin and payments require a configured live backend."}));
module.exports = { router, products, pages, categories, settings, banners };

const window = {};
/* ==========================================================================
   SAMPLE DATA — used only while APP_CONFIG.DEMO is true.
   It has the same shape the backend API will return, so the pages work the
   same way before and after the backend is connected.
   Delete the <script src="assets/js/demo-data.js"> lines when going live.
   ========================================================================== */
window.DEMO_DATA = {
  settings: {
    storeName: "Banca Services",
    announcement: "Instant e-gift cards by email · Personalised greeting cards",
    phone: "[PHONE]",
    email: "[EMAIL]",
    address: "[COMPANY ADDRESS]",
    supportHours: "Mon–Sat, 10am–7pm",
    freeShippingAbove: 499,
    shippingFee: 49,
    taxPercent: 0,
    codEnabled: true,
    razorpayEnabled: true,
    sabpaisaEnabled: true,
  },

  categories: [
    { id: "e-gift-cards", type: "giftcard", name: "E-Gift Cards", icon: "fa-envelope-open-text" },
    { id: "physical-gift-cards", type: "giftcard", name: "Physical Gift Cards", icon: "fa-gift" },
    { id: "birthday", type: "greeting", name: "Birthday", icon: "fa-cake-candles" },
    { id: "anniversary", type: "greeting", name: "Anniversary", icon: "fa-heart" },
    { id: "wedding", type: "greeting", name: "Wedding", icon: "fa-ring" },
    { id: "festival", type: "greeting", name: "Festival", icon: "fa-star" },
    { id: "congratulations", type: "greeting", name: "Congratulations", icon: "fa-trophy" },
    { id: "thank-you", type: "greeting", name: "Thank You", icon: "fa-hands-praying" },
  ],

  products: [
    /* ---------- gift cards ---------- */
    { id: "1", type: "giftcard", category: "e-gift-cards", name: "Banca E-Gift Card", delivery: "digital",
      denominations: [500, 1000, 2000, 5000], minAmount: 100, maxAmount: 10000, discountPercent: 5,
      color: "#1059AD", artText: "Banca", tags: ["bestseller", "quick"], stock: 999,
      description: "Our own gift card — sent by email in minutes. The recipient chooses what they love." },
    { id: "2", type: "giftcard", category: "e-gift-cards", name: "Shopping E-Gift Card", delivery: "digital",
      denominations: [500, 1000, 2000, 5000], minAmount: 100, maxAmount: 10000, discountPercent: 4,
      color: "#092C62", artText: "Shopping", tags: ["bestseller"], stock: 999,
      description: "A shopping gift card delivered by email." },
    { id: "3", type: "giftcard", category: "e-gift-cards", name: "Dining E-Gift Card", delivery: "digital",
      denominations: [250, 500, 1000, 2000], minAmount: 250, maxAmount: 5000, discountPercent: 3,
      color: "#E9581D", artText: "Dining", tags: ["bestseller"], stock: 999,
      description: "Treat them to a meal out." },
    { id: "4", type: "giftcard", category: "e-gift-cards", name: "Entertainment E-Gift Card", delivery: "digital",
      denominations: [250, 500, 1000], minAmount: 250, maxAmount: 2000, discountPercent: 0,
      color: "#1968B1", artText: "Entertainment", tags: ["bestseller"], stock: 999,
      description: "Movies, shows and more." },
    { id: "5", type: "giftcard", category: "physical-gift-cards", name: "Festive Gift Card", delivery: "physical",
      denominations: [1000, 2000, 5000], minAmount: 1000, maxAmount: 10000, discountPercent: 0,
      color: "#FF943B", artText: "Festive", tags: ["new"], stock: 40,
      description: "A printed gift card in a festive envelope, shipped to your door." },

    /* ---------- greeting cards ---------- */
    { id: "11", type: "greeting", category: "birthday", name: "Classic Birthday Card", price: 49, mrp: 99,
      personalisable: true, delivery: "both", color: "#FFF1DF", ink: "#092C62", artText: "Happy\nBirthday",
      tags: ["trending"], stock: 120, description: "A cheerful birthday card. Add their name and your message." },
    { id: "12", type: "greeting", category: "festival", name: "Festival of Lights Card", price: 79, mrp: 79,
      personalisable: true, delivery: "both", color: "#1059AD", ink: "#FDE7BC", artText: "Shubh\nDeepavali",
      tags: ["trending"], stock: 80, description: "Warm wishes for the festival of lights." },
    { id: "13", type: "greeting", category: "anniversary", name: "Anniversary Card", price: 69, mrp: 99,
      personalisable: true, delivery: "both", color: "#FDE9EB", ink: "#9F1239", artText: "Together\nForever",
      tags: ["trending"], stock: 60, description: "Celebrate another year together." },
    { id: "14", type: "greeting", category: "wedding", name: "Wedding Wishes Card", price: 99, mrp: 99,
      personalisable: true, delivery: "physical", color: "#EAF3FF", ink: "#1059AD", artText: "Just\nMarried",
      tags: ["trending"], stock: 50, description: "For the happy couple." },
    { id: "15", type: "greeting", category: "thank-you", name: "Thank You Card", price: 49, mrp: 49,
      personalisable: false, delivery: "both", color: "#FF943B", ink: "#092C62", artText: "Thank\nYou",
      tags: ["trending"], stock: 150, description: "A simple way to say thanks." },
    { id: "16", type: "greeting", category: "congratulations", name: "Congratulations Card", price: 59, mrp: 79,
      personalisable: true, delivery: "both", color: "#092C62", ink: "#FFFFFF", artText: "Well\nDone!",
      tags: ["trending"], stock: 90, description: "For big wins and small ones." },
  ],

  /* demo only — the backend validates coupons for real */
  coupons: [{ code: "WELCOME10", type: "percent", value: 10, minOrder: 499 }],
};

module.exports = window.DEMO_DATA;

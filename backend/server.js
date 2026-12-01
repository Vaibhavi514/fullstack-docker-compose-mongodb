const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/Coffee Cafescafe";

// Allow requests from file:// (null origin), localhost, and ALB/EC2 origins
app.use(cors({
  origin: (origin, callback) => callback(null, true),
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
}));
app.use(express.json());

// ─── Mongoose Schemas & Models ─────────────────────────────────────────────────
const menuItemSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  emoji: { type: String, required: true },
});

const orderItemSchema = new mongoose.Schema(
  {
    id: Number,
    name: String,
    price: Number,
    emoji: String,
    quantity: Number,
    subtotal: Number,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema({
  orderId: { type: Number, required: true, unique: true },
  customerName: { type: String, required: true, trim: true },
  items: { type: [orderItemSchema], required: true },
  total: { type: Number, required: true },
  status: { type: String, default: "Received" },
  placedAt: { type: Date, default: Date.now },
});

const MenuItem = mongoose.model("MenuItem", menuItemSchema);
const Order = mongoose.model("Order", orderSchema);

// ─── Initial Menu Seed Data ────────────────────────────────────────────────────
const defaultMenuItems = [
  {
    id: 1,
    name: "Masala Chai",
    description: "Rich Indian spiced tea with ginger & cardamom",
    price: 60,
    category: "Drinks",
    emoji: "☕",
  },
  {
    id: 2,
    name: "Paneer Sandwich",
    description: "Grilled sandwich with spiced cottage cheese filling",
    price: 120,
    category: "Snacks",
    emoji: "🥪",
  },
  {
    id: 3,
    name: "Cold Coffee",
    description: "Creamy blended coffee with ice cream",
    price: 150,
    category: "Drinks",
    emoji: "🥤",
  },
  {
    id: 4,
    name: "Veg Burger",
    description: "Crispy aloo tikki burger with fresh veggies & sauce",
    price: 130,
    category: "Mains",
    emoji: "🍔",
  },
  {
    id: 5,
    name: "Chocolate Brownie",
    description: "Warm fudgy brownie served with vanilla ice cream",
    price: 110,
    category: "Desserts",
    emoji: "🍫",
  },
];

async function seedMenuIfEmpty() {
  const count = await MenuItem.countDocuments();
  if (count === 0) {
    await MenuItem.insertMany(defaultMenuItems);
    console.log("🌱 Seeded default menu items into MongoDB");
  }
}

async function connectWithRetry() {
  while (true) {
    try {
      await mongoose.connect(MONGO_URI);
      console.log(`✅ Connected to MongoDB at ${MONGO_URI}`);
      await seedMenuIfEmpty();
      break;
    } catch (err) {
      console.error("❌ MongoDB connection failed, retrying in 3s...", err.message);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

// ─── Routes ────────────────────────────────────────────────────────────────────

// GET  /api/menu  → return all menu items
app.get("/api/menu", async (req, res) => {
  try {
    const items = await MenuItem.find().sort({ id: 1 }).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load menu." });
  }
});

// POST /api/orders  → place a new order
app.post("/api/orders", async (req, res) => {
  try {
    const { customerName, items } = req.body;

    if (!customerName || !customerName.trim() || !Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Customer name and items are required." });
    }

    const menuItems = await MenuItem.find().lean();
    let total = 0;
    const orderItems = [];

    for (const ordered of items) {
      const menuItem = menuItems.find((m) => m.id === Number(ordered.id));
      if (!menuItem) {
        return res
          .status(400)
          .json({ success: false, message: `Item with id ${ordered.id} not found.` });
      }
      const qty = Math.max(1, parseInt(ordered.quantity, 10) || 1);
      const subtotal = menuItem.price * qty;
      total += subtotal;
      orderItems.push({
        id: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        emoji: menuItem.emoji,
        quantity: qty,
        subtotal,
      });
    }

    const lastOrder = await Order.findOne().sort({ orderId: -1 }).lean();
    const nextOrderId = lastOrder ? lastOrder.orderId + 1 : 1;

    const order = await Order.create({
      orderId: nextOrderId,
      customerName: customerName.trim(),
      items: orderItems,
      total,
      status: "Received",
    });

    res.status(201).json({ success: true, message: "Order placed!", data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to place order." });
  }
});

// GET  /api/orders  → list all orders
app.get("/api/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ orderId: -1 }).lean();
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load orders." });
  }
});

// Health check (checks MongoDB connection too — ideal for ALB health checks)
app.get("/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  if (!dbReady) {
    return res.status(503).json({
      status: "error",
      database: "disconnected",
      service: "Coffee Cafe's Cafe Backend",
    });
  }
  res.json({
    status: "ok",
    database: "connected",
    service: "Coffee Cafe's Cafe Backend",
  });
});

// ─── API Docs ──────────────────────────────────────────────────────────────────
app.get("/docs", async (req, res) => {
  const menuCount = mongoose.connection.readyState === 1 ? await MenuItem.countDocuments() : 0;
  const orderCount = mongoose.connection.readyState === 1 ? await Order.countDocuments() : 0;

  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Coffee Cafe's Cafe – API Docs</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    :root{--brown:#5c3d2e;--amber:#d4873a;--cream:#fdf6ec;--light:#fff9f2;--border:#e8d5be;--muted:#9e7b5a}
    body{font-family:'Segoe UI',system-ui,sans-serif;background:var(--cream);color:var(--brown);padding:0 0 60px}
    header{background:var(--brown);color:#fff;padding:28px 40px}
    header h1{font-size:1.8rem}
    header p{opacity:.7;margin-top:6px;font-size:.95rem}
    .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:.75rem;font-weight:700;margin-right:6px}
    .get{background:#2e7d32;color:#fff}.post{background:#1565c0;color:#fff}
    main{max-width:860px;margin:36px auto;padding:0 24px;display:flex;flex-direction:column;gap:28px}
    .card{background:var(--light);border:1.5px solid var(--border);border-radius:14px;overflow:hidden;box-shadow:0 4px 20px rgba(92,61,46,.1)}
    .card-header{padding:16px 22px;border-bottom:1.5px solid var(--border);display:flex;align-items:center;gap:12px}
    .route{font-family:monospace;font-size:1rem;font-weight:700}
    .desc{color:var(--muted);font-size:.88rem;margin-left:auto}
    .card-body{padding:20px 22px;display:flex;flex-direction:column;gap:14px}
    .label{font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin-bottom:6px}
    pre{background:#1e1e1e;color:#d4d4d4;padding:16px 18px;border-radius:10px;font-size:.82rem;overflow-x:auto;line-height:1.6}
    .try-btn{padding:8px 18px;border-radius:8px;border:none;background:var(--amber);color:#fff;font-weight:600;font-size:.85rem;cursor:pointer;transition:background .2s}
    .try-btn:hover{background:#c07530}
    .response-box{display:none;margin-top:12px}
    .response-box pre{background:#0d1117;color:#58a6ff}
    .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    .info-card{background:var(--cream);border:1.5px solid var(--border);border-radius:10px;padding:14px 16px}
    .info-card .val{font-size:1.3rem;font-weight:700;color:var(--amber);margin-top:4px}
  </style>
</head>
<body>
<header>
  <h1>☕ Coffee Cafe's Cafe — API Docs</h1>
  <p>Base URL: <code style="background:rgba(255,255,255,.15);padding:2px 8px;border-radius:6px">http://localhost:${PORT}</code> &nbsp;·&nbsp; MongoDB Connected</p>
</header>

<main>
  <div class="card">
    <div class="card-header"><span style="font-size:1.2rem">📋</span><span class="route">Overview</span></div>
    <div class="card-body">
      <div class="info-grid">
        <div class="info-card"><div class="label">Menu Items</div><div class="val">${menuCount}</div></div>
        <div class="info-card"><div class="label">Total Orders</div><div class="val" id="orderCount">${orderCount}</div></div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-header">
      <span class="badge get">GET</span>
      <span class="route">/api/menu</span>
      <span class="desc">Returns all menu items</span>
    </div>
    <div class="card-body">
      <div>
        <div class="label">Response 200</div>
        <pre>{ "success": true, "data": [ { "id": 1, "name": "Masala Chai", "price": 60, "emoji": "☕" }, ... ] }</pre>
      </div>
      <div>
        <button class="try-btn" onclick="tryIt(this, '/api/menu', 'GET')">▶ Try it</button>
        <div class="response-box"><div class="label" style="margin-top:0">Live Response</div><pre></pre></div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-header">
      <span class="badge post">POST</span>
      <span class="route">/api/orders</span>
      <span class="desc">Place a new order</span>
    </div>
    <div class="card-body">
      <div>
        <div class="label">Request Body</div>
        <pre>{
  "customerName": "Vaibhav",
  "items": [
    { "id": 1, "quantity": 2 },
    { "id": 3, "quantity": 1 }
  ]
}</pre>
      </div>
      <div>
        <button class="try-btn" onclick="tryPost(this)">▶ Try it (sample order)</button>
        <div class="response-box"><div class="label" style="margin-top:0">Live Response</div><pre></pre></div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-header">
      <span class="badge get">GET</span>
      <span class="route">/api/orders</span>
      <span class="desc">List all placed orders</span>
    </div>
    <div class="card-body">
      <div>
        <button class="try-btn" onclick="tryIt(this, '/api/orders', 'GET')">▶ Try it</button>
        <div class="response-box"><div class="label" style="margin-top:0">Live Response</div><pre></pre></div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-header">
      <span class="badge get">GET</span>
      <span class="route">/health</span>
      <span class="desc">Health check</span>
    </div>
    <div class="card-body">
      <div>
        <div class="label">Response 200</div>
        <pre>{ "status": "ok", "database": "connected", "service": "Coffee Cafe's Cafe Backend" }</pre>
      </div>
      <div>
        <button class="try-btn" onclick="tryIt(this, '/health', 'GET')">▶ Try it</button>
        <div class="response-box"><div class="label" style="margin-top:0">Live Response</div><pre></pre></div>
      </div>
    </div>
  </div>
</main>

<script>
  async function tryIt(btn, path, method) {
    const box = btn.nextElementSibling;
    const pre = box.querySelector('pre');
    box.style.display = 'block';
    pre.textContent = 'Loading…';
    try {
      const r = await fetch(path, { method });
      const j = await r.json();
      pre.textContent = JSON.stringify(j, null, 2);
    } catch(e) { pre.textContent = 'Error: ' + e.message; }
  }
  async function tryPost(btn) {
    const box = btn.nextElementSibling;
    const pre = box.querySelector('pre');
    box.style.display = 'block';
    pre.textContent = 'Loading…';
    try {
      const r = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: 'DocsTester', items: [{ id: 1, quantity: 1 }, { id: 5, quantity: 1 }] })
      });
      const j = await r.json();
      pre.textContent = JSON.stringify(j, null, 2);
    } catch(e) { pre.textContent = 'Error: ' + e.message; }
  }
</script>
</body>
</html>`);
});

// ─── Start ─────────────────────────────────────────────────────────────────────
connectWithRetry().then(() => {
  app.listen(PORT, () => {
    console.log(`🍵 Coffee Cafe's Cafe backend running on http://localhost:${PORT}`);
  });
});

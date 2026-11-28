const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;

// Allow requests from file:// (null origin) and any localhost port
app.use(cors({
  origin: (origin, callback) => callback(null, true),
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
}));
app.use(express.json());

// ─── Menu Items ────────────────────────────────────────────────────────────────
const menuItems = [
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

// In-memory orders store (will be replaced by DB later)
let orders = [];
let orderIdCounter = 1;

// ─── Routes ────────────────────────────────────────────────────────────────────

// GET  /api/menu  → return all menu items
app.get("/api/menu", (req, res) => {
  res.json({ success: true, data: menuItems });
});

// POST /api/orders  → place a new order
app.post("/api/orders", (req, res) => {
  const { customerName, items } = req.body;

  if (!customerName || !items || items.length === 0) {
    return res
      .status(400)
      .json({ success: false, message: "Customer name and items are required." });
  }

  // Validate each item and calculate total
  let total = 0;
  const orderItems = [];

  for (const ordered of items) {
    const menuItem = menuItems.find((m) => m.id === ordered.id);
    if (!menuItem) {
      return res
        .status(400)
        .json({ success: false, message: `Item with id ${ordered.id} not found.` });
    }
    const qty = ordered.quantity || 1;
    total += menuItem.price * qty;
    orderItems.push({ ...menuItem, quantity: qty, subtotal: menuItem.price * qty });
  }

  const order = {
    orderId: orderIdCounter++,
    customerName,
    items: orderItems,
    total,
    status: "Received",
    placedAt: new Date().toISOString(),
  };

  orders.push(order);

  res.status(201).json({ success: true, message: "Order placed!", data: order });
});

// GET  /api/orders  → list all orders (useful for future admin panel)
app.get("/api/orders", (req, res) => {
  res.json({ success: true, data: orders });
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "Vaibhu's Cafe Backend" });
});

// ─── API Docs ──────────────────────────────────────────────────────────────────
app.get("/docs", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Vaibhu's Cafe – API Docs</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    :root{--brown:#5c3d2e;--amber:#d4873a;--cream:#fdf6ec;--light:#fff9f2;--border:#e8d5be;--muted:#9e7b5a}
    body{font-family:'Segoe UI',system-ui,sans-serif;background:var(--cream);color:var(--brown);padding:0 0 60px}
    header{background:var(--brown);color:#fff;padding:28px 40px}
    header h1{font-size:1.8rem}
    header p{opacity:.7;margin-top:6px;font-size:.95rem}
    .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:.75rem;font-weight:700;margin-right:6px}
    .get{background:#2e7d32;color:#fff}.post{background:#1565c0;color:#fff}.green{background:#e8f5e9;color:#2e7d32}
    main{max-width:860px;margin:36px auto;padding:0 24px;display:flex;flex-direction:column;gap:28px}
    .card{background:var(--light);border:1.5px solid var(--border);border-radius:14px;overflow:hidden;box-shadow:0 4px 20px rgba(92,61,46,.1)}
    .card-header{padding:16px 22px;border-bottom:1.5px solid var(--border);display:flex;align-items:center;gap:12px}
    .route{font-family:monospace;font-size:1rem;font-weight:700}
    .desc{color:var(--muted);font-size:.88rem;margin-left:auto}
    .card-body{padding:20px 22px;display:flex;flex-direction:column;gap:14px}
    .label{font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin-bottom:6px}
    pre{background:#1e1e1e;color:#d4d4d4;padding:16px 18px;border-radius:10px;font-size:.82rem;overflow-x:auto;line-height:1.6}
    .chip{display:inline-flex;align-items:center;gap:6px;background:var(--cream);border:1.5px solid var(--border);border-radius:8px;padding:4px 12px;font-size:.82rem}
    .try-btn{padding:8px 18px;border-radius:8px;border:none;background:var(--amber);color:#fff;font-weight:600;font-size:.85rem;cursor:pointer;transition:background .2s}
    .try-btn:hover{background:#c07530}
    .response-box{display:none;margin-top:12px}
    .response-box pre{background:#0d1117;color:#58a6ff}
    h2{font-size:1rem;color:var(--brown);border-bottom:1.5px solid var(--border);padding-bottom:8px;margin-bottom:4px}
    .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    .info-card{background:var(--cream);border:1.5px solid var(--border);border-radius:10px;padding:14px 16px}
    .info-card .val{font-size:1.3rem;font-weight:700;color:var(--amber);margin-top:4px}
  </style>
</head>
<body>
<header>
  <h1>☕ Vaibhu's Cafe — API Docs</h1>
  <p>Base URL: <code style="background:rgba(255,255,255,.15);padding:2px 8px;border-radius:6px">http://localhost:${PORT}</code> &nbsp;·&nbsp; v1.0.0</p>
</header>

<main>

  <!-- Info -->
  <div class="card">
    <div class="card-header"><span style="font-size:1.2rem">📋</span><span class="route">Overview</span></div>
    <div class="card-body">
      <div class="info-grid">
        <div class="info-card"><div class="label">Menu Items</div><div class="val">${menuItems.length}</div></div>
        <div class="info-card"><div class="label">Total Orders</div><div class="val" id="orderCount">${orders.length}</div></div>
      </div>
    </div>
  </div>

  <!-- GET /api/menu -->
  <div class="card">
    <div class="card-header">
      <span class="badge get">GET</span>
      <span class="route">/api/menu</span>
      <span class="desc">Returns all menu items</span>
    </div>
    <div class="card-body">
      <div>
        <div class="label">Response 200</div>
        <pre>{ "success": true, "data": [ { "id": 1, "name": "Masala Chai", "price": 60, "emoji": "☕", ... }, ... ] }</pre>
      </div>
      <div>
        <button class="try-btn" onclick="tryIt(this, '/api/menu', 'GET')">▶ Try it</button>
        <div class="response-box"><div class="label" style="margin-top:0">Live Response</div><pre></pre></div>
      </div>
    </div>
  </div>

  <!-- POST /api/orders -->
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
        <div class="label">Response 201</div>
        <pre>{
  "success": true,
  "message": "Order placed!",
  "data": {
    "orderId": 1,
    "customerName": "Vaibhav",
    "items": [...],
    "total": 270,
    "status": "Received",
    "placedAt": "2026-11-27T..."
  }
}</pre>
      </div>
      <div>
        <button class="try-btn" onclick="tryPost(this)">▶ Try it (sample order)</button>
        <div class="response-box"><div class="label" style="margin-top:0">Live Response</div><pre></pre></div>
      </div>
    </div>
  </div>

  <!-- GET /api/orders -->
  <div class="card">
    <div class="card-header">
      <span class="badge get">GET</span>
      <span class="route">/api/orders</span>
      <span class="desc">List all placed orders</span>
    </div>
    <div class="card-body">
      <div>
        <div class="label">Response 200</div>
        <pre>{ "success": true, "data": [ { "orderId": 1, "customerName": "...", "total": 270, ... } ] }</pre>
      </div>
      <div>
        <button class="try-btn" onclick="tryIt(this, '/api/orders', 'GET')">▶ Try it</button>
        <div class="response-box"><div class="label" style="margin-top:0">Live Response</div><pre></pre></div>
      </div>
    </div>
  </div>

  <!-- GET /health -->
  <div class="card">
    <div class="card-header">
      <span class="badge get">GET</span>
      <span class="route">/health</span>
      <span class="desc">Health check</span>
    </div>
    <div class="card-body">
      <div>
        <div class="label">Response 200</div>
        <pre>{ "status": "ok", "service": "Vaibhu's Cafe Backend" }</pre>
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
app.listen(PORT, () => {
  console.log(`🍵 Vaibhu's Cafe backend running on http://localhost:${PORT}`);
});

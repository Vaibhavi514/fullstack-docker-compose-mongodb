// Use relative /api when served via Nginx (Docker / EC2 / ALB), or localhost:5000 when opened directly
const API_BASE =
  window.location.protocol === "file:" || ["3000", "5500", "5501"].includes(window.location.port)
    ? "http://localhost:5000/api"
    : "/api";

// ─── State ────────────────────────────────────────────────────────────────────
let menuData = [];
let cart = {}; // { itemId: quantity }

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const menuGrid      = document.getElementById("menuGrid");
const cartItemsEl   = document.getElementById("cartItems");
const cartTotalEl   = document.getElementById("cartTotal");
const placeOrderBtn = document.getElementById("placeOrderBtn");
const customerInput = document.getElementById("customerName");
const modalOverlay  = document.getElementById("modalOverlay");
const modalMessage  = document.getElementById("modalMessage");
const modalClose    = document.getElementById("modalClose");

// ─── Fetch Menu ───────────────────────────────────────────────────────────────
async function loadMenu() {
  try {
    const res  = await fetch(`${API_BASE}/menu`);
    const json = await res.json();
    menuData = json.data;
    renderMenu();
  } catch (err) {
    menuGrid.innerHTML = `<p style="color:red">⚠️ Could not connect to backend. Make sure it's running on port 5000.</p>`;
  }
}

// ─── Render Menu ──────────────────────────────────────────────────────────────
function renderMenu() {
  menuGrid.innerHTML = "";
  menuData.forEach((item) => {
    const qty = cart[item.id] || 0;
    const card = document.createElement("div");
    card.className = "menu-item";
    card.innerHTML = `
      <div class="item-emoji">${item.emoji}</div>
      <div class="item-name">${item.name}</div>
      <div class="item-desc">${item.description}</div>
      <div class="item-footer">
        <span class="item-price">₹${item.price}</span>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <span class="qty-display" id="qty-${item.id}">${qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, +1)">+</button>
        </div>
      </div>
    `;
    menuGrid.appendChild(card);
  });
}

// ─── Quantity ─────────────────────────────────────────────────────────────────
function changeQty(itemId, delta) {
  const current = cart[itemId] || 0;
  const next = Math.max(0, current + delta);
  if (next === 0) delete cart[itemId];
  else cart[itemId] = next;

  // Update qty display without full re-render
  const qtyEl = document.getElementById(`qty-${itemId}`);
  if (qtyEl) qtyEl.textContent = next;

  renderCart();
}

// ─── Shared helper: sync button + hint ───────────────────────────────────────
function syncPlaceButton() {
  const hasName  = customerInput.value.trim() !== "";
  const hasItems = Object.keys(cart).length > 0;
  placeOrderBtn.disabled = !(hasName && hasItems);

  // Show a helpful hint below the button
  let hint = document.getElementById("orderHint");
  if (!hint) {
    hint = document.createElement("p");
    hint.id = "orderHint";
    hint.style.cssText = "font-size:.78rem;color:#9e7b5a;margin-top:8px;text-align:center;min-height:16px";
    placeOrderBtn.after(hint);
  }
  if (!hasItems)       hint.textContent = "Add items from the menu first.";
  else if (!hasName)   hint.textContent = "⬆ Enter your name to place the order.";
  else                 hint.textContent = "";
}

// ─── Render Cart ──────────────────────────────────────────────────────────────
function renderCart() {
  const entries = Object.entries(cart);

  if (entries.length === 0) {
    cartItemsEl.innerHTML = `<p class="empty-cart">Nothing added yet!</p>`;
    cartTotalEl.textContent = "";
    syncPlaceButton();
    return;
  }

  let total = 0;
  cartItemsEl.innerHTML = "";

  entries.forEach(([id, qty]) => {
    const item     = menuData.find((m) => m.id === parseInt(id));
    const subtotal = item.price * qty;
    total += subtotal;

    const row = document.createElement("div");
    row.className = "cart-row";
    row.innerHTML = `
      <span class="cart-row-name">${item.emoji} ${item.name}</span>
      <span class="cart-row-qty">x${qty}</span>
      <span class="cart-row-price">₹${subtotal}</span>
    `;
    cartItemsEl.appendChild(row);
  });

  cartTotalEl.textContent = `Total: ₹${total}`;
  syncPlaceButton();
}

// ─── Re-check button whenever name is typed ───────────────────────────────────
customerInput.addEventListener("input", syncPlaceButton);

// ─── Place Order ──────────────────────────────────────────────────────────────
placeOrderBtn.addEventListener("click", async () => {
  const customerName = customerInput.value.trim();
  if (!customerName) return;

  const items = Object.entries(cart).map(([id, quantity]) => ({
    id: parseInt(id),
    quantity,
  }));

  placeOrderBtn.disabled = true;
  placeOrderBtn.textContent = "Placing…";

  try {
    const res  = await fetch(`${API_BASE}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerName, items }),
    });
    const json = await res.json();

    if (json.success) {
      const order = json.data;
      modalMessage.textContent =
        `Thanks, ${order.customerName}! 🎉 Your order #${order.orderId} is received. ` +
        `Total: ₹${order.total}. We'll serve you shortly!`;
      modalOverlay.classList.remove("hidden");
    } else {
      alert("Error: " + json.message);
    }
  } catch (err) {
    alert("⚠️ Could not reach the backend. Is it running?");
  } finally {
    placeOrderBtn.textContent = "Place Order";
  }
});

// ─── Modal Close ──────────────────────────────────────────────────────────────
modalClose.addEventListener("click", () => {
  modalOverlay.classList.add("hidden");
  cart = {};
  customerInput.value = "";
  renderMenu();
  renderCart();
});

// ─── Init ─────────────────────────────────────────────────────────────────────
loadMenu();

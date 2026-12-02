/* ===== Settings ===== */
const VAT_RATE = 0.10;
const FREE_DELIVERY_MIN = 100;   // free delivery from $100
const DELIVERY_FEE = 5;          // otherwise $5

/* ===== Products (put an image URL in "img" to show a real picture) ===== */
let products = [
  { id:1, name:"Classic Leather Watch", cat:"Watches",  price:45.00, stock:12, icon:"⌚", img:"" },
  { id:2, name:"Sport Digital Watch",   cat:"Watches",  price:29.00, stock:18, icon:"⌚", img:"" },
  { id:3, name:"Women's Handbag",       cat:"Bags",     price:38.50, stock:10, icon:"👜", img:"" },
  { id:4, name:"Travel Backpack",       cat:"Bags",     price:32.00, stock:15, icon:"🎒", img:"" },
  { id:5, name:"Pearl Drop Earrings",   cat:"Earrings", price:14.50, stock:25, icon:"💎", img:"" },
  { id:6, name:"Gold Hoop Earrings",    cat:"Earrings", price:11.00, stock:30, icon:"💎", img:"" },
  { id:7, name:"Running Sneakers",      cat:"Shoes",    price:52.00, stock:14, icon:"👟", img:"" },
  { id:8, name:"High Heel Sandals",     cat:"Shoes",    price:41.00, stock:9,  icon:"👠", img:"" },
];

/* ===== State (saved in localStorage) ===== */
let cart = {};          // { productId: quantity }
let category = "All";
let query = "";
try {
  cart = JSON.parse(localStorage.getItem("sh_cart")) || {};
  const s = JSON.parse(localStorage.getItem("sh_stock"));
  if (s) products.forEach(p => { if (s[p.id] !== undefined) p.stock = s[p.id]; });
} catch (e) {}

/* ===== Helpers ===== */
const $ = id => document.getElementById(id);
const money = n => "$" + n.toFixed(2);
const find = id => products.find(p => p.id === id);

function save() {
  try {
    localStorage.setItem("sh_cart", JSON.stringify(cart));
    localStorage.setItem("sh_stock", JSON.stringify(
      Object.fromEntries(products.map(p => [p.id, p.stock]))
    ));
  } catch (e) {}
}
function toast(msg) {
  $("toastMsg").textContent = msg;
  bootstrap.Toast.getOrCreateInstance($("toast"), { delay: 2000 }).show();
}

/* ===== Show filters and products ===== */
function renderFilters() {
  const cats = ["All", ...new Set(products.map(p => p.cat))];
  $("filters").innerHTML = cats.map(c =>
    `<button class="btn ${c === category ? "btn-primary" : "btn-outline-primary"}" data-cat="${c}">${c}</button>`
  ).join("");
}

function renderProducts() {
  const list = products.filter(p =>
    (category === "All" || p.cat === category) &&
    p.name.toLowerCase().includes(query.toLowerCase())
  );
  $("empty").classList.toggle("d-none", list.length > 0);
  $("products").innerHTML = list.map(p => {
    const left = p.stock - (cart[p.id] || 0);
    return `
    <div class="col-12 col-sm-6 col-lg-3">
      <div class="card card-product h-100 text-center p-3">
        <div class="thumb">${p.img ? `<img src="${p.img}" alt="${p.name}">` : p.icon}</div>
        <div><span class="badge bg-secondary">${p.cat}</span></div>
        <h5 class="mt-2 fw-normal">${p.name}</h5>
        <div class="price">${money(p.price)}</div>
        <p class="text-muted mb-3">In stock: ${left}</p>
        <button class="btn btn-primary mt-auto" data-add="${p.id}" ${left <= 0 ? "disabled" : ""}>
          <i class="bi bi-cart-plus me-1"></i>${left <= 0 ? "Out of stock" : "Add to cart"}
        </button>
      </div>
    </div>`;
  }).join("");
}

/* ===== Cart ===== */
function totals() {
  const subtotal = Object.entries(cart)
    .reduce((s, [id, q]) => s + find(+id).price * q, 0);
  const vat = subtotal * VAT_RATE;
  const delivery = subtotal === 0 ? 0 : (subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE);
  return { subtotal, vat, delivery, total: subtotal + vat + delivery };
}

function renderCart() {
  const ids = Object.keys(cart);
  $("cartCount").textContent = ids.reduce((s, id) => s + cart[id], 0);

  $("cartItems").innerHTML = ids.length ? ids.map(id => {
    const p = find(+id), q = cart[id];
    return `
    <div class="d-flex align-items-center gap-2 border-bottom py-2">
      <div class="fs-2">${p.icon}</div>
      <div class="flex-grow-1">
        <div class="fw-semibold">${p.name}</div>
        <small class="text-muted">${money(p.price)} each</small>
      </div>
      <div class="btn-group btn-group-sm">
        <button class="btn btn-outline-secondary" data-dec="${p.id}">−</button>
        <span class="btn btn-light disabled">${q}</span>
        <button class="btn btn-outline-secondary" data-inc="${p.id}">+</button>
      </div>
      <button class="btn btn-sm btn-outline-danger" data-del="${p.id}"><i class="bi bi-trash"></i></button>
    </div>`;
  }).join("") : `<p class="text-center text-muted mt-4">Your cart is empty.</p>`;

  const t = totals();
  $("subtotal").textContent = money(t.subtotal);
  $("vat").textContent = money(t.vat);
  $("delivery").textContent = t.delivery ? money(t.delivery) : "Free";
  $("total").textContent = money(t.total);
  $("freeNote").textContent = t.subtotal > 0 && t.subtotal < FREE_DELIVERY_MIN
    ? `Add ${money(FREE_DELIVERY_MIN - t.subtotal)} more for free delivery.` : "";
  $("checkoutBtn").disabled = ids.length === 0;
  $("clearBtn").disabled = ids.length === 0;
  save();
}

function refresh() { renderProducts(); renderCart(); }

function addToCart(id) {
  const p = find(id);
  if ((cart[id] || 0) >= p.stock) return toast("Not enough stock.");
  cart[id] = (cart[id] || 0) + 1;
  toast(p.name + " added to cart");
  refresh();
}

function changeQty(id, d) {
  const p = find(id), q = (cart[id] || 0) + d;
  if (q > p.stock) return toast("Not enough stock.");
  if (q <= 0) delete cart[id]; else cart[id] = q;
  refresh();
}

function checkout() {
  const t = totals();
  if (!confirm(`Confirm order? Total: ${money(t.total)}`)) return;
  Object.entries(cart).forEach(([id, q]) => { find(+id).stock -= q; });
  cart = {};
  refresh();
  bootstrap.Offcanvas.getInstance($("cartPanel"))?.hide();
  toast("Order placed! Thank you 🎉");
}

/* ===== Events ===== */
$("filters").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]"); if (!b) return;
  category = b.dataset.cat;
  renderFilters();
  renderProducts();
});

$("products").addEventListener("click", e => {
  const b = e.target.closest("[data-add]");
  if (b) addToCart(+b.dataset.add);
});

$("cartItems").addEventListener("click", e => {
  const inc = e.target.closest("[data-inc]");
  const dec = e.target.closest("[data-dec]");
  const del = e.target.closest("[data-del]");
  if (inc) changeQty(+inc.dataset.inc, 1);
  if (dec) changeQty(+dec.dataset.dec, -1);
  if (del) { delete cart[+del.dataset.del]; refresh(); }
});

$("search").addEventListener("input", e => { query = e.target.value; renderProducts(); });
$("checkoutBtn").addEventListener("click", checkout);
$("clearBtn").addEventListener("click", () => { cart = {}; refresh(); });

/* ===== Start ===== */
renderFilters();
refresh();
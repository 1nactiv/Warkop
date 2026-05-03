const DATA = {
  branches: [
    { id: 'pusat', name: 'Warkopkeun Pusat', area: 'Dekat 63', phone: '6281234567890' },
  ],
  categories: ['Semua', 'Kopi', 'Makanan', 'Snack'],
  menu: [
    { id: 'kopi-susu', name: 'Kopi Susu Gula Aren', price: 12000, category: 'Kopi', image: '☕' },
    { id: 'americano', name: 'Americano', price: 10000, category: 'Kopi', image: '☕' },
    { id: 'kopi-hitam', name: 'Kopi Hitam Tubruk', price: 8000, category: 'Kopi', image: '☕' },
    { id: 'nasi-telur', name: 'Nasi Telur Warkop', price: 15000, category: 'Makanan', image: '🍳' },
    { id: 'mie-goreng', name: 'Indomie Goreng Spesial', price: 14000, category: 'Makanan', image: '🍜' },
    { id: 'nasi-ayam', name: 'Nasi Ayam Geprek', price: 18000, category: 'Makanan', image: '🍗' },
    { id: 'pisang-goreng', name: 'Pisang Goreng', price: 10000, category: 'Snack', image: '🍌' },
    { id: 'roti-bakar', name: 'Roti Bakar Cokelat', price: 12000, category: 'Snack', image: '🍞' },
    { id: 'kentang', name: 'Kentang Goreng', price: 13000, category: 'Snack', image: '🍟' }
  ]
};

const CART_KEY = 'warkopkeun_cart_v1';
const CUSTOMER_KEY = 'warkopkeun_customer_name_v1';
const THEME_KEY = 'warkopkeun_theme_v1';
const LAST_CHECKOUT_KEY = 'warkopkeun_last_checkout_v1';
const CHECKOUT_COOLDOWN_MS = 30_000;
let activeCategory = 'Semua';
let cart = loadCart();

const rupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0
}).format(value);

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || {};
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function saveCustomerName() {
  localStorage.setItem(CUSTOMER_KEY, document.getElementById('customerName').value.trim());
}

function loadCustomerName() {
  document.getElementById('customerName').value = localStorage.getItem(CUSTOMER_KEY) || '';
}

function getSelectedBranch() {
  const branchId = document.getElementById('branchSelect').value;
  return DATA.branches.find((branch) => branch.id === branchId) || DATA.branches[0];
}

function getCartItems() {
  return Object.entries(cart)
    .map(([id, qty]) => ({ ...DATA.menu.find((item) => item.id === id), qty }))
    .filter((item) => item.id && item.qty > 0);
}

function getCartTotal() {
  return getCartItems().reduce((sum, item) => sum + item.price * item.qty, 0);
}

function getCartQty() {
  return getCartItems().reduce((sum, item) => sum + item.qty, 0);
}

function renderBranches() {
  const select = document.getElementById('branchSelect');
  select.innerHTML = DATA.branches.map((branch) =>
    `<option value="${branch.id}">${branch.name} - ${branch.area}</option>`
  ).join('');
}

function renderTabs() {
  const tabs = document.getElementById('categoryTabs');
  tabs.innerHTML = DATA.categories.map((category) => {
    const active = category === activeCategory;
    return `<button class="shrink-0 rounded-full px-4 py-2 text-sm font-bold ${active ? 'bg-amber-950 text-white dark:bg-amber-600' : 'bg-white text-stone-700 border border-orange-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200'}" data-category="${category}">${category}</button>`;
  }).join('');

  tabs.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.category;
      renderTabs();
      renderMenu();
    });
  });
}

function renderMenu() {
  const grid = document.getElementById('menuGrid');
  const items = activeCategory === 'Semua'
    ? DATA.menu
    : DATA.menu.filter((item) => item.category === activeCategory);

  grid.innerHTML = items.map((item) => `
    <article class="flex w-full flex-col gap-3 rounded-3xl border border-orange-100 bg-white p-3 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:w-[calc(50%-0.375rem)] lg:w-[calc(33.333%-0.5rem)]">
      <div class="flex gap-3">
        <div class="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-4xl dark:bg-stone-800" aria-hidden="true">${item.image}</div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">${item.category}</p>
          <h3 class="mt-1 font-black text-stone-900 dark:text-stone-100">${item.name}</h3>
          <p class="mt-1 font-bold text-amber-950 dark:text-amber-100">${rupiah(item.price)}</p>
        </div>
      </div>
      <button class="rounded-2xl bg-amber-950 px-4 py-2 text-sm font-bold text-white active:scale-[0.98] dark:bg-amber-600" data-add="${item.id}">+ Tambah</button>
    </article>
  `).join('');

  grid.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', () => addToCart(button.dataset.add));
  });
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  renderCartBar();
  renderOrderItems();
}

function updateQty(id, qty) {
  if (qty <= 0) delete cart[id];
  else cart[id] = qty;
  saveCart();
  renderCartBar();
  renderOrderItems();
}

function renderCartBar() {
  const qty = getCartQty();
  document.getElementById('cartBar').classList.toggle('hidden', qty === 0);
  document.getElementById('cartItemCount').textContent = `${qty} item`;
  document.getElementById('cartTotal').textContent = rupiah(getCartTotal());
}

function renderOrderItems() {
  const orderItems = document.getElementById('orderItems');
  const items = getCartItems();
  const branch = getSelectedBranch();

  document.getElementById('selectedBranchLabel').textContent = `${branch.name} • ${branch.area}`;
  document.getElementById('modalTotal').textContent = rupiah(getCartTotal());

  if (!items.length) {
    orderItems.innerHTML = '<p class="rounded-2xl bg-stone-50 p-4 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-300">Keranjang masih kosong.</p>';
  } else {
    orderItems.innerHTML = items.map((item) => `
      <div class="flex flex-col gap-3 rounded-2xl border border-stone-100 p-3 dark:border-stone-800 sm:flex-row sm:items-center">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <div class="text-2xl">${item.image}</div>
          <div class="min-w-0 flex-1">
            <p class="font-bold text-stone-900 dark:text-stone-100">${item.name}</p>
            <p class="text-sm text-stone-600 dark:text-stone-400">${rupiah(item.price)} x ${item.qty}</p>
          </div>
        </div>
        <div class="flex items-center justify-end gap-2">
          <button class="h-8 w-8 rounded-full bg-stone-100 font-black dark:bg-stone-800 dark:text-stone-100" data-dec="${item.id}">−</button>
          <span class="w-5 text-center font-bold">${item.qty}</span>
          <button class="h-8 w-8 rounded-full bg-stone-900 font-black text-white dark:bg-amber-600" data-inc="${item.id}">+</button>
        </div>
      </div>
    `).join('');
  }

  orderItems.querySelectorAll('[data-dec]').forEach((button) => {
    button.addEventListener('click', () => updateQty(button.dataset.dec, (cart[button.dataset.dec] || 0) - 1));
  });

  orderItems.querySelectorAll('[data-inc]').forEach((button) => {
    button.addEventListener('click', () => updateQty(button.dataset.inc, (cart[button.dataset.inc] || 0) + 1));
  });

  updateWhatsAppLink();
}

function buildWhatsAppMessage() {
  const branch = getSelectedBranch();
  const customerName = document.getElementById('customerName').value.trim();
  const note = document.getElementById('orderNote').value.trim();
  const items = getCartItems();
  const lines = items.map((item, index) => `${index + 1}. ${item.name} x${item.qty} - ${rupiah(item.price * item.qty)}`).join('\n');

  return `Halo ${branch.name}, saya mau pesan:\n\n${lines}\n\nCatatan:\n${note || '-'}\n\nTotal: ${rupiah(getCartTotal())}\n\nNama: ${customerName || '-'}\nMetode ambil: Dine-in / Takeaway`;
}

function updateWhatsAppLink() {
  const branch = getSelectedBranch();
  const message = buildWhatsAppMessage();
  const link = `https://wa.me/${branch.phone}?text=${encodeURIComponent(message)}`;
  const button = document.getElementById('waCheckoutBtn');

  button.href = link;
  button.classList.toggle('pointer-events-none', getCartQty() === 0);
  button.classList.toggle('opacity-50', getCartQty() === 0);
}

function showCheckoutStatus(message) {
  const status = document.getElementById('checkoutStatus');
  status.textContent = message;
  status.classList.remove('hidden');
}

function hideCheckoutStatus() {
  document.getElementById('checkoutStatus').classList.add('hidden');
}

function validateCheckout() {
  if (getCartQty() === 0) return 'Keranjang masih kosong.';
  if (!document.getElementById('customerName').value.trim()) return 'Isi nama pemesan dulu sebelum order.';

  const lastCheckout = Number(localStorage.getItem(LAST_CHECKOUT_KEY) || 0);
  const remainingMs = CHECKOUT_COOLDOWN_MS - (Date.now() - lastCheckout);
  if (remainingMs > 0) return `Tunggu ${Math.ceil(remainingMs / 1000)} detik sebelum mengirim order lagi.`;

  return '';
}

function handleCheckout(event) {
  event.preventDefault();
  hideCheckoutStatus();

  const error = validateCheckout();
  if (error) {
    showCheckoutStatus(error);
    return;
  }

  if (!confirm('Kirim pesanan ini ke WhatsApp admin? Pastikan item dan cabang sudah benar.')) return;

  localStorage.setItem(LAST_CHECKOUT_KEY, String(Date.now()));
  window.open(document.getElementById('waCheckoutBtn').href, '_blank', 'noopener');
}

function openModal() {
  renderOrderItems();
  document.getElementById('orderModal').classList.remove('hidden');
}

function closeModal() {
  hideCheckoutStatus();
  document.getElementById('orderModal').classList.add('hidden');
}

function cancelOrder() {
  const hasOrder = getCartQty() > 0 || document.getElementById('orderNote').value.trim();
  if (hasOrder && !confirm('Cancel pesanan dan kosongkan keranjang?')) return;

  cart = {};
  hideCheckoutStatus();
  document.getElementById('orderNote').value = '';
  saveCart();
  renderCartBar();
  renderOrderItems();
  closeModal();
}

function applyTheme() {
  const isDark = document.documentElement.classList.contains('dark');
  document.getElementById('themeToggleBtn').textContent = isDark ? '☀️ Light' : '🌙 Dark';
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  applyTheme();
}

function init() {
  renderBranches();
  renderTabs();
  renderMenu();
  renderCartBar();
  loadCustomerName();
  applyTheme();

  document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);
  document.getElementById('reviewBtn').addEventListener('click', openModal);
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  document.getElementById('waCheckoutBtn').addEventListener('click', handleCheckout);
  document.getElementById('orderNote').addEventListener('input', updateWhatsAppLink);
  document.getElementById('customerName').addEventListener('input', () => {
    saveCustomerName();
    updateWhatsAppLink();
  });
  document.getElementById('branchSelect').addEventListener('change', () => {
    renderOrderItems();
    updateWhatsAppLink();
  });
  document.getElementById('cancelOrderBtn').addEventListener('click', cancelOrder);
}

init();

const DATA = {
  branches: [
    { id: 'pusat', name: 'Warkopkeun Pusat', area: 'Dekat 63', phone: '6281211273201' },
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
const ORDER_HISTORY_KEY = 'warkopkeun_order_history_v1';
const USER_ID_KEY = 'warkopkeun_user_id_v1';
const ORDER_FLASH_KEY = 'warkopkeun_order_flash_v1';
const CHECKOUT_COOLDOWN_MS = 30_000;
const TRANSFER_ACCOUNT_TEXT = 'BCA: 1234567890 a.n. Warkopkeun';
const PICKUP_LABELS = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Diantar'
};
const PAYMENT_LABELS = {
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  cash: 'Bayar Langsung'
};
const STATUS_LABELS = {
  pending: 'Menunggu Verifikasi',
  payment_confirmed: 'Konfirmasi Pembayaran Dikirim',
  verified: 'Sudah Diverifikasi Admin',
  paid: 'Pembayaran Diterima Admin',
  cancelled: 'Dibatalkan'
};

let activeCategory = 'Semua';
let cart = loadCart();
let qrisTimerInterval = null;
let qrisTimerEndsAt = 0;
let qrisActiveOrderId = '';
let qrisManualWhatsappUrl = '#';

const rupiah = (value) => `Rp ${Number(value).toLocaleString('id-ID')}`;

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

function getOrCreateUserId() {
  let userId = localStorage.getItem(USER_ID_KEY);
  if (!userId) {
    userId = `usr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    localStorage.setItem(USER_ID_KEY, userId);
  }
  return userId;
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

function getPickupMethod() {
  return document.getElementById('pickupMethod').value || 'dine-in';
}

function getDeliveryAddress() {
  return document.getElementById('deliveryAddress').value.trim();
}

function getPaymentMethod() {
  return document.getElementById('paymentMethod').value || 'cash';
}

function getPaymentStatus(paymentMethod) {
  if (paymentMethod === 'qris' || paymentMethod === 'transfer') return 'Menunggu pembayaran';
  return 'Bayar saat pengambilan';
}

function generateOrderId(date = new Date()) {
  const yymmdd = `${String(date.getFullYear()).slice(-2)}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const uniquePart = `${Date.now().toString().slice(-8)}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  return `WKP-${yymmdd}-${uniquePart}`;
}

function formatOrderTimestamp(date) {
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).replace(/:/g, '.');
}

function formatStatusTimestamp(value) {
  const date = new Date(value || Date.now());
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).replace(/:/g, '.');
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

function updateOptionButtons(selector, activeValue, attrName) {
  document.querySelectorAll(selector).forEach((button) => {
    const isActive = button.dataset[attrName] === activeValue;
    button.classList.toggle('bg-cyan-600', isActive);
    button.classList.toggle('ring-2', isActive);
    button.classList.toggle('ring-cyan-300', isActive);
    button.classList.toggle('bg-slate-700', !isActive);
  });
}

function toggleDeliveryAddress(show) {
  const wrap = document.getElementById('deliveryAddressWrap');
  const input = document.getElementById('deliveryAddress');

  if (show) {
    wrap.classList.remove('hidden');
    requestAnimationFrame(() => {
      wrap.classList.remove('max-h-0', 'opacity-0');
      wrap.classList.add('max-h-40', 'opacity-100');
    });
    input.required = true;
  } else {
    wrap.classList.add('max-h-0', 'opacity-0');
    wrap.classList.remove('max-h-40', 'opacity-100');
    input.required = false;
    input.value = '';
    setTimeout(() => {
      if (getPickupMethod() !== 'delivery') wrap.classList.add('hidden');
    }, 300);
  }
}

function setTransferAccordion(open) {
  const content = document.getElementById('transferInfoContent');
  const icon = document.getElementById('transferToggleIcon');
  content.classList.toggle('hidden', !open);
  icon.textContent = open ? '▲' : '▼';
}

function handlePickupSelect(method) {
  document.getElementById('pickupMethod').value = method;
  updateOptionButtons('.pickup-option', method, 'pickup');
  toggleDeliveryAddress(method === 'delivery');
  updateWhatsAppLink();
}

function handlePaymentSelect(method) {
  document.getElementById('paymentMethod').value = method;
  updateOptionButtons('.payment-option', method, 'payment');

  const transferWrap = document.getElementById('transferInfoWrap');
  const qrisInfo = document.getElementById('qrisInfo');

  transferWrap.classList.toggle('hidden', method !== 'transfer');
  qrisInfo.classList.toggle('hidden', method !== 'qris');

  if (method !== 'transfer') setTransferAccordion(false);
  updateWhatsAppLink();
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

function createOrderSnapshot() {
  const branch = getSelectedBranch();
  const customerName = document.getElementById('customerName').value.trim();
  const note = document.getElementById('orderNote').value.trim();
  const pickupMethod = getPickupMethod();
  const deliveryAddress = getDeliveryAddress();
  const paymentMethod = getPaymentMethod();
  const paymentStatus = getPaymentStatus(paymentMethod);
  const now = new Date();
  const nowIso = now.toISOString();
  const items = getCartItems().map((item) => ({
    id: item.id,
    name: item.name,
    price: item.price,
    qty: item.qty,
    subtotal: item.price * item.qty
  }));

  return {
    id: generateOrderId(now),
    createdAt: nowIso,
    timestamp: formatOrderTimestamp(now),
    branch: { id: branch.id, name: branch.name, area: branch.area, phone: branch.phone },
    customerName: customerName || '-',
    note: note || '-',
    pickupMethod,
    pickupLabel: PICKUP_LABELS[pickupMethod],
    deliveryAddress: pickupMethod === 'delivery' ? deliveryAddress : '',
    paymentMethod,
    paymentLabel: PAYMENT_LABELS[paymentMethod],
    paymentStatus,
    paymentConfirmationNote: '',
    transferAccount: paymentMethod === 'transfer' ? TRANSFER_ACCOUNT_TEXT : '',
    items,
    total: items.reduce((sum, item) => sum + item.subtotal, 0),
    status: 'pending',
    statusLabel: STATUS_LABELS.pending,
    lastUpdated: nowIso,
    waOpened: false,
    userId: getOrCreateUserId()
  };
}

function generateWhatsAppMessage(order = createOrderSnapshot()) {
  const separator = '━━━━━━━━━━━━━━━━━━━━';
  const lines = order.items.map((item) => `• *${item.name}* x${item.qty} — *\`${rupiah(item.subtotal)}\`*`).join('\n');
  const addressSection = order.pickupMethod === 'delivery'
    ? `\n• Alamat: ${order.deliveryAddress || '-'}`
    : '';
  const transferSection = order.paymentMethod === 'transfer'
    ? `\n• Rekening: ${order.transferAccount}`
    : '';

  return `🧾 *ORDER BARU — WARKOPKEUN*\n${separator}\nID Order: *#${order.id}*\nWaktu: \`${order.timestamp}\`\nCabang: *${order.branch.name}*\n${separator}\n📋 *DAFTAR PESANAN:*\n${lines || '-'}\n📝 *CATATAN KHUSUS:*\n${order.note}\n🚚 *PENGAMBILAN:*\n• Metode: *${order.pickupLabel}*${addressSection}\n💳 *PEMBAYARAN:*\n• Metode: *${order.paymentLabel}*\n• Status: *${order.paymentStatus}*${transferSection}\n💰 *RINGKASAN:*\n• Total: *\`${rupiah(order.total)}\`*\n• Nama: *${order.customerName}*\n${separator}\n⚠️ Pesanan ini otomatis dibuat dari web katalog.\n✅ Order valid setelah dibalas oleh admin.`;
}

function generatePaymentConfirmationMessage(order) {
  const timestamp = formatOrderTimestamp(new Date());
  return `📌 *KONFIRMASI PEMBAYARAN*\n━━━━━━━━━━━━━━━━━━━━\nOrder ID: *#${order.id}*\nMetode: *${order.paymentLabel || PAYMENT_LABELS[order.paymentMethod] || 'QRIS'}*\nNominal: *\`${rupiah(order.total)}\`*\nWaktu Bayar: \`${timestamp}\`\nSaya sudah melakukan pembayaran. Mohon diverifikasi.\n━━━━━━━━━━━━━━━━━━━━\n💡 Admin akan cek mutasi dan konfirmasi ulang.`;
}

function hydrateOrder(order) {
  const createdAt = order.createdAt || new Date().toISOString();
  const rawStatus = order.status || 'pending';
  const safeStatus = rawStatus === 'paid' ? 'verified' : rawStatus;
  return {
    ...order,
    pickupLabel: order.pickupLabel || PICKUP_LABELS[order.pickupMethod] || order.method || '-',
    paymentLabel: order.paymentLabel || PAYMENT_LABELS[order.paymentMethod] || '-',
    paymentStatus: order.paymentStatus || (order.paymentMethod === 'cash' ? 'Bayar saat pengambilan' : 'Menunggu pembayaran'),
    status: safeStatus,
    statusLabel: STATUS_LABELS[safeStatus] || 'Menunggu Verifikasi',
    lastUpdated: order.lastUpdated || createdAt,
    waOpened: typeof order.waOpened === 'boolean' ? order.waOpened : true,
    userId: order.userId || getOrCreateUserId()
  };
}

function loadOrderHistory() {
  try {
    return (JSON.parse(localStorage.getItem(ORDER_HISTORY_KEY)) || []).map(hydrateOrder);
  } catch {
    return [];
  }
}

function saveOrderHistory(history) {
  localStorage.setItem(ORDER_HISTORY_KEY, JSON.stringify(history));
}

function saveInvoice(order, overrides = {}) {
  const history = loadOrderHistory();
  const nowIso = new Date().toISOString();
  const invoice = hydrateOrder({
    ...order,
    waOpened: false,
    status: order.status || 'pending',
    lastUpdated: nowIso,
    ...overrides
  });

  saveOrderHistory([invoice, ...history.filter((item) => item.id !== invoice.id)].slice(0, 50));
  return invoice;
}

function updateOrderInvoice(orderId, updates) {
  const history = loadOrderHistory();
  const nowIso = new Date().toISOString();
  const nextHistory = history.map((order) => {
    if (order.id !== orderId) return order;
    return hydrateOrder({
      ...order,
      ...updates,
      lastUpdated: updates.lastUpdated || nowIso
    });
  });
  saveOrderHistory(nextHistory);
  return nextHistory.find((order) => order.id === orderId) || null;
}

function updateWhatsAppLink() {
  const branch = getSelectedBranch();
  const message = generateWhatsAppMessage();
  const encodedMessage = encodeURIComponent(message);
  const link = `https://wa.me/${branch.phone}?text=${encodedMessage}`;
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
  if (getPickupMethod() === 'delivery' && !getDeliveryAddress()) return 'Isi alamat lengkap dulu untuk pesanan delivery.';

  const lastCheckout = Number(localStorage.getItem(LAST_CHECKOUT_KEY) || 0);
  const remainingMs = CHECKOUT_COOLDOWN_MS - (Date.now() - lastCheckout);
  if (remainingMs > 0) return `Tunggu ${Math.ceil(remainingMs / 1000)} detik sebelum mengirim order lagi.`;

  return '';
}

function resetOrderForm() {
  cart = {};
  document.getElementById('orderNote').value = '';
  document.getElementById('deliveryAddress').value = '';
  handlePickupSelect('dine-in');
  handlePaymentSelect('cash');
  saveCart();
  renderCartBar();
  renderOrderItems();
}

function trackWhatsAppOpen(whatsappUrl) {
  return new Promise((resolve) => {
    const popup = window.open(whatsappUrl, '_blank', 'noopener');

    if (popup) {
      try {
        popup.focus?.();
      } catch {
        // noop
      }
    }

    resolve(Boolean(popup));
  });
}

async function handleCheckout(event) {
  event.preventDefault();
  hideCheckoutStatus();

  const error = validateCheckout();
  if (error) {
    showCheckoutStatus(error);
    return;
  }

  if (!confirm('Kirim pesanan ini ke WhatsApp admin? Pastikan item dan cabang sudah benar.')) return;

  const order = createOrderSnapshot();
  const message = generateWhatsAppMessage(order);
  const whatsappUrl = `https://wa.me/${order.branch.phone}?text=${encodeURIComponent(message)}`;
  const waOpened = await trackWhatsAppOpen(whatsappUrl);

  saveInvoice(order, { whatsappUrl, waOpened });
  localStorage.setItem(LAST_CHECKOUT_KEY, String(Date.now()));
  sessionStorage.setItem(ORDER_FLASH_KEY, `Invoice #${order.id} tersimpan. Status masih menunggu konfirmasi admin.`);

  // Phase 2 preparation: aktifkan setelah backend / PSP QRIS siap.
  // if (order.paymentMethod === 'qris') showQRISModal('/path/to/qris.png', order.total, order.id);

  resetOrderForm();
  closeModal();
  window.location.href = 'riwayat-pemesanan.html';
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
  const hasOrder = getCartQty() > 0 || document.getElementById('orderNote').value.trim() || getDeliveryAddress();
  if (hasOrder && !confirm('Cancel pesanan dan kosongkan keranjang?')) return;

  hideCheckoutStatus();
  resetOrderForm();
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

function showQRISModal(qrCodeUrl, amount, orderId) {
  const modal = document.getElementById('qrisModal');
  const image = document.getElementById('qrisImage');
  const placeholder = document.getElementById('qrisPlaceholder');
  const amountLabel = document.getElementById('qrisAmount');
  const orderLabel = document.getElementById('qrisOrderId');
  const timerLabel = document.getElementById('qrisTimer');
  const manualButton = document.getElementById('manualConfirmBtn');
  const history = loadOrderHistory();
  const order = history.find((item) => item.id === orderId);

  if (!order) return;

  qrisActiveOrderId = orderId;
  qrisManualWhatsappUrl = order.whatsappUrl || '#';
  qrisTimerEndsAt = Date.now() + (5 * 60 * 1000);

  amountLabel.textContent = rupiah(amount);
  orderLabel.textContent = `#${orderId}`;
  timerLabel.textContent = '05:00';
  manualButton.classList.add('hidden');
  image.classList.toggle('hidden', !qrCodeUrl);
  placeholder.classList.toggle('hidden', Boolean(qrCodeUrl));
  if (qrCodeUrl) image.src = qrCodeUrl;

  modal.classList.remove('hidden');
  modal.classList.add('flex');

  clearInterval(qrisTimerInterval);
  qrisTimerInterval = setInterval(() => {
    const remainingMs = qrisTimerEndsAt - Date.now();
    if (remainingMs <= 0) {
      clearInterval(qrisTimerInterval);
      timerLabel.textContent = '00:00';
      manualButton.classList.remove('hidden');
      return;
    }

    const totalSeconds = Math.ceil(remainingMs / 1000);
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    timerLabel.textContent = `${minutes}:${seconds}`;
  }, 1000);
}

function closeQRISModal() {
  clearInterval(qrisTimerInterval);
  document.getElementById('qrisModal').classList.add('hidden');
  document.getElementById('qrisModal').classList.remove('flex');
}

async function confirmQRISPayment(orderId) {
  const history = loadOrderHistory();
  const order = history.find((item) => item.id === orderId);
  if (!order) return;

  const updatedOrder = updateOrderInvoice(orderId, {
    status: 'payment_confirmed',
    paymentStatus: 'Konfirmasi pembayaran dikirim user',
    paymentConfirmationNote: '✅ User mengirim konfirmasi pembayaran via WA',
    lastUpdated: new Date().toISOString()
  });

  const message = generatePaymentConfirmationMessage(updatedOrder || order);
  const confirmationUrl = `https://wa.me/${order.branch.phone}?text=${encodeURIComponent(message)}`;
  const waOpened = await trackWhatsAppOpen(confirmationUrl);

  updateOrderInvoice(orderId, {
    waOpened,
    whatsappUrl: order.whatsappUrl,
    confirmationWhatsappUrl: confirmationUrl,
    lastUpdated: new Date().toISOString()
  });

  closeQRISModal();
  showCheckoutStatus(`Konfirmasi pembayaran untuk order #${orderId} sudah diarahkan ke WhatsApp admin.`);
}

function initOrderControls() {
  document.querySelectorAll('.pickup-option').forEach((button) => {
    button.addEventListener('click', () => handlePickupSelect(button.dataset.pickup));
  });

  document.querySelectorAll('.payment-option').forEach((button) => {
    button.addEventListener('click', () => handlePaymentSelect(button.dataset.payment));
  });

  document.getElementById('deliveryAddress').addEventListener('input', updateWhatsAppLink);
  document.getElementById('transferToggleBtn').addEventListener('click', () => {
    const isHidden = document.getElementById('transferInfoContent').classList.contains('hidden');
    setTransferAccordion(isHidden);
  });

  document.getElementById('closeQRISModalBtn').addEventListener('click', closeQRISModal);
  document.getElementById('qrisBackdrop').addEventListener('click', closeQRISModal);
  document.getElementById('confirmQRISBtn').addEventListener('click', () => confirmQRISPayment(qrisActiveOrderId));
  document.getElementById('manualConfirmBtn').addEventListener('click', () => {
    if (qrisManualWhatsappUrl && qrisManualWhatsappUrl !== '#') window.open(qrisManualWhatsappUrl, '_blank', 'noopener');
  });

  handlePickupSelect('dine-in');
  handlePaymentSelect('cash');
}

function init() {
  getOrCreateUserId();
  renderBranches();
  renderTabs();
  renderMenu();
  renderCartBar();
  loadCustomerName();
  applyTheme();
  initOrderControls();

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

window.WarkopkeunApp = {
  generateOrderId,
  loadOrderHistory,
  saveOrderHistory,
  updateOrderInvoice,
  confirmQRISPayment,
  generatePaymentConfirmationMessage,
  formatStatusTimestamp,
  STATUS_LABELS
};

init();

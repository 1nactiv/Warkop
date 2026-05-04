const DATA = {
  branches: [
    { id: 'pusat', name: 'Warkopkeun Pusat', area: 'Dekat 63', phone: '6281211273201' }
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
const STATIC_QRIS_PATH = 'public/qris-warkopkeun.jpg';
const PICKUP_LABELS = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Diantar'
};
const PAYMENT_LABELS = {
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  cash: 'Tunai'
};
const CUSTOMIZATION_OPTIONS = {
  sugar: ['Normal', 'Setengah', 'Tanpa', 'Extra Manis'],
  spicy: ['Tidak Pedas', 'Sedang', 'Pedas', 'Extra Pedas']
};

let activeCategory = 'Semua';
let cart = [];
let customizeState = {
  item: null,
  customizations: { sugar: null, spicy: null, notes: '' }
};
let toastTimer = null;
let modalTimer = null;
let lastAnimatedCartLineKey = '';

const rupiah = (value) => `Rp ${Number(value).toLocaleString('id-ID')}`;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

function getDefaultCustomizations(category = '') {
  if (category === 'Kopi' || category === 'Non-Kopi') {
    return { sugar: CUSTOMIZATION_OPTIONS.sugar[0], spicy: null, notes: '' };
  }

  if (category === 'Makanan') {
    return { sugar: null, spicy: CUSTOMIZATION_OPTIONS.spicy[0], notes: '' };
  }

  return { sugar: null, spicy: null, notes: '' };
}

function normalizeCustomizations(customizations = {}, category = '') {
  const defaults = getDefaultCustomizations(category);
  return {
    sugar: typeof customizations.sugar === 'string' ? customizations.sugar : defaults.sugar,
    spicy: typeof customizations.spicy === 'string' ? customizations.spicy : defaults.spicy,
    notes: typeof customizations.notes === 'string' ? customizations.notes.trim() : ''
  };
}

function buildCustomizationKey(customizations = {}) {
  return JSON.stringify({
    sugar: customizations.sugar || null,
    spicy: customizations.spicy || null,
    notes: (customizations.notes || '').trim()
  });
}

function getCartLineKey(item) {
  return `${item.id}::${buildCustomizationKey(item.customizations)}`;
}

function getCustomizationMeta(category = '') {
  if (category === 'Kopi' || category === 'Non-Kopi') {
    return { type: 'sugar', label: 'Tingkat Gula', options: CUSTOMIZATION_OPTIONS.sugar };
  }

  if (category === 'Makanan') {
    return { type: 'spicy', label: 'Tingkat Pedas', options: CUSTOMIZATION_OPTIONS.spicy };
  }

  return null;
}

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function migrateLegacyCart(rawCart = loadCart()) {
  const nextCart = [];

  if (Array.isArray(rawCart)) {
    rawCart.forEach((entry) => {
      if (!entry || !entry.id) return;
      const menuItem = DATA.menu.find((item) => item.id === entry.id);
      const category = entry.category || menuItem?.category || '';
      nextCart.push({
        id: entry.id,
        name: entry.name || menuItem?.name || 'Menu',
        image: entry.image || menuItem?.image || '🛒',
        category,
        basePrice: Number(entry.basePrice ?? entry.price ?? menuItem?.price ?? 0),
        qty: Math.max(1, Number(entry.qty) || 1),
        customizations: normalizeCustomizations(entry.customizations, category)
      });
    });
  } else if (rawCart && typeof rawCart === 'object') {
    Object.entries(rawCart).forEach(([id, qty]) => {
      const menuItem = DATA.menu.find((item) => item.id === id);
      if (!menuItem || Number(qty) <= 0) return;
      nextCart.push({
        id: menuItem.id,
        name: menuItem.name,
        image: menuItem.image,
        category: menuItem.category,
        basePrice: menuItem.price,
        qty: Number(qty),
        customizations: normalizeCustomizations({}, menuItem.category)
      });
    });
  }

  return nextCart.filter((item) => item.id && item.qty > 0);
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    return true;
  } catch {
    showToast('⚠️ Keranjang gagal disimpan di perangkat');
    return false;
  }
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
  return cart.map((item) => {
    const menuItem = DATA.menu.find((menu) => menu.id === item.id) || {};
    const category = item.category || menuItem.category || '';
    const basePrice = Number(item.basePrice ?? menuItem.price ?? 0);
    const qty = Math.max(1, Number(item.qty) || 1);
    const customizations = normalizeCustomizations(item.customizations, category);
    return {
      id: item.id,
      name: item.name || menuItem.name || 'Menu',
      image: item.image || menuItem.image || '🛒',
      category,
      basePrice,
      price: basePrice,
      qty,
      subtotal: basePrice * qty,
      customizations,
      lineKey: getCartLineKey({ id: item.id, customizations })
    };
  }).filter((item) => item.id && item.qty > 0);
}

function getCartTotal() {
  return getCartItems().reduce((sum, item) => sum + item.subtotal, 0);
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

function renderBranches() {
  const select = document.getElementById('branchSelect');
  select.innerHTML = DATA.branches.map((branch) => `<option value="${branch.id}">${branch.name} - ${branch.area}</option>`).join('');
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
  const items = activeCategory === 'Semua' ? DATA.menu : DATA.menu.filter((item) => item.category === activeCategory);

  grid.innerHTML = items.map((item) => `
    <article class="menu-card flex w-full cursor-pointer flex-col gap-3 rounded-3xl border border-orange-100 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-within:ring-2 focus-within:ring-amber-300 dark:border-stone-800 dark:bg-stone-900 sm:w-[calc(50%-0.375rem)] lg:w-[calc(33.333%-0.5rem)]" data-menu-id="${item.id}" role="button" tabindex="0" aria-label="Kustomisasi ${escapeHtml(item.name)}">
      <div class="flex gap-3">
        <div class="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-4xl dark:bg-stone-800" aria-hidden="true">${item.image}</div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">${item.category}</p>
          <h3 class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(item.name)}</h3>
          <p class="mt-1 font-bold text-amber-950 dark:text-amber-100">${rupiah(item.price)}</p>
        </div>
      </div>
      <button class="min-h-[44px] rounded-2xl bg-amber-950 px-4 py-2 text-sm font-bold text-white transition-transform duration-150 motion-reduce:transition-none active:scale-95 dark:bg-amber-600" data-add="${item.id}" type="button">+ Tambah</button>
    </article>
  `).join('');

  grid.querySelectorAll('[data-menu-id]').forEach((card) => {
    const open = () => {
      const menuItem = DATA.menu.find((item) => item.id === card.dataset.menuId);
      if (menuItem) openCustomizeModal(menuItem);
    };

    card.addEventListener('click', open);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });

  grid.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const menuItem = DATA.menu.find((item) => item.id === button.dataset.add);
      if (menuItem) openCustomizeModal(menuItem);
    });
  });
}

function updateQty(lineKey, qty) {
  const index = cart.findIndex((item) => getCartLineKey(item) === lineKey);
  if (index < 0) return;

  if (qty <= 0) cart.splice(index, 1);
  else cart[index].qty = qty;

  saveCart();
  renderCartBar();
  renderOrderItems();
}

function renderCartBar() {
  const qty = getCartQty();
  document.getElementById('cartBar').classList.toggle('hidden', qty === 0);
  document.getElementById('cartItemCount').textContent = `${qty} item`;
  document.getElementById('cartTotal').textContent = rupiah(getCartTotal());

  const badge = document.getElementById('cartBadge');
  if (badge) {
    badge.textContent = String(qty);
    badge.classList.toggle('hidden', qty === 0);
  }
}

function getCustomizationSummaryParts(customizations = {}) {
  const parts = [];
  if (customizations.sugar) parts.push(`Gula: ${customizations.sugar}`);
  if (customizations.spicy) parts.push(`Pedas: ${customizations.spicy}`);
  if (customizations.notes) parts.push(`Catatan: ${customizations.notes}`);
  return parts;
}

function formatCartItemForUI(item) {
  const parts = getCustomizationSummaryParts(item.customizations);
  return `${item.name}${parts.length ? ` (${parts.join(', ')})` : ''} x${item.qty}`;
}

function showToast(message = '✓ Ditambahkan ke keranjang') {
  const toast = document.getElementById('cartToast');
  if (!toast) return;

  const label = toast.querySelector('div');
  if (label) label.textContent = message;

  toast.classList.remove('opacity-0', 'translate-y-4');
  toast.classList.add('opacity-100', 'translate-y-0');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-4');
    toast.classList.remove('opacity-100', 'translate-y-0');
  }, 2200);
}

function triggerBadgeBounce() {
  const badge = document.getElementById('cartBadge');
  if (!badge || badge.classList.contains('hidden') || prefersReducedMotion()) return;

  badge.classList.remove('animate-bounce');
  // Force reflow supaya animasi bisa dipicu ulang 1x.
  void badge.offsetWidth;
  badge.classList.add('animate-bounce');

  window.setTimeout(() => {
    badge.classList.remove('animate-bounce');
  }, 700);
}

function animateNewCartItem() {
  if (!lastAnimatedCartLineKey || prefersReducedMotion()) return;

  const card = document.querySelector(`[data-cart-item="${CSS.escape(lastAnimatedCartLineKey)}"]`);
  if (!card) return;

  card.classList.add('opacity-0', 'translate-x-3');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      card.classList.add('transition-all', 'duration-200', 'motion-reduce:transition-none');
      card.classList.remove('opacity-0', 'translate-x-3');
    });
  });

  window.setTimeout(() => {
    card.classList.remove('transition-all', 'duration-200');
  }, 260);

  lastAnimatedCartLineKey = '';
}

function toggleModal(show) {
  const modal = document.getElementById('orderModal');
  const backdrop = document.getElementById('modalBackdrop');
  const panel = document.getElementById('orderModalPanel');
  if (!modal || !backdrop || !panel) return;

  clearTimeout(modalTimer);

  if (show) {
    modal.classList.remove('hidden');
    requestAnimationFrame(() => {
      modal.classList.remove('pointer-events-none', 'opacity-0');
      modal.classList.add('opacity-100');
      backdrop.classList.remove('opacity-0');
      backdrop.classList.add('opacity-100');
      panel.classList.remove('translate-y-8');
      panel.classList.add('translate-y-0');
    });
    return;
  }

  modal.classList.add('pointer-events-none', 'opacity-0');
  modal.classList.remove('opacity-100');
  backdrop.classList.add('opacity-0');
  backdrop.classList.remove('opacity-100');
  panel.classList.add('translate-y-8');
  panel.classList.remove('translate-y-0');

  modalTimer = window.setTimeout(() => {
    if (modal.classList.contains('opacity-0')) modal.classList.add('hidden');
  }, prefersReducedMotion() ? 0 : 220);
}

function renderCustomizeOptions() {
  const optionMeta = getCustomizationMeta(customizeState.item?.category || '');
  const section = document.getElementById('customizePrimaryOptionSection');
  const title = document.getElementById('customizeOptionTitle');
  const list = document.getElementById('customizePrimaryOptionList');

  if (!optionMeta) {
    section.classList.add('hidden');
    list.innerHTML = '';
    return;
  }

  section.classList.remove('hidden');
  title.textContent = optionMeta.label;
  list.innerHTML = optionMeta.options.map((option) => {
    const active = customizeState.customizations[optionMeta.type] === option;
    return `
      <button
        type="button"
        data-customize-type="${optionMeta.type}"
        data-customize-value="${escapeHtml(option)}"
        class="customize-pill min-h-[44px] rounded-2xl border px-3 py-3 text-sm font-bold transition ${active
          ? 'border-amber-950 bg-amber-950 text-white ring-2 ring-amber-200 dark:border-amber-500 dark:bg-amber-600 dark:ring-amber-900/60'
          : 'border-stone-200 bg-white text-stone-700 hover:border-amber-300 hover:bg-amber-50 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200 dark:hover:border-amber-600 dark:hover:bg-stone-800'}"
      >${escapeHtml(option)}</button>
    `;
  }).join('');

  list.querySelectorAll('[data-customize-type]').forEach((button) => {
    button.addEventListener('click', () => selectCustomization(button.dataset.customizeType, button.dataset.customizeValue));
  });
}

function openCustomizeModal(item) {
  if (!item) return;

  customizeState = {
    item,
    customizations: getDefaultCustomizations(item.category)
  };

  document.getElementById('customizeCategory').textContent = item.category || 'Kustomisasi Menu';
  document.getElementById('customizeEmoji').textContent = item.image || '🛒';
  document.getElementById('customizeTitle').textContent = item.name;
  document.getElementById('customizePrice').textContent = rupiah(item.price);
  document.getElementById('customizeNotes').value = '';
  document.getElementById('confirmCustomizeBtn').textContent = `Tambah ke Keranjang (${rupiah(item.price)})`;

  renderCustomizeOptions();

  const modal = document.getElementById('customizeModal');
  const panel = document.getElementById('customizePanel');
  modal.classList.remove('hidden');

  requestAnimationFrame(() => {
    modal.classList.remove('pointer-events-none', 'opacity-0');
    modal.classList.add('opacity-100');
    panel.classList.remove('translate-y-8');
    panel.classList.add('translate-y-0');
  });
}

function closeCustomizeModal() {
  const modal = document.getElementById('customizeModal');
  const panel = document.getElementById('customizePanel');
  modal.classList.add('pointer-events-none', 'opacity-0');
  modal.classList.remove('opacity-100');
  panel.classList.add('translate-y-8');
  panel.classList.remove('translate-y-0');

  setTimeout(() => {
    if (modal.classList.contains('opacity-0')) modal.classList.add('hidden');
  }, 220);
}

function selectCustomization(type, value) {
  if (!customizeState.item) return;
  customizeState.customizations[type] = value;
  renderCustomizeOptions();
}

function confirmAddToCart() {
  if (!customizeState.item) return;

  const notes = document.getElementById('customizeNotes').value.trim();
  const item = customizeState.item;
  const customizations = normalizeCustomizations({ ...customizeState.customizations, notes }, item.category);

  const cartItem = {
    id: item.id,
    name: item.name,
    image: item.image,
    category: item.category,
    basePrice: item.price,
    qty: 1,
    customizations
  };

  const existingIndex = cart.findIndex((entry) => entry.id === cartItem.id && buildCustomizationKey(entry.customizations) === buildCustomizationKey(cartItem.customizations));
  if (existingIndex >= 0) {
    cart[existingIndex].qty += 1;
    lastAnimatedCartLineKey = getCartLineKey(cart[existingIndex]);
  } else {
    cart.push(cartItem);
    lastAnimatedCartLineKey = getCartLineKey(cartItem);
  }

  saveCart();
  renderCartBar();
  triggerBadgeBounce();
  renderOrderItems();
  updateWhatsAppMessage();
  closeCustomizeModal();
  showToast('✓ Ditambahkan ke keranjang');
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

function handlePickupSelect(method) {
  document.getElementById('pickupMethod').value = method;
  updateOptionButtons('.pickup-option', method, 'pickup');
  toggleDeliveryAddress(method === 'delivery');
  updateWhatsAppLink();
}

function handlePaymentSelect(method) {
  document.getElementById('paymentMethod').value = method;
  updateOptionButtons('.payment-option', method, 'payment');

  const qrisInfo = document.getElementById('qrisStaticInfo');
  const transferInfo = document.getElementById('transferStaticInfo');

  if (qrisInfo) qrisInfo.classList.toggle('hidden', method !== 'qris');
  if (transferInfo) transferInfo.classList.toggle('hidden', method !== 'transfer');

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
      <div data-cart-item="${escapeHtml(item.lineKey)}" class="flex flex-col gap-3 rounded-2xl border border-stone-100 p-3 dark:border-stone-800 sm:flex-row sm:items-center motion-reduce:transform-none">
        <div class="flex min-w-0 flex-1 items-center gap-3">
          <div class="text-2xl">${item.image}</div>
          <div class="min-w-0 flex-1">
            <p class="font-bold text-stone-900 dark:text-stone-100">${escapeHtml(item.name)}</p>
            <p class="mt-1 text-sm text-stone-600 dark:text-stone-400">${escapeHtml(formatCartItemForUI(item))}</p>
            <p class="mt-1 text-sm font-semibold text-amber-900 dark:text-amber-200">${rupiah(item.basePrice)} x ${item.qty} = ${rupiah(item.subtotal)}</p>
          </div>
        </div>
        <div class="flex items-center justify-end gap-2">
          <button class="h-11 w-11 rounded-full bg-stone-100 font-black transition-transform duration-150 motion-reduce:transition-none active:scale-95 dark:bg-stone-800 dark:text-stone-100" data-dec="${escapeHtml(item.lineKey)}" type="button">−</button>
          <span class="w-7 text-center font-bold">${item.qty}</span>
          <button class="h-11 w-11 rounded-full bg-stone-900 font-black text-white transition-transform duration-150 motion-reduce:transition-none active:scale-95 dark:bg-amber-600" data-inc="${escapeHtml(item.lineKey)}" type="button">+</button>
        </div>
      </div>
    `).join('');
  }

  orderItems.querySelectorAll('[data-dec]').forEach((button) => {
    const lineKey = button.dataset.dec;
    const currentItem = getCartItems().find((item) => item.lineKey === lineKey);
    button.addEventListener('click', () => updateQty(lineKey, (currentItem?.qty || 0) - 1));
  });

  orderItems.querySelectorAll('[data-inc]').forEach((button) => {
    const lineKey = button.dataset.inc;
    const currentItem = getCartItems().find((item) => item.lineKey === lineKey);
    button.addEventListener('click', () => updateQty(lineKey, (currentItem?.qty || 0) + 1));
  });

  animateNewCartItem();
  updateWhatsAppMessage();
}

function createOrderSnapshot() {
  const branch = getSelectedBranch();
  const customerName = document.getElementById('customerName').value.trim();
  const notes = document.getElementById('orderNote').value.trim();
  const pickupMethod = getPickupMethod();
  const deliveryAddress = getDeliveryAddress();
  const paymentMethod = getPaymentMethod();
  const now = new Date();
  const orderId = generateOrderId(now);
  const items = getCartItems().map((item) => ({
    id: item.id,
    name: item.name,
    image: item.image,
    category: item.category,
    price: item.basePrice,
    qty: item.qty,
    subtotal: item.subtotal,
    customizations: { ...item.customizations }
  }));

  return {
    id: orderId,
    orderId,
    createdAt: now.toISOString(),
    timestamp: formatOrderTimestamp(now),
    branch: { id: branch.id, name: branch.name, area: branch.area, phone: branch.phone },
    customerName: customerName || '-',
    pickupMethod,
    pickupLabel: PICKUP_LABELS[pickupMethod],
    deliveryAddress: pickupMethod === 'delivery' ? deliveryAddress : '',
    paymentMethod,
    paymentLabel: PAYMENT_LABELS[paymentMethod] || PAYMENT_LABELS.cash,
    notes: notes || '-',
    items,
    total: items.reduce((sum, item) => sum + item.subtotal, 0),
    whatsappUrl: '',
    sentToWhatsApp: false,
    userId: getOrCreateUserId(),

    // Legacy fields disimpan null agar kompatibel dengan invoice lama.
    status: null,
    waOpened: null,
    verifiedBy: null,
    lastUpdated: null
  };
}

function generateWhatsAppMessage(order = createOrderSnapshot()) {
  const separator = '--------------------';
  const lines = order.items.map((item, index) => {
    const customizations = getCustomizationSummaryParts(item.customizations)
      .filter(Boolean)
      .join(', ');
    return `${index + 1}. *${item.name}* x${item.qty}${customizations ? ` (${customizations})` : ''} - *${rupiah(item.subtotal)}*`;
  }).join('\n');
  const addressSection = order.pickupMethod === 'delivery' ? `\n- Alamat: ${order.deliveryAddress || '-'}` : '';

  return `*ORDER BARU - WARKOPKEUN*\n${separator}\nOrder ID: *#${order.orderId}*\nWaktu: ${order.timestamp}\nCabang: *${order.branch.name}*\n${separator}\n*DAFTAR PESANAN*\n${lines || '-'}\n*CATATAN GLOBAL*\n${order.notes || '-'}\n*PENGAMBILAN*\n- Metode: *${order.pickupLabel}*${addressSection}\n*PEMBAYARAN*\n- Metode: *${order.paymentLabel || PAYMENT_LABELS.cash}*\n- Konfirmasi: via WhatsApp admin\n*RINGKASAN*\n- Total: *${rupiah(order.total)}*\n- Nama: *${order.customerName}*\n${separator}\nInvoice web hanya pengingat lokal.\nKonfirmasi final via balasan admin WhatsApp.`;
}

function normalizeInvoiceItem(item = {}) {
  const price = Number(item.price ?? item.basePrice ?? 0);
  const qty = Math.max(1, Number(item.qty) || 1);
  return {
    id: item.id || '',
    name: item.name || 'Menu',
    image: item.image || '🛒',
    category: item.category || '',
    price,
    qty,
    subtotal: Number(item.subtotal ?? (price * qty)),
    customizations: normalizeCustomizations(item.customizations, item.category || '')
  };
}

function hydrateInvoice(order = {}) {
  const pickupMethod = order.pickupMethod || order.method || 'dine-in';
  const paymentMethod = order.paymentMethod || 'cash';
  const timestamp = order.timestamp || formatOrderTimestamp(new Date(order.createdAt || Date.now()));
  const items = Array.isArray(order.items) ? order.items.map(normalizeInvoiceItem) : [];
  const sentToWhatsApp = typeof order.sentToWhatsApp === 'boolean'
    ? order.sentToWhatsApp
    : Boolean(order.whatsappUrl || order.waOpened);

  return {
    id: order.id || order.orderId || generateOrderId(new Date(order.createdAt || Date.now())),
    orderId: order.orderId || order.id || generateOrderId(new Date(order.createdAt || Date.now())),
    createdAt: order.createdAt || new Date().toISOString(),
    timestamp,
    branch: order.branch || DATA.branches[0],
    customerName: order.customerName || '-',
    pickupMethod,
    pickupLabel: order.pickupLabel || PICKUP_LABELS[pickupMethod] || '-',
    deliveryAddress: order.deliveryAddress || '',
    paymentMethod,
    paymentLabel: order.paymentLabel || PAYMENT_LABELS[paymentMethod] || PAYMENT_LABELS.cash,
    notes: order.notes || order.note || '-',
    items,
    total: Number(order.total ?? items.reduce((sum, item) => sum + item.subtotal, 0)),
    whatsappUrl: order.whatsappUrl || '',
    sentToWhatsApp,
    userId: order.userId || getOrCreateUserId(),

    // Legacy fields lama dimatikan.
    status: null,
    waOpened: null,
    verifiedBy: null,
    lastUpdated: null
  };
}

function loadOrderHistory() {
  try {
    return (JSON.parse(localStorage.getItem(ORDER_HISTORY_KEY)) || []).map(hydrateInvoice);
  } catch {
    return [];
  }
}

function saveOrderHistory(history) {
  localStorage.setItem(ORDER_HISTORY_KEY, JSON.stringify(history.map(hydrateInvoice)));
}

function migrateOrderHistory() {
  saveOrderHistory(loadOrderHistory());
}

function saveInvoice(order, overrides = {}) {
  const history = loadOrderHistory();
  const invoice = hydrateInvoice({ ...order, ...overrides });
  saveOrderHistory([invoice, ...history.filter((item) => item.orderId !== invoice.orderId)].slice(0, 50));
  return invoice;
}

function updateWhatsAppMessage() {
  const branch = getSelectedBranch();
  const message = generateWhatsAppMessage();
  const encodedMessage = encodeURIComponent(message);
  const link = `https://wa.me/${branch.phone}?text=${encodedMessage}`;
  const button = document.getElementById('waCheckoutBtn');

  button.href = link;
  button.classList.toggle('pointer-events-none', getCartQty() === 0);
  button.classList.toggle('opacity-50', getCartQty() === 0);
  return message;
}

function updateWhatsAppLink() {
  return updateWhatsAppMessage();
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
  cart = [];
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

  if (!confirm('Lanjut kirim pesanan ke WhatsApp admin?')) return;

  const order = createOrderSnapshot();
  const message = generateWhatsAppMessage(order);
  const whatsappUrl = `https://wa.me/${order.branch.phone}?text=${encodeURIComponent(message)}`;
  const sentToWhatsApp = await trackWhatsAppOpen(whatsappUrl);

  saveInvoice(order, { whatsappUrl, sentToWhatsApp });
  localStorage.setItem(LAST_CHECKOUT_KEY, String(Date.now()));
  sessionStorage.setItem(
    ORDER_FLASH_KEY,
    sentToWhatsApp
      ? `Pesanan #${order.orderId} tersimpan sebagai pengingat lokal dan sudah diarahkan ke WhatsApp.`
      : `Pesanan #${order.orderId} tersimpan sebagai draft lokal. Jika WhatsApp tidak terbuka, buka lagi dari halaman Pesanan Saya.`
  );

  resetOrderForm();
  closeModal();
  window.location.href = 'riwayat-pemesanan.html';
}

function openModal() {
  renderOrderItems();
  toggleModal(true);
}

function closeModal() {
  hideCheckoutStatus();
  toggleModal(false);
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

function initOrderControls() {
  document.querySelectorAll('.pickup-option').forEach((button) => {
    button.addEventListener('click', () => handlePickupSelect(button.dataset.pickup));
  });

  document.querySelectorAll('.payment-option').forEach((button) => {
    button.addEventListener('click', () => handlePaymentSelect(button.dataset.payment));
  });

  document.getElementById('deliveryAddress').addEventListener('input', updateWhatsAppLink);
  handlePickupSelect('dine-in');
  handlePaymentSelect('cash');

  const qrisPreview = document.getElementById('staticQrisPreview');
  if (qrisPreview) qrisPreview.src = STATIC_QRIS_PATH;
}

function init() {
  getOrCreateUserId();
  cart = migrateLegacyCart(loadCart());
  saveCart();
  migrateOrderHistory();

  renderBranches();
  renderTabs();
  renderMenu();
  renderCartBar();
  renderOrderItems();
  loadCustomerName();
  applyTheme();
  initOrderControls();

  document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);
  document.getElementById('reviewBtn').addEventListener('click', openModal);
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  document.getElementById('waCheckoutBtn').addEventListener('click', handleCheckout);
  document.getElementById('orderNote').addEventListener('input', updateWhatsAppMessage);
  document.getElementById('customerName').addEventListener('input', () => {
    saveCustomerName();
    updateWhatsAppMessage();
  });
  document.getElementById('branchSelect').addEventListener('change', () => {
    renderOrderItems();
    updateWhatsAppMessage();
  });
  document.getElementById('cancelOrderBtn').addEventListener('click', cancelOrder);

  document.getElementById('closeCustomizeModalBtn').addEventListener('click', closeCustomizeModal);
  document.getElementById('cancelCustomizeBtn').addEventListener('click', closeCustomizeModal);
  document.getElementById('customizeBackdrop').addEventListener('click', closeCustomizeModal);
  document.getElementById('confirmCustomizeBtn').addEventListener('click', confirmAddToCart);
  document.getElementById('customizeNotes').addEventListener('input', (event) => {
    customizeState.customizations.notes = event.target.value;
  });
}

window.WarkopkeunApp = {
  openCustomizeModal,
  selectCustomization,
  confirmAddToCart,
  formatCartItemForUI,
  updateWhatsAppMessage,
  migrateLegacyCart,
  loadOrderHistory,
  saveOrderHistory,
  hydrateInvoice,
  generateOrderId,
  generateWhatsAppMessage,
  STATIC_QRIS_PATH
};

init();

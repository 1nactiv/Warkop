const ORDER_HISTORY_KEY = 'warkopkeun_order_history_v1';
const USER_ID_KEY = 'warkopkeun_user_id_v1';
const ORDER_FLASH_KEY = 'warkopkeun_order_flash_v1';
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

const BADGE_META = {
  sent: {
    label: 'Terkirim ke WA',
    badge: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
  },
  draft: {
    label: 'Draft',
    badge: 'bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
  }
};

const rupiah = (value) => `Rp ${Number(value).toLocaleString('id-ID')}`;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getOrCreateUserId() {
  let userId = localStorage.getItem(USER_ID_KEY);
  if (!userId) {
    userId = `usr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    localStorage.setItem(USER_ID_KEY, userId);
  }
  return userId;
}

function formatTimestamp(value) {
  const date = new Date(value || Date.now());
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).replace(/:/g, '.');
}

function normalizeItem(item = {}) {
  const price = Number(item.price ?? item.basePrice ?? 0);
  const qty = Math.max(1, Number(item.qty) || 1);
  return {
    id: item.id || '',
    name: item.name || 'Menu',
    price,
    qty,
    subtotal: Number(item.subtotal ?? (price * qty)),
    customizations: item.customizations || {}
  };
}

function getCustomizationSummary(item = {}) {
  const parts = [];
  if (item.customizations?.sugar) parts.push(`Gula: ${item.customizations.sugar}`);
  if (item.customizations?.spicy) parts.push(`Pedas: ${item.customizations.spicy}`);
  if (item.customizations?.notes) parts.push(`Catatan: ${item.customizations.notes}`);
  return parts.join(' • ');
}

function hydrateOrder(order = {}) {
  const pickupMethod = order.pickupMethod || order.method || 'dine-in';
  const createdAt = order.createdAt || new Date().toISOString();
  const orderId = order.orderId || order.id || `WKP-${Date.now()}`;
  const items = Array.isArray(order.items) ? order.items.map(normalizeItem) : [];
  const sentToWhatsApp = typeof order.sentToWhatsApp === 'boolean'
    ? order.sentToWhatsApp
    : Boolean(order.whatsappUrl || order.waOpened);
  const badgeMeta = sentToWhatsApp ? BADGE_META.sent : BADGE_META.draft;

  const paymentMethod = order.paymentMethod || 'cash';

  return {
    id: orderId,
    orderId,
    createdAt,
    timestamp: order.timestamp || formatTimestamp(createdAt),
    branch: order.branch || null,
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
    badgeLabel: badgeMeta.label,
    badgeClass: badgeMeta.badge,

    // Legacy fields dimatikan, tetap ada agar data lama aman.
    status: null,
    waOpened: null,
    verifiedBy: null,
    lastUpdated: null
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
  localStorage.setItem(ORDER_HISTORY_KEY, JSON.stringify(history.map(hydrateOrder)));
}

function renderEmptyHistory() {
  return `
    <article class="rounded-3xl border border-dashed border-orange-200 bg-white p-6 text-center shadow-sm dark:border-stone-700 dark:bg-stone-900">
      <div class="text-5xl">🧾</div>
      <h3 class="mt-4 text-xl font-black text-amber-950 dark:text-amber-100">Belum ada pengingat pesanan</h3>
      <p class="mt-2 text-sm leading-6 text-stone-600 dark:text-stone-400">Setelah checkout ke WhatsApp, invoice lokal akan tampil di sini.</p>
      <a href="catalog.html" class="mt-5 inline-block rounded-2xl bg-amber-950 px-5 py-3 text-sm font-black text-white dark:bg-amber-600">Mulai Order</a>
    </article>
  `;
}

function renderInvoice(order) {
  const items = (order.items || []).map((item) => {
    const customization = getCustomizationSummary(item);
    return `
      <li class="rounded-2xl bg-orange-50 p-3 dark:bg-stone-800">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-bold text-stone-900 dark:text-stone-100">${escapeHtml(item.name)}</p>
            <p class="mt-1 text-xs text-stone-500 dark:text-stone-400">${item.qty} x ${rupiah(item.price)}</p>
            ${customization ? `<p class="mt-2 text-xs text-stone-600 dark:text-stone-300">${escapeHtml(customization)}</p>` : ''}
          </div>
          <p class="shrink-0 font-black text-amber-950 dark:text-amber-100">${rupiah(item.subtotal)}</p>
        </div>
      </li>
    `;
  }).join('');

  return `
    <article class="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div class="bg-amber-950 p-5 text-white dark:bg-amber-700">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p class="text-xs font-bold uppercase tracking-wide text-orange-100">Pengingat Pesanan</p>
            <h3 class="mt-1 text-2xl font-black">#${escapeHtml(order.orderId)}</h3>
            <p class="mt-1 text-sm text-orange-100">${escapeHtml(order.timestamp)}</p>
          </div>
          <span class="w-fit rounded-full px-3 py-1 text-xs font-bold ${order.badgeClass}">${escapeHtml(order.badgeLabel)}</span>
        </div>
      </div>

      <div class="flex flex-col gap-4 p-5">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-2xl border border-orange-100 p-3 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Nama</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.customerName)}</p>
          </div>
          <div class="rounded-2xl border border-orange-100 p-3 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Pengambilan</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.pickupLabel)}</p>
            ${order.pickupMethod === 'delivery' ? `<p class="mt-1 text-sm text-stone-600 dark:text-stone-300">${escapeHtml(order.deliveryAddress || '-')}</p>` : ''}
          </div>
          <div class="rounded-2xl border border-orange-100 p-3 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Pembayaran</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.paymentLabel)}</p>
          </div>
        </div>

        <div>
          <p class="mb-2 text-sm font-black text-amber-950 dark:text-amber-100">Daftar Pesanan</p>
          <ul class="flex flex-col gap-2">${items || '<li class="text-sm text-stone-500">Tidak ada item.</li>'}</ul>
        </div>

        <div class="rounded-2xl border border-orange-100 p-4 dark:border-stone-800">
          <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Catatan Global</p>
          <p class="mt-1 text-sm text-stone-700 dark:text-stone-300">${escapeHtml(order.notes || '-')}</p>
        </div>

        <div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200">
          💡 Invoice ini hanya tersimpan di device Anda. Konfirmasi final via WhatsApp dengan admin.
        </div>

        <div class="flex flex-col gap-3 border-t border-orange-100 pt-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="text-sm text-stone-500 dark:text-stone-400">Total</p>
            <p class="text-2xl font-black text-amber-950 dark:text-amber-100">${rupiah(order.total || 0)}</p>
          </div>
          <div class="flex flex-col gap-2 sm:items-end">
            <a href="${escapeHtml(order.whatsappUrl || '#')}" target="_blank" rel="noopener" class="rounded-2xl bg-green-600 px-5 py-3 text-center text-sm font-black text-white ${order.whatsappUrl ? '' : 'pointer-events-none opacity-50'}">Buka WhatsApp</a>
            <p class="text-xs text-stone-500 dark:text-stone-400">${order.sentToWhatsApp ? 'Pesan pernah diarahkan ke WhatsApp.' : 'Draft lokal. Klik tombol di atas untuk kirim ulang.'}</p>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderFlashMessage() {
  const flash = sessionStorage.getItem(ORDER_FLASH_KEY);
  if (!flash) return;

  const list = document.getElementById('historyList');
  list.insertAdjacentHTML('afterbegin', `
    <div class="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-200">
      ${escapeHtml(flash)}
    </div>
  `);
  sessionStorage.removeItem(ORDER_FLASH_KEY);
}

function renderHistory() {
  const history = loadOrderHistory();
  saveOrderHistory(history);

  const list = document.getElementById('historyList');
  const count = document.getElementById('historyCount');
  const clearButton = document.getElementById('clearHistoryBtn');

  count.textContent = history.length ? `${history.length} pengingat pesanan tersimpan di device ini.` : 'Belum ada pengingat pesanan tersimpan.';
  clearButton.classList.toggle('hidden', history.length === 0);
  list.innerHTML = history.length ? history.map(renderInvoice).join('') : renderEmptyHistory();
  renderFlashMessage();
}

document.getElementById('clearHistoryBtn').addEventListener('click', () => {
  if (!confirm('Hapus semua pengingat pesanan dari device ini?')) return;
  localStorage.removeItem(ORDER_HISTORY_KEY);
  renderHistory();
});

renderHistory();

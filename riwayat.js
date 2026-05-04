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
  cash: 'Bayar Langsung'
};
const STATUS_META = {
  pending: {
    label: 'Menunggu Verifikasi',
    badge: 'bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
  },
  payment_confirmed: {
    label: 'Konfirmasi Pembayaran Dikirim',
    badge: 'bg-sky-100 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200'
  },
  verified: {
    label: 'Sudah Diverifikasi Admin',
    badge: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
  },
  paid: {
    label: 'Pembayaran Diterima Admin',
    badge: 'bg-green-700 text-white dark:bg-green-700 dark:text-white'
  },
  cancelled: {
    label: 'Dibatalkan',
    badge: 'bg-red-100 text-red-900 dark:bg-red-950/40 dark:text-red-200'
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

function generatePaymentConfirmationMessage(order) {
  const timestamp = formatTimestamp(new Date().toISOString());
  return `📌 *KONFIRMASI PEMBAYARAN*\n━━━━━━━━━━━━━━━━━━━━\nOrder ID: *#${order.id}*\nMetode: *${order.paymentLabel || PAYMENT_LABELS[order.paymentMethod] || 'QRIS'}*\nNominal: *\`${rupiah(order.total || 0)}\`*\nWaktu Bayar: \`${timestamp}\`\nSaya sudah melakukan pembayaran. Mohon diverifikasi.\n━━━━━━━━━━━━━━━━━━━━\n💡 Admin akan cek mutasi dan konfirmasi ulang.`;
}

function hydrateOrder(order) {
  const createdAt = order.createdAt || new Date().toISOString();
  const rawStatus = order.status || 'pending';
  const status = rawStatus === 'paid' ? 'verified' : rawStatus;
  const meta = STATUS_META[status] || STATUS_META.pending;
  return {
    ...order,
    pickupLabel: order.pickupLabel || PICKUP_LABELS[order.pickupMethod] || order.method || '-',
    paymentLabel: order.paymentLabel || PAYMENT_LABELS[order.paymentMethod] || '-',
    paymentStatus: order.paymentStatus || (order.paymentMethod === 'cash' ? 'Bayar saat pengambilan' : 'Menunggu pembayaran'),
    status,
    statusLabel: meta.label,
    statusBadgeClass: meta.badge,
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

function updateOrderInvoice(orderId, updates) {
  const history = loadOrderHistory();
  const nextHistory = history.map((order) => order.id === orderId
    ? hydrateOrder({ ...order, ...updates, lastUpdated: updates.lastUpdated || new Date().toISOString() })
    : order);
  saveOrderHistory(nextHistory);
  return nextHistory.find((order) => order.id === orderId) || null;
}

function renderEmptyHistory() {
  return `
    <article class="rounded-3xl border border-dashed border-orange-200 bg-white p-6 text-center shadow-sm dark:border-stone-700 dark:bg-stone-900">
      <div class="text-5xl">🧾</div>
      <h3 class="mt-4 text-xl font-black text-amber-950 dark:text-amber-100">Belum ada invoice</h3>
      <p class="mt-2 text-sm leading-6 text-stone-600 dark:text-stone-400">Invoice akan muncul setelah checkout berhasil membuka WhatsApp admin.</p>
      <a href="catalog.html" class="mt-5 inline-block rounded-2xl bg-amber-950 px-5 py-3 text-sm font-black text-white dark:bg-amber-600">Mulai Order</a>
    </article>
  `;
}

function renderInvoice(order) {
  const items = (order.items || []).map((item) => `
    <li class="flex items-start justify-between gap-3 rounded-2xl bg-orange-50 p-3 dark:bg-stone-800">
      <div>
        <p class="font-bold text-stone-900 dark:text-stone-100">${escapeHtml(item.name)}</p>
        <p class="mt-1 text-xs text-stone-500 dark:text-stone-400">${item.qty} x ${rupiah(item.price)}</p>
      </div>
      <p class="shrink-0 font-black text-amber-950 dark:text-amber-100">${rupiah(item.subtotal)}</p>
    </li>
  `).join('');

  const canConfirmPayment = ['pending', 'verified'].includes(order.status) && ['qris', 'transfer'].includes(order.paymentMethod);
  const waitingText = order.status === 'payment_confirmed'
    ? `Konfirmasi user dikirim sejak ${formatTimestamp(order.lastUpdated)}.`
    : `Menunggu verifikasi sejak ${formatTimestamp(order.lastUpdated)}.`;

  return `
    <article class="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div class="bg-amber-950 p-5 text-white dark:bg-amber-700">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p class="text-xs font-bold uppercase tracking-wide text-orange-100">Invoice Warkopkeun</p>
            <h3 class="mt-1 text-2xl font-black">#${escapeHtml(order.id)}</h3>
            <p class="mt-1 text-sm text-orange-100">${escapeHtml(order.timestamp || '-')}</p>
          </div>
          <span class="w-fit rounded-full px-3 py-1 text-xs font-bold ${order.statusBadgeClass}">${escapeHtml(order.statusLabel)}</span>
        </div>
      </div>

      <div class="flex flex-col gap-4 p-5">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-2xl border border-orange-100 p-3 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Cabang</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.branch?.name || '-')}</p>
          </div>
          <div class="rounded-2xl border border-orange-100 p-3 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Nama</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.customerName || '-')}</p>
          </div>
          <div class="rounded-2xl border border-orange-100 p-3 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">WhatsApp</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${order.waOpened ? '✅ Berhasil dibuka' : '❌ Belum terbuka'}</p>
          </div>
        </div>

        <div class="rounded-2xl border border-orange-100 p-4 dark:border-stone-800">
          <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Status Lokal</p>
          <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.statusLabel)}</p>
          <p class="mt-1 text-sm text-stone-600 dark:text-stone-300">${escapeHtml(waitingText)}</p>
          <p class="mt-1 text-xs text-stone-500 dark:text-stone-400">Status ini hanya referensi lokal dan tetap menunggu konfirmasi admin.</p>
        </div>

        <div>
          <p class="mb-2 text-sm font-black text-amber-950 dark:text-amber-100">Daftar Pesanan</p>
          <ul class="flex flex-col gap-2">${items || '<li class="text-sm text-stone-500">Tidak ada item.</li>'}</ul>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div class="rounded-2xl border border-orange-100 p-4 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Pengambilan</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.pickupLabel)}</p>
            ${order.pickupMethod === 'delivery' ? `<p class="mt-1 text-sm text-stone-600 dark:text-stone-300">${escapeHtml(order.deliveryAddress || '-')}</p>` : ''}
          </div>
          <div class="rounded-2xl border border-orange-100 p-4 dark:border-stone-800">
            <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Pembayaran</p>
            <p class="mt-1 font-black text-stone-900 dark:text-stone-100">${escapeHtml(order.paymentLabel)}</p>
            <p class="mt-1 text-sm text-stone-600 dark:text-stone-300">${escapeHtml(order.paymentStatus)}</p>
            ${order.transferAccount ? `<p class="mt-2 text-xs text-stone-500 dark:text-stone-400">${escapeHtml(order.transferAccount)}</p>` : ''}
            ${order.paymentConfirmationNote ? `<p class="mt-2 text-xs font-bold text-sky-700 dark:text-sky-300">${escapeHtml(order.paymentConfirmationNote)}</p>` : ''}
          </div>
        </div>

        <div class="rounded-2xl border border-orange-100 p-4 dark:border-stone-800">
          <p class="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">Catatan Khusus</p>
          <p class="mt-1 text-sm text-stone-700 dark:text-stone-300">${escapeHtml(order.note || '-')}</p>
        </div>

        <div class="flex flex-col gap-3 border-t border-orange-100 pt-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="text-sm text-stone-500 dark:text-stone-400">Total</p>
            <p class="text-2xl font-black text-amber-950 dark:text-amber-100">${rupiah(order.total || 0)}</p>
          </div>
          <div class="flex flex-col gap-2 sm:items-end">
            <a href="${escapeHtml(order.whatsappUrl || '#')}" target="_blank" rel="noopener" class="rounded-2xl bg-green-600 px-5 py-3 text-center text-sm font-black text-white">Buka Pesan WA</a>
            ${canConfirmPayment ? `<button data-confirm-payment="${escapeHtml(order.id)}" class="rounded-2xl bg-sky-600 px-5 py-3 text-center text-sm font-black text-white">Konfirmasi Pembayaran</button>` : ''}
          </div>
        </div>
      </div>
    </article>
  `;
}

async function handlePaymentConfirmation(orderId) {
  const history = loadOrderHistory();
  const order = history.find((item) => item.id === orderId);
  if (!order) return;

  const confirmationUrl = `https://wa.me/${order.branch.phone}?text=${encodeURIComponent(generatePaymentConfirmationMessage(order))}`;
  const popup = window.open(confirmationUrl, '_blank', 'noopener');

  if (!popup) {
    alert('WhatsApp tidak terbuka. Silakan coba lagi atau screenshot bukti pembayaran.');
    return;
  }

  updateOrderInvoice(orderId, {
    status: 'payment_confirmed',
    paymentStatus: 'Konfirmasi pembayaran dikirim user',
    paymentConfirmationNote: '✅ User mengirim konfirmasi pembayaran via WA',
    confirmationWhatsappUrl: confirmationUrl,
    waOpened: true,
    lastUpdated: new Date().toISOString()
  });

  renderHistory();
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
  const list = document.getElementById('historyList');
  const count = document.getElementById('historyCount');
  const clearButton = document.getElementById('clearHistoryBtn');

  count.textContent = history.length ? `${history.length} invoice tersimpan di perangkat ini.` : 'Belum ada invoice tersimpan.';
  clearButton.classList.toggle('hidden', history.length === 0);
  list.innerHTML = history.length ? history.map(renderInvoice).join('') : renderEmptyHistory();
  renderFlashMessage();

  list.querySelectorAll('[data-confirm-payment]').forEach((button) => {
    button.addEventListener('click', () => handlePaymentConfirmation(button.dataset.confirmPayment));
  });
}

document.getElementById('clearHistoryBtn').addEventListener('click', () => {
  if (!confirm('Hapus semua riwayat invoice dari perangkat ini?')) return;
  localStorage.removeItem(ORDER_HISTORY_KEY);
  renderHistory();
});

renderHistory();

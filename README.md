# Warkopkeun — Buyer Catalog MVP

Web katalog warkop modern, mobile-first, tanpa admin side, memakai HTML + Tailwind CDN + Vanilla JS.

## Struktur File

```text
.
├── index.html       # homepage / landing page
├── cara-order.html  # halaman cara order
├── catalog.html     # katalog + cart + checkout WhatsApp
├── styles.css
├── theme.js         # switch light/dark untuk halaman statis
├── app.js           # logic katalog, cart, WA checkout
└── README.md
```

## Cara Menjalankan

Buka langsung `index.html` di browser.

Tidak perlu install dependency, build step, framework, atau backend.

## Halaman

- `index.html`: homepage sebelum masuk katalog.
- `cara-order.html`: panduan order simple dan elegan.
- `catalog.html`: daftar menu, filter kategori, cart, review order, dan checkout WA.

## Dark Theme

Klik tombol `🌙 Dark` / `☀️ Light` di header.

- Preferensi tema disimpan di `localStorage`.
- Styling dark mode memakai class Tailwind `dark:*`.

## Cara Ganti Menu

Buka `app.js`, cari object:

```js
const DATA = {
  branches: [...],
  categories: ['Semua', 'Kopi', 'Makanan', 'Snack'],
  menu: [...]
};
```

Edit bagian `menu`:

```js
{ id: 'kopi-susu', name: 'Kopi Susu Gula Aren', price: 12000, category: 'Kopi', image: '☕' }
```

Catatan:

- `id` harus unik.
- `category` harus sesuai dengan kategori di `categories`.
- `price` pakai angka tanpa titik/koma.
- `image` saat ini pakai emoji sebagai placeholder ringan.

## Cara Ganti Nomor WhatsApp / Cabang

Edit bagian `branches` di `app.js`:

```js
{ id: 'pusat', name: 'Warkopkeun Pusat', area: 'Dekat Kampus', phone: '6281234567890' }
```

Catatan:

- Nomor WA wajib format internasional tanpa `+`.
- Contoh benar: `6281234567890`.
- Contoh salah: `081234567890` atau `+6281234567890`.

## Nama Pemesan

MVP memakai input `Nama pemesan` di modal review order.

- Nama disimpan di `localStorage`.
- Nama otomatis masuk ke pesan WhatsApp.
- Login/admin side tidak diperlukan untuk versi ini.

## Anti-Spam Pesanan

Proteksi spam ringan client-side:

- Nama pemesan wajib diisi sebelum checkout.
- Ada konfirmasi sebelum membuka WhatsApp.
- Checkout diberi cooldown 30 detik per browser memakai `localStorage`.

## Cancel Pesanan

Tombol `Cancel Pesanan` akan:

- Meminta konfirmasi.
- Mengosongkan cart.
- Menghapus catatan khusus.
- Menutup modal review order.

## Custom Styling

- Styling homepage: `index.html`.
- Styling cara order: `cara-order.html`.
- Styling katalog: `catalog.html` + template di `app.js`.
- CSS tambahan kecil: `styles.css`.
- Layout flex responsif untuk mobile, tablet, dan desktop.

## Deploy ke Netlify

### Drag & Drop

1. Buka https://app.netlify.com/drop
2. Drag folder project berisi semua file
3. Netlify akan memberi URL publik.

### CLI

```bash
npm install -g netlify-cli
netlify deploy --prod --dir .
```

## Deploy ke Vercel

```bash
npm install -g vercel
vercel --prod
```

Saat ditanya output directory, gunakan root/current directory.

## Format Pesan WhatsApp

Checkout akan generate pesan seperti:

```text
Halo Warkopkeun Pusat, saya mau pesan:

1. Kopi Susu Gula Aren x2 - Rp24.000
2. Indomie Goreng Spesial x1 - Rp14.000

Catatan:
Es sedikit, ambil jam 7 malam.

Total: Rp38.000

Nama: Budi
Metode ambil: Dine-in / Takeaway
```

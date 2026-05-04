# Warkopkeun — Buyer Catalog MVP

Web katalog warkop modern, mobile-first, 100% client-side, memakai HTML + Tailwind CDN + Vanilla JS. Fokus utama: web hanya bantu order lalu handoff ke WhatsApp admin.

## Struktur File

```text
.
├── index.html                # homepage / landing page
├── cara-order.html           # halaman cara order
├── catalog.html              # katalog + cart + review + checkout WhatsApp
├── riwayat-pemesanan.html    # halaman Pesanan Saya / pengingat lokal
├── riwayat.js                # render invoice lokal dari localStorage
├── public/
│   ├── qris-warkopkeun.jpg   # QRIS statis, ganti manual bila berubah
│   └── README.md
├── styles.css
├── theme.js                  # switch light/dark untuk halaman statis
├── app.js                    # logic katalog, cart, WA checkout
└── README.md
```

## Cara Menjalankan

Buka langsung `index.html` di browser.

Tidak perlu install dependency, build step, framework, atau backend.

## Halaman

- `index.html`: homepage sebelum masuk katalog.
- `cara-order.html`: panduan order simple dan elegan.
- `catalog.html`: daftar menu, filter kategori, cart, review order, pilihan dine-in/takeaway/delivery, pilihan bayar QRIS/transfer/tunai, dan checkout WA.
- `riwayat-pemesanan.html`: invoice lokal sebagai pengingat pesanan user di device yang sama.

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

## Alur MVP

1. User pilih menu dan kustomisasi per item.
2. User review cart lalu pilih:
   - pengambilan: `Dine-in` / `Takeaway` / `Diantar`
   - pembayaran: `QRIS` / `Transfer Bank` / `Tunai`
3. Web generate pesan WhatsApp yang rapi.
4. Invoice disimpan ke `localStorage` sebagai pengingat lokal.
5. Konfirmasi final tetap lewat admin WhatsApp.

Catatan:

- Tidak ada backend.
- Tidak ada verifikasi pembayaran otomatis.
- Tidak ada webhook, polling, atau database cloud.
- QRIS hanya gambar statis.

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

## QRIS Statis

File QRIS dibaca dari:

```text
public/qris-warkopkeun.jpg
```

Kalau QRIS berubah:

1. replace file `public/qris-warkopkeun.jpg`
2. refresh browser
3. selesai, tidak perlu ubah backend/API

## Format Pesan WhatsApp

Checkout akan generate pesan plain-text seperti:

```text
*ORDER BARU - WARKOPKEUN*
--------------------
Order ID: *#WKP-xxxx*
Waktu: 04/05/26, 19.30
Cabang: *Warkopkeun Pusat*
--------------------
*DAFTAR PESANAN*
1. *Kopi Susu Gula Aren* x2 (Gula: Normal) - *Rp 24.000*
2. *Indomie Goreng Spesial* x1 (Pedas: Sedang) - *Rp 14.000*
*CATATAN GLOBAL*
Ambil jam 7 malam
*PENGAMBILAN*
- Metode: *Takeaway*
*PEMBAYARAN*
- Metode: *QRIS*
- Konfirmasi: via WhatsApp admin
*RINGKASAN*
- Total: *Rp 38.000*
- Nama: *Budi*
--------------------
Invoice web hanya pengingat lokal.
Konfirmasi final via balasan admin WhatsApp.
```

Format ini sengaja dibuat plain-text supaya emoji/simbol tidak rusak di sebagian device/browser/WhatsApp.

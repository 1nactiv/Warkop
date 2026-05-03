# PRD — Buyer Side Web Katalog Warkop MVP

## 1. Problem Statement

Pelanggan warkop seperti mahasiswa, pekerja, dan warga sekitar sering memesan makanan/minuman lewat WhatsApp secara manual. Proses ini biasanya tidak rapi: pelanggan harus tanya menu, harga, ketersediaan, lalu mengetik pesanan sendiri. Hal ini membuat proses order lambat, rawan salah catat, dan kurang nyaman terutama saat pelanggan sedang mobile.

MVP ini bertujuan membuat web katalog mobile-first agar pembeli bisa:

- Melihat menu warkop dengan cepat
- Memilih item dan jumlah
- Meninjau pesanan
- Memilih cabang/nomor WhatsApp tujuan
- Checkout lewat WhatsApp dengan format pesan otomatis

Target utama adalah MVP yang sederhana, gratis dari sisi tools, dan siap deploy dalam 3–4 hari.

## 2. Target User & User Journey

### Target User

1. **Mahasiswa**
   - Butuh pesan cepat, murah, sering lewat HP.
2. **Pekerja sekitar**
   - Ingin pesan praktis sebelum istirahat atau pulang kerja.
3. **Warga sekitar**
   - Ingin lihat menu dan pesan tanpa harus chat panjang.

### User Journey Singkat — 3 Langkah

1. **Browse Menu**
   - User membuka link katalog warkop dari WhatsApp, Instagram, QR code, atau Google Maps.
   - User melihat daftar menu berdasarkan kategori.

2. **Pilih & Review Pesanan**
   - User memilih item, mengatur jumlah, dan menambahkan catatan khusus jika perlu.
   - User masuk ke halaman/cart review untuk melihat ringkasan pesanan.

3. **Checkout via WhatsApp**
   - User memilih cabang/nomor WhatsApp tujuan.
   - Sistem membuka WhatsApp dengan pesan order otomatis yang sudah terformat.

## 3. MVP Features — Buyer Side Only

Maksimal 5 fitur utama.

### 1. Menu Catalog Mobile-First

Pembeli dapat melihat daftar menu warkop secara cepat di HP.

**Scope MVP:**

- List menu makanan/minuman
- Nama item
- Harga
- Deskripsi singkat opsional
- Kategori menu
- Status tersedia/tidak tersedia jika data mendukung

### 2. Category Filter / Menu Grouping

Pembeli dapat menelusuri menu berdasarkan kategori.

Contoh kategori:

- Kopi
- Non-kopi
- Makanan berat
- Snack
- Paket hemat

**Tujuan:**

- Mempercepat pencarian item
- Mengurangi scroll terlalu panjang di mobile

### 3. Cart / Keranjang Pesanan

Pembeli dapat memilih item dan jumlah sebelum checkout.

**Scope MVP:**

- Tambah item ke keranjang
- Ubah jumlah
- Hapus item
- Hitung subtotal otomatis
- Simpan sementara di browser state/localStorage

### 4. Order Review + Catatan Khusus

Pembeli dapat mengecek ulang pesanan sebelum dikirim ke WhatsApp.

**Scope MVP:**

- Ringkasan item
- Jumlah item
- Subtotal
- Catatan khusus bebas, misalnya:
  - “Es sedikit”
  - “Gula setengah”
  - “Jangan pedas”
  - “Ambil jam 7 malam”

Catatan dibuat sederhana dalam bentuk free text, bukan variasi terstruktur.

### 5. Checkout via WhatsApp dengan Pilih Cabang/Nomor

Pembeli dapat memilih cabang atau nomor WhatsApp tujuan sebelum checkout.

**Scope MVP:**

- Dropdown/list pilihan cabang
- Setiap cabang punya nama dan nomor WhatsApp
- Generate pesan otomatis
- Redirect ke WhatsApp menggunakan format `wa.me`

Contoh format pesan:

```text
Halo Warkop [Nama Cabang], saya mau pesan:

1. Kopi Susu x2 - Rp20.000
2. Indomie Goreng x1 - Rp12.000

Catatan:
Es sedikit, ambil jam 7 malam.

Total: Rp32.000

Nama:
Metode ambil: Dine-in / Takeaway
```

## 4. Tech Stack & Arsitektur Ringkas

### Tech Stack

- **Framework:** Next.js
- **Styling:** Tailwind CSS
- **Hosting:** Vercel free tier
- **State Management:** React state + localStorage
- **Checkout:** WhatsApp deep link / `wa.me`
- **Data Menu:** Admin panel sederhana
- **Budget Tools:** Rp0

### Arsitektur Ringkas

```text
Buyer Browser
   ↓
Next.js Frontend
   ↓
Menu Data / Admin-managed Data
   ↓
Cart State di Browser
   ↓
Generate WhatsApp Message
   ↓
Redirect ke WhatsApp Cabang Terpilih
```

### Komponen Utama

1. **Homepage / Menu Page**
   - Menampilkan katalog menu dan kategori.

2. **Cart Component**
   - Menyimpan item yang dipilih buyer.

3. **Order Review Page / Drawer**
   - Menampilkan ringkasan pesanan dan catatan khusus.

4. **Branch Selector**
   - Buyer memilih cabang/nomor WhatsApp.

5. **WhatsApp Checkout Handler**
   - Membuat pesan order otomatis dan membuka WhatsApp.

### Catatan Admin Panel

Walaupun PRD ini fokus buyer side, MVP membutuhkan admin panel sederhana untuk mengelola data menu. Agar tetap realistis untuk 3–4 hari, admin panel sebaiknya sangat minimal:

- Login sederhana atau proteksi basic
- CRUD menu dasar
- CRUD cabang/nomor WhatsApp
- Tidak perlu role management
- Tidak perlu dashboard analytics dulu

Jika ingin lebih cepat, admin panel bisa dibuat setelah buyer flow selesai.

## 5. Success Metrics & KPI

### Product Metrics

1. **Checkout Click Rate**
   - Persentase user yang klik checkout WhatsApp.
   - Target awal: 20–40% dari pengunjung katalog.

2. **Cart Conversion Rate**
   - Persentase user yang menambahkan minimal 1 item ke cart.
   - Target awal: 30–50%.

3. **Order Completion via WhatsApp**
   - Jumlah pesan WhatsApp yang masuk dari katalog.
   - Target awal: minimal 5–10 order valid dalam minggu pertama testing.

4. **Page Load Time**
   - Waktu loading halaman utama.
   - Target: <3 detik di koneksi mobile standar.

5. **Mobile Usability**
   - Mayoritas user bisa menyelesaikan order tanpa bantuan.
   - Target: 80% tester berhasil checkout dalam 1 percobaan.

## 6. Timeline 3–4 Hari

### Hari 1 — Setup & Buyer Flow Dasar

**Output:**

- Project Next.js + Tailwind siap
- Layout mobile-first
- Halaman katalog menu
- Data menu awal
- Kategori menu

**Task:**

- Setup project
- Buat struktur data menu
- Buat komponen menu card
- Buat kategori/filter sederhana
- Deploy preview awal ke Vercel

### Hari 2 — Cart & Review Pesanan

**Output:**

- Buyer bisa tambah item ke cart
- Buyer bisa ubah jumlah/hapus item
- Buyer bisa review pesanan
- Subtotal otomatis

**Task:**

- Implement cart state
- Simpan cart ke localStorage
- Buat cart drawer/page
- Buat order summary
- Tambahkan input catatan khusus

### Hari 3 — Checkout WhatsApp + Cabang

**Output:**

- Buyer bisa pilih cabang/nomor WhatsApp
- Pesan WhatsApp otomatis tergenerate
- Flow checkout end-to-end selesai

**Task:**

- Buat data cabang
- Buat branch selector
- Generate pesan WhatsApp
- Integrasi `wa.me`
- Testing di mobile
- Perbaiki UI/UX minor

### Hari 4 — Polish, Admin Minimal & Deploy Final

**Output:**

- MVP siap deploy
- Bug utama selesai
- Admin panel sederhana jika waktu cukup
- Link production siap dibagikan

**Task:**

- Optimasi loading
- Cek responsive mobile
- Tambah empty state
- Tambah unavailable state jika perlu
- Buat admin CRUD minimal
- Final deploy di Vercel
- Uji coba dengan 3–5 user

Jika waktu hanya 3 hari, admin panel bisa dipangkas atau dibuat sangat minimal.

## 7. Risiko & Mitigasi

### Risiko 1: Scope melebar karena admin panel

**Masalah:**
Admin panel bisa memakan waktu lebih banyak daripada buyer flow.

**Mitigasi:**

- Prioritaskan buyer flow dulu.
- Admin panel dibuat minimal.
- Tidak perlu analytics, role, upload gambar kompleks, atau fitur lanjutan.

### Risiko 2: Checkout WhatsApp tidak dianggap sebagai order final

**Masalah:**
User mungkin mengira pesanan langsung diproses, padahal masih perlu konfirmasi admin.

**Mitigasi:**

- Tambahkan teks jelas:
  - “Pesanan akan dikirim ke WhatsApp untuk dikonfirmasi admin.”
  - “Order valid setelah dibalas oleh warkop.”

### Risiko 3: Format pesan WhatsApp berantakan

**Masalah:**
Admin sulit membaca pesanan jika format tidak konsisten.

**Mitigasi:**

- Gunakan template pesan tetap.
- Sertakan item, jumlah, subtotal, catatan, cabang, dan nama customer.
- Test langsung di WhatsApp mobile.

### Risiko 4: Loading lambat di HP

**Masalah:**
Target user mayoritas mobile, bisa memakai koneksi tidak stabil.

**Mitigasi:**

- Hindari image besar di MVP.
- Gunakan static rendering jika memungkinkan.
- Minimalkan library tambahan.
- Deploy di Vercel.
- Target loading <3 detik.

### Risiko 5: User bingung saat memilih cabang

**Masalah:**
Jika cabang/nomor terlalu banyak atau tidak jelas, user bisa salah pilih.

**Mitigasi:**

- Tampilkan nama cabang + area/lokasi.
- Default ke cabang utama jika hanya satu cabang.
- Beri label jelas seperti “Pilih cabang tujuan pesanan”.

### Risiko 6: Catatan khusus terlalu bebas

**Masalah:**
Catatan bebas bisa ambigu bagi admin.

**Mitigasi:**

- Tetap gunakan free text untuk MVP.
- Tambahkan placeholder:
  - “Contoh: gula setengah, es sedikit, ambil jam 7 malam.”
- Variasi terstruktur bisa masuk versi berikutnya.

## Ringkasan MVP

MVP ini berfokus pada flow paling penting:

```text
Lihat Menu → Pilih Item → Review Pesanan → Pilih Cabang → Checkout WhatsApp
```

Prioritas utama adalah membuat pengalaman order mobile yang cepat, sederhana, dan bisa langsung dipakai tanpa biaya tools tambahan.

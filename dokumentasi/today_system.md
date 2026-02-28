# Today System Snapshot - Laundry App

Tanggal snapshot: 2026-02-28
Mode audit: pembacaan full file tracked project + verifikasi build/lint

## 1. Cakupan yang Diaudit Hari Ini

File aplikasi yang diaudit:
- seluruh file tracked di `git ls-files` (25 file)
- file dokumentasi di folder `dokumentasi/` yang diminta (`system_design.md`, `database.md`, `today_system.md`)

Tidak diaudit:
- isi `node_modules/` dan `.next/` (generated artifacts)

## 2. Status Operasional Saat Ini

### 2.1 Build

Hasil `npm run build` pada 2026-02-28:
- status: sukses
- semua route app berhasil ter-generate:
  - `/`
  - `/analytics`
  - `/customer`
  - `/customers`
  - `/inventory`
  - `/login`
  - `/orders`
  - `/orders/new`
  - `/signup`
  - `/todo`
  - `/users`

### 2.2 Lint

Hasil `npm run lint` pada 2026-02-28:
- status: gagal
- error: `Invalid project directory provided, no such directory: ...\\lint`
- indikasi: script lint `next lint` tidak kompatibel dengan setup Next.js saat ini dan perlu diperbaiki.

## 3. Status Fitur

| Area | Status | Ringkasan |
|---|---|---|
| Auth (login/signup/logout) | Berjalan | Sign up, sign in, sign out sudah ada |
| RBAC client | Berjalan | `useRole` decode JWT claim `user_role` |
| Dashboard utama `/` | Berjalan | KPI status, tipe, delivery, revenue, discount, avg weight |
| Orders list `/orders` | Berjalan | Search, filter, sort, pagination |
| Order action card | Berjalan | Edit, complete, delete |
| New order `/orders/new` | Berjalan | Input lengkap + auto pricing + pilih/tambah customer |
| To-do board `/todo` | Berjalan | Status flow + drag/drop + click advance |
| Inventory `/inventory` | Berjalan | CRUD + filter/search + modal edit |
| Analytics `/analytics` | Berjalan | KPI, trend harian, top customer, export CSV |
| Customer dashboard `/customer` | Berjalan | Menampilkan order user login |
| User role management `/users` | Berjalan | Owner bisa update role user |
| Customers `/customers` | Berjalan | List + tambah customer, tetapi guard role belum ketat |

## 4. Kondisi Akses dan Keamanan

Kondisi aktual:
- kontrol menu dilakukan di `Navbar` berdasarkan role.
- beberapa halaman melakukan redirect role check di sisi client.
- semua query data dilakukan langsung dari client ke Supabase.

Implikasi:
- keamanan data final wajib ditopang oleh RLS Supabase yang benar.
- tanpa RLS yang tepat, pembatasan UI saja tidak cukup aman.

Temuan penting:
- route `/customers` tidak memiliki role guard di file page, jadi akses UI tidak dibatasi langsung di halaman tersebut.
- `/orders` melakukan `select('*')` tanpa filter role di client, jadi pemisahan data customer bergantung penuh pada policy DB.

## 5. Ketergantungan Kritis

- Env vars wajib:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Hook Supabase yang harus aktif:
  - `custom_access_token_hook` untuk claim `user_role`
- Fungsi DB yang dipakai aplikasi:
  - `assign_default_role()`
- Tabel inti yang harus ada:
  - `orders`, `customers`, `inventory`, `user_roles`, `role_permissions`

## 6. Risiko dan Technical Debt Terkini

1. Lint pipeline rusak (`npm run lint` gagal).
2. Tidak ada migration SQL versioned di repo, sehingga schema drift risk tinggi antar environment.
3. Route protection dominan client-side; belum ada server middleware atau SSR guard.
4. Validasi dan constraint domain masih banyak di level UI (belum enforced penuh via DB constraint).
5. Halaman `/customers` aktif tetapi tidak ada di navbar, sehingga statusnya setengah tersembunyi namun tetap dapat diakses langsung.

## 7. Rekomendasi Prioritas

1. Perbaiki script lint agar quality gate CI bisa jalan.
2. Tambahkan migration SQL ter-versioning untuk schema + RLS + functions.
3. Audit policy RLS di Supabase production/staging dan pastikan seluruh tabel sensitif sudah terkunci.
4. Tambahkan guard konsisten untuk route `/customers` (dan route lain) agar selaras dengan RBAC yang diinginkan.

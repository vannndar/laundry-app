# System Design - Laundry App

Tanggal audit: 2026-02-28
Lokasi repo: `d:\Proyek\laundry\laundry-app`

## 1. Ringkasan Sistem

Laundry App adalah aplikasi web manajemen laundry berbasis Next.js (App Router) dengan Supabase sebagai backend untuk:
- autentikasi user
- penyimpanan data operasional laundry
- kontrol akses berbasis role (RBAC)

Semua interaksi data dilakukan langsung dari browser ke Supabase menggunakan `@supabase/supabase-js`. Tidak ada API route internal Next.js pada project ini.

## 2. Stack Teknis

- Frontend framework: Next.js `16.1.6` (App Router)
- UI runtime: React `19.2.4`
- Styling: Tailwind CSS `3.3.0`
- Backend as a Service: Supabase (Auth + Postgres + RLS)
- Role decoding di client: `jwt-decode`
- Type system: TypeScript (mode longgar, `strict: false`)

## 3. Arsitektur Tingkat Tinggi

Alur utama:

1. User membuka halaman Next.js (semua page penting adalah Client Component).
2. Komponen membaca session dari Supabase Auth.
3. Hook `useRole` decode JWT claim `user_role`.
4. UI menyesuaikan menu dan redirect berbasis role.
5. Query/command dikirim langsung dari client ke tabel Supabase.
6. Keamanan data level database diharapkan dijaga oleh RLS + fungsi `authorize()`.

Diagram ringkas:

```text
Browser (Next.js client pages)
  -> Supabase Auth (login/signup/session/JWT)
  -> Supabase Postgres (orders, customers, inventory, user_roles, role_permissions)
     -> RLS policies + authorize() function
```

## 4. Modul Utama dan Tanggung Jawab

### 4.1 Shared Layer

- `src/app/layout.tsx`
  - root layout, injeksi `Navbar`, container global.
- `src/components/Navbar.tsx`
  - navigasi dinamis berdasarkan role
  - highlight route aktif
  - tampilkan email + role
  - logout
- `src/utils/supabaseClient.ts`
  - inisialisasi Supabase client dari env var
  - hanya aktif di browser
- `src/utils/useRole.ts`
  - ambil session dan decode claim `user_role` dari JWT.

### 4.2 Fitur Bisnis per Route

- `/login` (`src/app/login/page.tsx`)
  - login email/password.
- `/signup` (`src/app/signup/page.tsx`)
  - registrasi auth user
  - auto login
  - RPC `assign_default_role`
  - insert profile customer.
- `/` (`src/app/page.tsx`)
  - dashboard statistik operasional (status, tipe, delivery, revenue, discount, avg weight).
- `/orders` (`src/app/orders/page.tsx`)
  - list order, search, filter status/tanggal, sorting, pagination.
- `/orders/new` (`src/app/orders/new/page.tsx`)
  - buat order baru
  - kalkulasi harga otomatis berdasarkan berat + tipe
  - pilih customer via autocomplete
  - tambah customer baru dari modal.
- `/todo` (`src/app/todo/page.tsx`)
  - board proses order per status
  - klik untuk maju status
  - drag and drop antar kolom status.
- `/inventory` (`src/app/inventory/page.tsx`)
  - list aset dan consumable
  - filter/search
  - CRUD item inventory.
- `/analytics` (`src/app/analytics/page.tsx`)
  - KPI order, revenue, inventory value, trend per hari, top customer
  - export CSV.
- `/customer` (`src/app/customer/page.tsx`)
  - dashboard customer: total order + kartu status order milik user login.
- `/users` (`src/app/users/page.tsx`)
  - owner-only role management via tabel `user_roles`.
- `/customers` (`src/app/customers/page.tsx`)
  - list + tambah customer (halaman ada, link disembunyikan dari navbar).

### 4.3 Komponen Fitur

- `src/components/OrderCard.tsx`
  - render 1 order
  - edit inline, complete, delete.

## 5. RBAC Design (Aplikasi)

Role yang dipakai:
- `customer`
- `admin`
- `owner`

Aturan UI utama:
- customer: diarahkan ke experience personal (`/customer`).
- admin: operasional (`/orders`, `/orders/new`, `/todo`, `/inventory`).
- owner: semua fitur admin + `/analytics` + `/users`.

Catatan penting:
- Proteksi route dilakukan di client (redirect setelah page load).
- Proteksi data final tetap bergantung pada RLS di database.

## 6. Matriks Akses Route (Implementasi Saat Ini)

| Route | customer | admin | owner | Catatan |
|---|---|---|---|---|
| `/login`, `/signup` | Ya | Ya | Ya | Public auth pages |
| `/` | Redirect ke `/orders` | Ya | Ya | Dashboard operasional |
| `/customer` | Ya | Redirect | Redirect | Dashboard personal customer |
| `/orders` | Ya | Ya | Ya | Query `orders` |
| `/orders/new` | Redirect | Ya | Ya | Client guard |
| `/todo` | Redirect | Ya | Ya | Client guard |
| `/inventory` | Redirect | Ya | Ya | Client guard |
| `/analytics` | Redirect | Ya | Ya | Client guard |
| `/users` | Redirect | Redirect | Ya | Owner only |
| `/customers` | Ya* | Ya* | Ya* | Tidak ada guard role di file page |

\*Akses nyata tetap ditentukan RLS Supabase jika aktif benar.

## 7. Inventaris File Project (Tracked Files)

Semua file tracked yang dibaca pada audit ini:

- `.gitignore` - pola ignore project.
- `README.md` - panduan setup + SQL schema/RBAC.
- `next.config.js` - config Next.js.
- `package-lock.json` - lock dependency.
- `package.json` - script dan dependency.
- `postcss.config.js` - PostCSS config.
- `tailwind.config.js` - scope scanning Tailwind.
- `tsconfig.json` - konfigurasi TypeScript.
- `src/app/analytics/page.tsx` - analytics dashboard.
- `src/app/customer/page.tsx` - customer dashboard.
- `src/app/customers/page.tsx` - customers list + create.
- `src/app/globals.css` - global style.
- `src/app/inventory/page.tsx` - inventory CRUD.
- `src/app/layout.tsx` - root layout.
- `src/app/login/page.tsx` - login.
- `src/app/orders/new/page.tsx` - new order.
- `src/app/orders/page.tsx` - orders list.
- `src/app/page.tsx` - main dashboard.
- `src/app/signup/page.tsx` - signup + default role + customer insert.
- `src/app/todo/page.tsx` - todo kanban order.
- `src/app/users/page.tsx` - users role management.
- `src/components/Navbar.tsx` - navbar role-aware.
- `src/components/OrderCard.tsx` - order card actions.
- `src/utils/supabaseClient.ts` - supabase client init.
- `src/utils/useRole.ts` - role extraction from JWT.

## 8. Constraint Arsitektur

- Tidak ada backend API layer internal; query langsung dari browser.
- Kontrol akses route berada di client side (bukan server middleware).
- Source of truth skema database belum terversioning migration file dalam repo; saat ini didokumentasikan di README.

# Laundry App with Role‑Based Access Control (RBAC)

## Ringkasan

Laundry App adalah aplikasi web manajemen laundry berbasis **Next.js** dan **Supabase** dengan gaya antarmuka modern menggunakan **Tailwind CSS**.  Aplikasi ini menyediakan modul untuk mengelola pesanan, inventaris, pelanggan dan analitik.  Seluruh fitur diatur oleh **Role‑Based Access Control (RBAC)** sehingga setiap pengguna hanya melihat dan memodifikasi data yang sesuai dengan perannya (customer, admin, owner).

Versi ini mencakup perbaikan navigasi (navbar) yang menyoroti halaman aktif, menampilkan email serta peran pengguna yang sedang login, serta meningkatkan pengalaman RBAC di sisi klien.  README ini menjelaskan fitur lengkap aplikasi serta langkah‑langkah instalasi dari awal termasuk konfigurasi Supabase.

## Fitur Lengkap

### Navigasi dan Autentikasi

- **Navbar adaptif** – Tautan menu berbeda ditampilkan berdasarkan peran pengguna.  Halaman aktif disorot, dan email serta peran pengguna ditampilkan di pojok kanan atas.  Pelanggan hanya melihat halaman **“My Dashboard”** (daftar order milik mereka), admin melihat modul operasional (orders, todo, inventory, customers), dan owner memiliki akses tambahan ke halaman manajemen pengguna.
- **Autentikasi Supabase** – Pengguna dapat mendaftar dan login dengan email/kata sandi.  Setelah login, klaim `user_role` disuntikkan ke token JWT melalui hook khusus dan digunakan untuk menentukan izin.
- **Peran default otomatis** – Saat pendaftaran berhasil, aplikasi memanggil fungsi RPC `assign_default_role` di Supabase untuk menambahkan peran `customer` ke pengguna yang baru.  Owner pertama tetap perlu menetapkan dirinya sebagai owner melalui panel Supabase atau halaman manajemen pengguna.
- **RBAC klien & server** – Hook React (`useRole`) membaca klaim `user_role` dari token JWT dan menyesuaikan UI.  Di database, fungsi `authorize()` mengecek izin sebelum memberikan akses ke data.

### Manajemen Pesanan

- **Daftar Pesanan** – Halaman `/orders` menampilkan pesanan dengan pencarian, pengurutan (berdasarkan tanggal, status, atau tipe) dan tombol untuk menandai pesanan selesai.  Pesanan ditarik dari tabel `orders` dan difilter sesuai peran.
- **Buat Pesanan Baru** – Halaman `/orders/new` menyediakan formulir lengkap: daftar barang, jenis layanan (CK/CKS), permintaan antar, berat, harga, promo, metode pembayaran (cash/transfer/e‑wallet), permintaan cuci/setrika, dan pemilihan pelanggan.  Harga akhir dihitung otomatis dari harga dikurangi promo.
- **To‑Do Board** – Halaman `/todo` mengelompokkan pesanan berdasarkan status (`pending → washing → drying → ironing → delivery → completed`).  Klik kartu pesanan untuk memindahkan statusnya ke tahap berikutnya.

### Halaman Khusus Peran

- **My Dashboard (Customer)** – Halaman `/customer` hanya tersedia untuk peran `customer`.  Halaman ini menampilkan jumlah total pesanan milik pengguna serta daftar pesanan mereka dalam bentuk kartu berwarna dengan status, tanggal dan deskripsi singkat.
- **Users Management (Owner)** – Halaman `/users` hanya tersedia untuk peran `owner`.  Owner dapat melihat seluruh entri pada tabel `user_roles`, terbagi berdasarkan peran, lengkap dengan jumlah total per peran.  Setiap entri menyertakan dropdown untuk mengganti peran pengguna secara instan tanpa harus menulis SQL manual.

### Inventaris

- **Daftar Aset & Consumable** – Halaman `/inventory` memisahkan barang menjadi **assets** dan **consumables**.  Setiap kartu menampilkan nama, kapasitas, satuan, kondisi dan status.  Klik kartu untuk membuka modal dan memperbarui kondisi atau status.
- **Tambah Item** – Formulir di halaman yang sama memungkinkan admin/owner menambah barang baru dengan tipe, kapasitas, satuan, harga, kondisi dan status.  Data `created_by` otomatis diisi berdasarkan pengguna yang menambah item.

### Pelanggan

- **Daftar Pelanggan** – Halaman `/customers` menampilkan tabel pelanggan berisi ID, nama, nomor telepon, alamat, jumlah pesanan dan pesanan yang sedang diproses.  Tabel dapat di-scroll dan mudah dibaca.
- **Tambah Pelanggan** – Formulir di halaman yang sama memungkinkan menambah pelanggan baru.  Kolom `number_of_order` dan `order_in_process` diset awalnya nol dan dapat diotomatisasi melalui view atau trigger.

### Analitik & Dashboard

- **Dashboard** – Halaman utama (`/`) menampilkan statistik jumlah pesanan per status, per jenis layanan dan jumlah permintaan antar.  Hanya admin atau owner yang dapat melihat dasbor; pelanggan dialihkan ke halaman pesanan.
- **Analitik Lanjutan** – Halaman `/analytics` menghitung total pesanan, pesanan yang selesai, rata‑rata pesanan per hari dalam 7 hari terakhir, serta jumlah aset dan consumables.  Ada tempat khusus untuk menambahkan analitik keuangan (pendapatan, nilai aset, dll.).

### Role‑Based Access Control (RBAC)

Aplikasi ini menggunakan RBAC untuk membatasi akses pada tingkat UI dan database:

1. **Peran & Izin** – Enum `app_role` dan `app_permission` didefinisikan di database.  Peran `customer`, `admin` dan `owner` dihubungkan dengan izin seperti `view_own_orders`, `manage_orders`, `view_dashboard` dan sebagainya【907940513368480†L61-L76】.
2. **Tabel peran** – Tabel `user_roles` menghubungkan setiap `auth.users.id` dengan satu atau lebih peran.  Tabel `role_permissions` menetapkan izin per peran【907940513368480†L79-L123】.
3. **Custom Access Token Hook** – Fungsi PostgreSQL `custom_access_token_hook(event jsonb)` membaca peran pengguna dari `user_roles` dan menambahkan klaim `user_role` ke JWT sebelum dikembalikan ke klien.
4. **Fungsi authorize** – Fungsi `authorize(requested_permission app_permission)` mengembalikan `boolean` jika peran pengguna memiliki izin yang diminta【907940513368480†L61-L76】.  Fungsi ini dipanggil dalam kebijakan Row Level Security (RLS).
5. **Kebijakan RLS** – Setiap tabel (orders, inventory, customers) diaktifkan RLS‑nya dan ditambahkan kebijakan `SELECT`/`INSERT`/`UPDATE` yang memanggil `authorize()` agar hanya pengguna dengan izin yang tepat yang dapat melihat atau memodifikasi data.

## Langkah Instalasi Lengkap

Ikuti panduan ini untuk menjalankan aplikasi dari awal.  Pastikan Anda sudah memiliki koneksi internet dan hak akses untuk membuat proyek di Supabase.

### 1. Persyaratan Sistem

1. **Node.js** – Versi ≥ 18. Instal melalui [nodejs.org](https://nodejs.org/) atau manajer paket favorit Anda.
2. **npm** – Terinstal bersama Node.js.  Anda juga dapat menggunakan `pnpm` atau `yarn` jika diinginkan.
3. **Supabase CLI (opsional)** – Memudahkan menjalankan Supabase lokal.  Instal melalui npm:
   ```sh
   npm install -g supabase
   ```

### 2. Unduh Proyek

Anda dapat mengkloning repositori ini atau menggunakan berkas ZIP yang disediakan.  Jika menggunakan ZIP, ekstrak isi arsip ke folder yang diinginkan.  Setelah itu, masuk ke direktori `laundry-app`.

```sh
cd laundry-app
```

### 3. Membuat Proyek Supabase

1. Buka [Supabase](https://supabase.com) dan login dengan akun Anda (buat akun gratis jika belum ada).
2. Klik **New Project**, beri nama proyek, pilih kata sandi dan server region.  Proses provisioning akan memakan waktu beberapa menit.
3. Setelah proyek dibuat, buka tab **Project Settings → Database** dan catat **Project URL** serta **Anon public API key**.  Keduanya diperlukan untuk konfigurasi `.env.local` nanti.
4. Masuk ke **SQL Editor** dan jalankan perintah berikut untuk mengaktifkan ekstensi UUID:
   ```sql
   create extension if not exists "uuid-ossp";
   ```

### 4. Menyiapkan Skema RBAC

Jalankan perintah SQL ini di **SQL Editor** Supabase Anda.  Pastikan memilih **Run** setelah setiap blok.  Blok ini menciptakan enum peran dan izin, tabel `user_roles` dan `role_permissions`, serta mengisi izin default【907940513368480†L61-L76】:

```sql
-- Buat enum peran dan izin
create type public.app_role as enum ('customer', 'admin', 'owner');

create type public.app_permission as enum (
  'view_own_orders',    -- customers may read their own orders
  'view_all_orders',    -- admins/owners may read all orders
  'manage_orders',      -- admins/owners may insert/update orders
  'view_dashboard',     -- admins/owners may view the dashboard page
  'manage_inventory',   -- admins/owners may create/update inventory
  'view_customers',     -- admins/owners may read customers
  'manage_customers'    -- admins/owners may insert customers
);

-- Tabel penghubung user dengan peran
create table public.user_roles (
  id bigint generated by default as identity primary key,
  user_id uuid references auth.users on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);

-- Tabel izin per peran
create table public.role_permissions (
  id bigint generated by default as identity primary key,
  role public.app_role not null,
  permission public.app_permission not null,
  unique (role, permission)
);

-- Isi izin default
insert into public.role_permissions (role, permission) values
  ('customer', 'view_own_orders'),
  -- admin permissions
  ('admin', 'view_all_orders'),  ('admin', 'manage_orders'),
  ('admin', 'view_dashboard'),   ('admin', 'manage_inventory'),
  ('admin', 'view_customers'),   ('admin', 'manage_customers'),
  -- owner permissions (owner inherits all admin rights)
  ('owner', 'view_all_orders'),  ('owner', 'manage_orders'),
  ('owner', 'view_dashboard'),   ('owner', 'manage_inventory'),
  ('owner', 'view_customers'),   ('owner', 'manage_customers');
```

### 5. Membuat Tabel Utama

Tabel ini menyimpan data order, inventaris dan pelanggan.  Jalankan perintah berikut di SQL Editor:

```sql
-- Tabel ORDERS
create table public.orders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  items text,
  tipe text,                 -- CK atau CKS
  delivery boolean default false,
  berat numeric,
  harga numeric,
  promo numeric,
  harga_akhir numeric,
  payment text,
  cuci_req boolean default true,
  setrika_req boolean default true,
  handle_by uuid references auth.users(id),
  id_customer uuid references public.customers(id),
  status text not null default 'pending',
  created_at timestamp with time zone default now()
);

-- Tabel INVENTORY
create table public.inventory (
  id uuid primary key default uuid_generate_v4(),
  tipe text not null,       -- 'asset' atau 'consumable'
  nama text not null,
  kapasitas numeric,
  satuan text,
  harga numeric,
  condition text,
  status text,
  created_by uuid references auth.users(id),
  created_at timestamp with time zone default now(),
  edited_at timestamp with time zone
);

-- Tabel CUSTOMERS
create table public.customers (
  id uuid primary key default uuid_generate_v4(),
  nama text not null,
  nomer text not null,
  alamat text not null,
  number_of_order integer default 0,
  order_in_process integer default 0,
  created_at timestamp with time zone default now()
);
```

### 6. Hook Akses Token & Fungsi Autorisasi

Untuk memasukkan `user_role` ke dalam JWT dan mengecek izin, jalankan fungsi berikut di SQL Editor:

```sql
-- Hook yang menambahkan klaim user_role ke JWT
create or replace function public.custom_access_token_hook(event jsonb)
  returns jsonb language plpgsql stable as
$$
declare
  claims jsonb;
  user_role public.app_role;
begin
  select role into user_role
  from public.user_roles
  where user_id = (event->>'user_id')::uuid;
  claims := event->'claims';
  if user_role is not null then
    claims := jsonb_set(claims, '{user_role}', to_jsonb(user_role));
  else
    claims := jsonb_set(claims, '{user_role}', 'null');
  end if;
  event := jsonb_set(event, '{claims}', claims);
  return event;
end;
$$;

-- Beri hak eksekusi pada supabase_auth_admin
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook to supabase_auth_admin;
grant all on table public.user_roles to supabase_auth_admin;
revoke all on table public.user_roles from authenticated, anon, public;
create policy "Allow auth admin to read user roles" on public.user_roles as
  permissive for select to supabase_auth_admin using (true);

-- Fungsi untuk memeriksa izin berdasarkan peran
create or replace function public.authorize(requested_permission public.app_permission)
  returns boolean
  language plpgsql
  stable
  security definer
  set search_path = ''
as $$
declare
  bind_permissions int;
  user_role public.app_role;
begin
  select (auth.jwt() ->> 'user_role')::public.app_role into user_role;
  select count(*) into bind_permissions
  from public.role_permissions
  where role_permissions.permission = requested_permission
    and role_permissions.role = user_role;
  return bind_permissions > 0;
end;
$$;
```

```sql
-- Fungsi assign_default_role
-- Fungsi ini memberikan peran 'customer' kepada pengguna yang baru login.
-- Dipanggil dari klien setelah sign‑up melalui RPC.
create or replace function public.assign_default_role()
  returns void
  language plpgsql
  security definer
as $$
begin
  insert into public.user_roles (user_id, role)
    values (auth.uid(), 'customer')
    on conflict do nothing;
end;
$$;

grant execute on function public.assign_default_role() to authenticated;
```

Setelah membuat hook, aktifkan di **Authentication → Hooks** di dashboard Supabase dengan memilih *Custom Access Token Hook* dan menunjuk fungsi `public.custom_access_token_hook`.

### 7. Kebijakan RLS (Row Level Security)

Aktifkan RLS di setiap tabel dan buat kebijakan yang memanggil fungsi `authorize()` untuk mengontrol akses.  Contoh untuk tabel `orders`:

```sql
alter table public.orders enable row level security;

-- Pelanggan melihat hanya pesanan miliknya
create policy "Orders: customers may view own" on public.orders
  for select using (
    public.authorize('view_own_orders')
    and auth.uid() = user_id
  );

-- Admin/Owner melihat semua
create policy "Orders: admins and owners view all" on public.orders
  for select using (
    public.authorize('view_all_orders')
  );

-- Admin/Owner dapat menambahkan/memperbarui pesanan
create policy "Orders: admins and owners modify" on public.orders
  for insert, update
  using (public.authorize('manage_orders'))
  with check (public.authorize('manage_orders'));
```

Buat kebijakan serupa pada tabel `inventory` dan `customers` dengan menggunakan izin `manage_inventory`, `view_customers` dan `manage_customers`.

### 8. Menentukan Variabel Lingkungan

Setelah Supabase siap, salin berkas `.env.example` menjadi `.env.local` di akar proyek dan isi dengan URL serta anon key proyek Anda:

```sh
cp .env.example .env.local
```

Kemudian buka `.env.local` dan atur:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 9. Instalasi Dependensi & Menjalankan Aplikasi

1. Pastikan berada di direktori `laundry-app`.
2. Jalankan instalasi paket:

   ```sh
   npm install
   ```

3. Mulai server pengembangan Next.js:

   ```sh
   npm run dev
   ```

4. Buka `http://localhost:3000` di browser.  Anda kini dapat mendaftar akun, login dan mengelola pesanan, inventaris, pelanggan serta melihat statistik.

### 10. Menugaskan Peran pada Pengguna Baru

Fungsi `assign_default_role()` (dibuat pada langkah sebelumnya) memberikan peran `customer` secara otomatis kepada setiap pengguna yang baru mendaftar.  Dengan demikian, Anda tidak lagi perlu menjalankan SQL manual untuk menetapkan peran standar.

Untuk kasus berikut, Anda masih perlu memperbarui tabel `user_roles` secara manual atau melalui halaman manajemen pengguna:

- **Owner pertama** – Setelah membuat akun pertama Anda, masuk ke Supabase SQL editor dan tetapkan peran `owner` untuk diri sendiri agar memiliki hak administratif penuh:

  ```sql
  insert into public.user_roles (user_id, role)
  values ('00000000-0000-0000-0000-000000000000', 'owner');
  ```
  Gantikan UUID dengan `auth.users.id` Anda sendiri.

- **Mempromosikan/demoting pengguna** – Gunakan halaman **Users** (tersedia bagi peran `owner`) untuk melihat semua pengguna dan mengganti peran mereka (customer ↔︎ admin ↔︎ owner) secara interaktif.  Secara teknis, halaman tersebut melakukan update pada tabel `user_roles` melalui Supabase.

Jika Anda tidak ingin menggunakan halaman Users, Anda masih dapat menjalankan perintah SQL berikut untuk mengubah peran:

```sql
update public.user_roles
set role = 'admin'
where user_id = '00000000-0000-0000-0000-000000000000';
```


## Kesimpulan

Laundry App menyediakan kerangka lengkap untuk mengelola bisnis laundry modern dengan antarmuka ramah pengguna dan sistem kontrol akses berbasis peran.  Dengan mengikuti panduan instalasi ini Anda dapat menjalankan aplikasi secara lokal, mengatur database Supabase dengan izin terdefinisi, dan mengembangkan fitur lebih lanjut sesuai kebutuhan Anda.  Perbaikan navbar pada versi ini membantu pengguna mengetahui halaman aktif sekaligus identitas mereka, sementara struktur RBAC memastikan keamanan data di lapisan UI maupun database.
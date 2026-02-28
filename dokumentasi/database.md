# Database Documentation - Laundry App

Tanggal audit: 2026-02-28
Sumber analisis:
- query nyata di file `src/**`
- definisi SQL pada `README.md`

Catatan: project ini belum menyimpan migration SQL terpisah di repo. Karena itu, dokumentasi ini adalah gabungan "schema yang digunakan aplikasi" dan "schema yang dijelaskan README".

## 1. Platform Database

- Engine: PostgreSQL (Supabase managed)
- Auth provider: Supabase Auth (`auth.users`)
- Akses data dari aplikasi: direct client query via `@supabase/supabase-js`
- Security model: Row Level Security (RLS) + fungsi `authorize()` (berdasarkan README setup)

## 2. Entitas dan Struktur

## 2.1 Enum RBAC

### `public.app_role`
- `customer`
- `admin`
- `owner`

### `public.app_permission`
- `view_own_orders`
- `view_all_orders`
- `manage_orders`
- `view_dashboard`
- `manage_inventory`
- `view_customers`
- `manage_customers`

## 2.2 Tabel RBAC

### `public.user_roles`

Tujuan: mapping user Supabase Auth ke role aplikasi.

Kolom:
- `id` `bigint` identity, primary key
- `user_id` `uuid` not null, FK ke `auth.users(id)`, on delete cascade
- `role` `public.app_role` not null

Constraint:
- unique (`user_id`, `role`)

Dipakai oleh aplikasi:
- `src/app/users/page.tsx`: select + update role
- `custom_access_token_hook`: baca role untuk injeksi JWT claim

### `public.role_permissions`

Tujuan: mapping role ke permission granular.

Kolom:
- `id` `bigint` identity, primary key
- `role` `public.app_role` not null
- `permission` `public.app_permission` not null

Constraint:
- unique (`role`, `permission`)

Seed default (README):
- customer: `view_own_orders`
- admin: seluruh permission operasional
- owner: seluruh permission operasional (setara/lebih tinggi dari admin)

## 2.3 Tabel Operasional

### `public.customers`

Kolom:
- `id` `uuid` PK default `uuid_generate_v4()`
- `nama` `text` not null
- `nomer` `text` not null
- `alamat` `text` not null
- `number_of_order` `integer` default `0`
- `order_in_process` `integer` default `0`
- `created_at` `timestamptz` default `now()`

Dipakai oleh aplikasi:
- signup insert customer profile (id diset sama dengan `auth.users.id`)
- create order: search customer + optional quick create customer
- customers page: list + insert
- analytics: lookup nama customer untuk top revenue.

### `public.orders`

Kolom:
- `id` `uuid` PK default `uuid_generate_v4()`
- `user_id` `uuid` not null, FK ke `auth.users(id)` cascade delete
- `items` `text`
- `tipe` `text` (`CK` / `CKS` pada UI)
- `delivery` `boolean` default `false`
- `berat` `numeric`
- `harga` `numeric`
- `promo` `numeric`
- `harga_akhir` `numeric`
- `payment` `text` (`cash` / `transfer` / `ewallet` pada UI)
- `cuci_req` `boolean` default `true`
- `setrika_req` `boolean` default `true`
- `handle_by` `uuid` FK ke `auth.users(id)`
- `id_customer` `uuid` FK ke `public.customers(id)`
- `status` `text` not null default `'pending'`
- `created_at` `timestamptz` default `now()`

Status flow yang dipakai UI:
- `pending -> washing -> drying -> ironing -> delivery -> completed`

Dipakai oleh aplikasi:
- dashboard, orders list, order card edit/delete/complete
- new order insert
- todo board update status
- customer dashboard (filter by `user_id`)
- analytics agregasi finansial dan tren.

### `public.inventory`

Kolom:
- `id` `uuid` PK default `uuid_generate_v4()`
- `tipe` `text` not null (`asset` / `consumable`)
- `nama` `text` not null
- `kapasitas` `numeric`
- `satuan` `text`
- `harga` `numeric`
- `condition` `text` (`good` / `bad` di UI)
- `status` `text` (`stored` / `in_use` / `out` di UI)
- `created_by` `uuid` FK ke `auth.users(id)`
- `created_at` `timestamptz` default `now()`
- `edited_at` `timestamptz`

Dipakai oleh aplikasi:
- inventory page untuk list/filter/insert/update/delete
- analytics untuk count dan total nilai per tipe.

## 3. Relasi Antar Tabel

Relasi utama:

```text
auth.users (Supabase Auth)
  1 --- n user_roles.user_id
  1 --- n orders.user_id
  1 --- n inventory.created_by
  1 --- n orders.handle_by

customers.id
  1 --- n orders.id_customer
```

Catatan implementasi:
- saat signup, customer profile dibuat dengan `customers.id = auth.users.id` (1:1 intent)
- namun halaman create order juga bisa membuat customer baru biasa (id UUID random). Jadi secara data model, relasi 1:1 tidak sepenuhnya dipaksa oleh skema.

## 4. Fungsi Database (RBAC)

### `public.custom_access_token_hook(event jsonb) -> jsonb`
- membaca role dari `user_roles` berdasarkan `event.user_id`
- menyisipkan claim `user_role` ke JWT claims.

### `public.authorize(requested_permission app_permission) -> boolean`
- membaca claim `user_role` dari JWT (`auth.jwt()`)
- cek tabel `role_permissions`
- return `true` jika role punya permission.

### `public.assign_default_role() -> void`
- insert role `customer` untuk `auth.uid()`
- dipanggil dari signup page via RPC
- menggunakan `on conflict do nothing`.

## 5. RLS dan Policy

Pattern policy yang didesain (README):
- `orders`:
  - customer dapat read order sendiri (`auth.uid() = user_id`) jika punya `view_own_orders`
  - admin/owner read all jika punya `view_all_orders`
  - admin/owner insert/update jika punya `manage_orders`
- `inventory`:
  - akses berdasarkan permission `manage_inventory`
- `customers`:
  - read dan write berdasarkan `view_customers` / `manage_customers`

Catatan:
- definisi policy lengkap `inventory` dan `customers` tidak tersimpan sebagai migration di repo.
- validitas akhir policy harus diverifikasi langsung di project Supabase.

## 6. Matriks Operasi Database per Fitur

| Fitur / Halaman | Table | Operasi |
|---|---|---|
| Login | `auth.users` | sign in |
| Signup | `auth.users`, `user_roles`, `customers` | sign up, RPC assign role, insert customer |
| Dashboard `/` | `orders` | select aggregate client-side |
| Orders `/orders` | `orders` | select |
| OrderCard | `orders` | update, delete |
| New Order `/orders/new` | `orders`, `customers` | insert order, select customer, insert customer |
| To-do `/todo` | `orders` | select, update status |
| Inventory `/inventory` | `inventory` | select, insert, update, delete |
| Customers `/customers` | `customers` | select, insert |
| Customer Dashboard `/customer` | `orders` | select by `user_id` |
| Analytics `/analytics` | `orders`, `inventory`, `customers` | select multi tabel |
| Users `/users` | `user_roles` | select, update |

## 7. Index dan Constraint yang Terlihat

Default/explicit dari README:
- PK index pada semua primary key
- unique index:
  - `user_roles (user_id, role)`
  - `role_permissions (role, permission)`
- FK constraints:
  - ke `auth.users` dan `customers`

Belum terlihat index tambahan untuk query berat:
- `orders(created_at)`, `orders(status)`, `orders(user_id)`, `orders(id_customer)`
- `inventory(tipe)`, `customers(nama)`

Jika data membesar, index di atas disarankan untuk performa.

## 8. Gap yang Perlu Diperhatikan

- Tidak ada migration file ter-versioning di repo, sehingga drift schema antar environment berisiko.
- Keamanan sangat bergantung pada RLS; sementara aplikasi banyak query langsung dari client.
- Halaman `/customers` belum punya guard role di level UI page.

"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { useRole } from '../../utils/useRole';

interface InventoryItem {
  id: string;
  tipe: string;
  nama: string;
  kapasitas: number;
  satuan: string;
  harga: number;
  condition: string;
  status: string;
  created_by?: string;
  created_at?: string;
}

/**
 * Inventory page
 *
 * Lists current inventory items and provides a form for adding new items. The
 * items table tracks both assets and consumable goods. Only the basic fields
 * defined in the requirements document are handled here; you can extend this
 * form and the table as needed. Newly added items are inserted with the
 * currently signed‑in user as `created_by`.
 */
export default function InventoryPage() {
  const router = useRouter();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    tipe: 'asset',
    nama: '',
    kapasitas: '',
    satuan: 'kg',
    harga: '',
    condition: 'good',
    status: 'stored',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  // search and filter state for inventory list
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCondition, setFilterCondition] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const role = useRole();

  useEffect(() => {
    const fetchItems = async () => {
      const { data, error } = await supabase.from('inventory').select('*');
      if (error) {
        console.error('Error fetching inventory', error);
        setLoading(false);
        return;
      }
      setItems((data as any) ?? []);
      setLoading(false);
    };
    fetchItems();
  }, []);

  // Redirect customers to orders page
  useEffect(() => {
    if (!role) return;
    if (role !== 'admin' && role !== 'owner') {
      router.push('/orders');
    }
  }, [role, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      router.push('/login');
      return;
    }
    const userId = auth.user.id;
    // Validate numeric fields: kapasitas and harga should not be negative
    const kapasitasNum = form.kapasitas === '' ? null : Number(form.kapasitas);
    const hargaNum = form.harga === '' ? null : Number(form.harga);
    if (kapasitasNum !== null && kapasitasNum < 0) {
      setErrorMsg('Capacity must be non‑negative');
      return;
    }
    if (hargaNum !== null && hargaNum < 0) {
      setErrorMsg('Price must be non‑negative');
      return;
    }
    const { error } = await supabase.from('inventory').insert({
      tipe: form.tipe,
      nama: form.nama,
      kapasitas: kapasitasNum,
      satuan: form.satuan,
      harga: hargaNum,
      condition: form.condition,
      status: form.status,
      created_by: userId,
    });
    if (error) {
      setErrorMsg(error.message);
    } else {
      // refresh list
      const { data, error: fetchError } = await supabase.from('inventory').select('*');
      if (!fetchError) {
        setItems((data as any) ?? []);
      }
      // reset form
      setForm({ tipe: 'asset', nama: '', kapasitas: '', satuan: 'kg', harga: '', condition: 'good', status: 'stored' });
    }
  };

  // Update selected item condition or status
  const handleUpdateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    // Validate numeric fields for update
    if (selectedItem.kapasitas !== null && selectedItem.kapasitas < 0) {
      alert('Capacity must be non‑negative');
      return;
    }
    if (selectedItem.harga !== null && selectedItem.harga < 0) {
      alert('Price must be non‑negative');
      return;
    }
    const { error } = await supabase
      .from('inventory')
      .update({
        nama: selectedItem.nama,
        kapasitas: selectedItem.kapasitas,
        satuan: selectedItem.satuan,
        harga: selectedItem.harga,
        condition: selectedItem.condition,
        status: selectedItem.status,
      })
      .eq('id', selectedItem.id);
    if (error) {
      alert(error.message);
    } else {
      // refresh items
      const { data, error: fetchError } = await supabase.from('inventory').select('*');
      if (!fetchError) {
        setItems((data as any) ?? []);
      }
      setSelectedItem(null);
    }
  };

  // Delete selected item from inventory
  const handleDeleteItem = async () => {
    if (!selectedItem) return;
    if (!confirm('Are you sure you want to delete this item?')) return;
    const { error } = await supabase.from('inventory').delete().eq('id', selectedItem.id);
    if (error) {
      alert(error.message);
    } else {
      const { data, error: fetchError } = await supabase.from('inventory').select('*');
      if (!fetchError) {
        setItems((data as any) ?? []);
      }
      setSelectedItem(null);
    }
  };

  // Filter items based on search and selected filters
  const filteredItems = items.filter((item) => {
    if (search && !item.nama.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (filterType !== 'all' && item.tipe !== filterType) {
      return false;
    }
    if (filterCondition !== 'all' && item.condition !== filterCondition) {
      return false;
    }
    if (filterStatus !== 'all' && item.status !== filterStatus) {
      return false;
    }
    return true;
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Inventory</h1>
      {loading ? (
        <p>Loading inventory…</p>
      ) : (
        <div className="space-y-8">
          {/* Search and filter controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name…"
              className="border border-gray-300 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="border border-gray-300 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">All Types</option>
              <option value="asset">Asset</option>
              <option value="consumable">Consumable</option>
            </select>
            <select
              value={filterCondition}
              onChange={(e) => setFilterCondition(e.target.value)}
              className="border border-gray-300 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">All Conditions</option>
              <option value="good">Good</option>
              <option value="bad">Bad</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">All Statuses</option>
              <option value="stored">Stored</option>
              <option value="in_use">In Use</option>
              <option value="out">Out</option>
            </select>
          </div>
          {/* Assets list */}
          <div>
            <h2 className="text-lg font-semibold mb-2">Assets</h2>
            {filteredItems.filter((i) => i.tipe === 'asset').length > 0 ? (
              <div className="space-y-2">
                {filteredItems
                  .filter((i) => i.tipe === 'asset')
                  .map((item) => (
                    <div
                      key={item.id}
                      className="border border-indigo-200 bg-indigo-50 rounded p-3 cursor-pointer hover:bg-indigo-100"
                      onClick={() => setSelectedItem(item)}
                    >
                      <p className="font-semibold text-indigo-800">{item.nama}</p>
                      <p className="text-sm text-indigo-700">
                        Qty: {item.kapasitas ?? '-'} {item.satuan}
                      </p>
                      <p className="text-xs text-indigo-600">
                        Condition: {item.condition}, Status: {item.status}
                      </p>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No assets found.</p>
            )}
          </div>
          {/* Consumables list */}
          <div>
            <h2 className="text-lg font-semibold mb-2">Consumables</h2>
            {filteredItems.filter((i) => i.tipe === 'consumable').length > 0 ? (
              <div className="space-y-2">
                {filteredItems
                  .filter((i) => i.tipe === 'consumable')
                  .map((item) => (
                    <div
                      key={item.id}
                      className="border border-green-200 bg-green-50 rounded p-3 cursor-pointer hover:bg-green-100"
                      onClick={() => setSelectedItem(item)}
                    >
                      <p className="font-semibold text-green-800">{item.nama}</p>
                      <p className="text-sm text-green-700">
                        Qty: {item.kapasitas ?? '-'} {item.satuan}
                      </p>
                      <p className="text-xs text-green-600">
                        Condition: {item.condition}, Status: {item.status}
                      </p>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No consumables found.</p>
            )}
          </div>
          {/* Add item form */}
          <div className="bg-white rounded shadow p-4">
            <h2 className="text-lg font-semibold mb-2">Add New Item</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="nama" className="block text-sm font-medium text-gray-700">
                  Name
                </label>
                <input
                  id="nama"
                  name="nama"
                  type="text"
                  value={form.nama}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="tipe" className="block text-sm font-medium text-gray-700">
                  Type
                </label>
                <select
                  id="tipe"
                  name="tipe"
                  value={form.tipe}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="asset">Asset</option>
                  <option value="consumable">Consumable</option>
                </select>
              </div>
              <div>
                <label htmlFor="kapasitas" className="block text-sm font-medium text-gray-700">
                  Capacity
                </label>
                <input
                  id="kapasitas"
                  name="kapasitas"
                  type="number"
                  value={form.kapasitas}
                  onChange={handleChange}
                  min={0}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="satuan" className="block text-sm font-medium text-gray-700">
                  Unit
                </label>
                <select
                  id="satuan"
                  name="satuan"
                  value={form.satuan}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="kg">kg</option>
                  <option value="ml">ml</option>
                  <option value="pc">pc</option>
                  <option value="liter">liter</option>
                </select>
              </div>
              <div>
                <label htmlFor="harga" className="block text-sm font-medium text-gray-700">
                  Price (Rp)
                </label>
                <input
                  id="harga"
                  name="harga"
                  type="number"
                  value={form.harga}
                  onChange={handleChange}
                  min={0}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="condition" className="block text-sm font-medium text-gray-700">
                  Condition
                </label>
                <select
                  id="condition"
                  name="condition"
                  value={form.condition}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="good">Good</option>
                  <option value="bad">Bad</option>
                </select>
              </div>
              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="stored">Stored</option>
                  <option value="in_use">In Use</option>
                  <option value="out">Out</option>
                </select>
              </div>
              <div className="md:col-span-2">
                {errorMsg && <p className="text-red-600 text-sm mb-2">{errorMsg}</p>}
                <button
                  type="submit"
                  className="w-full bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-500"
                >
                  Add Item
                </button>
              </div>
            </form>
          </div>
          {/* Detail modal for editing item */}
          {selectedItem && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold mb-4">Edit Item</h3>
                <form onSubmit={handleUpdateItem} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Name</label>
                    <input
                      type="text"
                      value={selectedItem.nama}
                      onChange={(e) => setSelectedItem({ ...selectedItem, nama: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Capacity</label>
                    <input
                      type="number"
                      min={0}
                      value={selectedItem.kapasitas ?? ''}
                      onChange={(e) => setSelectedItem({ ...selectedItem, kapasitas: e.target.value === '' ? null : Number(e.target.value) })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Unit</label>
                    <select
                      value={selectedItem.satuan}
                      onChange={(e) => setSelectedItem({ ...selectedItem, satuan: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="kg">kg</option>
                      <option value="ml">ml</option>
                      <option value="pc">pc</option>
                      <option value="liter">liter</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Price (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      value={selectedItem.harga ?? ''}
                      onChange={(e) => setSelectedItem({ ...selectedItem, harga: e.target.value === '' ? null : Number(e.target.value) })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Condition</label>
                    <select
                      value={selectedItem.condition}
                      onChange={(e) => setSelectedItem({ ...selectedItem, condition: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="good">Good</option>
                      <option value="bad">Bad</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select
                      value={selectedItem.status}
                      onChange={(e) => setSelectedItem({ ...selectedItem, status: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="stored">Stored</option>
                      <option value="in_use">In Use</option>
                      <option value="out">Out</option>
                    </select>
                  </div>
                  <div className="flex justify-between space-x-2">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteItem}
                      className="bg-red-500 hover:bg-red-400 text-white px-4 py-1 rounded"
                    >
                      Delete
                    </button>
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1 rounded"
                    >
                      Save
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

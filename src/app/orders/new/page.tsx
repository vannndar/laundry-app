"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../utils/supabaseClient';
import { useEffect } from 'react';
import { useRole } from '../../../utils/useRole';

/**
 * The New Order page provides a form for creating a new laundry order. Users
 * specify the items they want cleaned, and upon submission the order is
 * inserted into the `orders` table in Supabase with a default status of
 * "pending". After insertion, the user is redirected back to the orders
 * page.
 */
export default function NewOrderPage() {
  const router = useRouter();
  // Order details state
  const [items, setItems] = useState('');
  const [tipe, setTipe] = useState('CK');
  const [delivery, setDelivery] = useState(false);
  const [berat, setBerat] = useState<number | ''>('');
  const [harga, setHarga] = useState<number | ''>('');
  const [promo, setPromo] = useState<number | ''>('');
  const [payment, setPayment] = useState('cash');
  const [cuciReq, setCuciReq] = useState(true);
  const [setrikaReq, setSetrikaReq] = useState(true);
  const [idCustomer, setIdCustomer] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // control for adding a new customer
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCust, setNewCust] = useState({ nama: '', nomer: '', alamat: '' });
  const [custMessage, setCustMessage] = useState<string | null>(null);
  // Search term for customer auto‑complete
  const [customerSearch, setCustomerSearch] = useState('');
  // Suggestions returned from the database search
  const [customerSuggestions, setCustomerSuggestions] = useState<
    { id: string; nama: string; nomer: string }[]
  >([]);
  const role = useRole();

  // Redirect customers (non-admin/owner) away from new order page
  useEffect(() => {
    if (!role) return;
    if (role !== 'admin' && role !== 'owner') {
      router.push('/orders');
    }
  }, [role, router]);

  // Watch for changes to the search term and query matching customers by name.
  useEffect(() => {
    // If the search term is empty, clear suggestions and selected customer.
    if (!customerSearch) {
      setCustomerSuggestions([]);
      setIdCustomer('');
      return;
    }
    const fetchSuggestions = async () => {
      // Use ilike to perform a case‑insensitive search on the customer name.
      const { data, error } = await supabase
        .from('customers')
        .select('id, nama, nomer')
        .ilike('nama', `%${customerSearch}%`);
      if (!error) {
        setCustomerSuggestions((data as any) ?? []);
      } else {
        setCustomerSuggestions([]);
      }
    };
    fetchSuggestions();
  }, [customerSearch]);

  // Price per kg rates based on type
  const PRICE_RATES: Record<string, number> = { CK: 6000, CKS: 8000 };

  // Auto calculate price whenever weight or type changes
  useEffect(() => {
    if (berat !== '' && typeof berat === 'number' && berat > 0) {
      const rate = PRICE_RATES[tipe] || 0;
      const computed = berat * rate;
      setHarga(Number(computed.toFixed(0)));
      // if promo larger than price, reset promo
      if (promo !== '' && typeof promo === 'number' && promo > computed) {
        setPromo('');
      }
    }
  }, [berat, tipe]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    // Ensure the user is logged in
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      router.push('/login');
      return;
    }
    const userId = data.user.id;
    // Validate weight and promo
    if (berat === '' || berat <= 0) {
      setErrorMsg('Weight must be greater than 0');
      return;
    }
    const numericHarga = typeof harga === 'string' ? parseFloat(harga) : harga;
    const numericPromo = typeof promo === 'string' ? parseFloat(promo) : promo;
    if (numericPromo && numericHarga && numericPromo > numericHarga) {
      setErrorMsg('Promo cannot exceed the price');
      return;
    }
    // Insert the new order into the database
    // Compute final price from harga and promo
    const finalPrice = (numericHarga || 0) - (numericPromo || 0);
    const { error } = await supabase.from('orders').insert({
      items,
      tipe,
      delivery,
      berat: berat === '' ? null : berat,
      harga: harga === '' ? null : numericHarga,
      promo: promo === '' ? null : numericPromo,
      harga_akhir: finalPrice,
      payment,
      cuci_req: cuciReq,
      setrika_req: setrikaReq,
      id_customer: idCustomer || null,
      status: 'pending',
      user_id: userId,
    });
    if (error) {
      setErrorMsg(error.message);
    } else {
      // Reset fields
      setItems('');
      setBerat('');
      setHarga('');
      setPromo('');
      setIdCustomer('');
      // Redirect to the orders list
      router.push('/orders');
    }
  };

  // Add new customer handler
  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustMessage(null);
    if (!newCust.nama || !newCust.nomer || !newCust.alamat) {
      setCustMessage('Please fill all fields');
      return;
    }
    try {
      const { data: inserted, error } = await supabase
        .from('customers')
        .insert({ nama: newCust.nama, nomer: newCust.nomer, alamat: newCust.alamat })
        .select();
      if (error) {
        setCustMessage(error.message);
      } else if (inserted && inserted.length > 0) {
        const cust = inserted[0] as any;
        setCustomerSearch(`${cust.nama} (${cust.nomer})`);
        setIdCustomer(cust.id);
        setCustomerSuggestions([]);
        setShowAddCustomer(false);
        setNewCust({ nama: '', nomer: '', alamat: '' });
        setCustMessage('Customer added');
      }
    } catch (err: any) {
      setCustMessage(err.message || 'Error adding customer');
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6 mt-10">
      <h1 className="text-2xl font-semibold mb-4">Create New Order</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="items" className="block text-sm font-medium text-gray-700">
            Items to clean
          </label>
          <textarea
            id="items"
            value={items}
            onChange={(e) => setItems(e.target.value)}
            required
            rows={3}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
          ></textarea>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tipe" className="block text-sm font-medium text-gray-700">
              Type
            </label>
            <select
              id="tipe"
              value={tipe}
              onChange={(e) => setTipe(e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="CK">Cuci Kering</option>
              <option value="CKS">Cuci Kering Setrika</option>
            </select>
          </div>
          <div className="flex items-end space-x-2">
            <input
              id="delivery"
              type="checkbox"
              checked={delivery}
              onChange={(e) => setDelivery(e.target.checked)}
              className="mt-4 h-4 w-4 text-indigo-600 border-gray-300 rounded"
            />
            <label htmlFor="delivery" className="text-sm font-medium text-gray-700">
              Delivery Requested
            </label>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="berat" className="block text-sm font-medium text-gray-700">
              Weight (kg)
            </label>
            <input
              id="berat"
              type="number"
              value={berat}
              onChange={(e) => setBerat(e.target.value === '' ? '' : parseFloat(e.target.value))}
              min={0}
              step={0.1}
              placeholder="e.g. 2.5"
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="harga" className="block text-sm font-medium text-gray-700">
              Price (Rp)
            </label>
            <input
              id="harga"
              type="number"
              value={harga}
              onChange={(e) => setHarga(e.target.value === '' ? '' : parseFloat(e.target.value))}
              min={0}
              step={1000}
              placeholder="Auto computed"
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="promo" className="block text-sm font-medium text-gray-700">
              Promo (Rp)
            </label>
            <input
              id="promo"
              type="number"
              value={promo}
              onChange={(e) => setPromo(e.target.value === '' ? '' : parseFloat(e.target.value))}
              min={0}
              step={1000}
              placeholder="e.g. 5000"
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="payment" className="block text-sm font-medium text-gray-700">
              Payment Method
            </label>
            <select
              id="payment"
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="cash">Cash</option>
              <option value="transfer">Transfer</option>
              <option value="ewallet">E‑Wallet</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2 items-end">
            <div className="flex items-center">
              <input
                id="cuciReq"
                type="checkbox"
                checked={cuciReq}
                onChange={(e) => setCuciReq(e.target.checked)}
                className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
              />
              <label htmlFor="cuciReq" className="ml-2 text-sm font-medium text-gray-700">
                Cuci
              </label>
            </div>
            <div className="flex items-center">
              <input
                id="setrikaReq"
                type="checkbox"
                checked={setrikaReq}
                onChange={(e) => setSetrikaReq(e.target.checked)}
                className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
              />
              <label htmlFor="setrikaReq" className="ml-2 text-sm font-medium text-gray-700">
                Setrika
              </label>
            </div>
          </div>
        </div>
        <div className="relative">
          <label htmlFor="customerSearch" className="block text-sm font-medium text-gray-700">
            Customer
          </label>
          <input
            id="customerSearch"
            type="text"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder="Search by name..."
            autoComplete="off"
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
          />
          {/* Suggestions dropdown */}
          {customerSuggestions.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-40 overflow-auto">
              {customerSuggestions.map((cust) => (
                <li
                  key={cust.id}
                  onClick={() => {
                    setIdCustomer(cust.id);
                    setCustomerSearch(`${cust.nama} (${cust.nomer})`);
                    setCustomerSuggestions([]);
                  }}
                  className="cursor-pointer px-3 py-2 hover:bg-indigo-600 hover:text-white text-sm"
                >
                  {cust.nama} ({cust.nomer})
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => setShowAddCustomer(true)}
            className="mt-2 text-xs text-indigo-600 underline"
          >
            + Add new customer
          </button>
        </div>
        {errorMsg && <p className="text-red-600 text-sm">{errorMsg}</p>}
        <button
          type="submit"
          className="w-full bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-500"
        >
          Create Order
        </button>
      </form>

      {/* Modal for adding new customer */}
      {showAddCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold mb-4">Add New Customer</h3>
            <form onSubmit={handleAddCustomer} className="space-y-3">
              <div>
                <label className="block text-sm font-medium">Name</label>
                <input
                  type="text"
                  value={newCust.nama}
                  onChange={(e) => setNewCust({ ...newCust, nama: e.target.value })}
                  className="mt-1 block w-full border rounded px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Phone</label>
                <input
                  type="text"
                  value={newCust.nomer}
                  onChange={(e) => setNewCust({ ...newCust, nomer: e.target.value })}
                  className="mt-1 block w-full border rounded px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Address</label>
                <textarea
                  value={newCust.alamat}
                  onChange={(e) => setNewCust({ ...newCust, alamat: e.target.value })}
                  rows={2}
                  className="mt-1 block w-full border rounded px-2 py-1 text-sm"
                ></textarea>
              </div>
              {custMessage && <p className="text-red-600 text-sm">{custMessage}</p>}
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCustomer(false);
                    setCustMessage(null);
                  }}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

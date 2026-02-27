"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { useRouter } from 'next/navigation';

interface Customer {
  id: string;
  nama: string;
  nomer: string;
  alamat: string;
  number_of_order?: number;
  order_in_process?: number;
}

/**
 * Customers page
 *
 * Lists customers and allows you to add new customers to the system. A real
 * application would allow editing and deleting customers and would also
 * compute derived fields like `number_of_order` based on the orders table.
 */
export default function CustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ nama: '', nomer: '', alamat: '' });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchCustomers = async () => {
      const { data, error } = await supabase.from('customers').select('*');
      if (error) {
        console.error('Error fetching customers', error);
        setLoading(false);
        return;
      }
      setCustomers((data as any) ?? []);
      setLoading(false);
    };
    fetchCustomers();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    // Insert new customer
    const { error } = await supabase.from('customers').insert({
      nama: form.nama,
      nomer: form.nomer,
      alamat: form.alamat,
      number_of_order: 0,
      order_in_process: 0,
    });
    if (error) {
      setErrorMsg(error.message);
    } else {
      // refresh list
      const { data, error: fetchError } = await supabase.from('customers').select('*');
      if (!fetchError) {
        setCustomers((data as any) ?? []);
      }
      setForm({ nama: '', nomer: '', alamat: '' });
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Customers</h1>
      {loading ? (
        <p>Loading customers…</p>
      ) : (
        <div className="space-y-8">
          <div>
            <h2 className="text-lg font-semibold mb-2">Customer List</h2>
            {customers.length > 0 ? (
              <table className="min-w-full border divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Address</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Orders</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">In Process</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {customers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{cust.id.slice(0, 6)}…</td>
                      <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{cust.nama}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{cust.nomer}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{cust.alamat}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{cust.number_of_order ?? '-'}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{cust.order_in_process ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-gray-500">No customers found.</p>
            )}
          </div>
          <div className="bg-white rounded shadow p-4">
            <h2 className="text-lg font-semibold mb-2">Add New Customer</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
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
                <label htmlFor="nomer" className="block text-sm font-medium text-gray-700">
                  Phone
                </label>
                <input
                  id="nomer"
                  name="nomer"
                  type="tel"
                  value={form.nomer}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="alamat" className="block text-sm font-medium text-gray-700">
                  Address
                </label>
                <input
                  id="alamat"
                  name="alamat"
                  type="text"
                  value={form.alamat}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              {errorMsg && <p className="text-red-600 text-sm">{errorMsg}</p>}
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-500"
              >
                Add Customer
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

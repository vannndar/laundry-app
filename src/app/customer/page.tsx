"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { useRole } from '../../utils/useRole';

interface OrderRow {
  id: string;
  status: string;
  items?: string;
  created_at: string;
}

/**
 * Customer dashboard
 *
 * Pelanggan hanya dapat mengakses halaman ini.  Halaman ini menampilkan
 * jumlah total pesanan yang dimiliki pengguna saat ini serta daftar
 * pesanan mereka dalam bentuk kartu.  Jika pengguna bukan pelanggan,
 * mereka dialihkan ke halaman yang sesuai.
 */
export default function CustomerDashboard() {
  const router = useRouter();
  const role = useRole();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Redirect if role is not customer
  useEffect(() => {
    if (!role) return;
    if (role !== 'customer') {
      // Admins/owners have their own dashboard
      router.push('/orders');
    }
  }, [role, router]);

  // Fetch current user's orders
  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;
      if (!user) {
        router.push('/login');
        return;
      }
      const { data, error } = await supabase
        .from('orders')
        .select('id, status, items, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching customer orders', error);
        setOrders([]);
      } else {
        setOrders((data as OrderRow[]) ?? []);
      }
      setLoading(false);
    };
    fetchOrders();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      fetchOrders();
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">My Orders</h1>
      {loading ? (
        <p>Loading your orders…</p>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded shadow p-4">
            <p className="text-lg">Total Orders: <span className="font-bold">{orders.length}</span></p>
          </div>
          {orders.length === 0 ? (
            <p className="text-gray-600">You have no orders yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {orders.map((order) => {
                const statusColor =
                  order.status === 'completed'
                    ? 'bg-green-100 text-green-800'
                    : order.status === 'delivery'
                    ? 'bg-blue-100 text-blue-800'
                    : order.status === 'ironing'
                    ? 'bg-yellow-100 text-yellow-800'
                    : order.status === 'drying'
                    ? 'bg-orange-100 text-orange-800'
                    : order.status === 'washing'
                    ? 'bg-teal-100 text-teal-800'
                    : 'bg-purple-100 text-purple-800';
                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-lg border shadow p-4 flex flex-col space-y-2"
                  >
                    <h3 className="font-semibold text-indigo-700">Order #{order.id.slice(0, 6)}…</h3>
                    <p className="text-sm text-gray-600">Created: {new Date(order.created_at).toLocaleString()}</p>
                    {order.items && (
                      <p className="text-sm text-gray-700 truncate">Items: {order.items}</p>
                    )}
                    <span
                      className={`inline-block px-2 py-1 text-xs font-semibold rounded ${statusColor}`}
                    >
                      {order.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
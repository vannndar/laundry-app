"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { useRole } from '../utils/useRole';

interface Stat {
  label: string;
  count: number;
}

interface OrderRow {
  status: string;
  tipe?: string;
  delivery?: boolean;
  created_at: string;
}

/**
 * Dashboard page
 *
 * This page shows high‑level statistics about the laundry business, including
 * how many orders are currently in each processing stage, how many orders of
 * each type have been placed, and how many delivery requests are pending.
 * Counts are recomputed on mount. For a production system you might want
 * to refresh these numbers periodically or subscribe to real‑time changes.
 */
export default function Dashboard() {
  const [statusCounts, setStatusCounts] = useState<Stat[]>([]);
  const [typeCounts, setTypeCounts] = useState<Stat[]>([]);
  const [deliveryCount, setDeliveryCount] = useState(0);
  // Additional metrics: revenue, discount and average weight
  const [revenue, setRevenue] = useState(0);
  const [totalDiscount, setTotalDiscount] = useState(0);
  const [avgWeight, setAvgWeight] = useState(0);
  // Selected time range in days. 0 means all time.
  const [rangeDays, setRangeDays] = useState<number>(7);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const role = useRole();

  // Redirect customers to orders page; only admin/owner can see dashboard
  useEffect(() => {
    if (!role) return;
    if (role === 'customer') {
      router.push('/orders');
    }
  }, [role, router]);

  // Fetch statistics whenever the time range changes.  Also refresh every minute
  useEffect(() => {
    let cancelled = false;
    const fetchStats = async () => {
      // Build date filter based on rangeDays
      let query = supabase.from('orders').select('status, tipe, delivery, created_at, harga_akhir, promo, berat');
      if (rangeDays > 0) {
        const since = new Date();
        since.setDate(since.getDate() - rangeDays);
        query = query.gte('created_at', since.toISOString());
      }
      const { data, error } = await query;
      if (error) {
        console.error('Error fetching orders for dashboard', error);
        if (!cancelled) setLoading(false);
        return;
      }
      const orders = (data as (OrderRow & { harga_akhir?: number; promo?: number; berat?: number })[]) ?? [];
      // Compute status counts
      const statuses: Record<string, number> = {};
      orders.forEach((order) => {
        const s = order.status || 'unknown';
        statuses[s] = (statuses[s] || 0) + 1;
      });
      const statusStat: Stat[] = [
        { label: 'Pending', count: statuses['pending'] ?? 0 },
        { label: 'Washing', count: statuses['washing'] ?? 0 },
        { label: 'Drying', count: statuses['drying'] ?? 0 },
        { label: 'Ironing', count: statuses['ironing'] ?? 0 },
        { label: 'Delivery', count: statuses['delivery'] ?? 0 },
        { label: 'Completed', count: statuses['completed'] ?? 0 },
      ];
      if (!cancelled) setStatusCounts(statusStat);
      // Compute type counts
      const types: Record<string, number> = {};
      orders.forEach((order) => {
        const t = order.tipe || 'unknown';
        types[t] = (types[t] || 0) + 1;
      });
      const typeStat: Stat[] = [
        { label: 'Cuci Kering (CK)', count: types['CK'] ?? 0 },
        { label: 'Cuci Kering Setrika (CKS)', count: types['CKS'] ?? 0 },
        { label: 'Other', count: types['unknown'] ?? 0 },
      ];
      if (!cancelled) setTypeCounts(typeStat);
      // Count deliveries
      const deliveries = orders.filter((o) => o.delivery).length;
      if (!cancelled) setDeliveryCount(deliveries);
      // Financial metrics
      const totalRevenue = orders.reduce((sum, o) => sum + (o.harga_akhir || 0), 0);
      const totalPromo = orders.reduce((sum, o) => sum + (o.promo || 0), 0);
      const weights = orders.filter((o) => typeof o.berat === 'number').map((o) => o.berat as number);
      const avgW = weights.length ? weights.reduce((a, b) => a + b, 0) / weights.length : 0;
      if (!cancelled) {
        setRevenue(totalRevenue);
        setTotalDiscount(totalPromo);
        setAvgWeight(Number(avgW.toFixed(2)));
      }
      if (!cancelled) setLoading(false);
    };
    fetchStats();
    const interval = setInterval(() => {
      fetchStats();
    }, 60000); // refresh every minute
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [rangeDays]);

  // compute maximum values for bar charts to normalise width
  const maxStatus = Math.max(...statusCounts.map((s) => s.count), 1);
  const maxType = Math.max(...typeCounts.map((t) => t.count), 1);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Dashboard</h1>
      {/* Time range selector */}
      <div className="mb-4">
        <label htmlFor="range" className="mr-2 text-sm text-gray-700">
          Show last
        </label>
        <select
          id="range"
          value={rangeDays}
          onChange={(e) => setRangeDays(parseInt(e.target.value))}
          className="border border-gray-300 rounded px-2 py-1 text-sm"
        >
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
        </select>
      </div>
      {loading ? (
        <p>Loading statistics…</p>
      ) : (
        <div className="space-y-8">
          {/* Order status cards with simple bars */}
          <div>
            <h2 className="text-xl font-semibold mb-2">Orders by Status</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {statusCounts.map((stat) => (
                <div
                  key={stat.label}
                  className="bg-indigo-50 border border-indigo-200 rounded shadow p-4 flex flex-col items-center"
                >
                  <span className="text-3xl font-bold text-indigo-700">{stat.count}</span>
                  <span className="mt-1 text-gray-700 text-sm">{stat.label}</span>
                  <div className="w-full h-2 mt-2 bg-indigo-100 rounded">
                    <div
                      className="h-2 bg-indigo-600 rounded"
                      style={{ width: `${(stat.count / maxStatus) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Order type cards with simple bars */}
          <div>
            <h2 className="text-xl font-semibold mb-2">Order Types</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {typeCounts.map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white rounded shadow p-4 flex flex-col items-center"
                >
                  <span className="text-3xl font-bold text-indigo-600">{stat.count}</span>
                  <span className="mt-1 text-gray-700 text-sm">{stat.label}</span>
                  <div className="w-full h-2 mt-2 bg-indigo-100 rounded">
                    <div
                      className="h-2 bg-indigo-500 rounded"
                      style={{ width: `${(stat.count / maxType) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Delivery requests */}
          <div className="bg-white rounded shadow p-4 flex flex-col items-center">
            <h2 className="text-xl font-semibold mb-2">Delivery Requests</h2>
            <p className="text-3xl font-bold text-indigo-600">{deliveryCount}</p>
          </div>
          {/* Financial metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-green-600">Rp {revenue.toLocaleString()}</span>
              <span className="mt-1 text-gray-700 text-sm">Revenue</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-red-600">Rp {totalDiscount.toLocaleString()}</span>
              <span className="mt-1 text-gray-700 text-sm">Total Discount</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">{avgWeight} kg</span>
              <span className="mt-1 text-gray-700 text-sm">Average Weight</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { useRole } from '../../utils/useRole';

interface OrderRow {
  id: string;
  status: string;
  created_at: string;
  harga_akhir?: number | null;
  promo?: number | null;
  berat?: number | null;
  id_customer?: string | null;
}

interface InventoryRow {
  id: string;
  tipe: string;
  harga?: number | null;
  nama?: string;
}

/**
 * Analytics page
 *
 * Provides high‑level charts and numbers for laundry, inventory and finance. In
 * this example the analytics are limited to simple counts. You can extend
 * these calculations or integrate a charting library like recharts or chart.js
 * when needed.
 */
export default function AnalyticsPage() {
  // Range selection for analytics (days)
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [loading, setLoading] = useState(true);
  // Order and financial metrics
  const [orderStats, setOrderStats] = useState<{ total: number; completed: number; avgPerDay: number }>({
    total: 0,
    completed: 0,
    avgPerDay: 0,
  });
  const [revenue, setRevenue] = useState<number>(0);
  const [discount, setDiscount] = useState<number>(0);
  const [avgWeight, setAvgWeight] = useState<number>(0);
  const [ordersPerDay, setOrdersPerDay] = useState<Array<{ date: string; count: number; revenue: number }>>([]);
  // Inventory value metrics
  const [inventoryStats, setInventoryStats] = useState<{ assets: number; consumables: number }>({ assets: 0, consumables: 0 });
  const [assetValue, setAssetValue] = useState<number>(0);
  const [consumableValue, setConsumableValue] = useState<number>(0);
  // Top customers by revenue
  const [topCustomers, setTopCustomers] = useState<Array<{ name: string; revenue: number }>>([]);
  const router = useRouter();
  const role = useRole();

  useEffect(() => {
    if (!role) return;
    if (role !== 'admin' && role !== 'owner') {
      router.push('/orders');
    }
  }, [role, router]);

  useEffect(() => {
    const fetchStats = async () => {
      // Determine start date based on range
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - rangeDays);
      // Orders analytics with additional financial fields
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('id, status, created_at, harga_akhir, promo, berat, id_customer');
      if (ordersError) {
        console.error('Error fetching orders analytics', ordersError);
        setLoading(false);
        return;
      }
      const orders = (ordersData as OrderRow[]) ?? [];
      // Filter orders within date range
      const ordersInRange = orders.filter((o) => new Date(o.created_at) >= startDate);
      const total = ordersInRange.length;
      const completed = ordersInRange.filter((o) => o.status === 'completed').length;
      // Average orders per day in range
      const avgPerDay = total / rangeDays;
      setOrderStats({ total, completed, avgPerDay: Number(avgPerDay.toFixed(2)) });
      // Compute financial metrics
      let revenueSum = 0;
      let discountSum = 0;
      let weightSum = 0;
      // Map date -> {count, revenue}
      const perDayMap: Record<string, { count: number; revenue: number }> = {};
      ordersInRange.forEach((o) => {
        const dateKey = new Date(o.created_at).toISOString().slice(0, 10);
        revenueSum += o.harga_akhir ?? 0;
        discountSum += o.promo ?? 0;
        weightSum += o.berat ?? 0;
        if (!perDayMap[dateKey]) {
          perDayMap[dateKey] = { count: 0, revenue: 0 };
        }
        perDayMap[dateKey].count += 1;
        perDayMap[dateKey].revenue += o.harga_akhir ?? 0;
      });
      setRevenue(revenueSum);
      setDiscount(discountSum);
      setAvgWeight(total > 0 ? Number((weightSum / total).toFixed(2)) : 0);
      // Build sorted array for chart
      const datesArray = [] as Array<{ date: string; count: number; revenue: number }>;
      for (const key in perDayMap) {
        datesArray.push({ date: key, count: perDayMap[key].count, revenue: perDayMap[key].revenue });
      }
      datesArray.sort((a, b) => (a.date < b.date ? -1 : 1));
      setOrdersPerDay(datesArray);
      // Inventory analytics: count and value per type
      const { data: invData, error: invError } = await supabase
        .from('inventory')
        .select('id, tipe, harga');
      if (invError) {
        console.error('Error fetching inventory analytics', invError);
        setLoading(false);
        return;
      }
      const items = (invData as InventoryRow[]) ?? [];
      const assets = items.filter((i) => i.tipe === 'asset').length;
      const consumables = items.filter((i) => i.tipe === 'consumable').length;
      setInventoryStats({ assets, consumables });
      // Compute asset and consumable values (sum harga)
      let assetVal = 0;
      let consVal = 0;
      items.forEach((i) => {
        const price = i.harga ?? 0;
        if (i.tipe === 'asset') assetVal += price;
        if (i.tipe === 'consumable') consVal += price;
      });
      setAssetValue(assetVal);
      setConsumableValue(consVal);
      // Top customers by revenue
      // Fetch customers list
      const { data: custData, error: custError } = await supabase.from('customers').select('id, nama');
      if (custError) {
        console.error('Error fetching customers', custError);
        setLoading(false);
        return;
      }
      const customers = (custData as any[]) ?? [];
      // Map customer id to name
      const nameMap: Record<string, string> = {};
      customers.forEach((c) => {
        nameMap[c.id] = c.nama ?? 'Unknown';
      });
      const revenueByCustomer: Record<string, number> = {};
      ordersInRange.forEach((o) => {
        const cid = o.id_customer ?? '';
        if (!revenueByCustomer[cid]) revenueByCustomer[cid] = 0;
        revenueByCustomer[cid] += o.harga_akhir ?? 0;
      });
      const top = Object.entries(revenueByCustomer)
        .map(([id, rev]) => ({ name: nameMap[id] || id, revenue: rev }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);
      setTopCustomers(top);
      setLoading(false);
    };
    fetchStats();
  }, [rangeDays]);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Analytics</h1>
      {loading ? (
        <p>Loading analytics…</p>
      ) : (
        <div className="space-y-8">
          {/* Range selector */}
          <div className="flex items-center space-x-4">
            <label htmlFor="range" className="text-sm font-medium text-gray-700">
              Range
            </label>
            <select
              id="range"
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
              className="border border-gray-300 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <button
              onClick={() => {
                // Export CSV for current range
                const csvRows = [
                  ['Date', 'Orders', 'Revenue', 'Discount'],
                  ...ordersPerDay.map((row) => [row.date, row.count.toString(), row.revenue.toString(), '0']),
                ];
                const csvContent = csvRows.map((r) => r.join(',')).join('\n');
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', `analytics_${rangeDays}d.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-500"
            >
              Export CSV
            </button>
          </div>
          {/* Metrics cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">{orderStats.total}</span>
              <span className="mt-1 text-gray-700 text-sm">Total Orders</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">{orderStats.completed}</span>
              <span className="mt-1 text-gray-700 text-sm">Completed Orders</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">{orderStats.avgPerDay}</span>
              <span className="mt-1 text-gray-700 text-sm">Avg Orders/Day</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">Rp{revenue.toLocaleString()}</span>
              <span className="mt-1 text-gray-700 text-sm">Revenue</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">Rp{discount.toLocaleString()}</span>
              <span className="mt-1 text-gray-700 text-sm">Total Discount</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">{avgWeight}</span>
              <span className="mt-1 text-gray-700 text-sm">Avg Weight (kg)</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">{inventoryStats.assets}</span>
              <span className="mt-1 text-gray-700 text-sm">Assets</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">{inventoryStats.consumables}</span>
              <span className="mt-1 text-gray-700 text-sm">Consumables</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">Rp{assetValue.toLocaleString()}</span>
              <span className="mt-1 text-gray-700 text-sm">Asset Value</span>
            </div>
            <div className="bg-white rounded shadow p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-indigo-600">Rp{consumableValue.toLocaleString()}</span>
              <span className="mt-1 text-gray-700 text-sm">Consumable Value</span>
            </div>
          </div>
          {/* Orders per day chart */}
          <div>
            <h2 className="text-lg font-semibold mb-2">Orders Trend</h2>
            {ordersPerDay.length === 0 ? (
              <p className="text-sm text-gray-500">No orders in this range.</p>
            ) : (
              <div className="flex items-end space-x-1 h-40 w-full border border-gray-200 p-2 overflow-x-auto">
                {(() => {
                  const maxCount = Math.max(...ordersPerDay.map((d) => d.count));
                  return ordersPerDay.map((day) => {
                    const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                    return (
                      <div key={day.date} className="flex flex-col items-center text-xs">
                        <div
                          style={{ height: `${height}%` }}
                          className="w-4 bg-indigo-600 hover:bg-indigo-500 cursor-pointer transition-all"
                          title={`${day.date}: ${day.count} orders`}
                        ></div>
                        <span className="mt-1 rotate-45 origin-left whitespace-nowrap">{day.date.slice(5)}</span>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </div>
          {/* Top customers */}
          <div>
            <h2 className="text-lg font-semibold mb-2">Top Customers</h2>
            {topCustomers.length === 0 ? (
              <p className="text-sm text-gray-500">No customer data available.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {topCustomers.map((c, idx) => (
                  <li key={c.name} className="flex justify-between bg-white rounded shadow p-2">
                    <span>{idx + 1}. {c.name}</span>
                    <span>Rp{c.revenue.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

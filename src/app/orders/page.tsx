"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import OrderCard, { Order } from '../../components/OrderCard';
import { supabase } from '../../utils/supabaseClient';
import { useRole } from '../../utils/useRole';

/**
 * The Orders page fetches and displays all orders belonging to the currently
 * authenticated user. It uses a client‑side approach with React hooks to
 * fetch data on mount and refresh the UI whenever the user logs in or
 * updates an order. If no user is logged in, it redirects to the login page.
 */
export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'created_at' | 'status' | 'tipe'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  // pagination and filtering
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const role = useRole();

  useEffect(() => {
    // Ensure the user is authenticated before loading orders
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.push('/login');
        return;
      }
      await fetchOrders();
    };
    init();
    // Subscribe to auth changes to reload orders when the user logs in/out
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setOrders([]);
        router.push('/login');
      } else {
        fetchOrders();
      }
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch all orders from Supabase. Orders are sorted newest first.
  const fetchOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching orders', error);
    } else {
      setOrders((data ?? []) as Order[]);
    }
    setLoading(false);
  };

  // Derived list after search and sorting
  const filteredOrders = orders
    .filter((order) => {
      // search by id, items, type
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          order.id.toLowerCase().includes(q) ||
          (order.items ?? '').toLowerCase().includes(q) ||
          (order.tipe ?? '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      // status filter
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      // date range filter
      if (startDate) {
        const start = new Date(startDate);
        if (new Date(order.created_at) < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        // include orders created before or on end date
        if (new Date(order.created_at) > new Date(end.getTime() + 24 * 60 * 60 * 1000)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dir = sortOrder === 'asc' ? 1 : -1;
      if (sortField === 'created_at') {
        return dir * (new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      }
      if (sortField === 'status') {
        return dir * a.status.localeCompare(b.status);
      }
      if (sortField === 'tipe') {
        return dir * ((a.tipe ?? '').localeCompare(b.tipe ?? ''));
      }
      return 0;
    });

  // compute current page data
  const pageCount = Math.ceil(filteredOrders.length / pageSize) || 1;
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // ensure current page does not exceed pageCount
  useEffect(() => {
    if (currentPage > pageCount) setCurrentPage(pageCount);
  }, [pageCount, currentPage]);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">My Orders</h1>
      {/* Controls for search and sorting */}
      <div className="space-y-4 mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <input
            type="text"
            placeholder="Search by ID, items, type…"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-md px-3 py-1 w-full md:w-1/3"
          />
          {/* status filter */}
          <div className="flex items-center space-x-2">
            <label htmlFor="statusFilter" className="text-sm text-gray-700">Status:</label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="border border-gray-300 rounded-md px-2 py-1 text-sm"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="washing">Washing</option>
              <option value="drying">Drying</option>
              <option value="ironing">Ironing</option>
              <option value="delivery">Delivery</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          {/* date filters */}
          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-700" htmlFor="startDate">From:</label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
              className="border border-gray-300 rounded-md px-2 py-1 text-sm"
            />
            <label className="text-sm text-gray-700" htmlFor="endDate">To:</label>
            <input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
              className="border border-gray-300 rounded-md px-2 py-1 text-sm"
            />
          </div>
          {/* sorting controls */}
          <div className="flex items-center space-x-2">
            <label htmlFor="sortField" className="text-sm text-gray-700">Sort by:</label>
            <select
              id="sortField"
              value={sortField}
              onChange={(e) => {
                setSortField(e.target.value as any);
                setCurrentPage(1);
              }}
              className="border border-gray-300 rounded-md px-2 py-1 text-sm"
            >
              <option value="created_at">Date</option>
              <option value="status">Status</option>
              <option value="tipe">Type</option>
            </select>
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="bg-indigo-600 text-white px-3 py-1 rounded"
            >
              {sortOrder === 'asc' ? 'Asc' : 'Desc'}
            </button>
          </div>
        </div>
      </div>
      {loading && <p>Loading orders...</p>}
      {!loading && filteredOrders.length === 0 && <p>No orders found.</p>}
      {!loading &&
        paginatedOrders.map((order) => <OrderCard key={order.id} order={order} />)}
      {/* pagination controls */}
      {!loading && pageCount > 1 && (
        <div className="flex justify-center items-center mt-4 space-x-4">
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 rounded bg-indigo-600 text-white disabled:bg-gray-300"
          >
            Prev
          </button>
          <span className="text-sm">Page {currentPage} of {pageCount}</span>
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, pageCount))}
            disabled={currentPage === pageCount}
            className="px-3 py-1 rounded bg-indigo-600 text-white disabled:bg-gray-300"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

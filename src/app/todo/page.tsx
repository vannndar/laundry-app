"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { useRole } from '../../utils/useRole';

interface OrderRow {
  id: string;
  status: string;
  items?: string;
  berat?: number;
  id_customer?: string;
}

const STATUS_FLOW = ['pending', 'washing', 'drying', 'ironing', 'delivery', 'completed'];

/**
 * The To‑Do page groups orders by their current status and allows a cashier or
 * staff member to click an order to advance it to the next stage in the
 * workflow. After each update, the list refreshes to reflect the new state.
 */
export default function TodoPage() {
  const router = useRouter();
  const [groupedOrders, setGroupedOrders] = useState<Record<string, OrderRow[]>>({});
  const [loading, setLoading] = useState(true);
  const role = useRole();

  useEffect(() => {
    const fetchOrders = async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, status, items, berat, id_customer');
      if (error) {
        console.error('Error fetching orders', error);
        setLoading(false);
        return;
      }
      const grouped: Record<string, OrderRow[]> = {};
      (data as OrderRow[]).forEach((order) => {
        const s = order.status || 'pending';
        if (!grouped[s]) grouped[s] = [];
        grouped[s].push(order);
      });
      setGroupedOrders(grouped);
      setLoading(false);
    };
    fetchOrders();
    // Refresh when auth state changes (e.g., login/logout)
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      fetchOrders();
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Redirect customers away; only admin/owner can view
  useEffect(() => {
    if (!role) return;
    if (role !== 'admin' && role !== 'owner') {
      router.push('/orders');
    }
  }, [role, router]);

  // Move order to the next status in the flow
  const advanceStatus = async (order: OrderRow) => {
    const currentIndex = STATUS_FLOW.indexOf(order.status);
    const nextStatus = STATUS_FLOW[currentIndex + 1] ?? 'completed';
    const { error } = await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', order.id);
    if (error) {
      console.error('Error updating order status', error);
    } else {
      // Update local state similar to drag and drop: remove from old and add to next
      setGroupedOrders((prev) => {
        const newGrouped: Record<string, OrderRow[]> = {};
        STATUS_FLOW.forEach((s) => {
          newGrouped[s] = prev[s] ? [...prev[s]] : [];
        });
        newGrouped[order.status] = newGrouped[order.status].filter((o) => o.id !== order.id);
        const updatedOrder = { ...order, status: nextStatus };
        newGrouped[nextStatus].push(updatedOrder);
        return newGrouped;
      });
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, order: OrderRow) => {
    // Attach order data to the drag event
    e.dataTransfer.setData('application/json', JSON.stringify(order));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // necessary to allow dropping
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('application/json');
    if (!data) return;
    const order: OrderRow = JSON.parse(data);
    // If dropping into the same status column, do nothing
    if (order.status === targetStatus) return;
    // Update in DB
    const { error } = await supabase
      .from('orders')
      .update({ status: targetStatus })
      .eq('id', order.id);
    if (error) {
      console.error('Error updating order status', error);
    } else {
      // Update local state: remove from old status and add to new
      setGroupedOrders((prev) => {
        const newGrouped: Record<string, OrderRow[]> = {};
        STATUS_FLOW.forEach((s) => {
          newGrouped[s] = prev[s] ? [...prev[s]] : [];
        });
        // remove from old
        newGrouped[order.status] = newGrouped[order.status].filter((o) => o.id !== order.id);
        // update order status
        const updatedOrder = { ...order, status: targetStatus };
        // add to new
        newGrouped[targetStatus].push(updatedOrder);
        return newGrouped;
      });
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">To‑Do List</h1>
      {loading ? (
        <p>Loading orders…</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {STATUS_FLOW.map((status) => (
            <div
              key={status}
              className="bg-white rounded-lg border shadow flex flex-col"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, status)}
            >
              <div className="px-4 py-2 border-b bg-indigo-50">
                <h2 className="text-md font-semibold capitalize">{status}</h2>
                {/* Show count of orders */}
                <p className="text-xs text-gray-500">{groupedOrders[status]?.length ?? 0} order(s)</p>
              </div>
              <div className="p-2 space-y-2 overflow-y-auto" style={{ maxHeight: '18rem' }}>
                {groupedOrders[status] && groupedOrders[status].length > 0 ? (
                  groupedOrders[status].map((order) => (
                    <div
                      key={order.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, order)}
                      onClick={() => advanceStatus(order)}
                      className="bg-indigo-50 border border-indigo-200 rounded p-2 cursor-pointer hover:bg-indigo-100"
                    >
                      <p className="font-semibold text-indigo-800 text-sm">Order #{order.id}</p>
                      {order.items && (
                        <p className="text-xs text-indigo-700 truncate">
                          {order.items}
                        </p>
                      )}
                      {order.berat !== undefined && (
                        <p className="text-[11px] text-indigo-600">{order.berat} kg</p>
                      )}
                      <p className="text-[10px] text-indigo-500">Drag to move / tap to advance</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No orders</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

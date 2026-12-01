"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAdminLang } from "@/lib/useAdminLang";

import {
  Search,
  Trash2,
  Check,
  Package,
  Truck,
  Clock,
  CheckCircle2,
  DollarSign,
  Printer,
  Pencil,
  X,
  Calendar,
} from "lucide-react";

interface Store {
  id: string;
  name: string;
  slug: string;
  store_type?: "retail" | "booking" | null;
  is_suspended?: boolean;
  trial_ends_at?: string | null;
}

interface Order {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  booking_date?: string | null;
  booking_time?: string | null;
  items: any[];
  total_amount: number;
  status: string;
  payment_method?: string;
  payment_status?: string;
  created_at: string;
}

export default function AdminDashboard() {
  const [store, setStore] = useState<Store | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Search, Filter & Draft Status State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [draftStatuses, setDraftStatuses] = useState<Record<string, string>>(
    {},
  );
  const [savingId, setSavingId] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const { isAr, toggleLang } = useAdminLang();
  const isBookingStore = store?.store_type === "booking";

  useEffect(() => {
    initDashboard();
  }, []);

  const initDashboard = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/admin/login");
      return;
    }

    const { data: storeData } = await supabase
      .from("stores")
      .select("id, name, slug, store_type, is_suspended, trial_ends_at")
      .eq("owner_id", user.id)
      .single();

    if (!storeData) {
      router.push("/admin/setup");
      return;
    }

    setStore(storeData);
    fetchOrders(storeData.id);
  };

  const fetchOrders = async (storeId: string) => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false });

    if (data) setOrders(data);
    setLoading(false);
  };

  const handleSaveStatus = async (order: Order) => {
    const newStatus = draftStatuses[order.id];
    if (!newStatus || newStatus === order.status) return;

    setSavingId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, status: newStatus } : o,
          ),
        );
        setDraftStatuses((prev) => {
          const copy = { ...prev };
          delete copy[order.id];
          return copy;
        });
      } else {
        alert("Failed to update status");
      }
    } catch {
      alert("Network error updating status");
    }
    setSavingId(null);
  };

  const handlePrintReceipt = (order: Order) => {
    const printWindow = window.open("", "_blank", "width=420,height=650");
    if (!printWindow) {
      alert("Please allow pop-ups to print receipts.");
      return;
    }

    const itemsRows = (order.items || [])
      .map(
        (item: any) => `
        <tr>
          <td style="padding: 6px 0; border-bottom: 1px dashed #ddd;">${item.quantity}x ${item.name}</td>
          <td style="padding: 6px 0; border-bottom: 1px dashed #ddd; text-align: right;">${(Number(item.price) * Number(item.quantity)).toFixed(3)} KWD</td>
        </tr>
      `,
      )
      .join("");

    const paymentBadge =
      order.payment_method === "MyFatoorah"
        ? order.payment_status === "Paid"
          ? "PAID ONLINE (KNET / Card)"
          : "UNPAID / FAILED"
        : isBookingStore
          ? "PAY ON ARRIVAL"
          : "CASH ON DELIVERY (COD)";

    const itemsSubtotal = (order.items || []).reduce(
      (sum: number, item: any) =>
        sum + Number(item.price) * Number(item.quantity),
      0,
    );
    const discountVal = Number((order as any).discount_amount || 0);
    const deliveryVal = Number((order as any).delivery_fee || 0);

    const discountRow =
      discountVal > 0
        ? `
        <div style="display: flex; justify-content: space-between; font-size: 13px; color: #059669; margin-top: 8px;">
          <span>Special Discount</span>
          <span>-${discountVal.toFixed(3)} KWD</span>
        </div>`
        : "";

    const deliveryRow =
      deliveryVal > 0
        ? `
        <div style="display: flex; justify-content: space-between; font-size: 13px; color: #555; margin-top: 6px;">
          <span>Delivery Fee</span>
          <span>${deliveryVal.toFixed(3)} KWD</span>
        </div>`
        : "";
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${isBookingStore ? "Booking" : "Receipt"} #${order.id.slice(0, 8).toUpperCase()}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111; padding: 20px; max-width: 360px; margin: 0 auto; }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .divider { border-top: 1px dashed #999; margin: 12px 0; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            .info { font-size: 13px; line-height: 1.5; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="center">
            <h2 style="margin: 0 0 4px 0;">${store?.name || "Order Receipt"}</h2>
            <p style="margin: 0; font-size: 12px; color: #555;">${isBookingStore ? "Booking" : "Order"} #${order.id.slice(0, 8).toUpperCase()}</p>
            <p style="margin: 2px 0 0 0; font-size: 11px; color: #777;">${new Date(order.created_at).toLocaleString()}</p>
          </div>

          <div class="divider"></div>

          <div class="info">
            <div><strong>Customer:</strong> ${order.customer_name}</div>
            <div><strong>Phone:</strong> ${order.customer_phone}</div>
            ${
              isBookingStore && order.booking_date
                ? `<div><strong>Appointment:</strong> ${order.booking_date} at ${order.booking_time || ""}</div>`
                : `<div><strong>Address:</strong> ${order.shipping_address}</div>`
            }
            <div style="margin-top: 6px;"><strong>Payment:</strong> ${paymentBadge}</div>
          </div>

          <div class="divider"></div>

          <table>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>
         ${discountRow}
          ${deliveryRow}
          <div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: bold; margin-top: 12px;">
            <span>TOTAL</span>
            <span>${Number(order.total_amount).toFixed(3)} KWD</span>
          </div>

          <div class="divider"></div>
          <p class="center" style="font-size: 11px; color: #666;">Thank you for ${isBookingStore ? "booking with" : "shopping with"} ${store?.name || "us"}!</p>

          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() { window.close(); };
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleSaveOrderEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setSavingEdit(true);

    const itemsSubtotal = (editingOrder.items || []).reduce(
      (sum: number, item: any) =>
        sum + Number(item.price) * Number(item.quantity),
      0,
    );
    const discount = Number((editingOrder as any).discount_amount || 0);
    const recalculatedTotal = Math.max(0, itemsSubtotal - discount);

    try {
      const res = await fetch(`/api/orders/${editingOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isFullEdit: true,
          customer_name: editingOrder.customer_name,
          customer_email: editingOrder.customer_email,
          customer_phone: editingOrder.customer_phone,
          shipping_address: editingOrder.shipping_address,
          items: editingOrder.items,
          discount_amount: discount,
          total_amount: recalculatedTotal,
        }),
      });

      if (res.ok) {
        const { order: updated } = await res.json();
        setOrders((prev) =>
          prev.map((o) => (o.id === updated.id ? updated : o)),
        );
        setEditingOrder(null);
      } else {
        alert("Failed to save order edits");
      }
    } catch {
      alert("Network error saving order");
    }
    setSavingEdit(false);
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm("Are you sure you want to permanently delete this entry?"))
      return;

    const { error } = await supabase.from("orders").delete().eq("id", orderId);
    if (error) {
      alert("Error deleting: " + error.message);
    } else {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
  };

  const todayIso = new Date().toISOString().split("T")[0];

  // Calculate Order & Booking Statistics
  const stats = {
    total: orders.length,
    revenue: orders
      .filter((o) => o.status !== "Cancelled" && o.status !== "Payment Failed")
      .reduce((sum, o) => sum + Number(o.total_amount), 0),
    pending: orders.filter((o) => o.status === "Pending").length,
    processing: orders.filter((o) => o.status === "Processing").length,
    shipped: orders.filter((o) => o.status === "Shipped").length,
    delivered: orders.filter((o) => o.status === "Delivered").length,
    todayBookings: orders.filter(
      (o) => o.booking_date === todayIso && o.status !== "Cancelled",
    ).length,
    confirmed: orders.filter((o) => o.status === "Confirmed").length,
    completed: orders.filter((o) => o.status === "Completed").length,
  };

  // Filter Orders by Search (Name, Email, Phone, ID, Booking Date) & Status
  const filteredOrders = orders.filter((o) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.customer_name?.toLowerCase().includes(q) ||
      o.customer_email?.toLowerCase().includes(q) ||
      o.customer_phone?.toLowerCase().includes(q) ||
      o.booking_date?.toLowerCase().includes(q);

    const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading dashboard...
      </div>
    );
  if (!store) return null;

  if (
    store.is_suspended ||
    (store.trial_ends_at && new Date(store.trial_ends_at) < new Date())
  ) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-gray-200 text-center space-y-4">
          <h1 className="text-xl font-bold text-gray-900">
            Subscription Required
          </h1>
          <p className="text-sm text-gray-600">
            Your trial or monthly subscription for{" "}
            <strong>{store.name}</strong> has ended. Contact platform support on
            WhatsApp to renew your subscription.
          </p>
          <a
            href="https://wa.me"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block w-full bg-[#25D366] text-white py-3 rounded-xl text-sm font-bold"
          >
            Renew via WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return (
    <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 pb-12">
      {/* Top Navbar */}
      <nav className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex justify-between items-center flex-wrap gap-3">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
          <span className="font-bold text-base sm:text-lg text-gray-900 shrink-0">
            {store.name}
          </span>
          <Link
            href="/admin"
            className="text-sm font-medium text-black border-b-2 border-black pb-1 shrink-0"
          >
            {isBookingStore
              ? isAr
                ? "الحجوزات"
                : "Bookings"
              : isAr
                ? "الطلبات"
                : "Orders"}
          </Link>
          <Link
            href="/admin/products"
            className="text-sm font-medium text-gray-500 hover:text-black shrink-0"
          >
            {isBookingStore
              ? isAr
                ? "الخدمات"
                : "Services"
              : isAr
                ? "المنتجات"
                : "Products"}
          </Link>
          <Link
            href="/admin/discounts"
            className="text-sm font-medium text-gray-500 hover:text-black shrink-0"
          >
            {isAr ? "أكواد الخصم" : "Promo Codes"}
          </Link>
          <Link
            href="/admin/settings"
            className="text-sm font-medium text-gray-500 hover:text-black shrink-0"
          >
            {isAr ? "الإعدادات" : "Settings"}
          </Link>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm">
          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-bold text-gray-800 hover:bg-gray-100 shrink-0"
          >
            {isAr ? "English" : "عربي"}
          </button>

          <Link
            href={`/s/${store.slug}`}
            target="_blank"
            className="text-blue-600 hover:underline font-medium"
          >
            {isAr ? "عرض المتجر ↗" : "View Store ↗"}
          </Link>
          <button
            onClick={handleLogout}
            className="text-gray-500 hover:text-red-600"
          >
            {isAr ? "تسجيل خروج" : "Logout"}
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {/* 1. Order / Booking Statistics Summary Cards */}
        {isBookingStore ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
                <span>{isAr ? "إجمالي الحجوزات" : "Total Bookings"}</span>
                <Calendar className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.total}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-emerald-600 text-xs font-medium">
                <span>{isAr ? "الإيرادات (د.ك)" : "Revenue (KWD)"}</span>
                <DollarSign className="w-4 h-4" />
              </div>
              <p className="text-xl font-bold text-gray-900 mt-1">
                {stats.revenue.toFixed(3)}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-purple-600 text-xs font-medium">
                <span>{isAr ? "حجوزات اليوم" : "Today's Bookings"}</span>
                <Calendar className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.todayBookings}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-amber-600 text-xs font-medium">
                <span>{isAr ? "قيد الانتظار" : "Pending"}</span>
                <Clock className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.pending}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-blue-600 text-xs font-medium">
                <span>{isAr ? "مؤكد" : "Confirmed"}</span>
                <Check className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.confirmed}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-green-600 text-xs font-medium">
                <span>{isAr ? "مكتمل" : "Completed"}</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.completed}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
                <span>{isAr ? "إجمالي الطلبات" : "Total Orders"}</span>
                <Package className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.total}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-emerald-600 text-xs font-medium">
                <span>{isAr ? "المبيعات (د.ك)" : "Sales (KWD)"}</span>
                <DollarSign className="w-4 h-4" />
              </div>
              <p className="text-xl font-bold text-gray-900 mt-1">
                {stats.revenue.toFixed(3)}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-amber-600 text-xs font-medium">
                <span>{isAr ? "قيد الانتظار" : "Pending"}</span>
                <Clock className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.pending}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-blue-600 text-xs font-medium">
                <span>{isAr ? "جاري التجهيز" : "Processing"}</span>
                <Package className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.processing}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-purple-600 text-xs font-medium">
                <span>{isAr ? "جاري التوصيل" : "Out for Delivery"}</span>
                <Truck className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.shipped}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
              <div className="flex items-center justify-between text-green-600 text-xs font-medium">
                <span>{isAr ? "تم التوصيل" : "Delivered"}</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.delivered}
              </p>
            </div>
          </div>
        )}
        {/* 2. Search & Status Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search
              className={`w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 ${
                isAr ? "right-3" : "left-3"
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBookingStore
                  ? isAr
                    ? "ابحث بالاسم، الهاتف، التاريخ، أو رقم الحجز..."
                    : "Search by name, phone, date, or booking ID..."
                  : isAr
                    ? "ابحث برقم الهاتف، البريد، الاسم، أو رقم الطلب..."
                    : "Search by phone, email, name, or order ID..."
              }
              className={`w-full py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black ${
                isAr ? "pr-9 pl-3" : "pl-9 pr-3"
              }`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900"
          >
            <option value="ALL">
              {isAr
                ? `جميع الحالات (${orders.length})`
                : `All Statuses (${orders.length})`}
            </option>
            {isBookingStore ? (
              <>
                <option value="Pending">
                  {isAr ? "قيد الانتظار" : "Pending"}
                </option>
                <option value="Confirmed">{isAr ? "مؤكد" : "Confirmed"}</option>
                <option value="Completed">{isAr ? "مكتمل" : "Completed"}</option>
                <option value="No-Show">{isAr ? "لم يحضر" : "No-Show"}</option>
                <option value="Payment Failed">
                  {isAr ? "فشل الدفع" : "Payment Failed"}
                </option>
                <option value="Cancelled">{isAr ? "ملغي" : "Cancelled"}</option>
              </>
            ) : (
              <>
                <option value="Pending">
                  {isAr ? "قيد الانتظار" : "Pending"}
                </option>
                <option value="Processing">
                  {isAr ? "جاري التجهيز" : "Processing"}
                </option>
                <option value="Shipped">
                  {isAr ? "جاري التوصيل" : "Out for Delivery (Shipped)"}
                </option>
                <option value="Delivered">
                  {isAr ? "تم التوصيل" : "Delivered"}
                </option>
                <option value="Payment Failed">
                  {isAr ? "فشل الدفع" : "Payment Failed"}
                </option>
                <option value="Cancelled">{isAr ? "ملغي" : "Cancelled"}</option>
              </>
            )}
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="bg-white p-10 rounded-xl border border-gray-200 text-center text-gray-500 text-sm">
            {isBookingStore
              ? isAr
                ? "لا توجد حجوزات مطابقة."
                : "No matching bookings found."
              : isAr
                ? "لا توجد طلبات مطابقة."
                : "No matching orders found."}
          </div>
        ) : (
          <>
            {/* MOBILE CARD VIEW (100% Visible on Phones) */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
              {filteredOrders.map((order) => {
                const selectedStatus = draftStatuses[order.id] ?? order.status;
                const hasUnsavedChange = selectedStatus !== order.status;

                return (
                  <div
                    key={order.id}
                    className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs space-y-3"
                  >
                    <div className="flex justify-between items-start border-b border-gray-100 pb-2.5">
                      <div>
                        <span
                          className="font-mono text-xs font-bold text-gray-700"
                          dir="ltr"
                        >
                          #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                        <p className="text-[11px] text-gray-400">
                          {new Date(order.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className={isAr ? "text-left" : "text-right"}>
                        <span className="font-bold text-sm text-gray-900 block">
                          {Number(order.total_amount).toFixed(3)}{" "}
                          {isAr ? "د.ك" : "KWD"}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            order.payment_status === "Paid"
                              ? "bg-green-100 text-green-700"
                              : order.status === "Payment Failed"
                                ? "bg-red-100 text-red-700"
                                : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {order.payment_method === "MyFatoorah"
                            ? order.payment_status === "Paid"
                              ? isAr
                                ? "مدفوع أونلاين"
                                : "PAID ONLINE"
                              : isAr
                                ? "غير مدفوع / فشل"
                                : "UNPAID / FAILED"
                            : isBookingStore
                              ? isAr
                                ? "الدفع عند الحضور"
                                : "PAY ON ARRIVAL"
                              : isAr
                                ? "دفع عند الاستلام"
                                : "COD"}
                        </span>
                      </div>
                    </div>

                    {isBookingStore && order.booking_date && (
                      <div className="bg-purple-50 text-purple-900 border border-purple-200 px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between">
                        <span>📅 {order.booking_date}</span>
                        <span dir="ltr">🕒 {order.booking_time}</span>
                      </div>
                    )}

                    <div className="text-xs text-gray-700 space-y-0.5">
                      <p className="font-bold text-sm text-gray-900">
                        {order.customer_name}
                      </p>
                      <p
                        dir="ltr"
                        className={isAr ? "text-right" : "text-left"}
                      >
                        {order.customer_phone} • {order.customer_email}
                      </p>
                      {!isBookingStore && (
                        <p className="text-gray-500">
                          {order.shipping_address}
                        </p>
                      )}
                    </div>

                    <div className="bg-gray-50 p-2.5 rounded-lg text-xs space-y-1">
                      {order.items?.map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {item.quantity}x {item.name}
                          </span>
                          <span className="font-medium">
                            {Number(item.price).toFixed(3)}{" "}
                            {isAr ? "د.ك" : "KWD"}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Status Control + Save + Delete */}
                    <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                      <select
                        value={selectedStatus}
                        onChange={(e) =>
                          setDraftStatuses((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        className="flex-1 border border-gray-300 rounded-lg px-2.5 py-2 text-xs font-medium bg-white text-gray-900"
                      >
                        {isBookingStore ? (
                          <>
                            <option value="Pending">
                              {isAr ? "قيد الانتظار" : "Pending"}
                            </option>
                            <option value="Confirmed">
                              {isAr ? "مؤكد" : "Confirmed"}
                            </option>
                            <option value="Completed">
                              {isAr ? "مكتمل" : "Completed"}
                            </option>
                            <option value="No-Show">
                              {isAr ? "لم يحضر" : "No-Show"}
                            </option>
                            <option value="Payment Failed">
                              {isAr ? "فشل الدفع" : "Payment Failed"}
                            </option>
                            <option value="Cancelled">
                              {isAr ? "ملغي" : "Cancelled"}
                            </option>
                          </>
                        ) : (
                          <>
                            <option value="Pending">
                              {isAr ? "قيد الانتظار" : "Pending"}
                            </option>
                            <option value="Processing">
                              {isAr ? "جاري التجهيز" : "Processing"}
                            </option>
                            <option value="Shipped">
                              {isAr
                                ? "جاري التوصيل"
                                : "Out for Delivery (Shipped)"}
                            </option>
                            <option value="Delivered">
                              {isAr ? "تم التوصيل" : "Delivered"}
                            </option>
                            <option value="Payment Failed">
                              {isAr ? "فشل الدفع" : "Payment Failed"}
                            </option>
                            <option value="Cancelled">
                              {isAr ? "ملغي" : "Cancelled"}
                            </option>
                          </>
                        )}
                      </select>

                      {hasUnsavedChange && (
                        <button
                          disabled={savingId === order.id}
                          onClick={() => handleSaveStatus(order)}
                          className="bg-black text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {savingId === order.id
                              ? isAr
                                ? "جاري الحفظ..."
                                : "Saving..."
                              : isAr
                                ? "حفظ"
                                : "Save"}
                          </span>
                        </button>
                      )}

                      <button
                        onClick={() =>
                          setEditingOrder(JSON.parse(JSON.stringify(order)))
                        }
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg border border-blue-200 shrink-0"
                        title={
                          isAr
                            ? "تعديل البيانات"
                            : "Edit Details"
                        }
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handlePrintReceipt(order)}
                        className="p-2 text-gray-700 hover:bg-gray-100 rounded-lg border border-gray-200 shrink-0"
                        title={isAr ? "طباعة الفاتورة" : "Print Receipt"}
                      >
                        <Printer className="w-4 h-4" />
                      </button>

                                         <button
                        onClick={() => handleDeleteOrder(order.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg border border-red-200 shrink-0"
                        title={isAr ? "حذف" : "Delete"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>



            {/* DESKTOP TABLE VIEW */}
            <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
              <table className={`w-full border-collapse ${isAr ? "text-right" : "text-left"}`}>
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="p-4">{isAr ? "الطلب" : "Order"}</th>
                    <th className="p-4">{isAr ? "العميل" : "Customer"}</th>
                    <th className="p-4">{isAr ? "المنتجات" : "Items"}</th>
                    <th className="p-4">{isAr ? "الإجمالي والدفع" : "Total & Payment"}</th>
                    <th className="p-4">{isAr ? "الحالة والإجراءات" : "Status & Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-sm text-gray-800">
                  {filteredOrders.map((order) => {
                    const selectedStatus =
                      draftStatuses[order.id] ?? order.status;
                    const hasUnsavedChange = selectedStatus !== order.status;

                    return (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="p-4">
                          <div className="font-mono text-xs font-bold" dir="ltr">
                            #{order.id.slice(0, 8).toUpperCase()}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {new Date(order.created_at).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="font-medium">
                            {order.customer_name}
                          </div>
                          <div className="text-xs text-gray-500" dir="ltr">
                            {order.customer_phone}
                          </div>
                          <div className="text-xs text-gray-500" dir="ltr">
                            {order.customer_email}
                          </div>
                          <div className="text-xs text-gray-400 mt-1 max-w-xs">
                            {order.shipping_address}
                          </div>
                        </td>
                        <td className="p-4">
                          <ul className="space-y-1 text-xs">
                            {order.items?.map((item: any, idx: number) => (
                              <li key={idx}>
                                {item.quantity}x {item.name} (
                                {Number(item.price).toFixed(3)} {isAr ? "د.ك" : "KWD"})
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold">
                            {Number(order.total_amount).toFixed(3)} {isAr ? "د.ك" : "KWD"}
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${
                              order.payment_status === "Paid"
                                ? "bg-green-100 text-green-700"
                                : order.status === "Payment Failed"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {order.payment_method === "MyFatoorah"
                              ? order.payment_status === "Paid"
                                ? isAr
                                  ? "مدفوع أونلاين"
                                  : "PAID ONLINE"
                                : isAr
                                  ? "غير مدفوع / فشل"
                                  : "UNPAID / FAILED"
                              : isAr
                                ? "دفع عند الاستلام"
                                : "COD"}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <select
                              value={selectedStatus}
                              onChange={(e) =>
                                setDraftStatuses((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-medium bg-white"
                            >
                              <option value="Pending">{isAr ? "قيد الانتظار" : "Pending"}</option>
                              <option value="Processing">{isAr ? "جاري التجهيز" : "Processing"}</option>
                              <option value="Shipped">
                                {isAr ? "جاري التوصيل" : "Out for Delivery (Shipped)"}
                              </option>
                              <option value="Delivered">{isAr ? "تم التوصيل" : "Delivered"}</option>
                              <option value="Payment Failed">
                                {isAr ? "فشل الدفع" : "Payment Failed"}
                              </option>
                              <option value="Cancelled">{isAr ? "ملغي" : "Cancelled"}</option>
                            </select>

                            {hasUnsavedChange && (
                              <button
                                disabled={savingId === order.id}
                                onClick={() => handleSaveStatus(order)}
                                className="bg-black text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-gray-800"
                              >
                                {savingId === order.id
                                  ? isAr
                                    ? "جاري الحفظ..."
                                    : "Saving..."
                                  : isAr
                                    ? "حفظ"
                                    : "Save"}
                              </button>
                            )}

                            <button
                              onClick={() =>
                                setEditingOrder(
                                  JSON.parse(JSON.stringify(order)),
                                )
                              }
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg border border-blue-200 shrink-0"
                              title={isAr ? "تعديل الطلب والعميل" : "Edit Customer & Order"}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>


                            <button
                              onClick={() => handlePrintReceipt(order)}
                              className="p-1.5 text-gray-700 hover:bg-gray-100 rounded-lg border border-gray-200"
                              title="Print Receipt"
                            >
                              <Printer className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleDeleteOrder(order.id)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-200"
                              title="Delete Order"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
          {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">
                {isAr
                  ? `تعديل الطلب #${editingOrder.id.slice(0, 8).toUpperCase()}`
                  : `Edit Order #${editingOrder.id.slice(0, 8).toUpperCase()}`}
              </h3>
              <button
                onClick={() => setEditingOrder(null)}
                className="text-gray-400 hover:text-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOrderEdit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {isAr ? "اسم العميل" : "Customer Name"}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingOrder.customer_name}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        customer_name: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {isAr ? "رقم الهاتف" : "Phone Number"}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={editingOrder.customer_phone}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        customer_phone: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {isAr ? "البريد الإلكتروني للعميل" : "Customer Email"}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={editingOrder.customer_email}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      customer_email: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {isAr ? "عنوان التوصيل" : "Delivery Address"}
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingOrder.shipping_address}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      shipping_address: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>

              {/* Edit Order Items, Prices & Quantities */}
              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between text-xs font-bold text-gray-700">
                  <span>{isAr ? "منتجات الطلب" : "Order Items"}</span>
                  <span className="text-gray-400 font-normal">
                    {isAr ? "السعر (د.ك) • الكمية" : "Price (KWD) • Qty"}
                  </span>
                </div>

                {(editingOrder.items || []).map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 bg-gray-50 p-2 rounded-lg border"
                  >
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => {
                        const updated = [...editingOrder.items];
                        updated[idx].name = e.target.value;
                        setEditingOrder({ ...editingOrder, items: updated });
                      }}
                      className="min-w-0 flex-1 px-2 py-1 bg-white border rounded text-xs text-gray-900"
                    />
                    <input
                      type="number"
                      step="0.001"
                      min={0}
                      value={item.price}
                      onChange={(e) => {
                        const updated = [...editingOrder.items];
                        updated[idx].price = parseFloat(e.target.value) || 0;
                        setEditingOrder({ ...editingOrder, items: updated });
                      }}
                      className="w-20 px-2 py-1 bg-white border rounded text-xs text-right text-gray-900"
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => {
                        const updated = [...editingOrder.items];
                        updated[idx].quantity = Math.max(
                          1,
                          parseInt(e.target.value) || 1,
                        );
                        setEditingOrder({ ...editingOrder, items: updated });
                      }}
                      className="w-14 px-2 py-1 bg-white border rounded text-xs text-center text-gray-900"
                    />
                    <button
                      type="button"
                      disabled={editingOrder.items.length <= 1}
                      onClick={() => {
                        const updated = editingOrder.items.filter(
                          (_: any, i: number) => i !== idx,
                        );
                        setEditingOrder({ ...editingOrder, items: updated });
                      }}
                      className="text-red-500 text-xs font-bold px-1 disabled:opacity-30"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                {/* Manual Order Discount (KWD) + Live New Total */}
                <div className="flex items-center justify-between pt-2">
                  <label className="text-xs font-semibold text-gray-700">
                    {isAr ? "خصم خاص (د.ك)" : "Special Discount (KWD)"}
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min={0}
                    placeholder="0.000"
                    value={(editingOrder as any).discount_amount || ""}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        discount_amount: parseFloat(e.target.value) || 0,
                      } as any)
                    }
                    className="w-28 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs text-right text-gray-900"
                  />
                </div>

                <div className="flex justify-between items-center bg-gray-100 px-3 py-2 rounded-lg text-xs font-bold text-gray-900">
                  <span>{isAr ? "الإجمالي الجديد للطلب:" : "Updated Order Total:"}</span>
                  <span>
                    {Math.max(
                      0,
                      (editingOrder.items || []).reduce(
                        (s: number, it: any) =>
                          s + Number(it.price) * Number(it.quantity),
                        0,
                      ) - Number((editingOrder as any).discount_amount || 0),
                    ).toFixed(3)}{" "}
                    {isAr ? "د.ك" : "KWD"}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 py-2.5 bg-black text-white rounded-lg text-sm font-semibold hover:bg-gray-800"
                >
                  {savingEdit
                    ? isAr
                      ? "جاري الحفظ..."
                      : "Saving..."
                    : isAr
                    ? "حفظ التعديلات"
                    : "Save Order Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

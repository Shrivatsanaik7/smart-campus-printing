import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  UploadCloud,
  Printer,
  Trash2,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertCircle,
  File,
  Image as ImageIcon,
  FileSpreadsheet,
  Plus,
  KeyRound,
  CreditCard,
  ArrowRight,
  LayoutGrid
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DocumentItem, Order } from '../types';
import { PrintModal } from '../components/PrintModal';
import { UpiPaymentModal } from '../components/UpiPaymentModal';
import { PhotoLayoutModal } from '../components/PhotoLayoutModal';

export const StudentDashboard: React.FC = () => {
  const { user, token } = useAuth();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDocForPrint, setSelectedDocForPrint] = useState<DocumentItem | null>(null);
  const [orderForPayment, setOrderForPayment] = useState<Order | null>(null);
  const [isPhotoLayoutOpen, setIsPhotoLayoutOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState<{ otp: string; orderNumber: string } | null>(null);

  const fetchData = async () => {
    try {
      const [docsRes, ordersRes] = await Promise.all([
        api.get<DocumentItem[]>('/documents/'),
        api.get<Order[]>('/orders/my-orders')
      ]);
      setDocuments(docsRes.data);
      setOrders(ordersRes.data);
    } catch (err: any) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await api.delete(`/documents/${id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete document.');
    }
  };

  const handleProceedToPayment = (order: Order) => {
    setSelectedDocForPrint(null);
    setOrderForPayment(order);
  };

  const handlePaymentSuccess = (paidOrder: Order) => {
    setOrders((prev) => [paidOrder, ...prev.filter((o) => o.id !== paidOrder.id)]);
    if (paidOrder.pickup_otp) {
      setSuccessBanner({
        otp: paidOrder.pickup_otp,
        orderNumber: paidOrder.order_number,
      });
    }
    fetchData();
  };

  const handlePhotoLayoutCreated = (newDoc: DocumentItem) => {
    setDocuments((prev) => [newDoc, ...prev]);
    // Immediately open print modal for this newly created sheet
    setSelectedDocForPrint(newDoc);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return <FileText className="w-5 h-5 text-rose-500" />;
    if (['png', 'jpg', 'jpeg'].includes(ext || '')) return <ImageIcon className="w-5 h-5 text-emerald-500" />;
    if (['ppt', 'pptx'].includes(ext || '')) return <FileSpreadsheet className="w-5 h-5 text-amber-500" />;
    return <File className="w-5 h-5 text-blue-500" />;
  };

  const activeOrders = orders.filter((o) => !o.is_collected);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Success Banner when Order Paid & Queued */}
      {successBanner && (
        <div className="mb-8 p-6 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-3xl text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center font-bold">
              <CheckCircle2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Payment Verified & Print Job Dispatched!</h3>
              <p className="text-xs text-emerald-100 mt-0.5">
                Order #{successBanner.orderNumber} is now live on the shop operator queue.
              </p>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20 text-center sm:text-right">
            <span className="text-[11px] uppercase tracking-wider text-emerald-100 font-bold block">
              Your Pickup OTP
            </span>
            <span className="text-2xl font-mono font-black tracking-widest">{successBanner.otp}</span>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-8 border-b border-slate-200 mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Student Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back, <span className="font-semibold text-slate-800">{user?.full_name}</span>. Manage your documents, payments, and print jobs.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {/* Canva Photo Grid Button */}
          <button
            onClick={() => setIsPhotoLayoutOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-sm hover:bg-indigo-100 transition shadow-sm"
          >
            <LayoutGrid className="w-4 h-4 text-indigo-600" />
            <span>Multi-Photo A4 Grid</span>
          </button>

          <Link
            to="/upload"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold shadow-sm hover:bg-brand-700 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Document</span>
          </Link>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Uploaded Documents</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">{documents.length}</div>
          <span className="text-xs text-slate-400 mt-1 block">Ready for print configuration</span>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Print Queue</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {orders.filter((o) => o.status === 'queued' || o.status === 'printing').length}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Sent to printer</span>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ready for Pickup</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {orders.filter((o) => o.status === 'ready_for_pickup').length}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Show OTP at shop counter</span>
        </div>
      </div>

      {/* Active Orders Section */}
      {activeOrders.length > 0 && (
        <div className="mb-10 bg-white border border-brand-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-5 border-b border-brand-100 bg-brand-50/50 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Printer className="w-5 h-5 text-brand-600" />
              <h2 className="text-base font-bold text-brand-900">My Orders & Pickup Tokens</h2>
            </div>
            <span className="text-xs font-semibold text-brand-600">Auto-sync active</span>
          </div>

          <div className="divide-y divide-slate-100">
            {activeOrders.map((order) => {
              const isAwaitingPayment = order.status === 'awaiting_payment';
              const isReady = order.status === 'ready_for_pickup';

              return (
                <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900 text-sm">#{order.order_number}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-600 font-medium">{order.shop_name}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {order.items.map((it) => (
                        <span key={it.id}>
                          {it.original_name} ({it.copies} copies • {it.color_mode.toUpperCase()} • ₹{order.total_amount.toFixed(2)})
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                        isAwaitingPayment
                          ? 'bg-rose-100 text-rose-800'
                          : isReady
                          ? 'bg-emerald-100 text-emerald-800 animate-bounce'
                          : order.status === 'printing'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {isAwaitingPayment ? 'Awaiting Payment' : isReady ? 'Ready for Pickup!' : order.status}
                    </span>

                    {isAwaitingPayment ? (
                      <button
                        onClick={() => setOrderForPayment(order)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center space-x-1 shadow-sm"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Pay ₹{order.total_amount.toFixed(2)}</span>
                      </button>
                    ) : (
                      <div className="bg-slate-900 text-white px-3.5 py-1.5 rounded-xl text-center">
                        <span className="text-[10px] uppercase text-slate-400 block font-semibold">Pickup OTP</span>
                        <span className="text-base font-mono font-bold tracking-widest text-emerald-400">
                          {order.pickup_otp || '----'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Uploaded Documents Section */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">My Uploaded Documents</h2>
            <p className="text-xs text-slate-500 mt-0.5">Documents saved to your private campus storage</p>
          </div>
          <button
            onClick={fetchData}
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <UploadCloud className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-800 text-base">No documents uploaded yet</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
              Upload your assignments, notes, or slides to configure print settings and pay online.
            </p>
            <Link
              to="/upload"
              className="mt-5 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-medium text-sm hover:bg-brand-700 transition"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload Your First Document</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {documents.map((doc) => (
              <div key={doc.id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/50 transition">
                <div className="flex items-center space-x-3.5 truncate">
                  {getFileIcon(doc.original_name)}
                  <div className="truncate">
                    <h4 className="font-semibold text-slate-900 text-sm truncate">{doc.original_name}</h4>
                    <div className="flex items-center space-x-3 text-xs text-slate-500 mt-0.5">
                      <span>{formatFileSize(doc.file_size)}</span>
                      <span>•</span>
                      <span>{doc.total_pages || 1} pages</span>
                      <span>•</span>
                      <span className="capitalize px-2 py-0.5 rounded-full bg-slate-100 font-medium text-slate-700 text-[11px]">
                        {doc.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <a
                    href={`/api/v1/documents/${doc.id}/view?token=${token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
                    title="Preview / Download"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <button
                    onClick={() => handleDelete(doc.id, doc.original_name)}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                    title="Delete document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setSelectedDocForPrint(doc)}
                    className="ml-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Document</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 1. Print Configuration Modal */}
      <PrintModal
        document={selectedDocForPrint}
        onClose={() => setSelectedDocForPrint(null)}
        onProceedToPayment={handleProceedToPayment}
      />

      {/* 2. UPI Payment Scanner Modal */}
      <UpiPaymentModal
        order={orderForPayment}
        onClose={() => setOrderForPayment(null)}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* 3. Canva-Style Photo Grid Layout Modal */}
      <PhotoLayoutModal
        availableDocs={documents}
        isOpen={isPhotoLayoutOpen}
        onClose={() => setIsPhotoLayoutOpen(false)}
        onLayoutCreated={handlePhotoLayoutCreated}
      />
    </div>
  );
};

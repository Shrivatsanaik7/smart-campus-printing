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
  ArrowUpRight,
  LayoutGrid,
  Sparkles,
  ShieldCheck,
  Check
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
    setSelectedDocForPrint(newDoc);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return <FileText className="w-5 h-5 text-rose-600" />;
    if (['png', 'jpg', 'jpeg'].includes(ext || '')) return <ImageIcon className="w-5 h-5 text-emerald-600" />;
    if (['ppt', 'pptx'].includes(ext || '')) return <FileSpreadsheet className="w-5 h-5 text-amber-600" />;
    return <File className="w-5 h-5 text-[#2A593E]" />;
  };

  const activeOrders = orders.filter((o) => !o.is_collected);
  const totalPagesPrinted = orders
    .filter((o) => o.is_collected || o.status === 'ready_for_pickup' || o.status === 'printed')
    .reduce((acc, curr) => acc + (curr.items?.[0]?.selected_pages_count || 1) * (curr.items?.[0]?.copies || 1), 0);

  const firstName = user?.full_name?.split(' ')[0] || 'there';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Success Banner when Order Paid & Queued */}
      {successBanner && (
        <div className="mb-8 p-6 bg-gradient-to-r from-[#1B3B2B] to-[#244A36] rounded-3xl text-white shadow-md border border-[#2F5A42] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold">Payment Verified & Print Job Dispatched!</h3>
              <p className="text-xs text-emerald-100/90 mt-0.5">
                Order #{successBanner.orderNumber} is live on the shop operator queue.
              </p>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-5 py-2.5 rounded-2xl text-center border border-white/20">
            <span className="text-[10px] uppercase tracking-wider text-emerald-200 block font-semibold">Pickup OTP</span>
            <span className="text-2xl font-mono font-bold tracking-widest text-white">
              {successBanner.otp}
            </span>
          </div>
        </div>
      )}

      {/* Top Greeting & Action Header matching Screenshot 2 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-6 gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#386B4D] block mb-1">
            Your Campus Print Desk
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#163326] tracking-tight">
            Hey {firstName}, let's make it happen.
          </h1>
          <p className="text-xs sm:text-sm text-[#52665B] mt-1">
            A fresh page. A little less waiting. All your printing, right here.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Canva Photo Grid Button */}
          <button
            onClick={() => setIsPhotoLayoutOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-[#D5E3D8] text-[#1B3B2B] font-bold text-xs sm:text-sm hover:bg-[#F3EFE7] transition shadow-xs"
          >
            <LayoutGrid className="w-4 h-4 text-[#386B4D]" />
            <span>Multi-Photo A4 Grid</span>
          </button>

          {/* New Print Button */}
          <Link
            to="/upload"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#1B3B2B] hover:bg-[#142F22] text-white font-bold text-xs sm:text-sm shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>New print</span>
          </Link>
        </div>
      </div>

      {/* Big Forest Green Hero Banner matching Screenshot 2 */}
      <div className="relative overflow-hidden bg-[#1B3B2B] rounded-3xl p-8 sm:p-10 text-white shadow-md mb-10 border border-[#234A36]">
        {/* Subtle background ornament */}
        <span className="absolute top-6 right-12 text-2xl text-[#3A6B4E]">✦</span>
        <span className="absolute bottom-6 right-64 text-base text-[#3A6B4E]">✦</span>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8 space-y-4">
            <div className="inline-flex items-center space-x-2 text-[10px] font-bold tracking-widest text-emerald-300 uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Print smart. Get going.</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-serif leading-tight">
              You've got better<br />
              <span className="italic text-emerald-200 font-normal">things to wait for.</span>
            </h2>

            <p className="text-sm text-emerald-100/80 max-w-lg leading-relaxed">
              Upload your files, pick your settings, and leave the printing to us. We'll let you know when it's ready.
            </p>

            <div className="pt-2">
              <Link
                to="/upload"
                className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-[#F4EFE7] hover:bg-white text-[#1B3B2B] font-extrabold text-xs sm:text-sm shadow-sm transition transform hover:-translate-y-0.5"
              >
                <span>Start a new print</span>
                <ArrowUpRight className="w-4 h-4 text-[#1B3B2B]" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-3 text-[11px] font-semibold text-emerald-200/90">
              <span>✓ Private uploads</span>
              <span>✓ Secure payments</span>
              <span>✓ Easy pickup</span>
            </div>
          </div>

          {/* Right Printer Graphics */}
          <div className="md:col-span-4 hidden md:flex justify-end">
            <div className="w-56 h-44 bg-white/95 rounded-2xl p-4 shadow-xl border border-white/20 flex flex-col justify-between items-center text-slate-800">
              <div className="w-32 h-8 bg-[#F4EFE7] rounded-t border border-[#D5E3D8] -mt-6 shadow-xs flex items-center justify-center">
                <div className="w-20 h-1.5 bg-[#D5E3D8] rounded-full"></div>
              </div>
              <div className="w-full flex items-center justify-between text-[9px] font-mono text-[#7B9585]">
                <span>● READY</span>
                <span>campusprint.</span>
              </div>
              <div className="w-full bg-[#FAF8F5] rounded-xl p-2.5 border border-[#E1ECE3] flex items-center justify-between">
                <div className="w-16 h-1.5 bg-[#386B4D] rounded-full"></div>
                <span className="text-[10px] font-bold text-[#1B3B2B]">✓ Done</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Stat Cards matching Screenshot 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
        <div className="p-6 bg-white border border-[#EAE4D9] rounded-3xl shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#5A6E63] uppercase tracking-wider block">Total orders</span>
            <div className="text-3xl font-extrabold text-[#163326] mt-1 font-serif">{orders.length}</div>
            <span className="text-[11px] text-[#7A8E83] mt-0.5 block">prints, made simple</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#E8EFEA] text-[#1B3B2B] flex items-center justify-center">
            <Printer className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white border border-[#EAE4D9] rounded-3xl shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#5A6E63] uppercase tracking-wider block">Active orders</span>
            <div className="text-3xl font-extrabold text-[#8C6929] mt-1 font-serif">{activeOrders.length}</div>
            <span className="text-[11px] text-[#7A8E83] mt-0.5 block">we're on it</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#FAF3E4] text-[#8C6929] flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white border border-[#EAE4D9] rounded-3xl shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#5A6E63] uppercase tracking-wider block">Pages printed</span>
            <div className="text-3xl font-extrabold text-[#1B3B2B] mt-1 font-serif">{totalPagesPrinted}</div>
            <span className="text-[11px] text-[#7A8E83] mt-0.5 block">ideas on paper</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#F0F5F1] text-[#2A593E] flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Orders Section with Pickup OTP */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-[#163326] font-serif">Recent Print Orders</h3>
            <p className="text-xs text-[#5A6E63]">Track real-time status and find your pickup OTP codes</p>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-[#EAE4D9]">
            <Printer className="w-10 h-10 text-[#A1C6AD] mx-auto mb-2" />
            <h4 className="text-sm font-bold text-[#163326]">No orders placed yet</h4>
            <p className="text-xs text-[#5A6E63] mt-1">Upload a document below and send it to the campus printer.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.slice(0, 5).map((order) => {
              const isAwaitingPayment = order.status === 'awaiting_payment';
              const isReady = order.status === 'ready_for_pickup';
              const isCollected = order.is_collected;

              return (
                <div
                  key={order.id}
                  className="p-5 bg-white rounded-2xl border border-[#EAE4D9] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#CFDDD2] transition"
                >
                  <div className="flex items-start space-x-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E8EFEA] text-[#1B3B2B] flex items-center justify-center font-bold text-xs">
                      #{order.order_number.split('-').pop()}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#163326]">
                        {order.items?.[0]?.original_name || 'Document Print'}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#5A6E63]">
                        <span>{order.items?.[0]?.copies} copy</span>
                        <span>•</span>
                        <span className="uppercase">{order.items?.[0]?.color_mode}</span>
                        <span>•</span>
                        <span>{new Date(order.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        isAwaitingPayment
                          ? 'bg-[#FAF3E4] text-[#8C6929]'
                          : isReady
                          ? 'bg-[#EAF5ED] text-[#1B3B2B] ring-1 ring-[#1B3B2B]/20'
                          : isCollected
                          ? 'bg-[#F3EFE7] text-[#5A6E63]'
                          : 'bg-[#E8EFEA] text-[#1B3B2B]'
                      }`}
                    >
                      {isAwaitingPayment ? 'Awaiting Payment' : isReady ? 'Ready for Pickup!' : order.status}
                    </span>

                    {isAwaitingPayment ? (
                      <button
                        onClick={() => setOrderForPayment(order)}
                        className="px-4 py-2 bg-[#1B3B2B] hover:bg-[#153123] text-white font-bold text-xs rounded-xl transition shadow-xs"
                      >
                        <span>Pay ₹{order.total_amount.toFixed(2)}</span>
                      </button>
                    ) : (
                      <div className="bg-[#1B3B2B] text-white px-3.5 py-1.5 rounded-xl text-center">
                        <span className="text-[9px] uppercase text-emerald-300 block font-bold">Pickup OTP</span>
                        <span className="text-base font-mono font-bold tracking-widest text-emerald-200">
                          {order.pickup_otp || '----'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Uploaded Documents Shelf */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-[#163326] font-serif">Your Uploaded Files</h3>
            <p className="text-xs text-[#5A6E63]">Ready for immediate layout or physical print</p>
          </div>
          <Link
            to="/upload"
            className="text-xs font-bold text-[#1B3B2B] hover:underline flex items-center space-x-1"
          >
            <span>+ Upload More</span>
          </Link>
        </div>

        {documents.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-[#EAE4D9]">
            <UploadCloud className="w-10 h-10 text-[#A1C6AD] mx-auto mb-2" />
            <h4 className="text-sm font-bold text-[#163326]">No documents uploaded yet</h4>
            <p className="text-xs text-[#5A6E63] mt-1">Upload a PDF, Word doc, or photos to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="p-5 bg-white rounded-2xl border border-[#EAE4D9] shadow-xs flex flex-col justify-between hover:border-[#CFDDD2] transition group"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#EAE4D9] flex items-center justify-center">
                      {getFileIcon(doc.original_name)}
                    </div>
                    <button
                      onClick={() => handleDelete(doc.id, doc.original_name)}
                      className="p-1 text-[#8C9B92] hover:text-rose-700 transition"
                      title="Delete document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h4 className="font-bold text-sm text-[#163326] truncate" title={doc.original_name}>
                    {doc.original_name}
                  </h4>
                  <div className="flex items-center space-x-2 text-xs text-[#5A6E63] mt-1">
                    <span>{doc.total_pages} {doc.total_pages === 1 ? 'page' : 'pages'}</span>
                    <span>•</span>
                    <span>{formatFileSize(doc.file_size)}</span>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#F3EFE7] flex items-center justify-between">
                  <a
                    href={`/api/v1/documents/${doc.id}/view?token=${token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#5A6E63] hover:text-[#163326] transition flex items-center space-x-1"
                  >
                    <span>View</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    onClick={() => setSelectedDocForPrint(doc)}
                    className="px-4 py-2 bg-[#1B3B2B] hover:bg-[#153123] text-white font-bold text-xs rounded-xl transition shadow-xs flex items-center space-x-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <PrintModal
        document={selectedDocForPrint}
        onClose={() => setSelectedDocForPrint(null)}
        onProceedToPayment={handleProceedToPayment}
      />

      <UpiPaymentModal
        order={orderForPayment}
        onClose={() => setOrderForPayment(null)}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <PhotoLayoutModal
        availableDocs={documents}
        isOpen={isPhotoLayoutOpen}
        onClose={() => setIsPhotoLayoutOpen(false)}
        onLayoutCreated={handlePhotoLayoutCreated}
      />
    </div>
  );
};

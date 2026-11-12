import React, { useState, useEffect } from 'react';
import {
  Printer,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  ExternalLink,
  RefreshCw,
  Search,
  User,
  ShieldCheck,
  Check,
  ChevronRight,
  Sparkles,
  Eye,
  X,
  Download
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Order } from '../types';

export const OperatorDashboard: React.FC = () => {
  const { token } = useAuth();
  const [queue, setQueue] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [otpInput, setOtpInput] = useState('');
  const [otpMessage, setOtpMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filter, setFilter] = useState<'all' | 'queued' | 'printing' | 'ready'>('all');
  
  // Document Viewer Modal State
  const [viewingDoc, setViewingDoc] = useState<{ id: string; name: string } | null>(null);

  const fetchQueue = async () => {
    try {
      const res = await api.get<Order[]>('/orders/queue');
      setQueue(res.data);
    } catch (err: any) {
      console.error('Failed to load operator queue', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
    const interval = setInterval(() => {
      if (autoRefresh) {
        fetchQueue();
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      await api.post(`/orders/${orderId}/status`, { status: newStatus });
      fetchQueue();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update order status.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpInput.trim()) return;
    setOtpMessage(null);

    try {
      const res = await api.post<Order>('/orders/verify-otp', { otp: otpInput.trim() });
      setOtpMessage({
        type: 'success',
        text: `Pickup Verified! Order #${res.data.order_number} for ${res.data.student_name} marked as COLLECTED.`,
      });
      setOtpInput('');
      fetchQueue();
    } catch (err: any) {
      setOtpMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Invalid or already used OTP.',
      });
    }
  };

  const filteredQueue = queue.filter((order) => {
    if (filter === 'queued') return order.status === 'queued';
    if (filter === 'printing') return order.status === 'printing';
    if (filter === 'ready') return order.status === 'ready_for_pickup';
    return true;
  });

  const queuedCount = queue.filter((o) => o.status === 'queued').length;
  const printingCount = queue.filter((o) => o.status === 'printing').length;
  const readyCount = queue.filter((o) => o.status === 'ready_for_pickup').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Operator Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between pb-6 border-b border-slate-200 mb-8 gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold mb-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            <span>Shop Operator Live Workstation</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Print Queue Management</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Incoming student uploads are received here automatically and queued for physical printing.
          </p>
        </div>

        {/* Counter Pickup OTP Verification Box */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm w-full lg:w-96">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span className="flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Verify Student Pickup OTP</span>
            </span>
          </div>

          <form onSubmit={handleVerifyOtp} className="flex space-x-2">
            <input
              type="text"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 4829"
              className="flex-1 px-3 py-2 text-center text-lg tracking-widest font-mono font-bold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-sm"
            >
              Verify OTP
            </button>
          </form>

          {otpMessage && (
            <div
              className={`mt-2.5 p-2 rounded-lg text-xs font-medium ${
                otpMessage.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border border-rose-200 text-rose-700'
              }`}
            >
              {otpMessage.text}
            </div>
          )}
        </div>
      </div>

      {/* Queue Stat Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Waiting in Queue</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{queuedCount}</div>
          <span className="text-xs text-slate-400">Ready to print</span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Currently Printing</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-600">{printingCount}</div>
          <span className="text-xs text-slate-400">Physical spool active</span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Ready for Pickup</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600">{readyCount}</div>
          <span className="text-xs text-slate-400">Awaiting student OTP</span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Printer Status</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              ONLINE
            </span>
          </div>
          <div className="mt-1">
            <span className="text-sm font-bold text-slate-800 block truncate">Microsoft Print to PDF</span>
            <span className="text-xs text-slate-400">Windows Spooler Linked</span>
          </div>
        </div>
      </div>

      {/* Queue Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                filter === 'all' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Jobs ({queue.length})
            </button>
            <button
              onClick={() => setFilter('queued')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                filter === 'queued' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Queued ({queuedCount})
            </button>
            <button
              onClick={() => setFilter('printing')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                filter === 'printing' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Printing ({printingCount})
            </button>
            <button
              onClick={() => setFilter('ready')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                filter === 'ready' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Ready for Pickup ({readyCount})
            </button>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <button
              onClick={fetchQueue}
              className="flex items-center space-x-1.5 text-slate-600 hover:text-brand-600 font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            <label className="flex items-center space-x-1 text-slate-500 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>Live Auto-sync</span>
            </label>
          </div>
        </div>

        {/* Live Queue Table */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading queue...</div>
        ) : filteredQueue.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">Print queue is all caught up!</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Any document uploaded and paid by a student will appear here immediately for printing.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredQueue.map((order) => {
              const item = order.items[0];
              const isQueued = order.status === 'queued';
              const isPrinting = order.status === 'printing';
              const isReady = order.status === 'ready_for_pickup';
              const viewUrl = item?.document_id ? `/api/v1/documents/${item.document_id}/view?token=${token}` : '#';

              return (
                <div key={order.id} className="p-5 hover:bg-slate-50/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Order Info & Student Details */}
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-shrink-0 font-bold text-xs">
                      #{order.order_number.split('-').pop()}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-slate-900 text-sm">{order.student_name}</h4>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs font-mono text-slate-500">{order.student_email}</span>
                        {order.student_phone && (
                          <>
                            <span className="text-xs text-slate-400">•</span>
                            <span className="text-xs text-slate-500">{order.student_phone}</span>
                          </>
                        )}
                      </div>

                      {/* File details & print settings badges */}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md flex items-center space-x-1">
                          <FileText className="w-3 h-3 text-brand-600" />
                          <span>{item?.original_name || 'Document'}</span>
                        </span>

                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {item?.copies || 1} Copies
                        </span>

                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {item?.selected_pages_count || 1} Pages
                        </span>

                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium capitalize">
                          {item?.color_mode || 'B&W'}
                        </span>

                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium capitalize">
                          {item?.duplex === 'duplex_long' ? 'Double-Sided' : 'Single-Sided'}
                        </span>

                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {item?.paper_size || 'A4'}
                        </span>

                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          ₹{order.total_amount.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions & Status */}
                  <div className="flex items-center space-x-3 self-end lg:self-center">
                    {/* View File Action Button */}
                    {item?.document_id && (
                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => setViewingDoc({ id: item.document_id, name: item.original_name || 'Document' })}
                          className="px-3 py-2 text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-xl transition flex items-center space-x-1.5 text-xs font-bold border border-brand-200 shadow-sm"
                          title="Preview Document Inside Dashboard"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View File</span>
                        </button>

                        <a
                          href={viewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 border border-slate-200 transition"
                          title="Open in Full New Tab"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}

                    {/* Status Advance Buttons */}
                    {isQueued && (
                      <button
                        onClick={() => updateStatus(order.id, 'printing')}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition shadow-sm flex items-center space-x-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Start Printing</span>
                      </button>
                    )}

                    {isPrinting && (
                      <button
                        onClick={() => updateStatus(order.id, 'ready_for_pickup')}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-sm flex items-center space-x-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Ready for Pickup</span>
                      </button>
                    )}

                    {isReady && (
                      <div className="flex items-center space-x-2">
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                          OTP: {order.pickup_otp || '----'}
                        </span>
                        <button
                          onClick={() => updateStatus(order.id, 'collected')}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition"
                        >
                          Handed Over
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Embedded Document Viewer Modal */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="relative bg-white rounded-3xl max-w-5xl w-full h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Top Bar */}
            <div className="p-4 sm:px-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm truncate max-w-md">{viewingDoc.name}</h3>
                  <span className="text-xs text-slate-500">Student Document Preview</span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <a
                  href={`/api/v1/documents/${viewingDoc.id}/view?token=${token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open in New Tab</span>
                </a>

                <button
                  onClick={() => setViewingDoc(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Iframe Content */}
            <div className="flex-1 bg-slate-100 w-full h-full relative">
              <iframe
                src={`/api/v1/documents/${viewingDoc.id}/view?token=${token}`}
                title={viewingDoc.name}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

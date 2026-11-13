import React, { useState, useEffect, useRef } from 'react';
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
  Download,
  Zap,
  Volume2,
  Bell,
  Shield,
  ArrowRight,
  CreditCard,
  CheckCheck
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
  const [filter, setFilter] = useState<'all' | 'queued' | 'printing' | 'ready' | 'pending_payment'>('all');
  
  // Document Viewer Modal State
  const [viewingDoc, setViewingDoc] = useState<{ id: string; name: string } | null>(null);

  // Autonomous Auto-Print State
  const [autoPrintEnabled, setAutoPrintEnabled] = useState<boolean>(() => {
    return localStorage.getItem('campus_auto_print') === 'true';
  });
  const [showPermissionModal, setShowPermissionModal] = useState<boolean>(false);
  const [detectedPrinter, setDetectedPrinter] = useState<string>('Microsoft Print to PDF');
  const [availablePrinters, setAvailablePrinters] = useState<string[]>(['Microsoft Print to PDF']);
  const [selectedPrinter, setSelectedPrinter] = useState<string>(() => {
    return localStorage.getItem('campus_selected_printer') || 'Microsoft Print to PDF';
  });
  const [lastAutoPrinted, setLastAutoPrinted] = useState<{ orderNumber: string; studentName: string; time: string } | null>(null);
  const [testingPrinter, setTestingPrinter] = useState<boolean>(false);
  
  // Set of order IDs already auto-dispatched to avoid duplicate spooling
  const processedOrderIds = useRef<Set<string>>(new Set<string>());

  // Web Audio Chime Player (Zero external assets required)
  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      // Tone 1: C5 (523.25 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime);
      gain1.gain.setValueAtTime(0.3, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.3);

      // Tone 2: G5 (783.99 Hz)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(783.99, ctx.currentTime + 0.15);
      gain2.gain.setValueAtTime(0.35, ctx.currentTime + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(ctx.currentTime + 0.15);
      osc2.stop(ctx.currentTime + 0.55);
    } catch (e) {
      console.log('Audio playback notice:', e);
    }
  };

  // Direct Browser Native Print Function
  const printDocumentInBrowser = (documentId: string) => {
    const printToken = token || localStorage.getItem('token');
    const printUrl = `/api/v1/documents/${documentId}/view?token=${printToken}`;
    
    let printFrame = document.getElementById('hidden-print-frame') as HTMLIFrameElement;
    if (!printFrame) {
      printFrame = document.createElement('iframe');
      printFrame.id = 'hidden-print-frame';
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      document.body.appendChild(printFrame);
    }
    
    printFrame.src = printUrl;
    printFrame.onload = () => {
      setTimeout(() => {
        try {
          printFrame.contentWindow?.focus();
          printFrame.contentWindow?.print();
        } catch (e) {
          console.debug('Browser iframe print notice:', e);
        }
      }, 400);
    };
  };

  // Fetch Printer Info and Proactively Check Permission
  useEffect(() => {
    api.get('/orders/system-printer-info')
      .then((res) => {
        if (res.data?.default_printer) {
          setDetectedPrinter(res.data.default_printer);
          if (!localStorage.getItem('campus_selected_printer')) {
            setSelectedPrinter(res.data.default_printer);
          }
        }
        if (res.data?.available_printers && res.data.available_printers.length > 0) {
          setAvailablePrinters(res.data.available_printers);
        }
      })
      .catch((err) => console.debug('Printer info fetch notice:', err));

    // Proactively show permission modal if not yet granted
    const hasGranted = localStorage.getItem('campus_print_permission_granted') === 'true';
    if (!hasGranted) {
      setShowPermissionModal(true);
    }
  }, []);

  const fetchQueue = async () => {
    try {
      const res = await api.get<Order[]>('/orders/queue?include_unpaid=true');
      const orders = res.data;
      setQueue(orders);

      // Autonomous Auto-Print Engine Check
      if (autoPrintEnabled) {
        const queuedOrders = orders.filter((o) => o.status === 'queued');
        for (const order of queuedOrders) {
          if (!processedOrderIds.current.has(order.id)) {
            processedOrderIds.current.add(order.id);
            playChime();

            // 1. Spool to physical/USB/Bluetooth printer via backend & MS Word
            api.post<Order>(`/orders/${order.id}/auto-print`, { printer_name: selectedPrinter })
              .then((printRes) => {
                setLastAutoPrinted({
                  orderNumber: order.order_number,
                  studentName: order.student_name || 'Student',
                  time: new Date().toLocaleTimeString(),
                });

                // 2. Also trigger direct browser print prompt
                const docId = order.items?.[0]?.document_id;
                if (docId) {
                  printDocumentInBrowser(docId);
                }

                if ('Notification' in window && Notification.permission === 'granted') {
                  new Notification(`🖨️ Auto-Printed Order #${order.order_number}`, {
                    body: `${order.student_name}'s document has been sent to ${selectedPrinter}. Ready for pickup!`,
                  });
                }

                // Immediately update local queue item to ready_for_pickup
                setQueue((prev) =>
                  prev.map((item) => (item.id === order.id ? printRes.data : item))
                );
              })
              .catch((err) => {
                console.error('Auto print failed for order:', order.id, err);
              });
          }
        }
      }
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
    }, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh, autoPrintEnabled, selectedPrinter]);

  const handleToggleAutoPrint = () => {
    const hasGranted = localStorage.getItem('campus_print_permission_granted') === 'true';
    if (!autoPrintEnabled && !hasGranted) {
      // First time activation: open permission dialog
      setShowPermissionModal(true);
    } else {
      const nextState = !autoPrintEnabled;
      setAutoPrintEnabled(nextState);
      localStorage.setItem('campus_auto_print', nextState ? 'true' : 'false');
      if (nextState) {
        playChime();
      }
    }
  };

  const handleGrantPermissionAndActivate = () => {
    if ('Notification' in window && Notification.permission !== 'granted') {
      Notification.requestPermission().catch(() => {});
    }
    playChime();
    localStorage.setItem('campus_print_permission_granted', 'true');
    localStorage.setItem('campus_auto_print', 'true');
    setAutoPrintEnabled(true);
    setShowPermissionModal(false);
  };

  const handleTestPrint = async () => {
    setTestingPrinter(true);
    try {
      playChime();
      const res = await api.post('/orders/test-print', { printer_name: selectedPrinter });
      alert(`✓ Print command sent to "${selectedPrinter}"!\nEngine: ${res.data.details?.engine || 'Hardware Spooler'}\nStatus: ${res.data.message}`);
    } catch (err: any) {
      alert(`Test print error: ${err.response?.data?.detail || err.message}`);
    } finally {
      setTestingPrinter(false);
    }
  };

  const handleCashPayAndPrint = async (orderId: string, docId?: string) => {
    try {
      playChime();
      const res = await api.post<Order>(`/orders/${orderId}/cash-pay-and-print`, { printer_name: selectedPrinter });
      if (docId) {
        printDocumentInBrowser(docId);
      }
      setLastAutoPrinted({
        orderNumber: res.data.order_number,
        studentName: res.data.student_name || 'Student',
        time: new Date().toLocaleTimeString(),
      });
      fetchQueue();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to process cash payment.');
    }
  };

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
    if (filter === 'pending_payment') return order.status === 'awaiting_payment';
    return true;
  });

  const queuedCount = queue.filter((o) => o.status === 'queued').length;
  const printingCount = queue.filter((o) => o.status === 'printing').length;
  const readyCount = queue.filter((o) => o.status === 'ready_for_pickup').length;
  const awaitingPaymentCount = queue.filter((o) => o.status === 'awaiting_payment').length;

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

      {/* Autonomous Auto-Print Command Bar */}
      <div className={`p-4 sm:p-5 rounded-3xl border transition-all duration-300 shadow-sm mb-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 ${
        autoPrintEnabled 
          ? 'bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-indigo-500/40 text-white shadow-indigo-900/10' 
          : 'bg-white border-slate-200 text-slate-800'
      }`}>
        <div className="flex items-center space-x-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold shadow-md transition ${
            autoPrintEnabled ? 'bg-emerald-500 text-white shadow-emerald-500/30 ring-4 ring-emerald-500/20' : 'bg-slate-100 text-slate-500'
          }`}>
            <Zap className={`w-6 h-6 ${autoPrintEnabled ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-extrabold text-base tracking-tight">
                {autoPrintEnabled ? 'Autonomous Zero-Touch Printing: ACTIVE' : 'Autonomous Auto-Print Mode'}
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                autoPrintEnabled 
                  ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40' 
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}>
                {autoPrintEnabled ? 'Zero Clicks Required' : 'Manual Mode'}
              </span>
            </div>
            <p className={`text-xs mt-1 ${autoPrintEnabled ? 'text-indigo-200/90' : 'text-slate-500'}`}>
              {autoPrintEnabled 
                ? `Directly connected to "${selectedPrinter}". Every student document received prints physically without dialog prompts.` 
                : 'Turn on once: all subsequent documents uploaded & paid will print automatically with zero operator clicks.'}
            </p>
          </div>
        </div>

        {/* Physical Printer Selector & Actions */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
          {/* Real USB / Bluetooth Printer Dropdown */}
          <div className="flex items-center space-x-2 bg-black/20 backdrop-blur-sm px-3 py-1.5 rounded-2xl border border-white/10">
            <Printer className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="text-[11px] font-bold text-slate-300 uppercase hidden sm:inline">Printer:</span>
            <select
              value={selectedPrinter}
              onChange={(e) => {
                setSelectedPrinter(e.target.value);
                localStorage.setItem('campus_selected_printer', e.target.value);
              }}
              className="bg-slate-800 text-white text-xs font-bold rounded-xl border border-slate-700 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer max-w-[200px] truncate"
            >
              {availablePrinters.map((p) => (
                <option key={p} value={p}>
                  {p} {p === detectedPrinter ? '★' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Test Real Printer Button */}
          <button
            type="button"
            onClick={handleTestPrint}
            disabled={testingPrinter}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition flex items-center space-x-1.5"
            title="Send test page through MS Word and hardware spooler"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>{testingPrinter ? 'Sending Test...' : 'Test Printer'}</span>
          </button>

          {lastAutoPrinted && autoPrintEnabled && (
            <div className="hidden xl:flex items-center space-x-1.5 text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Auto-printed #{lastAutoPrinted.orderNumber}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleAutoPrint}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-md flex items-center space-x-2 ${
              autoPrintEnabled
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-500/20'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{autoPrintEnabled ? 'Turn Off Auto-Print' : 'Enable Autonomous Auto-Print'}</span>
          </button>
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
            <span>Physical Printer</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              ACTIVE
            </span>
          </div>
          <div className="mt-1">
            <span className="text-sm font-bold text-slate-800 block truncate" title={selectedPrinter}>
              {selectedPrinter}
            </span>
            <span className="text-xs text-slate-400">USB / Bluetooth / Spooler</span>
          </div>
        </div>
      </div>

      {/* Queue Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                filter === 'all' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Jobs ({queue.length})
            </button>
            <button
              onClick={() => setFilter('queued')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                filter === 'queued' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Queued ({queuedCount})
            </button>
            <button
              onClick={() => setFilter('printing')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                filter === 'printing' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Printing ({printingCount})
            </button>
            <button
              onClick={() => setFilter('ready')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                filter === 'ready' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Ready for Pickup ({readyCount})
            </button>
            {awaitingPaymentCount > 0 && (
              <button
                onClick={() => setFilter('pending_payment')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                  filter === 'pending_payment' ? 'bg-amber-600 text-white' : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                }`}
              >
                Awaiting Mobile Payment ({awaitingPaymentCount})
              </button>
            )}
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
              const isAwaitingPayment = order.status === 'awaiting_payment';
              const isQueued = order.status === 'queued';
              const isPrinting = order.status === 'printing';
              const isReady = order.status === 'ready_for_pickup';
              const viewUrl = item?.document_id ? `/api/v1/documents/${item.document_id}/view?token=${token}` : '#';

              return (
                <div key={order.id} className="p-5 hover:bg-slate-50/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Order Info & Student Details */}
                  <div className="flex items-start space-x-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs ${
                      isAwaitingPayment ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-600'
                    }`}>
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

                      {/* Document Details & View File Action */}
                      <div className="flex items-center space-x-3 mt-2">
                        <span className="inline-flex items-center space-x-1.5 text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg font-medium">
                          <FileText className="w-3.5 h-3.5 text-slate-500" />
                          <span className="truncate max-w-xs">{item?.original_name || 'Document'}</span>
                        </span>

                        {/* View File Button */}
                        {item?.document_id && (
                          <div className="inline-flex items-center space-x-1">
                            <button
                              type="button"
                              onClick={() => setViewingDoc({ id: item.document_id, name: item.original_name || 'Document' })}
                              className="inline-flex items-center space-x-1 text-xs font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 border border-brand-200/80 px-2.5 py-1 rounded-lg transition shadow-sm"
                            >
                              <Eye className="w-3.5 h-3.5 text-brand-600" />
                              <span>View File</span>
                            </button>

                            <a
                              href={viewUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Open in new browser tab"
                              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Print Settings Pills */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-600">
                          {item?.copies} {item?.copies === 1 ? 'copy' : 'copies'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-600 uppercase">
                          {item?.color_mode}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-600 uppercase">
                          {item?.duplex}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-600">
                          {item?.paper_size}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          ({item?.selected_pages_count} pages • ₹{order.total_amount.toFixed(2)})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Status Pill & Action Buttons */}
                  <div className="flex items-center space-x-4">
                    {/* Status Pill */}
                    <div>
                      <span
                        className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          isAwaitingPayment
                            ? 'bg-amber-100 text-amber-800'
                            : isQueued
                            ? 'bg-blue-100 text-blue-800'
                            : isPrinting
                            ? 'bg-indigo-100 text-indigo-800 animate-pulse'
                            : isReady
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <span>{order.status.replace(/_/g, ' ')}</span>
                      </span>

                      {/* Show Pickup OTP if ready for pickup */}
                      {isReady && order.pickup_otp && (
                        <div className="text-[11px] text-slate-500 mt-1 font-mono text-right">
                          OTP: <span className="font-bold text-emerald-600 text-xs">{order.pickup_otp}</span>
                        </div>
                      )}
                    </div>

                    {/* Operator Workflow Action Buttons */}
                    <div className="flex items-center space-x-2">
                      {isAwaitingPayment && (
                        <button
                          type="button"
                          onClick={() => handleCashPayAndPrint(order.id, item?.document_id)}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-sm flex items-center space-x-1.5"
                          title="Student pays cash at shop counter"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Accept Cash & Print</span>
                        </button>
                      )}

                      {isQueued && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              playChime();
                              api.post(`/orders/${order.id}/auto-print`, { printer_name: selectedPrinter }).then(() => fetchQueue());
                              if (item?.document_id) printDocumentInBrowser(item.document_id);
                            }}
                            className="px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition shadow-sm flex items-center space-x-1.5"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print Now</span>
                          </button>
                        </>
                      )}

                      {isPrinting && (
                        <button
                          onClick={() => updateStatus(order.id, 'ready_for_pickup')}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-sm flex items-center space-x-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Ready for Pickup</span>
                        </button>
                      )}

                      {isReady && (
                        <div className="px-3 py-1.5 bg-slate-100 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Awaiting Student</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Autonomous Auto-Print Setup & Permission Modal */}
      {showPermissionModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4 shadow-sm">
              <Zap className="w-6 h-6 text-brand-600" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Printer Connection & Auto-Print Setup
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              Allow this workstation to link to your physical printer (USB / Bluetooth) and MS Word. Once permission is allowed, all incoming student print jobs will be printed automatically without prompt dialogs.
            </p>

            {/* Select Printer inside Modal */}
            <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Select Connected Physical Printer (USB / Bluetooth):
              </label>
              <select
                value={selectedPrinter}
                onChange={(e) => {
                  setSelectedPrinter(e.target.value);
                  localStorage.setItem('campus_selected_printer', e.target.value);
                }}
                className="w-full bg-white text-slate-900 text-xs font-bold rounded-xl border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {availablePrinters.map((p) => (
                  <option key={p} value={p}>
                    {p} {p === detectedPrinter ? '(Default)' : ''}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleTestPrint}
                disabled={testingPrinter}
                className="mt-3 text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{testingPrinter ? 'Sending Test...' : 'Click to send a test print page now'}</span>
              </button>
            </div>

            <div className="my-5 p-4 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl space-y-2.5 text-xs text-slate-700">
              <div className="flex items-center space-x-2 font-semibold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Zero manual clicks or confirmations after payment</span>
              </div>
              <div className="flex items-center space-x-2 font-semibold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Supports MS Word documents, PDFs, and photo grid sheets</span>
              </div>
              <div className="flex items-center space-x-2 font-semibold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Permanent permission stored — you will never be asked again</span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPermissionModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGrantPermissionAndActivate}
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs transition shadow-md shadow-brand-500/25 flex items-center space-x-1.5"
              >
                <span>Allow & Activate Auto-Printing →</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Document Preview Modal */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl max-w-5xl w-full h-[90vh] shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{viewingDoc.name}</h3>
                  <span className="text-[11px] text-slate-500">Student Document Preview</span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <a
                  href={`/api/v1/documents/${viewingDoc.id}/view?token=${token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-brand-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition flex items-center space-x-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewingDoc(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content - Embedded Preview */}
            <div className="flex-1 bg-slate-100 overflow-hidden relative">
              <iframe
                src={`/api/v1/documents/${viewingDoc.id}/view?token=${token}`}
                title={viewingDoc.name}
                className="w-full h-full border-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

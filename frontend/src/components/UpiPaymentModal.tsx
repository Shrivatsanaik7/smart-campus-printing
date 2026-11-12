import React, { useState } from 'react';
import {
  X,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Loader2,
  Smartphone,
  AlertCircle
} from 'lucide-react';
import api from '../api/client';
import { Order } from '../types';

interface UpiPaymentModalProps {
  order: Order | null;
  onClose: () => void;
  onPaymentSuccess: (paidOrder: Order) => void;
}

export const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({
  order,
  onClose,
  onPaymentSuccess,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  const upiId = 'campusprint@okaxis';
  const amount = order.total_amount.toFixed(2);
  const upiUri = `upi://pay?pa=${upiId}&pn=Smart%20Campus%20Print&am=${amount}&cu=INR&tn=${order.order_number}`;

  // QR Code URL via reliable public generator
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(upiUri)}`;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSimulatePayment = async () => {
    setIsProcessing(true);
    setError('');

    try {
      // Simulate real-time UPI transaction confirmation with gateway
      const res = await api.post<Order>(`/orders/${order.id}/pay`, {
        payment_method: 'upi_scanner',
        transaction_id: `DEMO_UPI_${Date.now()}`
      });

      onPaymentSuccess(res.data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Payment verification failed.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-3 shadow-sm">
            <QrCode className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">Scan UPI QR to Pay</h3>
          <p className="text-xs text-slate-500 mt-0.5">Order #{order.order_number}</p>
        </div>

        {/* Amount Badge */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center mb-6">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Payable Amount
          </span>
          <span className="text-3xl font-black text-slate-900 tracking-tight mt-0.5 block">
            ₹{amount}
          </span>
          <div className="flex items-center justify-center space-x-2 mt-2 text-xs text-slate-500">
            <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">{upiId}</span>
            <button
              onClick={handleCopyUpi}
              className="text-brand-600 hover:text-brand-700 font-semibold flex items-center space-x-0.5"
            >
              {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Working QR Code Scanner Graphic */}
        <div className="flex flex-col items-center justify-center p-4 bg-white border-2 border-brand-200 rounded-3xl shadow-inner mb-5 relative group">
          <div className="relative p-2 bg-white rounded-2xl shadow-sm border border-slate-100">
            <img
              src={qrCodeUrl}
              alt="UPI QR Code"
              className="w-48 h-48 rounded-xl object-contain"
            />
            {/* Live scanning animated laser line */}
            <div className="absolute inset-x-2 top-2 h-0.5 bg-gradient-to-r from-transparent via-brand-500 to-transparent animate-pulse shadow-sm"></div>
          </div>

          <div className="flex items-center space-x-2 mt-3 text-xs text-slate-500 font-medium">
            <Smartphone className="w-4 h-4 text-brand-600" />
            <span>Scan with GPay, PhonePe, Paytm, or BHIM</span>
          </div>
        </div>

        {/* Supervisor Demo Mode Info Note */}
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs mb-5 flex items-start space-x-2">
          <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Evaluation Demo Mode: </span>
            <span>You can scan this QR with your phone to see payment details, or click the button below to simulate immediate payment without deducting real money.</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Bottom Proceed Button */}
        <button
          onClick={handleSimulatePayment}
          disabled={isProcessing}
          className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-lg shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center space-x-2 text-sm"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying Payment with Gateway...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Simulate Payment & Send to Printer →</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

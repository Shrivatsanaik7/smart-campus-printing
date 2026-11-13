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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[#EAE4D9] animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-xl text-[#7D9185] hover:text-[#163326] hover:bg-[#FAF8F5] transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#E8EFEA] text-[#1B3B2B] flex items-center justify-center mx-auto mb-3 shadow-xs">
            <QrCode className="w-6 h-6" />
          </div>
          <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#163326] tracking-tight">Scan UPI QR to Pay</h3>
          <p className="text-xs text-[#52665B] mt-0.5">Order #{order.order_number}</p>
        </div>

        {/* Amount Badge */}
        <div className="bg-[#FAF8F5] border border-[#EAE4D9] rounded-2xl p-4 text-center mb-6">
          <span className="text-[11px] font-bold text-[#52665B] uppercase tracking-wider block">
            Payable Amount
          </span>
          <span className="text-3xl font-serif font-extrabold text-[#163326] tracking-tight mt-0.5 block">
            ₹{amount}
          </span>
          <div className="flex items-center justify-center space-x-2 mt-2 text-xs text-[#52665B]">
            <span className="font-mono bg-white px-2 py-0.5 rounded-lg border border-[#D5E3D8]">{upiId}</span>
            <button
              onClick={handleCopyUpi}
              className="text-[#1B3B2B] hover:text-[#142F22] font-bold flex items-center space-x-0.5"
            >
              {copiedUpi ? <Check className="w-3.5 h-3.5 text-[#386B4D]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Working QR Code Scanner Graphic */}
        <div className="flex flex-col items-center justify-center p-4 bg-white border-2 border-[#D5E3D8] rounded-3xl shadow-xs mb-5 relative group">
          <div className="relative p-2 bg-white rounded-2xl shadow-xs border border-[#EAE4D9]">
            <img
              src={qrCodeUrl}
              alt="UPI QR Code"
              className="w-48 h-48 rounded-xl object-contain"
            />
            {/* Live scanning animated laser line */}
            <div className="absolute inset-x-2 top-2 h-0.5 bg-gradient-to-r from-transparent via-[#386B4D] to-transparent animate-pulse shadow-sm"></div>
          </div>

          <div className="flex items-center space-x-2 mt-3 text-xs text-[#52665B] font-medium">
            <Smartphone className="w-4 h-4 text-[#386B4D]" />
            <span>Scan with GPay, PhonePe, Paytm, or BHIM</span>
          </div>
        </div>

        {/* Supervisor Demo Mode Info Note */}
        <div className="p-3 bg-[#FAF8F5] border border-[#EAE4D9] rounded-2xl text-[#163326] text-xs mb-5 flex items-start space-x-2">
          <ShieldCheck className="w-4 h-4 text-[#386B4D] flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Evaluation Demo Mode: </span>
            <span className="text-[#52665B]">You can scan this QR with your phone to see payment details, or click the button below to simulate immediate payment without deducting real money.</span>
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
          className="w-full py-3.5 rounded-xl bg-[#1B3B2B] hover:bg-[#142F22] text-white font-bold transition shadow-xs disabled:opacity-50 flex items-center justify-center space-x-2 text-sm"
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

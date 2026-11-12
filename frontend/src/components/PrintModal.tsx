import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Copy,
  Layers,
  Palette,
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  CreditCard
} from 'lucide-react';
import api from '../api/client';
import { DocumentItem, College, Shop, Order } from '../types';

interface PrintModalProps {
  document: DocumentItem | null;
  onClose: () => void;
  onProceedToPayment: (order: Order) => void;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  document: doc,
  onClose,
  onProceedToPayment,
}) => {
  const [colleges, setColleges] = useState<College[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>('');
  const [copies, setCopies] = useState<number>(1);
  const [pagesOption, setPagesOption] = useState<'all' | 'custom'>('all');
  const [customPages, setCustomPages] = useState<string>('');
  const [colorMode, setColorMode] = useState<'bw' | 'color' | 'auto_detect'>('auto_detect');
  const [duplex, setDuplex] = useState<'simplex' | 'duplex_long' | 'duplex_short'>('simplex');
  const [paperSize, setPaperSize] = useState<string>('A4');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchShops = async () => {
      try {
        const res = await api.get<College[]>('/colleges/');
        setColleges(res.data);
        if (res.data.length > 0 && res.data[0].shops && res.data[0].shops.length > 0) {
          setSelectedShopId(res.data[0].shops[0].id);
        }
      } catch (err) {
        console.error('Failed to load shops', err);
      }
    };
    fetchShops();
  }, []);

  if (!doc) return null;

  // Calculate live estimated price
  const totalDocPages = doc.total_pages || 1;
  const isDuplex = duplex !== 'simplex';
  const bwRate = isDuplex ? 1.5 : 2.0;
  const colorRate = isDuplex ? 8.0 : 10.0;

  let estimatedPrice = 0;
  if (colorMode === 'bw') {
    estimatedPrice = totalDocPages * bwRate * copies;
  } else if (colorMode === 'color') {
    estimatedPrice = totalDocPages * colorRate * copies;
  } else {
    const colorP = doc.color_pages_count || 0;
    const bwP = Math.max(0, totalDocPages - colorP);
    estimatedPrice = (bwP * bwRate + colorP * colorRate) * copies;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShopId) {
      setError('Please select a print shop.');
      return;
    }
    setError('');
    setIsSubmitting(true);

    try {
      // Create order with auto_pay=false (awaits UPI payment verification)
      const res = await api.post<Order>('/orders/create', {
        document_id: doc.id,
        shop_id: selectedShopId,
        copies,
        pages_to_print: pagesOption === 'all' ? 'all' : customPages || 'all',
        color_mode: colorMode,
        duplex,
        paper_size: paperSize,
        orientation: 'auto',
        notes: notes || undefined,
        auto_pay: false
      });

      onProceedToPayment(res.data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to place print order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shadow-sm">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">Configure & Print</h3>
            <p className="text-xs text-slate-500 font-medium truncate max-w-sm">{doc.original_name}</p>
          </div>
        </div>

        {/* Document Stats Pill */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mb-6 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-slate-400" />
            <span className="font-semibold text-slate-700">Analyzed Pages:</span>
            <span className="font-bold text-brand-600">{totalDocPages} total</span>
          </div>
          <div className="flex items-center space-x-2 text-slate-500">
            <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200">
              {doc.bw_pages_count || totalDocPages} B&W
            </span>
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold">
              {doc.color_pages_count || 0} Color
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Print Shop Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Campus Print Shop
            </label>
            <select
              value={selectedShopId}
              onChange={(e) => setSelectedShopId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none bg-white"
            >
              {colleges.flatMap((col) =>
                (col.shops || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.location})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Color Mode Options */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Color Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setColorMode('auto_detect')}
                className={`p-3 rounded-xl border text-left transition ${
                  colorMode === 'auto_detect'
                    ? 'border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                  <span className="text-xs font-bold">Auto-Detect</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">Pay B&W rate for text, color for photos</p>
              </button>

              <button
                type="button"
                onClick={() => setColorMode('bw')}
                className={`p-3 rounded-xl border text-left transition ${
                  colorMode === 'bw'
                    ? 'border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="text-xs font-bold">Black & White</div>
                <p className="text-[11px] text-slate-500 mt-0.5">₹2.00 / page</p>
              </button>

              <button
                type="button"
                onClick={() => setColorMode('color')}
                className={`p-3 rounded-xl border text-left transition ${
                  colorMode === 'color'
                    ? 'border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-indigo-700">Full Color</div>
                <p className="text-[11px] text-slate-500 mt-0.5">₹10.00 / page</p>
              </button>
            </div>
          </div>

          {/* Duplex (Sides) Options */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Print Sides (Duplex)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDuplex('simplex')}
                className={`p-3 rounded-xl border text-left transition ${
                  duplex === 'simplex'
                    ? 'border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="text-xs font-bold">Single-Sided (Simplex)</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Standard single page per sheet</p>
              </button>

              <button
                type="button"
                onClick={() => setDuplex('duplex_long')}
                className={`p-3 rounded-xl border text-left transition ${
                  duplex === 'duplex_long'
                    ? 'border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center space-x-1">
                  <span className="text-xs font-bold">Double-Sided</span>
                  <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                    -25% OFF
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">Flip on long edge (₹1.50/side)</p>
              </button>
            </div>
          </div>

          {/* Copies & Paper Size */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Number of Copies
              </label>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCopies((c) => Math.max(1, c - 1))}
                  className="px-4 py-2 bg-slate-50 text-slate-600 hover:bg-slate-100 font-bold transition"
                >
                  -
                </button>
                <span className="flex-1 text-center font-bold text-slate-800 text-sm">{copies}</span>
                <button
                  type="button"
                  onClick={() => setCopies((c) => c + 1)}
                  className="px-4 py-2 bg-slate-50 text-slate-600 hover:bg-slate-100 font-bold transition"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Paper Size
              </label>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none bg-white"
              >
                <option value="A4">A4 (Standard)</option>
                <option value="A3">A3 (Poster / Ledger)</option>
              </select>
            </div>
          </div>

          {/* Price Summary & Proceed to Payment Button */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 block">Total Amount</span>
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{estimatedPrice.toFixed(2)}
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 rounded-xl bg-brand-600 text-white font-bold hover:bg-brand-700 transition shadow-md shadow-brand-500/25 disabled:opacity-50 flex items-center space-x-2 text-sm"
            >
              {isSubmitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Proceed to UPI Payment →</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

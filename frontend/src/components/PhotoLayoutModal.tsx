import React, { useState } from 'react';
import {
  X,
  LayoutGrid,
  Sparkles,
  Scissors,
  Check,
  RotateCw,
  Copy,
  Layers,
  ArrowRight,
  Loader2,
  FileText,
  AlertCircle
} from 'lucide-react';
import api from '../api/client';
import { DocumentItem, Order } from '../types';

interface PhotoLayoutModalProps {
  availableDocs: DocumentItem[];
  isOpen: boolean;
  onClose: () => void;
  onLayoutCreated: (newDoc: DocumentItem) => void;
}

export const PhotoLayoutModal: React.FC<PhotoLayoutModalProps> = ({
  availableDocs,
  isOpen,
  onClose,
  onLayoutCreated,
}) => {
  // Filter only image documents (png, jpg, jpeg)
  const imageDocs = availableDocs.filter((d) =>
    ['image/png', 'image/jpeg', 'image/jpg'].includes(d.mime_type.toLowerCase()) ||
    d.original_name.toLowerCase().endsWith('.png') ||
    d.original_name.toLowerCase().endsWith('.jpg') ||
    d.original_name.toLowerCase().endsWith('.jpeg')
  );

  const [selectedDocIds, setSelectedDocIds] = useState<string[]>(() =>
    imageDocs.length > 0 ? [imageDocs[0].id] : []
  );
  const [layout, setLayout] = useState<string>('4');
  const [marginType, setMarginType] = useState<string>('compact');
  const [showCutLines, setShowCutLines] = useState<boolean>(true);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [repeatToFill, setRepeatToFill] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  if (!isOpen) return null;

  const layoutOptions = [
    { id: '1', name: '1 / Page', desc: 'Full A4', rows: 1, cols: 1 },
    { id: '2_v', name: '2 / Page', desc: 'Stacked (Top & Bottom)', rows: 2, cols: 1 },
    { id: '2_h', name: '2 / Page', desc: 'Side-by-Side', rows: 1, cols: 2 },
    { id: '4', name: '4 / Page', desc: '2x2 Quad Grid', rows: 2, cols: 2 },
    { id: '6', name: '6 / Page', desc: '3x2 Grid', rows: 3, cols: 2 },
    { id: '8', name: '8 / Page', desc: '4x2 Grid (Passport/ID)', rows: 4, cols: 2 },
    { id: '9', name: '9 / Page', desc: '3x3 Square Grid', rows: 3, cols: 3 },
    { id: '12', name: '12 / Page', desc: 'Passport Size (3x4)', rows: 4, cols: 3 },
    { id: '16', name: '16 / Page', desc: 'Stamp Size (4x4)', rows: 4, cols: 4 },
  ];

  const currentLayoutConfig = layoutOptions.find((l) => l.id === layout) || layoutOptions[3];
  const totalSlots = currentLayoutConfig.rows * currentLayoutConfig.cols;

  const toggleSelectDoc = (id: string) => {
    setSelectedDocIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // keep at least 1
        return prev.filter((d) => d !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleGenerate = async () => {
    if (selectedDocIds.length === 0) {
      setError('Please select at least one photo.');
      return;
    }
    setError('');
    setIsGenerating(true);

    try {
      const token = localStorage.getItem('token');
      const res = await api.post<DocumentItem>('/documents/create-photo-grid', {
        document_ids: selectedDocIds,
        layout,
        margin_type: marginType,
        show_cut_lines: showCutLines,
        orientation,
        repeat_to_fill: repeatToFill,
        output_title: `Photo_Sheet_${layout}up.pdf`
      });

      onLayoutCreated(res.data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate photo grid. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Preview photos array
  const previewDoc = imageDocs.find((d) => selectedDocIds.includes(d.id)) || imageDocs[0];
  const token = localStorage.getItem('token');
  const previewImgUrl = previewDoc
    ? `/api/v1/documents/${previewDoc.id}/view?token=${token}`
    : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="relative bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-[#EAE4D9] flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#EAE4D9]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E8EFEA] text-[#1B3B2B] flex items-center justify-center shadow-xs">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#163326] tracking-tight">Canva-Style Photo Grid Layout</h3>
              <p className="text-xs text-[#52665B]">Arrange multiple photos onto a single A4 printable page with scissors cut lines</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#7D9185] hover:text-[#163326] hover:bg-[#FAF8F5] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Modal Body: Left Controls & Right A4 Canvas Preview */}
        <div className="flex-1 overflow-y-auto py-6 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Controls Column (7 cols) */}
          <div className="md:col-span-7 space-y-6">
            {/* 1. Select Photos */}
            <div>
              <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-2">
                1. Select Photos to Include ({selectedDocIds.length} selected)
              </label>
              {imageDocs.length === 0 ? (
                <div className="p-4 bg-[#FAF8F5] border border-[#EAE4D9] rounded-2xl text-xs text-[#7D9185] text-center">
                  No image files uploaded yet. Upload JPG or PNG photos first to arrange them on an A4 sheet.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
                  {imageDocs.map((doc) => {
                    const isSelected = selectedDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => toggleSelectDoc(doc.id)}
                        className={`flex items-center space-x-2 p-2 rounded-xl border text-xs font-semibold transition ${
                          isSelected
                            ? 'border-[#1B3B2B] bg-[#E8EFEA] text-[#1B3B2B] ring-2 ring-[#1B3B2B]/20'
                            : 'border-[#D5E3D8] text-[#52665B] hover:border-[#1B3B2B]'
                        }`}
                      >
                        <div className="w-6 h-6 rounded-lg bg-[#FAF8F5] overflow-hidden flex items-center justify-center">
                          <img
                            src={`/api/v1/documents/${doc.id}/view?token=${token}`}
                            alt={doc.original_name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="truncate max-w-[120px]">{doc.original_name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#1B3B2B] ml-1" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Choose Grid Layout */}
            <div>
              <label className="block text-xs font-bold text-[#52665B] uppercase tracking-wider mb-2">
                2. Photos Per A4 Page Layout
              </label>
              <div className="grid grid-cols-3 gap-2">
                {layoutOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLayout(opt.id)}
                    className={`p-2.5 rounded-2xl border text-left transition ${
                      layout === opt.id
                        ? 'border-[#1B3B2B] bg-[#E8EFEA] text-[#1B3B2B] ring-2 ring-[#1B3B2B]/20'
                        : 'border-[#EAE4D9] text-[#52665B] hover:border-[#D5E3D8] bg-[#FAF8F5]'
                    }`}
                  >
                    <div className="font-bold text-xs">{opt.name}</div>
                    <div className="text-[10px] text-[#7D9185] truncate mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Smart Options */}
            <div className="space-y-3 pt-2 border-t border-[#EAE4D9]">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={repeatToFill}
                  onChange={(e) => setRepeatToFill(e.target.checked)}
                  className="rounded border-[#D5E3D8] text-[#1B3B2B] focus:ring-[#1B3B2B] w-4 h-4"
                />
                <div>
                  <span className="text-xs font-bold text-[#163326] block">
                    Duplicate single photo to fill all {totalSlots} slots
                  </span>
                  <span className="text-[11px] text-[#7D9185] block">
                    Perfect for passport size photos, stamps, or multiple copies of 1 photo
                  </span>
                </div>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCutLines}
                  onChange={(e) => setShowCutLines(e.target.checked)}
                  className="rounded border-[#D5E3D8] text-[#1B3B2B] focus:ring-[#1B3B2B] w-4 h-4"
                />
                <div>
                  <span className="text-xs font-bold text-[#163326] block">
                    Show scissor cutting guides (Dotted borders)
                  </span>
                  <span className="text-[11px] text-[#7D9185] block">
                    Draws faint gray outlines around each photo for easy scissor trimming
                  </span>
                </div>
              </label>
            </div>

            {/* 4. Margins & Orientation */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-[#52665B] uppercase mb-1">
                  Spacing Margins
                </label>
                <div className="flex border border-[#D5E3D8] rounded-xl overflow-hidden text-xs">
                  {['none', 'compact', 'normal'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMarginType(m)}
                      className={`flex-1 py-1.5 capitalize font-semibold transition ${
                        marginType === m ? 'bg-[#1B3B2B] text-white' : 'bg-[#FAF8F5] text-[#52665B] hover:bg-[#EAE4D9]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#52665B] uppercase mb-1">
                  Sheet Orientation
                </label>
                <div className="flex border border-[#D5E3D8] rounded-xl overflow-hidden text-xs">
                  {(['portrait', 'landscape'] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setOrientation(o)}
                      className={`flex-1 py-1.5 capitalize font-semibold transition ${
                        orientation === o ? 'bg-[#1B3B2B] text-white' : 'bg-[#FAF8F5] text-[#52665B] hover:bg-[#EAE4D9]'
                      }`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Visual A4 Canvas Sheet Preview (5 cols) */}
          <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#FAF8F5] rounded-3xl p-5 border border-[#EAE4D9]">
            <span className="text-xs font-bold text-[#52665B] uppercase tracking-wider mb-3 flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#386B4D]" />
              <span>Live A4 Printable Sheet Preview</span>
            </span>

            {/* A4 Sheet Container with exact A4 Ratio */}
            <div
              className={`bg-white shadow-xl rounded-lg border-2 border-[#D5E3D8] relative transition-all duration-300 overflow-hidden flex flex-col justify-between p-3.5 ${
                orientation === 'portrait' ? 'w-56 h-80' : 'w-80 h-56'
              }`}
            >
              {/* Grid of photo slots */}
              <div
                className="w-full h-full grid gap-1.5"
                style={{
                  gridTemplateRows: `repeat(${currentLayoutConfig.rows}, minmax(0, 1fr))`,
                  gridTemplateColumns: `repeat(${currentLayoutConfig.cols}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: totalSlots }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`relative rounded flex items-center justify-center overflow-hidden bg-[#FAF8F5] ${
                      showCutLines ? 'border border-dashed border-[#D5E3D8]' : 'border border-[#EAE4D9]'
                    }`}
                  >
                    {previewImgUrl ? (
                      <img
                        src={previewImgUrl}
                        alt="Slot preview"
                        className="w-full h-full object-contain p-0.5"
                      />
                    ) : (
                      <span className="text-[10px] text-[#7D9185] font-mono">#{idx + 1}</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Watermark badge */}
              <div className="text-[9px] text-center text-[#7D9185] font-mono pt-1">
                A4 ({currentLayoutConfig.name} • {orientation})
              </div>
            </div>

            <p className="text-[11px] text-[#7D9185] mt-4 text-center max-w-xs">
              Outputs a single, high-resolution printable PDF at standard A4 sizing ready for the printer.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="pt-4 border-t border-[#EAE4D9] flex items-center justify-between">
          <div className="text-xs text-[#52665B]">
            <span className="font-semibold text-[#163326]">{currentLayoutConfig.name}</span> on A4 Sheet
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#D5E3D8] text-[#52665B] font-semibold text-xs hover:bg-[#FAF8F5] transition"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || selectedDocIds.length === 0}
              className="px-6 py-2.5 rounded-xl bg-[#1B3B2B] hover:bg-[#142F22] text-white font-bold text-xs transition shadow-xs disabled:opacity-50 flex items-center space-x-1.5"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating A4 Layout...</span>
                </>
              ) : (
                <>
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Generate A4 Sheet & Print →</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

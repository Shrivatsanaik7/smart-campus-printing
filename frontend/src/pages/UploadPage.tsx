import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  CheckCircle2,
  Trash2,
  AlertCircle,
  File,
  ArrowRight,
  Loader2
} from 'lucide-react';
import api from '../api/client';
import { DocumentItem } from '../types';

export const UploadPage: React.FC = () => {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedDocs, setUploadedDocs] = useState<DocumentItem[]>([]);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.png', '.jpg', '.jpeg'];

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    setError('');
    const validFiles: File[] = [];
    const invalidNames: string[] = [];

    Array.from(files).forEach((file) => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (ALLOWED_EXTENSIONS.includes(ext)) {
        // Limit max 50MB
        if (file.size <= 50 * 1024 * 1024) {
          validFiles.push(file);
        } else {
          invalidNames.push(`${file.name} (exceeds 50MB)`);
        }
      } else {
        invalidNames.push(`${file.name} (unsupported format)`);
      }
    });

    if (invalidNames.length > 0) {
      setError(`Some files were rejected: ${invalidNames.join(', ')}`);
    }

    setSelectedFiles((prev) => [...prev, ...validFiles]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setIsUploading(true);
    setError('');
    setUploadProgress(20);

    const formData = new FormData();
    selectedFiles.forEach((file) => {
      formData.append('files', file);
    });

    try {
      setUploadProgress(60);
      const res = await api.post<{ message: string; documents: DocumentItem[] }>(
        '/documents/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percent = Math.round((progressEvent.loaded * 90) / progressEvent.total);
              setUploadProgress(percent);
            }
          },
        }
      );
      setUploadProgress(100);
      setUploadedDocs((prev) => [...res.data.documents, ...prev]);
      setSelectedFiles([]);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed. Please check network or file size.');
    } finally {
      setIsUploading(false);
    }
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Upload Documents</h1>
        <p className="mt-1 text-slate-500 text-sm">
          Supported file formats: <span className="font-semibold text-slate-700">PDF, DOC, DOCX, PPT, PPTX, PNG, JPG</span> (up to 50MB)
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer border-2 border-dashed rounded-3xl p-10 text-center transition ${
          dragOver
            ? 'border-brand-500 bg-brand-50/60 scale-[1.01]'
            : 'border-slate-300 bg-white hover:border-brand-400 hover:bg-slate-50/50'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          multiple
          accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files)}
        />
        <div className="mx-auto w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
          <UploadCloud className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-semibold text-slate-800">
          Drag and drop your files here, or <span className="text-brand-600 underline">browse</span>
        </h3>
        <p className="text-xs text-slate-400 mt-2">Single or batch upload multiple files simultaneously</p>
      </div>

      {/* Pending Upload Files Queue */}
      {selectedFiles.length > 0 && (
        <div className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-base">Files Ready to Upload ({selectedFiles.length})</h3>
            <button
              onClick={() => setSelectedFiles([])}
              className="text-xs text-rose-600 hover:underline font-medium"
            >
              Clear all
            </button>
          </div>

          <div className="space-y-3">
            {selectedFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <div className="flex items-center space-x-3 truncate">
                  {getFileIcon(file.name)}
                  <div className="truncate">
                    <p className="text-sm font-medium text-slate-800 truncate">{file.name}</p>
                    <p className="text-xs text-slate-400">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeSelectedFile(idx);
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {isUploading && (
            <div className="mt-4">
              <div className="flex justify-between text-xs font-semibold text-brand-700 mb-1">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-brand-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="px-6 py-2.5 rounded-xl bg-brand-600 text-white font-semibold hover:bg-brand-700 transition shadow-sm disabled:opacity-50 flex items-center space-x-2 text-sm"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Start Upload ({selectedFiles.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Successfully Uploaded Documents List */}
      {uploadedDocs.length > 0 && (
        <div className="mt-8 bg-white border border-emerald-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-2 mb-4 text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-base">Successfully Uploaded Documents ({uploadedDocs.length})</h3>
          </div>

          <div className="divide-y divide-slate-100">
            {uploadedDocs.map((doc) => (
              <div key={doc.id} className="py-3.5 flex items-center justify-between">
                <div className="flex items-center space-x-3 truncate">
                  {getFileIcon(doc.original_name)}
                  <div>
                    <span className="text-sm font-semibold text-slate-800">{doc.original_name}</span>
                    <div className="flex items-center space-x-2 text-xs text-slate-500 mt-0.5">
                      <span>{formatFileSize(doc.file_size)}</span>
                      <span>•</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                        Uploaded
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center space-x-1 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg transition"
                  >
                    <span>View in Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

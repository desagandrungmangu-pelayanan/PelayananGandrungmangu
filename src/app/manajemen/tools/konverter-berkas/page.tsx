'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Archive,
  Download,
  Trash2,
  Sparkles,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  RefreshCw,
  Layers,
  PenTool,
  Eye,
  ExternalLink,
  X,
} from 'lucide-react';
import { PdfEditorStudio } from '@/components/file-converter/PdfEditorStudio';
import {
  ConvertedOutput,
  detectFileCategory,
  formatBytes,
  getFileExtension,
  getTargetFormatsForFiles,
  runOfflineConversion,
} from '@/lib/filee-converter';

interface PreviewTarget {
  source: 'input' | 'output';
  name: string;
  ext: string;
  size: number;
  blob: Blob;
  url: string;
}

interface ParsedPreviewContent {
  kind: 'image' | 'pdf' | 'table' | 'html' | 'text' | 'zip' | 'unsupported';
  text?: string;
  html?: string;
  sheets?: Array<{ name: string; rows: string[][] }>;
  zipEntries?: Array<{ name: string; size: number }>;
}

function UniversalPreviewPanel({
  target,
  onClose,
}: {
  target: PreviewTarget;
  onClose: () => void;
}) {
  const [content, setContent] = useState<ParsedPreviewContent | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setActiveSheetIdx(0);

    const load = async () => {
      try {
        const ext = target.ext.toLowerCase();
        if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg'].includes(ext)) {
          if (!cancelled) setContent({ kind: 'image' });
          return;
        }
        if (ext === 'pdf') {
          if (!cancelled) setContent({ kind: 'pdf' });
          return;
        }
        if (['xlsx', 'xls', 'csv'].includes(ext)) {
          const buf = await target.blob.arrayBuffer();
          const wb = XLSX.read(buf, { type: 'array' });
          const sheets = wb.SheetNames.map((name) => {
            const ws = wb.Sheets[name];
            const rawRows = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1 });
            const rows = rawRows.slice(0, 60).map((r) => r.map((c) => String(c ?? '')));
            return { name, rows };
          });
          if (!cancelled) setContent({ kind: 'table', sheets });
          return;
        }
        if (['html', 'htm', 'doc'].includes(ext)) {
          const html = await target.blob.text();
          if (!cancelled) setContent({ kind: 'html', html });
          return;
        }
        if (['txt', 'json', 'md', 'xml'].includes(ext)) {
          const text = await target.blob.text();
          if (!cancelled) setContent({ kind: 'text', text: text.slice(0, 20000) });
          return;
        }
        if (ext === 'zip') {
          const zip = await JSZip.loadAsync(await target.blob.arrayBuffer());
          const entries: Array<{ name: string; size: number }> = [];
          for (const [name, entry] of Object.entries(zip.files)) {
            if (entry.dir) continue;
            const u8 = await entry.async('uint8array');
            entries.push({ name, size: u8.byteLength });
          }
          if (!cancelled) setContent({ kind: 'zip', zipEntries: entries });
          return;
        }
        if (!cancelled) setContent({ kind: 'unsupported' });
      } catch {
        if (!cancelled) setContent({ kind: 'unsupported' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [target]);

  const activeSheet = content?.sheets?.[activeSheetIdx];

  return (
    <div className="rounded-[22px] bg-white dark:bg-[#161716] border border-[#B09582]/40 dark:border-cyan-400/30 p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-100 dark:border-white/10 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-[#EEF5F8] dark:bg-cyan-500/15 text-[#B09582] dark:text-[#B09582] flex items-center justify-center shrink-0">
            <Eye className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#111211] text-[#f4c430]">
                {target.source === 'output' ? 'Pratinjau Hasil' : 'Pratinjau Input'}
              </span>
              <span className="text-xs font-bold text-[#141514] dark:text-white truncate">{target.name}</span>
            </div>
            <p className="text-[11px] font-mono text-slate-500">
              Format: {target.ext.toUpperCase()} • Ukuran: {formatBytes(target.size)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={target.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#B09582]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Buka Tab Baru
          </a>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
            title="Tutup Pratinjau"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-xs text-slate-500 gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#B09582]" />
          <span>Memuat pratinjau berkas...</span>
        </div>
      ) : content?.kind === 'image' ? (
        <div className="rounded-xl bg-[#F4F8FA] dark:bg-black/40 border border-slate-200/70 dark:border-white/10 p-3 flex items-center justify-center">
          <img src={target.url} alt={target.name} className="max-h-[460px] w-auto object-contain rounded-lg" />
        </div>
      ) : content?.kind === 'pdf' ? (
        <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-black/40">
          <iframe src={target.url} title={target.name} className="w-full h-[340px] sm:h-[500px] border-0" />
        </div>
      ) : content?.kind === 'table' && content.sheets && content.sheets.length > 0 ? (
        <div className="space-y-3">
          {content.sheets.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {content.sheets.map((sh, i) => (
                <button
                  key={sh.name}
                  type="button"
                  onClick={() => setActiveSheetIdx(i)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                    activeSheetIdx === i
                      ? 'bg-[#111211] text-white dark:bg-cyan-400 dark:text-[#141514]'
                      : 'bg-[#F4F8FA] dark:bg-white/[0.04] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sh.name}
                </button>
              ))}
            </div>
          )}
          <div className="overflow-auto max-h-[300px] sm:h-[420px] rounded-xl border border-slate-200/80 dark:border-white/10">
            <table className="w-full text-left text-xs border-collapse">
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                {(activeSheet?.rows || []).map((row, ri) => (
                  <tr
                    key={ri}
                    className={
                      ri === 0
                        ? 'bg-[#111211] text-white font-semibold'
                        : ri % 2 === 0
                        ? 'bg-white dark:bg-[#161716]'
                        : 'bg-[#F4F8FA] dark:bg-white/[0.03]'
                    }
                  >
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 border-r border-slate-200/40 dark:border-white/5 whitespace-nowrap">
                        {cell || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">Menampilkan hingga 60 baris pertama per sheet.</p>
        </div>
      ) : content?.kind === 'html' ? (
        <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-white/10 bg-white">
          <iframe srcDoc={content.html || ''} title={target.name} sandbox="" className="w-full h-[300px] sm:h-[420px] border-0" />
        </div>
      ) : content?.kind === 'text' ? (
        <pre className="p-4 rounded-xl bg-[#F4F8FA] dark:bg-black/40 border border-slate-200/70 dark:border-white/10 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-auto max-h-[300px] sm:h-[420px] whitespace-pre-wrap">
          {content.text || '(Berkas kosong)'}
        </pre>
      ) : content?.kind === 'zip' ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Isi Arsip ZIP ({content.zipEntries?.length || 0} berkas):
          </p>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/10 rounded-xl border border-slate-200/80 dark:border-white/10">
            {(content.zipEntries || []).map((e, idx) => (
              <div key={idx} className="flex items-center justify-between px-3.5 py-2 text-xs">
                <span className="font-mono text-[#141514] dark:text-slate-200 truncate">{e.name}</span>
                <span className="font-mono text-slate-500 shrink-0 ml-3">{formatBytes(e.size)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="h-36 flex items-center justify-center text-xs text-slate-500">
          Pratinjau langsung tidak tersedia untuk format ini. Silakan unduh berkas untuk membukanya.
        </div>
      )}
    </div>
  );
}

export default function KonverterBerkasPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [quality, setQuality] = useState(0.75);
  const [convertingFormat, setConvertingFormat] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<ConvertedOutput[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [editingPdfFile, setEditingPdfFile] = useState<File | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const inputUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const targetFormats = useMemo(() => getTargetFormatsForFiles(files), [files]);

  const openInputPreview = (file: File) => {
    const url = URL.createObjectURL(file);
    inputUrlsRef.current.push(url);
    setPreviewTarget({
      source: 'input',
      name: file.name,
      ext: getFileExtension(file.name) || 'file',
      size: file.size,
      blob: file,
      url,
    });
  };

  const openOutputPreview = (out: ConvertedOutput) => {
    setPreviewTarget({
      source: 'output',
      name: out.name,
      ext: out.ext,
      size: out.size,
      blob: out.blob,
      url: out.url,
    });
  };

  const handleAddFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;
    setErrorMsg('');
    setFiles((prev) => {
      const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const unique = arr.filter((f) => !existingKeys.has(`${f.name}-${f.size}`));
      const merged = [...prev, ...unique];
      if (prev.length === 0 && unique[0]) {
        openInputPreview(unique[0]);
      }
      return merged;
    });
  };

  const handleRemoveFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleClearAll = () => {
    outputs.forEach((o) => URL.revokeObjectURL(o.url));
    inputUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    inputUrlsRef.current = [];
    setFiles([]);
    setOutputs([]);
    setPreviewTarget(null);
    setErrorMsg('');
  };

  const handleConvert = async (targetFormatId: string) => {
    if (files.length === 0) {
      fileInputRef.current?.click();
      return;
    }

    if (targetFormatId === 'edit-pdf') {
      const pdfFile = files.find((f) => detectFileCategory(f) === 'pdf');
      if (pdfFile) {
        setEditingPdfFile(pdfFile);
      } else {
        setErrorMsg('Pilih file berformat PDF untuk membuka Editor PDF Studio.');
      }
      return;
    }

    setErrorMsg('');
    setConvertingFormat(targetFormatId);
    try {
      outputs.forEach((o) => URL.revokeObjectURL(o.url));
      const results = await runOfflineConversion(files, targetFormatId, quality);
      setOutputs(results);
      // Otomatis tampilkan pratinjau hasil pertama di setiap fungsi!
      if (results.length > 0) {
        openOutputPreview(results[0]);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengonversi berkas. Pastikan format file didukung.');
    } finally {
      setConvertingFormat(null);
    }
  };

  const triggerDownload = (out: ConvertedOutput) => {
    const a = document.createElement('a');
    a.href = out.url;
    a.download = out.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadAll = () => {
    outputs.forEach((o, i) => {
      setTimeout(() => triggerDownload(o), i * 180);
    });
  };

  const getCategoryIcon = (file: File) => {
    const cat = detectFileCategory(file);
    if (cat === 'image') return <ImageIcon className="h-4 w-4 text-[#B09582] dark:text-[#B09582]" />;
    if (cat === 'pdf') return <FileText className="h-4 w-4 text-rose-600 dark:text-rose-400" />;
    if (cat === 'spreadsheet') return <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    if (cat === 'archive') return <Archive className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    return <FileText className="h-4 w-4 text-slate-500" />;
  };

  return (
    <div className="space-y-4 sm:space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#111211] via-[#0A3A4A] to-[#111211] text-white p-6 sm:p-8 border border-cyan-400/15 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#B09582]">
              <RefreshCw className="h-3.5 w-3.5 text-[#f4c430]" />
              <span>Tools Manajemen Desa • 100% Offline &amp; Live Preview</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-white">
              Konverter, Kompresor &amp; PDF Studio Multifungsi
            </h1>
            <p className="text-xs sm:text-sm text-cyan-100/80 max-w-2xl">
              Konversi PDF ke JPG/PNG/Excel/Word/TXT, kompres PDF &amp; gambar, pisah/gabung/edit PDF, konversi Excel/CSV/JSON, ekstrak DOCX/PPTX &amp; ZIP — lengkap dengan <strong>pratinjau langsung</strong> di setiap fungsi.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-cyan-200 shrink-0 self-start">
            <ShieldCheck className="h-4 w-4 text-[#f4c430]" />
            <span>Privasi Aman • Lokal</span>
          </div>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files) handleAddFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`rounded-[22px] border-2 border-dashed p-7 sm:p-9 text-center cursor-pointer transition-all bg-white dark:bg-[#161716] ${
          isDragging
            ? 'border-[#B09582] bg-[#EEF5F8] dark:bg-cyan-500/10 scale-[1.005]'
            : 'border-slate-300 dark:border-white/15 hover:border-[#B09582]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleAddFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="mx-auto h-13 w-13 rounded-2xl bg-[#EEF5F8] dark:bg-cyan-500/15 text-[#B09582] dark:text-[#B09582] flex items-center justify-center mb-3 p-3 w-fit">
          <UploadCloud className="h-7 w-7" />
        </div>
        <h3 className="text-base sm:text-lg font-display font-semibold text-[#141514] dark:text-white">
          Tarik &amp; Lepas Berkas di Sini, atau Klik untuk Memilih
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          PDF, Gambar (PNG/JPG/WEBP), Excel (XLSX/CSV), Dokumen (DOCX/PPTX/TXT/HTML), dan Arsip ZIP.
        </p>
      </div>

      {/* File Queue */}
      {files.length > 0 && (
        <div className="rounded-[22px] bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#B09582] dark:text-[#B09582]" />
              <h3 className="text-sm font-bold text-[#141514] dark:text-white">
                Antrean Berkas ({files.length} file)
              </h3>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#F4F8FA] dark:bg-white/[0.04] p-0.5 border border-slate-200/80 dark:border-white/10">
                {[
                  { label: 'Kompres Max', q: 0.55 },
                  { label: 'Seimbang', q: 0.75 },
                  { label: 'Tinggi', q: 0.9 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setQuality(p.q)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      Math.abs(quality - p.q) < 0.05
                        ? 'bg-[#111211] text-white dark:bg-cyan-400 dark:text-[#141514]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#B09582]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span>Kualitas:</span>
                <input
                  type="range"
                  min={0.45}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-24 accent-[#0E7490]"
                />
                <span className="font-mono font-bold tabular-nums">{Math.round(quality * 100)}%</span>
              </label>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {files.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 flex items-center justify-center shrink-0">
                    {getCategoryIcon(f)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#141514] dark:text-white truncate">{f.name}</p>
                    <p className="text-[10px] font-mono text-slate-500">{formatBytes(f.size)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openInputPreview(f)}
                    title="Pratinjau Berkas"
                    className="p-1.5 rounded-lg text-[#B09582] hover:bg-[#EEF5F8] dark:hover:bg-cyan-500/15"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  {detectFileCategory(f) === 'pdf' && (
                    <button
                      type="button"
                      onClick={() => setEditingPdfFile(f)}
                      title="Edit PDF Studio"
                      className="p-1.5 rounded-lg text-[#B09582] hover:bg-[#EEF5F8] dark:hover:bg-cyan-500/15"
                    >
                      <PenTool className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Target Formats */}
      <div className="rounded-[22px] bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#B09582] dark:text-[#B09582]" />
          <h3 className="text-sm font-bold text-[#141514] dark:text-white">
            Pilih Aksi Konversi / Kompresi
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {targetFormats.map((fmt) => {
            const isBusy = convertingFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                disabled={convertingFormat !== null}
                onClick={() => handleConvert(fmt.id)}
                className="flex flex-col items-start gap-1 p-4 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 hover:border-[#B09582] hover:bg-[#EEF5F8] dark:hover:bg-cyan-500/10 transition-all text-left disabled:opacity-60 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-mono font-bold text-[#141514] dark:text-[#B09582]">
                    {fmt.label}
                  </span>
                  {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B09582]" />}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{fmt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error */}
      {errorMsg && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Outputs */}
      <AnimatePresence>
        {outputs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[22px] bg-white dark:bg-[#161716] border border-emerald-300/60 dark:border-emerald-500/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="text-sm font-bold">
                  Selesai ({outputs.length} berkas siap dipratinjau &amp; diunduh)
                </h3>
              </div>
              {outputs.length > 1 && (
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111211] hover:bg-[#B09582] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Semua
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {outputs.map((out, i) => {
                const isSelected = previewTarget?.source === 'output' && previewTarget.url === out.url;
                return (
                  <div
                    key={`${out.name}-${i}`}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-[#EEF5F8] dark:bg-cyan-500/15 border-[#B09582]'
                        : 'bg-[#F4F8FA] dark:bg-white/[0.04] border-slate-200/70 dark:border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#141514] dark:text-white truncate">{out.name}</p>
                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        <span className="text-[10px] font-mono text-slate-500">
                          {out.originalSize ? `${formatBytes(out.originalSize)} → ` : ''}
                          <strong className="text-[#141514] dark:text-[#B09582]">{formatBytes(out.size)}</strong>
                        </span>
                        {out.originalSize && out.size < out.originalSize && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-mono font-bold">
                            Hemat {Math.round(((out.originalSize - out.size) / out.originalSize) * 100)}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openOutputPreview(out)}
                        title="Pratinjau Hasil"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] text-[#B09582] dark:text-[#B09582] text-[11px] font-semibold cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerDownload(out)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#111211] hover:bg-[#B09582] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        Unduh
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* UNIVERSAL LIVE PREVIEW PANEL */}
      {previewTarget && (
        <UniversalPreviewPanel
          target={previewTarget}
          onClose={() => setPreviewTarget(null)}
        />
      )}

      {/* PDF Editor Studio Modal */}
      {editingPdfFile && (
        <PdfEditorStudio
          file={editingPdfFile}
          onClose={() => setEditingPdfFile(null)}
        />
      )}
    </div>
  );
}

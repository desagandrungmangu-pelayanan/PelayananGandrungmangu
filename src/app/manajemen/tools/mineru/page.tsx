'use client';

import React, { useState, useRef } from 'react';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  FileCode2,
  UploadCloud,
  Copy,
  Download,
  Loader2,
  Sparkles,
  Server,
  Globe,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type ParserEngine = 'browser' | 'mineru-local';

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

async function ensurePdfJsLoaded(): Promise<any> {
  if (typeof window !== 'undefined' && window.pdfjsLib) return window.pdfjsLib;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve();
      } else {
        reject(new Error('pdf.js gagal dimuat.'));
      }
    };
    script.onerror = () => reject(new Error('Gagal memuat pdf.js dari CDN.'));
    document.head.appendChild(script);
  });
  return window.pdfjsLib;
}

async function parsePdfToMarkdown(file: File): Promise<{ md: string; meta: Record<string, any> }> {
  const pdfjsLib = await ensurePdfJsLoaded();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const sections: string[] = [`# ${file.name.replace(/\.pdf$/i, '')}\n`];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentY: number | null = null;
    let currentLine: string[] = [];

    for (const item of content.items as any[]) {
      const str = String(item.str || '').trim();
      if (!str) continue;
      const y = Math.round(item.transform?.[5] || 0);
      if (currentY !== null && Math.abs(y - currentY) > 6) {
        if (currentLine.length > 0) lines.push(currentLine.join(' '));
        currentLine = [str];
      } else {
        currentLine.push(str);
      }
      currentY = y;
    }
    if (currentLine.length > 0) lines.push(currentLine.join(' '));

    sections.push(`## Halaman ${p}\n\n${lines.join('\n\n')}`);
  }

  return {
    md: sections.join('\n\n---\n\n'),
    meta: { fileName: file.name, format: 'PDF', totalPages: pdf.numPages },
  };
}

async function parseDocxToMarkdown(file: File): Promise<{ md: string; meta: Record<string, any> }> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xml = await zip.files['word/document.xml']?.async('text');
  if (!xml) throw new Error('File DOCX tidak memiliki word/document.xml yang valid.');

  const parser = new DOMParser();
  const docXml = parser.parseFromString(xml, 'application/xml');
  const paragraphs = Array.from(docXml.getElementsByTagName('w:p'));
  const mdLines: string[] = [`# ${file.name.replace(/\.docx$/i, '')}\n`];

  for (const p of paragraphs) {
    const texts = Array.from(p.getElementsByTagName('w:t'))
      .map((t) => t.textContent || '')
      .join('')
      .trim();
    if (!texts) continue;
    const pStyle = p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') || '';
    if (/Heading1/i.test(pStyle)) mdLines.push(`## ${texts}`);
    else if (/Heading2/i.test(pStyle)) mdLines.push(`### ${texts}`);
    else if (/Heading3/i.test(pStyle)) mdLines.push(`#### ${texts}`);
    else mdLines.push(texts);
  }

  return {
    md: mdLines.join('\n\n'),
    meta: { fileName: file.name, format: 'DOCX', paragraphs: mdLines.length - 1 },
  };
}

async function parseSpreadsheetToMarkdown(file: File): Promise<{ md: string; meta: Record<string, any> }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sections: string[] = [`# ${file.name.replace(/\.[^.]+$/, '')}\n`];

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });
    if (rows.length === 0) continue;

    const maxCols = Math.max(...rows.map((r) => r.length), 1);
    const header = Array.from({ length: maxCols }, (_, i) => String(rows[0]?.[i] ?? `Kolom ${i + 1}`).replace(/\|/g, '\\|'));
    const sep = header.map(() => '---');
    const body = rows.slice(1).map((r) =>
      Array.from({ length: maxCols }, (_, i) => String(r?.[i] ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' '))
    );

    const tableMd = [
      `## Sheet: ${sheetName}`,
      '',
      `| ${header.join(' | ')} |`,
      `| ${sep.join(' | ')} |`,
      ...body.map((r) => `| ${r.join(' | ')} |`),
    ].join('\n');
    sections.push(tableMd);
  }

  return {
    md: sections.join('\n\n'),
    meta: { fileName: file.name, format: 'Spreadsheet', sheets: wb.SheetNames.length },
  };
}

export default function MinerUToolPage() {
  const [engine, setEngine] = useState<ParserEngine>('browser');
  const [mineruUrl, setMineruUrl] = useState('http://127.0.0.1:8000/file_parse');
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [jsonOutput, setJsonOutput] = useState('');
  const [viewMode, setViewMode] = useState<'md' | 'json'>('md');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSelectFile = (file: File) => {
    setSourceFile(file);
    setMarkdown('');
    setJsonOutput('');
    setErrorMsg('');
  };

  const handleParse = async () => {
    if (!sourceFile) {
      fileRef.current?.click();
      return;
    }

    setIsProcessing(true);
    setErrorMsg('');

    try {
      if (engine === 'mineru-local') {
        const fd = new FormData();
        fd.append('files', sourceFile);
        fd.append('return_md', 'true');
        const res = await fetch(`/api/tools/local-proxy?target=${encodeURIComponent(mineruUrl)}`, {
          method: 'POST',
          body: fd,
        });
        const j = await res.json();
        if (!res.ok || j.error) {
          throw new Error(j.error || `Server MinerU mengembalikan status ${res.status}`);
        }
        const mdText =
          j.md_content ||
          j.markdown ||
          j.results?.[0]?.md_content ||
          JSON.stringify(j, null, 2);
        setMarkdown(mdText);
        setJsonOutput(JSON.stringify(j, null, 2));
      } else {
        const ext = sourceFile.name.toLowerCase().split('.').pop() || '';
        let parsed: { md: string; meta: Record<string, any> };

        if (ext === 'pdf') {
          parsed = await parsePdfToMarkdown(sourceFile);
        } else if (ext === 'docx') {
          parsed = await parseDocxToMarkdown(sourceFile);
        } else if (['xlsx', 'xls', 'csv'].includes(ext)) {
          parsed = await parseSpreadsheetToMarkdown(sourceFile);
        } else {
          const text = await sourceFile.text();
          parsed = {
            md: `# ${sourceFile.name}\n\n${text}`,
            meta: { fileName: sourceFile.name, format: ext.toUpperCase(), length: text.length },
          };
        }

        setMarkdown(parsed.md);
        setJsonOutput(JSON.stringify({ ...parsed.meta, markdown: parsed.md }, null, 2));
      }
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          'Gagal memproses dokumen. Jika memakai mode MinerU lokal, pastikan API server MinerU (port 8000) sedang berjalan.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const activeText = viewMode === 'md' ? markdown : jsonOutput;

  const handleDownload = (ext: 'md' | 'json') => {
    const content = ext === 'md' ? markdown : jsonOutput;
    if (!content) return;
    const base = (sourceFile?.name || 'dokumen').replace(/\.[^.]+$/, '');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${base}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4 sm:space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#111211] via-[#0A3A4A] to-[#111211] text-white p-6 sm:p-8 border border-cyan-400/15 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#B09582]">
              <FileCode2 className="h-3.5 w-3.5 text-[#f4c430]" />
              <span>Tools Manajemen Desa • Document-to-Markdown (Marker / MinerU)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-white">
              Marker / MinerU • Ekstraksi PDF, DOCX &amp; Excel ke Markdown/JSON
            </h1>
            <p className="text-xs sm:text-sm text-cyan-100/80 max-w-2xl">
              Ubah dokumen PDF laporan, peraturan desa (Perdes), DOCX, maupun tabel Excel menjadi Markdown (`.md`) &amp; JSON terstruktur siap olah AI langsung di browser atau melalui server lokal <code className="text-[#f4c430]">opendatalab/MinerU</code>.
            </p>
          </div>
          <a
            href="https://github.com/opendatalab/MinerU"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-cyan-200 hover:text-white underline self-start shrink-0"
          >
            github.com/opendatalab/MinerU
          </a>
        </div>
      </div>

      {/* Engine Selector */}
      <div className="rounded-[22px] bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setEngine('browser')}
            className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              engine === 'browser'
                ? 'bg-[#EEF5F8] dark:bg-cyan-500/15 border-[#B09582]'
                : 'bg-[#F4F8FA] dark:bg-white/[0.03] border-slate-200/70 dark:border-white/10'
            }`}
          >
            <Globe className="h-5 w-5 text-[#B09582] dark:text-[#B09582] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#141514] dark:text-white">Smart Browser Parser (Langsung Jalan)</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Ekstrak PDF, DOCX, XLSX/CSV, TXT/HTML ke Markdown &amp; JSON secara instan 100% di browser.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setEngine('mineru-local')}
            className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              engine === 'mineru-local'
                ? 'bg-[#EEF5F8] dark:bg-cyan-500/15 border-[#B09582]'
                : 'bg-[#F4F8FA] dark:bg-white/[0.03] border-slate-200/70 dark:border-white/10'
            }`}
          >
            <Server className="h-5 w-5 text-[#B09582] dark:text-[#B09582] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#141514] dark:text-white">Server Lokal MinerU / Marker API</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Hubungkan ke <code className="font-mono">mineru-api --port 8000</code> untuk analisis layout kompleks, tabel &amp; LaTeX.
              </p>
            </div>
          </button>
        </div>

        {engine === 'mineru-local' && (
          <div className="pt-2 border-t border-slate-100 dark:border-white/10 space-y-1">
            <Label className="text-xs font-semibold">Endpoint API MinerU / Marker</Label>
            <Input value={mineruUrl} onChange={(e) => setMineruUrl(e.target.value)} className="h-9 text-xs font-mono" />
          </div>
        )}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        <div className="lg:col-span-4 space-y-4 min-w-0">
          <div
            onClick={() => fileRef.current?.click()}
            className="rounded-[22px] border-2 border-dashed border-slate-300 dark:border-white/15 hover:border-[#B09582] bg-white dark:bg-[#161716] p-6 text-center cursor-pointer transition-all"
          >
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.html,.md"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleSelectFile(f);
              }}
            />
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#EEF5F8] dark:bg-cyan-500/15 text-[#B09582] dark:text-[#B09582] flex items-center justify-center mb-3">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-[#141514] dark:text-white">
              {sourceFile ? sourceFile.name : 'Pilih Dokumen Sumber'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">PDF, DOCX, XLSX, CSV, HTML, TXT</p>
          </div>

          {sourceFile && (
            <div className="rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 p-3.5 flex items-center gap-3">
              <FileText className="h-5 w-5 text-[#B09582] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#141514] dark:text-white truncate">{sourceFile.name}</p>
                <p className="text-[10px] font-mono text-slate-500">
                  {(sourceFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
          )}

          <Button
            type="button"
            onClick={handleParse}
            disabled={isProcessing || !sourceFile}
            className="w-full h-11 rounded-xl bg-[#111211] hover:bg-[#B09582] text-white font-semibold text-xs gap-2"
          >
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-[#f4c430]" />}
            <span>{isProcessing ? 'Mengekstrak Dokumen...' : 'Konversi ke Markdown & JSON'}</span>
          </Button>
        </div>

        {/* Output */}
        <div className="lg:col-span-8 min-w-0 rounded-[22px] bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              {markdown && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              <div className="inline-flex rounded-lg bg-[#F4F8FA] dark:bg-white/[0.04] p-0.5 border border-slate-200/80 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setViewMode('md')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    viewMode === 'md'
                      ? 'bg-[#111211] text-white dark:bg-cyan-400 dark:text-[#141514]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Markdown (.md)
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('json')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    viewMode === 'json'
                      ? 'bg-[#111211] text-white dark:bg-cyan-400 dark:text-[#141514]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  JSON (.json)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!activeText}
                onClick={() => {
                  navigator.clipboard.writeText(activeText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="h-8 text-xs gap-1"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Disalin!' : 'Salin'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!markdown}
                onClick={() => handleDownload('md')}
                className="h-8 text-xs gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                .MD
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!jsonOutput}
                onClick={() => handleDownload('json')}
                className="h-8 text-xs gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                .JSON
              </Button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <Textarea
            value={activeText}
            onChange={(e) => (viewMode === 'md' ? setMarkdown(e.target.value) : setJsonOutput(e.target.value))}
            rows={18}
            placeholder="Hasil ekstraksi Markdown / JSON terstruktur akan tampil di sini..."
            className="font-mono text-xs leading-relaxed rounded-xl bg-[#F4F8FA] dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10"
          />
        </div>
      </div>
    </div>
  );
}

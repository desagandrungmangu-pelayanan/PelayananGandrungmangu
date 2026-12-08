'use client';

import { jsPDF } from 'jspdf';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';

export type FileCategory = 'image' | 'pdf' | 'spreadsheet' | 'document' | 'archive' | 'other';

export interface TargetFormatOption {
  id: string;
  label: string;
  ext: string;
  desc: string;
  accent?: 'emerald' | 'gold' | 'dark';
}

export interface ConvertedOutput {
  name: string;
  blob: Blob;
  size: number;
  originalSize?: number;
  url: string;
  ext: string;
}

export function getFileExtension(name: string): string {
  const parts = name.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function getBaseName(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx > 0 ? name.slice(0, idx) : name;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function detectFileCategory(file: File): FileCategory {
  const ext = getFileExtension(file.name);
  const type = (file.type || '').toLowerCase();

  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'svg'].includes(ext)) {
    return 'image';
  }
  if (type === 'application/pdf' || ext === 'pdf') {
    return 'pdf';
  }
  if (['xlsx', 'xls', 'csv', 'ods'].includes(ext) || type.includes('spreadsheet') || type.includes('excel')) {
    return 'spreadsheet';
  }
  if (['docx', 'pptx', 'txt', 'md', 'json', 'html', 'htm', 'xml'].includes(ext) || type.startsWith('text/')) {
    return 'document';
  }
  if (ext === 'zip' || type.includes('zip')) {
    return 'archive';
  }
  return 'other';
}

export function getTargetFormatsForFiles(files: File[]): TargetFormatOption[] {
  if (files.length === 0) {
    return [
      { id: 'compress-pdf', label: 'KOMPRES PDF', ext: 'pdf', desc: 'Kecilkan Ukuran PDF', accent: 'gold' },
      { id: 'compress-image', label: 'KOMPRES GAMBAR', ext: 'jpg', desc: 'Kecilkan Ukuran Foto', accent: 'emerald' },
      { id: 'webp', label: 'WEBP', ext: 'webp', desc: 'Gambar Ringan', accent: 'emerald' },
      { id: 'png', label: 'PNG', ext: 'png', desc: 'Gambar Tajam', accent: 'emerald' },
      { id: 'jpg', label: 'JPG', ext: 'jpg', desc: 'Foto Standar', accent: 'gold' },
      { id: 'pdf', label: 'PDF', ext: 'pdf', desc: 'Dokumen PDF', accent: 'gold' },
      { id: 'edit-pdf', label: 'EDIT PDF', ext: 'pdf', desc: 'Teks, TTD & Stempel', accent: 'gold' },
      { id: 'compress-zip', label: 'KOMPRES ZIP MAX', ext: 'zip', desc: 'Kompresi Level 9', accent: 'dark' },
    ];
  }

  const categories = new Set(files.map(detectFileCategory));
  if (categories.size === 1) {
    const only = Array.from(categories)[0];
    if (only === 'image') {
      return [
        { id: 'compress-image', label: 'KOMPRES GAMBAR', ext: 'jpg', desc: 'Kecilkan Ukuran Foto', accent: 'gold' },
        { id: 'webp', label: 'WEBP', ext: 'webp', desc: 'Kompresi Web Modern', accent: 'emerald' },
        { id: 'jpg', label: 'JPG', ext: 'jpg', desc: 'Foto Universal', accent: 'gold' },
        { id: 'png', label: 'PNG', ext: 'png', desc: 'Lossless Transparan', accent: 'emerald' },
        { id: 'pdf', label: 'PDF', ext: 'pdf', desc: files.length > 1 ? 'Gabung ke 1 PDF' : 'Konversi ke PDF', accent: 'gold' },
        { id: 'compress-zip', label: 'KOMPRES ZIP MAX', ext: 'zip', desc: 'Arsip Kompresi Max', accent: 'dark' },
      ];
    }
    if (only === 'pdf') {
      const opts: TargetFormatOption[] = [
        { id: 'compress-pdf', label: 'KOMPRES PDF', ext: 'pdf', desc: 'Kecilkan Ukuran PDF (Hemat 50–85%)', accent: 'gold' },
        { id: 'edit-pdf', label: 'EDIT PDF', ext: 'pdf', desc: 'Teks, TTD, Stempel, Sensor', accent: 'gold' },
        { id: 'pdf-to-jpg', label: 'PDF → JPG', ext: 'jpg', desc: 'Ubah Tiap Halaman ke JPG', accent: 'emerald' },
        { id: 'pdf-to-png', label: 'PDF → PNG', ext: 'png', desc: 'Ubah Tiap Halaman ke PNG Tajam', accent: 'emerald' },
        { id: 'pdf-to-xlsx', label: 'PDF → EXCEL', ext: 'xlsx', desc: 'Ekstrak Tabel & Teks ke XLSX', accent: 'emerald' },
        { id: 'pdf-to-doc', label: 'PDF → WORD', ext: 'doc', desc: 'Ekstrak Dokumen ke Word (.doc)', accent: 'gold' },
        { id: 'pdf-to-txt', label: 'PDF → TXT', ext: 'txt', desc: 'Ekstrak Teks Bersih Per Halaman', accent: 'dark' },
        { id: 'split-pdf', label: 'PISAH HALAMAN', ext: 'pdf', desc: 'Pecah Tiap Halaman Jadi PDF Terpisah', accent: 'gold' },
      ];
      if (files.length > 1) {
        opts.push({ id: 'merge-pdf', label: 'GABUNG PDF', ext: 'pdf', desc: `Satukan ${files.length} PDF`, accent: 'emerald' });
      }
      opts.push(
        { id: 'optimize-pdf', label: 'OPTIMASI PDF', ext: 'pdf', desc: 'Rapikan Struktur Tanpa Ubah Kualitas', accent: 'emerald' },
        { id: 'compress-zip', label: 'KOMPRES ZIP MAX', ext: 'zip', desc: 'Kemas & Kompres ZIP', accent: 'dark' }
      );
      return opts;
    }
    if (only === 'spreadsheet') {
      return [
        { id: 'compress-xlsx', label: 'KOMPRES EXCEL', ext: 'xlsx', desc: 'Kecilkan Ukuran XLSX', accent: 'gold' },
        { id: 'xlsx', label: 'XLSX', ext: 'xlsx', desc: 'Microsoft Excel', accent: 'emerald' },
        { id: 'csv', label: 'CSV', ext: 'csv', desc: 'Comma Separated', accent: 'gold' },
        { id: 'json', label: 'JSON', ext: 'json', desc: 'Data Terstruktur', accent: 'dark' },
        { id: 'html', label: 'HTML', ext: 'html', desc: 'Tabel Web', accent: 'emerald' },
        { id: 'pdf', label: 'PDF', ext: 'pdf', desc: 'Ringkasan PDF', accent: 'gold' },
        { id: 'compress-zip', label: 'KOMPRES ZIP MAX', ext: 'zip', desc: 'Arsip Kompresi Max', accent: 'dark' },
      ];
    }
    if (only === 'document') {
      return [
        { id: 'compress-zip', label: 'KOMPRES BERKAS (ZIP)', ext: 'zip', desc: 'Kompresi Level Maksimal', accent: 'gold' },
        { id: 'pdf', label: 'PDF', ext: 'pdf', desc: 'Dokumen PDF', accent: 'gold' },
        { id: 'txt', label: 'TXT', ext: 'txt', desc: 'Ekstrak Teks Bersih', accent: 'emerald' },
        { id: 'html', label: 'HTML', ext: 'html', desc: 'Halaman Web', accent: 'dark' },
        { id: 'json', label: 'JSON', ext: 'json', desc: 'Metadata & Teks', accent: 'emerald' },
      ];
    }
    if (only === 'archive') {
      return [
        { id: 'unzip', label: 'EKSTRAK ZIP', ext: 'files', desc: 'Bongkar Semua Isi', accent: 'gold' },
        { id: 'compress-zip', label: 'KOMPRES ULANG ZIP', ext: 'zip', desc: 'Kompresi Ulang Level 9', accent: 'emerald' },
      ];
    }
  }

  // Mixed files
  return [
    { id: 'compress-zip', label: 'KOMPRES ZIP MAX', ext: 'zip', desc: 'Gabung & Kompres Level 9', accent: 'gold' },
    { id: 'pdf', label: 'PDF', ext: 'pdf', desc: 'Konversi ke PDF', accent: 'emerald' },
  ];
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Gagal memuat gambar: ${file.name}`));
    };
    img.src = url;
  });
}

async function convertImageToFormat(file: File, target: 'png' | 'jpg' | 'webp', quality = 0.88): Promise<Blob> {
  const img = await loadImageElement(file);
  const w = img.naturalWidth || img.width || 1200;
  const h = img.naturalHeight || img.height || 800;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas browser tidak tersedia.');

  if (target === 'jpg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);

  const mime = target === 'png' ? 'image/png' : target === 'webp' ? 'image/webp' : 'image/jpeg';
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Gagal mengonversi ${file.name} ke ${target.toUpperCase()}`));
      },
      mime,
      target === 'png' ? undefined : quality
    );
  });
}

async function convertImagesToSinglePdf(files: File[], quality = 0.9): Promise<Blob> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  for (let i = 0; i < files.length; i++) {
    if (i > 0) doc.addPage();
    const img = await loadImageElement(files[i]);
    const w = img.naturalWidth || img.width || 1200;
    const h = img.naturalHeight || img.height || 800;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);

    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;
    const ratio = Math.min(maxW / w, maxH / h);
    const drawW = w * ratio;
    const drawH = h * ratio;
    const x = (pageWidth - drawW) / 2;
    const y = (pageHeight - drawH) / 2;
    doc.addImage(dataUrl, 'JPEG', x, y, drawW, drawH);
  }
  return doc.output('blob');
}

function extractXmlTags(xml: string, tagName: string): string[] {
  const out: string[] = [];
  const openPrefix = `<${tagName}`;
  const closeTag = `</${tagName}>`;
  let cursor = 0;
  while (cursor < xml.length) {
    const start = xml.indexOf(openPrefix, cursor);
    if (start === -1) break;
    const tagEnd = xml.indexOf('>', start);
    if (tagEnd === -1) break;
    const end = xml.indexOf(closeTag, tagEnd);
    if (end === -1) break;
    const raw = xml.slice(tagEnd + 1, end)
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .trim();
    if (raw) out.push(raw);
    cursor = end + closeTag.length;
  }
  return out;
}

async function extractTextFromDocument(file: File): Promise<string> {
  const ext = getFileExtension(file.name);
  if (ext === 'docx') {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const xml = await zip.files['word/document.xml']?.async('text');
    if (!xml) return '';
    return extractXmlTags(xml, 'w:t').join(' ');
  }
  if (ext === 'pptx') {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const slides = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => parseInt(a.match(/\d+/)?.[0] || '0', 10) - parseInt(b.match(/\d+/)?.[0] || '0', 10));
    const blocks: string[] = [];
    for (const s of slides) {
      const xml = await zip.files[s].async('text');
      const texts = extractXmlTags(xml, 'a:t');
      if (texts.length) blocks.push(`[Slide ${s.match(/\d+/)?.[0]}]\n${texts.join(' ')}`);
    }
    return blocks.join('\n\n');
  }
  return await file.text();
}

function renderTextToPdf(title: string, text: string): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 18;
  const maxW = doc.internal.pageSize.getWidth() - margin * 2;
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(title, margin, 20);
  doc.setLineWidth(0.2);
  doc.line(margin, 23, margin + maxW, 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  let y = 31;
  const paragraphs = (text || '(Kosong)').replace(/\r\n/g, '\n').split('\n');
  for (const para of paragraphs) {
    const lines: string[] = doc.splitTextToSize(para || ' ', maxW);
    for (const line of lines) {
      if (y > pageH - 18) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, margin, y);
      y += 5.2;
    }
  }
  return doc.output('blob');
}

async function ensurePdfJsLoaded(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).pdfjsLib) return (window as any).pdfjsLib;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      const lib = (window as any).pdfjsLib;
      if (lib) {
        lib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve();
      } else {
        reject(new Error('pdf.js gagal dimuat.'));
      }
    };
    script.onerror = () => reject(new Error('Gagal memuat pdf.js dari CDN.'));
    document.head.appendChild(script);
  });
  return (window as any).pdfjsLib;
}

async function compressPdfFile(file: File, quality = 0.72): Promise<Blob> {
  try {
    const pdfjsLib = await ensurePdfJsLoaded();
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    // Skala render proporsional dengan kualitas (0.5 -> 1.0x, 0.75 -> 1.25x, 0.95 -> 1.45x)
    const renderScale = Math.max(0.95, Math.min(1.5, 0.65 + quality * 0.85));
    const jpegQuality = Math.max(0.42, Math.min(0.88, quality * 0.9));

    let outDoc: jsPDF | null = null;
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const origViewport = page.getViewport({ scale: 1.0 });
      const viewport = page.getViewport({ scale: renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;

      const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
      const widthMm = (origViewport.width * 25.4) / 72;
      const heightMm = (origViewport.height * 25.4) / 72;
      const orientation = widthMm > heightMm ? 'landscape' : 'portrait';

      if (!outDoc) {
        outDoc = new jsPDF({ unit: 'mm', format: [widthMm, heightMm], orientation, compress: true });
      } else {
        outDoc.addPage([widthMm, heightMm], orientation);
      }
      outDoc.addImage(dataUrl, 'JPEG', 0, 0, widthMm, heightMm, undefined, 'FAST');
    }

    if (outDoc) {
      const compressedBlob = outDoc.output('blob');
      // Jika hasil raster lebih besar dari asli (misal PDF teks murni yang sudah sangat kecil), fallback ke pdf-lib object stream
      if (compressedBlob.size < file.size) {
        return compressedBlob;
      }
    }
  } catch {
    // Fallback ke pdf-lib jika pdf.js tidak tersedia
  }

  const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const bytes = await src.save({ useObjectStreams: true });
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

async function compressImageFile(file: File, quality = 0.72): Promise<Blob> {
  const img = await loadImageElement(file);
  const origW = img.naturalWidth || img.width || 1200;
  const origH = img.naturalHeight || img.height || 800;
  // Batasi dimensi maksimum sesuai level kompresi agar ukuran berkas turun signifikan
  const maxDim = quality <= 0.6 ? 1280 : quality <= 0.8 ? 1680 : 2048;
  const ratio = Math.min(1, maxDim / Math.max(origW, origH));
  const w = Math.round(origW * ratio);
  const h = Math.round(origH * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas browser tidak tersedia.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(`Gagal mengompres ${file.name}`))),
      'image/jpeg',
      Math.max(0.4, Math.min(0.92, quality))
    );
  });
}

export async function runOfflineConversion(
  files: File[],
  targetId: string,
  quality = 0.88
): Promise<ConvertedOutput[]> {
  if (files.length === 0) return [];
  const results: ConvertedOutput[] = [];
  const totalInputSize = files.reduce((acc, f) => acc + f.size, 0);

  const pushOutput = (name: string, blob: Blob, ext: string, originalSize?: number) => {
    results.push({
      name,
      blob,
      size: blob.size,
      originalSize,
      url: URL.createObjectURL(blob),
      ext,
    });
  };

  // 0A. Compress PDF
  if (targetId === 'compress-pdf') {
    for (const f of files) {
      const blob = await compressPdfFile(f, quality);
      pushOutput(`${getBaseName(f.name)}_kompres.pdf`, blob, 'pdf', f.size);
    }
    return results;
  }

  // 0B. Compress Image
  if (targetId === 'compress-image') {
    for (const f of files) {
      const blob = await compressImageFile(f, quality);
      pushOutput(`${getBaseName(f.name)}_kompres.jpg`, blob, 'jpg', f.size);
    }
    return results;
  }

  // 0C. Compress Excel (XLSX with DEFLATE compression)
  if (targetId === 'compress-xlsx') {
    for (const f of files) {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array', compression: true });
      pushOutput(
        `${getBaseName(f.name)}_kompres.xlsx`,
        new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        'xlsx',
        f.size
      );
    }
    return results;
  }

  // 1. Bundle / Max-Compress any files into ZIP (Level 9 DEFLATE)
  if (targetId === 'zip' || targetId === 'compress-zip') {
    const zip = new JSZip();
    for (const f of files) {
      zip.file(f.name, await f.arrayBuffer());
    }
    const blob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 },
    });
    const outName =
      files.length === 1
        ? `${getBaseName(files[0].name)}_kompres.zip`
        : `arsip-kompres-${Date.now()}.zip`;
    pushOutput(outName, blob, 'zip', totalInputSize);
    return results;
  }

  // 2. Extract ZIP
  if (targetId === 'unzip') {
    for (const f of files) {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      for (const [entryName, entry] of Object.entries(zip.files)) {
        if (entry.dir) continue;
        const blob = await entry.async('blob');
        const cleanName = entryName.split('/').pop() || entryName;
        pushOutput(cleanName, blob, getFileExtension(cleanName) || 'file');
      }
    }
    return results;
  }

  // 3. Merge multiple PDFs
  if (targetId === 'merge-pdf') {
    const merged = await PDFDocument.create();
    for (const f of files) {
      const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
    }
    const bytes = await merged.save({ useObjectStreams: true });
    pushOutput(`gabungan-${files.length}-dokumen.pdf`, new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), 'pdf');
    return results;
  }

  // 4. Optimize PDF
  if (targetId === 'optimize-pdf') {
    for (const f of files) {
      const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      const bytes = await src.save({ useObjectStreams: true });
      pushOutput(`${getBaseName(f.name)}_optimized.pdf`, new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), 'pdf');
    }
    return results;
  }

async function convertPdfToImages(
  file: File,
  format: 'jpg' | 'png' | 'webp',
  quality = 0.9
): Promise<Array<{ name: string; blob: Blob; ext: string }>> {
  const pdfjsLib = await ensurePdfJsLoaded();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const base = getBaseName(file.name);
  const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
  const out: Array<{ name: string; blob: Blob; ext: string }> = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Gagal render halaman ${p} ke ${format.toUpperCase()}`))),
        mime,
        format === 'png' ? undefined : quality
      );
    });
    out.push({
      name: `${base}_hal_${String(p).padStart(2, '0')}.${format}`,
      blob,
      ext: format,
    });
  }
  return out;
}

async function extractPdfStructuredPages(file: File): Promise<Array<{ pageNum: number; rows: string[][] }>> {
  const pdfjsLib = await ensurePdfJsLoaded();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const pages: Array<{ pageNum: number; rows: string[][] }> = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = (content.items as any[])
      .map((it) => ({
        str: String(it.str || '').trim(),
        x: Math.round(it.transform?.[4] || 0),
        y: Math.round(it.transform?.[5] || 0),
      }))
      .filter((it) => it.str.length > 0);

    // Urutkan dari atas ke bawah (Y besar -> kecil), lalu kiri ke kanan (X kecil -> besar)
    items.sort((a, b) => (Math.abs(b.y - a.y) > 5 ? b.y - a.y : a.x - b.x));

    const rows: string[][] = [];
    let currentY: number | null = null;
    let currentRow: Array<{ str: string; x: number }> = [];

    const flushRow = () => {
      if (currentRow.length === 0) return;
      currentRow.sort((a, b) => a.x - b.x);
      // Pisahkan kolom jika jarak X antar potongan teks cukup lebar (> 22pt)
      const cols: string[] = [];
      let curCol = currentRow[0].str;
      let prevX = currentRow[0].x;
      for (let i = 1; i < currentRow.length; i++) {
        if (currentRow[i].x - prevX > 28) {
          cols.push(curCol.trim());
          curCol = currentRow[i].str;
        } else {
          curCol += ' ' + currentRow[i].str;
        }
        prevX = currentRow[i].x;
      }
      cols.push(curCol.trim());
      rows.push(cols);
    };

    for (const it of items) {
      if (currentY !== null && Math.abs(it.y - currentY) > 6) {
        flushRow();
        currentRow = [it];
      } else {
        currentRow.push(it);
      }
      currentY = it.y;
    }
    flushRow();
    pages.push({ pageNum: p, rows });
  }

  return pages;
}

  // 5. Split PDF into individual pages + optional ZIP archive
  if (targetId === 'split-pdf') {
    for (const f of files) {
      const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      const totalPages = src.getPageCount();
      if (totalPages === 0) throw new Error(`File PDF ${f.name} tidak memiliki halaman.`);

      const zip = new JSZip();
      const base = getBaseName(f.name);

      for (let i = 0; i < totalPages; i++) {
        const single = await PDFDocument.create();
        const [page] = await single.copyPages(src, [i]);
        single.addPage(page);
        const bytes = await single.save({ useObjectStreams: true });
        const u8 = new Uint8Array(bytes);
        const pageFileName = `${base}_hal_${String(i + 1).padStart(2, '0')}.pdf`;
        zip.file(pageFileName, u8);

        // Keluarkan tiap halaman langsung agar bisa langsung di-preview & diunduh satu per satu
        if (totalPages <= 25) {
          pushOutput(pageFileName, new Blob([u8], { type: 'application/pdf' }), 'pdf');
        }
      }

      if (totalPages > 1) {
        const zipBlob = await zip.generateAsync({
          type: 'blob',
          compression: 'DEFLATE',
          compressionOptions: { level: 9 },
        });
        pushOutput(`${base}_semua_${totalPages}_halaman.zip`, zipBlob, 'zip');
      }
    }
    return results;
  }

  // 5B. PDF -> JPG / PNG / WEBP
  if (targetId === 'pdf-to-jpg' || targetId === 'pdf-to-png' || targetId === 'pdf-to-webp') {
    const imgFmt = targetId === 'pdf-to-png' ? 'png' : targetId === 'pdf-to-webp' ? 'webp' : 'jpg';
    for (const f of files) {
      const rendered = await convertPdfToImages(f, imgFmt, quality);
      for (const item of rendered) {
        pushOutput(item.name, item.blob, item.ext);
      }
    }
    return results;
  }

  // 5C. PDF -> Excel (.xlsx)
  if (targetId === 'pdf-to-xlsx') {
    for (const f of files) {
      const pages = await extractPdfStructuredPages(f);
      const wb = XLSX.utils.book_new();
      for (const p of pages) {
        const sheetRows = p.rows.length > 0 ? p.rows : [['(Tidak ada teks terdeteksi — jika PDF hasil scan gambar, gunakan menu Umi-OCR)']];
        const ws = XLSX.utils.aoa_to_sheet(sheetRows);
        XLSX.utils.book_append_sheet(wb, ws, `Halaman_${p.pageNum}`);
      }
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array', compression: true });
      pushOutput(
        `${getBaseName(f.name)}.xlsx`,
        new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        'xlsx',
        f.size
      );
    }
    return results;
  }

  // 5D. PDF -> Word (.doc)
  if (targetId === 'pdf-to-doc') {
    for (const f of files) {
      const pages = await extractPdfStructuredPages(f);
      const base = getBaseName(f.name);
      const htmlBody = pages
        .map((p) => {
          const paras = p.rows
            .map((cols) =>
              cols.length > 1
                ? `<p>${cols.map((c) => c.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join(' &nbsp;|&nbsp; ')}</p>`
                : `<p>${(cols[0] || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`
            )
            .join('\n');
          return `<h3>Halaman ${p.pageNum}</h3>\n${paras}`;
        })
        .join('\n<hr/>\n');
      const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${base}</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5;">${htmlBody}</body></html>`;
      pushOutput(
        `${base}.doc`,
        new Blob(['\uFEFF' + wordHtml], { type: 'application/msword;charset=utf-8' }),
        'doc',
        f.size
      );
    }
    return results;
  }

  // 5E. PDF -> TXT
  if (targetId === 'pdf-to-txt') {
    for (const f of files) {
      const pages = await extractPdfStructuredPages(f);
      const txt = pages
        .map((p) => `=== Halaman ${p.pageNum} ===\n` + p.rows.map((r) => r.join('\t')).join('\n'))
        .join('\n\n');
      pushOutput(
        `${getBaseName(f.name)}.txt`,
        new Blob([txt], { type: 'text/plain;charset=utf-8' }),
        'txt',
        f.size
      );
    }
    return results;
  }

  // 6. Multiple Images -> Single PDF
  if (targetId === 'pdf' && files.every((f) => detectFileCategory(f) === 'image')) {
    const blob = await convertImagesToSinglePdf(files, quality);
    const outName = files.length === 1 ? `${getBaseName(files[0].name)}.pdf` : `dokumen-gambar-${files.length}-halaman.pdf`;
    pushOutput(outName, blob, 'pdf');
    return results;
  }

  // 7. Per-file conversions (Images, Spreadsheets, Documents)
  for (const f of files) {
    const cat = detectFileCategory(f);
    const base = getBaseName(f.name);

    if (cat === 'image' && (targetId === 'png' || targetId === 'jpg' || targetId === 'webp')) {
      const blob = await convertImageToFormat(f, targetId, quality);
      pushOutput(`${base}.${targetId}`, blob, targetId);
      continue;
    }

    if (cat === 'spreadsheet') {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];

      if (targetId === 'xlsx') {
        const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        pushOutput(`${base}.xlsx`, new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'xlsx');
      } else if (targetId === 'csv') {
        const csv = XLSX.utils.sheet_to_csv(firstSheet);
        pushOutput(`${base}.csv`, new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }), 'csv');
      } else if (targetId === 'json') {
        const json = XLSX.utils.sheet_to_json(firstSheet);
        pushOutput(`${base}.json`, new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' }), 'json');
      } else if (targetId === 'html') {
        const html = XLSX.utils.sheet_to_html(firstSheet);
        pushOutput(`${base}.html`, new Blob([html], { type: 'text/html;charset=utf-8;' }), 'html');
      } else if (targetId === 'pdf') {
        const csvText = XLSX.utils.sheet_to_csv(firstSheet);
        pushOutput(`${base}.pdf`, renderTextToPdf(f.name, csvText), 'pdf');
      }
      continue;
    }

    if (cat === 'document') {
      const text = await extractTextFromDocument(f);
      if (targetId === 'txt') {
        pushOutput(`${base}.txt`, new Blob([text], { type: 'text/plain;charset=utf-8;' }), 'txt');
      } else if (targetId === 'html') {
        const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${base}</title><style>body{font-family:system-ui,sans-serif;max-width:820px;margin:40px auto;padding:0 20px;line-height:1.65;color:#041E17;background:#FAF8F5;white-space:pre-wrap;}</style></head><body><h1>${base}</h1><p>${escaped}</p></body></html>`;
        pushOutput(`${base}.html`, new Blob([html], { type: 'text/html;charset=utf-8;' }), 'html');
      } else if (targetId === 'json') {
        const payload = { fileName: f.name, size: f.size, convertedAt: new Date().toISOString(), content: text };
        pushOutput(`${base}.json`, new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'json');
      } else if (targetId === 'pdf') {
        pushOutput(`${base}.pdf`, renderTextToPdf(base, text), 'pdf');
      }
      continue;
    }

    // Fallback: PDF for text-like unknown files
    if (targetId === 'pdf') {
      const text = await f.text();
      pushOutput(`${base}.pdf`, renderTextToPdf(base, text), 'pdf');
    }
  }

  return results;
}

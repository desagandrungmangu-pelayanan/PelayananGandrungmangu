'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useFirestore, invalidateCollectionCache } from '@/firebase';
import { doc, writeBatch, serverTimestamp, collection } from 'firebase/firestore';
import { OfficialCategory } from './official-form';

interface ImportOfficialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCategory?: OfficialCategory;
  onSuccess?: (importedCategory: OfficialCategory) => void;
}

interface ParsedOfficialRow {
  name: string;
  position: string;
  imageUrl?: string;
}

function normalizeHeader(val: any): string {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseOfficialsFromWorkbook(workbook: XLSX.WorkBook): ParsedOfficialRow[] {
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const worksheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1, defval: '' });

  const nameHeaderKeys = new Set([
    'nama',
    'namalengkap',
    'namapengurus',
    'namapejabat',
    'namakader',
    'namaperangkat',
    'name',
    'fullname',
  ]);
  const posHeaderKeys = new Set([
    'jabatan',
    'jabatanperan',
    'peran',
    'posisi',
    'position',
    'role',
    'tugas',
    'wilayah',
    'rtrw',
    'keterangan',
  ]);
  const photoHeaderKeys = new Set(['foto', 'imageurl', 'urlfoto', 'photo', 'gambar']);

  let headerRowIdx = -1;
  let nameCol = -1;
  let posCol = -1;
  let photoCol = -1;

  const scanLimit = Math.min(matrix.length, 15);
  for (let r = 0; r < scanLimit; r++) {
    const row = matrix[r];
    if (!Array.isArray(row)) continue;
    let foundName = -1;
    let foundPos = -1;
    let foundPhoto = -1;
    row.forEach((cell, cIdx) => {
      const norm = normalizeHeader(cell);
      if (!norm) return;
      if (foundName === -1 && (nameHeaderKeys.has(norm) || norm.includes('nama'))) {
        foundName = cIdx;
      } else if (foundPos === -1 && (posHeaderKeys.has(norm) || norm.includes('jabatan') || norm.includes('posisi'))) {
        foundPos = cIdx;
      } else if (foundPhoto === -1 && photoHeaderKeys.has(norm)) {
        foundPhoto = cIdx;
      }
    });
    if (foundName !== -1 && foundPos !== -1) {
      headerRowIdx = r;
      nameCol = foundName;
      posCol = foundPos;
      photoCol = foundPhoto;
      break;
    }
  }

  // Fallback jika header tidak standar: cek kolom pertama yang berisi teks (skip kolom No jika angka)
  if (headerRowIdx === -1 && matrix.length > 0) {
    const firstNonEmptyIdx = matrix.findIndex(
      (r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== '')
    );
    if (firstNonEmptyIdx !== -1) {
      const sampleRow = matrix[firstNonEmptyIdx];
      const looksLikeNo = /^(no|nomor|#)$/i.test(String(sampleRow[0] ?? '').trim());
      if (looksLikeNo && sampleRow.length >= 3) {
        headerRowIdx = firstNonEmptyIdx;
        nameCol = 1;
        posCol = 2;
      } else if (sampleRow.length >= 2) {
        headerRowIdx = firstNonEmptyIdx;
        nameCol = 0;
        posCol = 1;
      }
    }
  }

  if (headerRowIdx === -1 || nameCol === -1 || posCol === -1) return [];

  const parsed: ParsedOfficialRow[] = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (!Array.isArray(row)) continue;
    const rawName = String(row[nameCol] ?? '').trim();
    const rawPos = String(row[posCol] ?? '').trim();
    const rawPhoto = photoCol !== -1 ? String(row[photoCol] ?? '').trim() : '';

    if (!rawName || !rawPos) continue;
    // Skip baris header duplikat
    if (normalizeHeader(rawName) === 'nama' && normalizeHeader(rawPos) === 'jabatan') continue;

    parsed.push({
      name: rawName.toUpperCase(),
      position: rawPos,
      ...(rawPhoto ? { imageUrl: rawPhoto } : {}),
    });
  }

  return parsed;
}

export function ImportOfficialDialog({
  open,
  onOpenChange,
  defaultCategory = 'perangkat',
  onSuccess,
}: ImportOfficialDialogProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<ParsedOfficialRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [category, setCategory] = useState<OfficialCategory>(defaultCategory);
  const firestore = useFirestore();
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      setCategory(defaultCategory);
      setSelectedFile(null);
      setPreviewRows([]);
      setParseError(null);
    }
  }, [open, defaultCategory]);

  const categoryLabels: Record<OfficialCategory, string> = {
    perangkat: 'Perangkat Desa',
    bpd: 'BPD Desa',
    rtrw: 'RT / RW',
    linmas: 'Satuan Linmas (Satlinmas)',
    posyandu: 'Kader Posyandu',
  };

  const handleDownloadTemplate = () => {
    const sampleRows =
      category === 'rtrw'
        ? [
            { No: 1, Nama: 'SUDIRMAN', Jabatan: 'Ketua RW 01' },
            { No: 2, Nama: 'AGUS SANTOSO', Jabatan: 'Ketua RT 01 RW 01' },
          ]
        : category === 'bpd'
          ? [
              { No: 1, Nama: 'H. AHMAD FAUZI', Jabatan: 'Ketua BPD' },
              { No: 2, Nama: 'SITI AMINAH', Jabatan: 'Sekretaris BPD' },
            ]
          : category === 'linmas'
            ? [
                { No: 1, Nama: 'BAMBANG WIJAYA', Jabatan: 'Komandan Pleton (Danton)' },
                { No: 2, Nama: 'SLAMET RIYADI', Jabatan: 'Anggota Linmas' },
              ]
            : category === 'posyandu'
              ? [
                  { No: 1, Nama: 'SRIYATI', Jabatan: 'Ketua Kader Posyandu' },
                  { No: 2, Nama: 'WAGIYEM', Jabatan: 'Kader Posyandu' },
                ]
              : [
                  { No: 1, Nama: 'NURYANI', Jabatan: 'Kepala Desa' },
                  { No: 2, Nama: 'MOH. HARYADI, S.Si.', Jabatan: 'Sekretaris Desa' },
                ];

    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `Template_Impor_${category}_Desa_Gandrungmangu.xlsx`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setSelectedFile(file || null);
    setPreviewRows([]);
    setParseError(null);
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const rows = parseOfficialsFromWorkbook(workbook);
        if (rows.length === 0) {
          setParseError('Tidak ditemukan baris valid. Pastikan ada kolom "Nama" dan "Jabatan" yang terisi.');
        } else {
          setPreviewRows(rows);
        }
      } catch (err: any) {
        setParseError(err?.message || 'File Excel tidak dapat dibaca.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    if (!firestore || previewRows.length === 0) return;
    setIsProcessing(true);

    try {
      const CHUNK_SIZE = 400;
      for (let i = 0; i < previewRows.length; i += CHUNK_SIZE) {
        const chunk = previewRows.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(firestore);
        chunk.forEach((row) => {
          const newDocRef = doc(collection(firestore, 'officials'));
          batch.set(newDocRef, {
            name: row.name,
            position: row.position,
            ...(row.imageUrl ? { imageUrl: row.imageUrl } : {}),
            category,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }

      invalidateCollectionCache('officials');
      toast({
        title: 'Impor Berhasil',
        description: `${previewRows.length} data berhasil disimpan ke kategori ${categoryLabels[category]}.`,
      });
      onSuccess?.(category);
      onOpenChange(false);
    } catch (err: any) {
      toast({
        title: 'Gagal Impor',
        description: err?.message || 'Terjadi kesalahan saat menyimpan data ke database.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-md rounded-2xl sm:rounded-3xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold">Impor Data {categoryLabels[category]}</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Unggah file Excel (.xlsx / .xls / .csv) berisi kolom <strong>Nama</strong> dan <strong>Jabatan</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3 sm:py-4">
          <div className="space-y-1.5 sm:space-y-2">
            <Label className="text-xs sm:text-sm font-semibold">Kategori Tujuan</Label>
            <Select value={category} onValueChange={(v: any) => setCategory(v)}>
              <SelectTrigger className="h-10 sm:h-11 rounded-xl text-xs sm:text-sm">
                <SelectValue placeholder="Pilih Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="perangkat">Perangkat Desa</SelectItem>
                <SelectItem value="bpd">BPD Desa</SelectItem>
                <SelectItem value="rtrw">RT / RW</SelectItem>
                <SelectItem value="linmas">Satuan Linmas</SelectItem>
                <SelectItem value="posyandu">Kader Posyandu</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs sm:text-sm font-semibold">Pilih File Excel</Label>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                <Download className="h-3 w-3" />
                Unduh Template
              </button>
            </div>
            <Input
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              disabled={isProcessing}
              className="h-10 text-xs sm:text-sm rounded-xl"
            />
          </div>

          {parseError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {previewRows.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Siap impor {previewRows.length} data ke {categoryLabels[category]}</span>
              </div>
              <div className="max-h-32 overflow-y-auto rounded-lg bg-white border border-emerald-100 divide-y divide-slate-100 text-[11px]">
                {previewRows.slice(0, 5).map((r, i) => (
                  <div key={i} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 truncate">{r.name}</span>
                    <span className="text-slate-500 truncate max-w-[45%] text-right">{r.position}</span>
                  </div>
                ))}
                {previewRows.length > 5 && (
                  <div className="px-2.5 py-1 text-center text-[10px] text-slate-400 font-medium">
                    +{previewRows.length - 5} data lainnya...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-row gap-2">
          <Button
            variant="outline"
            className="flex-1 h-9 sm:h-10 text-xs sm:text-sm rounded-xl"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Batal
          </Button>
          <Button
            onClick={handleImport}
            disabled={!selectedFile || previewRows.length === 0 || isProcessing}
            className="flex-1 h-9 sm:h-10 text-xs sm:text-sm rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white"
          >
            {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Mulai Impor {previewRows.length > 0 ? `(${previewRows.length})` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

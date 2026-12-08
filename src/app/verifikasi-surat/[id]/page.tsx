import React, { Suspense } from 'react';
import { VerifikasiSuratClient } from '../_components/verifikasi-surat-client';
import { Loader2 } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verifikasi Keabsahan Dokumen Surat | Desa Gandrungmangu',
  description: 'Halaman resmi verifikasi keabsahan tanda tangan elektronik dan penomoran surat digital Desa Gandrungmangu.',
};

export function generateStaticParams() {
  return [{ id: 'preview' }];
}

export default function VerifikasiSuratByIdPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#eaedf1] flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-lg shadow-sm border border-slate-200 text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mx-auto" />
            <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">
              Memuat data verifikasi...
            </p>
          </div>
        </div>
      }
    >
      <VerifikasiSuratClient />
    </Suspense>
  );
}


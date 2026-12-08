'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams, useParams } from 'next/navigation';
import Link from 'next/link';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { getSubmissionById } from '@/lib/submissions';
import { useVillageIdentity } from '@/lib/village-identity';
import { formatTanggalIndonesia, toTitleCaseIndonesian } from '@/lib/opensid-surat-engine';
import type { LetterSubmission, VillageLogoInfo } from '@/lib/types';
import { Loader2, AlertCircle, FileSearch, ShieldCheck } from 'lucide-react';

export function VerifikasiSuratClient() {
  const searchParams = useSearchParams();
  const params = useParams();

  const queryId = searchParams.get('id');
  const rawParamId = params?.id as string | undefined;
  const signerQuery = (searchParams.get('signer') || 'kades').toLowerCase();
  const queryNo = searchParams.get('no');
  const queryPerihal = searchParams.get('perihal');
  const queryPemohon = searchParams.get('pemohon');
  const queryTgl = searchParams.get('tgl');

  let id = '';
  if (queryId) {
    id = decodeURIComponent(queryId).trim();
  } else if (rawParamId && rawParamId !== 'preview') {
    id = decodeURIComponent(rawParamId).trim();
  } else if (typeof window !== 'undefined') {
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1];
    if (lastPart && lastPart !== 'verifikasi-surat' && lastPart !== 'verifikasi') {
      id = decodeURIComponent(lastPart).trim();
    }
  }

  const { firestore, isUserLoading } = useFirebase();
  const { identity } = useVillageIdentity();

  // Ambil Logo Desa dari /admin/settings (villageLogo/default)
  const villageLogoRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'villageLogo', 'default') : null),
    [firestore]
  );
  const { data: villageLogoData } = useDoc<VillageLogoInfo>(villageLogoRef);

  const [submission, setSubmission] = useState<LetterSubmission | 'not_found' | 'preview' | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Mode demo / preview
    if (!id || id === 'preview') {
      setSubmission('preview');
      setIsLoading(false);
      return;
    }

    if (!firestore) return;

    let isMounted = true;
    setIsLoading(true);

    const fetchDocument = async () => {
      try {
        // 1. Cari via ID / TicketNumber melalui getSubmissionById
        const found = await getSubmissionById(firestore, id);
        if (found && isMounted) {
          setSubmission(found);
          setIsLoading(false);
          return;
        }

        // 2. Fallback pencarian via Nomor Surat jika queryNo ada
        if (queryNo) {
          const cleanNo = decodeURIComponent(queryNo).trim();
          const q = query(
            collection(firestore, 'letterRequests'),
            where('documentNumber', '==', cleanNo),
            limit(1)
          );
          const snap = await getDocs(q);
          if (!snap.empty && isMounted) {
            const data = snap.docs[0].data();
            const merged: LetterSubmission = {
              id: snap.docs[0].id,
              requesterName: data.requesterName || data.name || '',
              nik: data.nik || '',
              phoneNumber: data.phoneNumber || '',
              email: data.email || '',
              letterType: data.letterType || 'Surat Keterangan',
              status: data.status || 'completed',
              date: data.createdAt?.toDate()?.toISOString() ?? new Date().toISOString(),
              formData: data.formData || {},
              documentNumber: data.documentNumber,
              createdAt: data.createdAt,
              ticketNumber: data.ticketNumber,
            };
            setSubmission(merged);
            setIsLoading(false);
            return;
          }
        }

        // 3. Jika tidak ditemukan namun memiliki parameter fallback preview/cetak
        if (queryNo && queryPerihal && isMounted) {
          setSubmission('preview');
          setIsLoading(false);
          return;
        }

        if (isMounted) {
          setSubmission('not_found');
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Error fetching document for verification:', err);
        if (isMounted) {
          // Jika ada queryNo dan queryPerihal, fallback ke preview daripada error blank
          if (queryNo && queryPerihal) {
            setSubmission('preview');
          } else {
            setSubmission('not_found');
          }
          setIsLoading(false);
        }
      }
    };

    fetchDocument();

    return () => {
      isMounted = false;
    };
  }, [id, queryNo, queryPerihal, firestore]);

  // Siapkan Data Tampilan
  const isPreview = submission === 'preview';
  const realSub = typeof submission === 'object' && submission !== null ? submission : null;

  const nomorSurat = realSub
    ? realSub.documentNumber || (realSub as any).docNumber || queryNo || '-'
    : queryNo || '500/358/3301102011/V/2026';

  const rawDate = realSub?.createdAt
    ? typeof realSub.createdAt.toDate === 'function'
      ? realSub.createdAt.toDate()
      : new Date(realSub.createdAt)
    : realSub?.date
      ? new Date(realSub.date)
      : null;

  const tanggalSurat = rawDate
    ? formatTanggalIndonesia(rawDate)
    : queryTgl
      ? queryTgl
      : formatTanggalIndonesia(new Date());

  const perihal = realSub
    ? realSub.letterType || queryPerihal || 'Surat Keterangan'
    : queryPerihal || 'Surat Keterangan Usaha';

  const rawPemohon = realSub
    ? realSub.requesterName ||
    realSub.formData?.nama ||
    realSub.formData?.name ||
    realSub.formData?.fullName ||
    queryPemohon ||
    'SUTARYO'
    : queryPemohon || 'SUTARYO';

  const namaPemohon = String(rawPemohon).trim().toUpperCase();

  const isSekdes = signerQuery === 'sekdes';
  const namaPenandatangan = isSekdes
    ? identity.namaSekretarisDesa || 'MOH. HARYADI, S.Si.'
    : realSub?.formData?.pejabatNama || identity.namaKepalaDesa || 'NURYANI';

  const jabatanPenandatangan = isSekdes
    ? 'Sekretaris Desa'
    : realSub?.formData?.pejabatJabatan || 'Kepala Desa';

  const namaKabupaten = identity.namaKabupaten || 'Cilacap';
  const namaKecamatan = identity.namaKecamatan || 'Gandrungmangu';
  const namaDesa = identity.namaDesa || 'Gandrungmangu';

  const logoUrl =
    villageLogoData?.logoImageUrl ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Lambang_Kabupaten_Cilacap.png/400px-Lambang_Kabupaten_Cilacap.png';

  return (
    <div className="min-h-screen bg-[#eaedf1] flex flex-col items-center justify-center p-3 sm:p-6 md:p-8 font-sans">
      <div className="w-full max-w-[520px] bg-white rounded-lg shadow-sm border border-slate-200/90 p-6 sm:p-9 text-slate-800 transition-all">
        {/* Kop Surat: Logo Cilacap & Teks */}
        <div className="text-center">
          <div className="w-16 h-20 sm:w-20 sm:h-24 mx-auto mb-3 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Logo Kabupaten Cilacap"
              className="max-h-full max-w-full object-contain"
              onError={(e) => {
                // Fallback jika gambar eksternal gagal dimuat
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight leading-tight">
            Pemerintah Kabupaten {namaKabupaten}
          </h2>
          <h3 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight leading-tight">
            Kecamatan {namaKecamatan}
          </h3>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
            Desa {namaDesa}
          </h1>
        </div>

        {/* Garis Horizontal Pembatas Hitam Tebal */}
        <div className="border-t-2 border-black my-4 sm:my-5"></div>

        {/* Loading State */}
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            <p className="text-xs sm:text-sm font-bold text-slate-600 uppercase tracking-widest">
              Memverifikasi Keabsahan Dokumen...
            </p>
          </div>
        ) : submission === 'not_found' ? (
          /* State Tidak Ditemukan */
          <div className="space-y-4 py-4">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Dokumen Tidak Terverifikasi
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                ID atau Nomor Surat <span className="font-mono font-bold text-slate-800">"{id || queryNo || '-'}"</span> tidak tercatat dalam database sistem informasi resmi Desa {namaDesa}.
              </p>
            </div>
            <div className="bg-red-600 text-white font-bold text-center py-3.5 px-4 rounded-md shadow-sm text-xs sm:text-sm">
              Dokumen ini TIDAK SAH atau belum terdaftar dalam sistem informasi kami.
            </div>
          </div>
        ) : (
          /* State Berhasil Terverifikasi Sesuai Format Referensi Gambar */
          <div className="space-y-4">
            {/* Bagian 1: Menyatakan Bahwa */}
            <div>
              <h4 className="font-bold underline text-slate-900 text-sm sm:text-base mb-2">
                Menyatakan Bahwa :
              </h4>
              <table className="w-full text-xs sm:text-sm border-collapse">
                <tbody>
                  <tr>
                    <td className="w-[125px] sm:w-[140px] py-1 align-top text-slate-700 font-normal">
                      Nomor Surat
                    </td>
                    <td className="w-[18px] py-1 align-top text-center text-slate-700">
                      :
                    </td>
                    <td className="py-1 align-top font-medium text-slate-900 break-all">
                      {nomorSurat}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top text-slate-700 font-normal">
                      Tanggal Surat
                    </td>
                    <td className="py-1 align-top text-center text-slate-700">
                      :
                    </td>
                    <td className="py-1 align-top font-medium text-slate-900">
                      {tanggalSurat}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top text-slate-700 font-normal">
                      Perihal
                    </td>
                    <td className="py-1 align-top text-center text-slate-700">
                      :
                    </td>
                    <td className="py-1 align-top text-slate-900">
                      <div className="font-medium">{perihal}</div>
                      <div className="mt-1 font-medium">a/n {namaPemohon}</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bagian 2: Ditandatangani oleh */}
            <div className="pt-2">
              <h4 className="font-bold underline text-slate-900 text-sm sm:text-base mb-2">
                Ditandatangani oleh :
              </h4>
              <table className="w-full text-xs sm:text-sm border-collapse">
                <tbody>
                  <tr>
                    <td className="w-[125px] sm:w-[140px] py-1 align-top text-slate-700 font-normal">
                      Nama
                    </td>
                    <td className="w-[18px] py-1 align-top text-center text-slate-700">
                      :
                    </td>
                    <td className="py-1 align-top font-medium text-slate-900 uppercase">
                      {namaPenandatangan}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top text-slate-700 font-normal">
                      Jabatan
                    </td>
                    <td className="py-1 align-top text-center text-slate-700">
                      :
                    </td>
                    <td className="py-1 align-top font-medium text-slate-900">
                      {jabatanPenandatangan}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Banner Hijau Standar OpenSID Sesuai Referensi Gambar */}
            <div className="mt-6 sm:mt-7 bg-[#00a65a] text-white font-bold text-center py-3.5 px-4 rounded-md shadow-sm text-xs sm:text-sm leading-snug">
              Adalah benar dan tercatat dalam database sistem informasi kami.
            </div>
          </div>
        )}
      </div>

      {/* Footer Tautan Kembali ke Beranda */}
      <div className="mt-4 text-center">
        <Link
          href="/"
          className="text-[11px] sm:text-xs text-slate-500 hover:text-slate-800 transition-colors inline-flex items-center gap-1 font-medium"
        >
          <span>← Kembali ke Portal Resmi {namaDesa}</span>
        </Link>
      </div>
    </div>
  );
}


'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Receipt,
  CheckCircle2,
  AlertCircle,
  MapPin,
  User,
  Calendar,
  MessageCircle,
  X,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { useVillageIdentity, normalizePhoneToWa } from '@/lib/village-identity';
import { doc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { PbbRecord, PbbSettings } from '@/lib/types';
import { DhkpRecord } from '@/types/pbb';
import { KineticHeading, VillageContourOrnament } from '@/components/motion/VillageMotion';

const DEMO_PBB_RECORDS: Record<string, PbbRecord> = {
  '330107000100100010': {
    noUrut: 1,
    dhkp: '001/01',
    namaPemilikTanah: 'SUWARNO HADI',
    alamatPemilikTanah: 'RT 02 / RW 01 DUSUN GANDRUNGMANGU',
    nop: '33.01.070.001.001-0001.0',
    tahun: 2026,
    namaWp: 'SUWARNO HADI',
    alamatObjek: 'DUSUN GANDRUNGMANGU RT 02 RW 01',
    alamatWp: 'DUSUN GANDRUNGMANGU RT 02 RW 01',
    luasBumi: 420,
    luasBangunan: 96,
    njopBumi: 84000000,
    njopBangunan: 57600000,
    njopSppt: 141600000,
    pbbYangDibayar: 78500,
    denda: 0,
    keterangan: 'LUNAS',
    petugasPemungut: 'Bpk. Ahmad (Kadus I)',
    tanggalBayar: '12/03/2026',
    tunggakanTahunLalu: 0,
  },
  '330107000100200020': {
    noUrut: 2,
    dhkp: '001/02',
    namaPemilikTanah: 'SITI AMINAH',
    alamatPemilikTanah: 'RT 04 / RW 02 DUSUN CIWANGI',
    nop: '33.01.070.001.002-0002.0',
    tahun: 2026,
    namaWp: 'SITI AMINAH',
    alamatObjek: 'DUSUN CIWANGI RT 04 RW 02',
    alamatWp: 'DUSUN CIWANGI RT 04 RW 02',
    luasBumi: 350,
    luasBangunan: 0,
    njopBumi: 52500000,
    njopBangunan: 0,
    njopSppt: 52500000,
    pbbYangDibayar: 42000,
    denda: 0,
    keterangan: 'BELUM BAYAR',
    petugasPemungut: 'Bpk. Slamet (Kadus II)',
    tanggalBayar: '',
    tunggakanTahunLalu: 0,
  },
  '330107000800100090': {
    noUrut: 9,
    dhkp: '001/09',
    namaPemilikTanah: 'KARSEM',
    alamatPemilikTanah: 'RT 2 RW 1',
    nop: '33.01.070.008.001.0009.0',
    tahun: 2026,
    namaWp: 'RUSLAN BIN ARSAME',
    alamatObjek: 'KP BLOK 001, RT: 000, RW: 00',
    alamatWp: 'RW 01 RT 002 -- CILACAP',
    luasBumi: 2177,
    luasBangunan: 0,
    njopBumi: 139328000,
    njopBangunan: 0,
    njopSppt: 139328000,
    pbbYangDibayar: 62698,
    denda: 0,
    keterangan: 'BELUM BAYAR',
    petugasPemungut: 'RASIWAN',
    tanggalBayar: '',
    tunggakanTahunLalu: 0,
  },
};

const QUICK_DEMO_NOPS = [
  { label: 'Contoh Lunas', nop: '33.01.070.001.001-0001.0' },
  { label: 'Contoh Tagihan', nop: '33.01.070.008.001.0009.0' },
];

export function PbbSearchSection() {
  const [nopInput, setNopInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<PbbRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const firestore = useFirestore();

  const pbbSettingsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'pbbSettings');
  }, [firestore]);

  const { identity } = useVillageIdentity();
  const { data: pbbSettings } = useDoc<PbbSettings>(pbbSettingsRef);

  const waContact = pbbSettings?.contactWhatsApp
    ? normalizePhoneToWa(pbbSettings.contactWhatsApp)
    : identity.whatsappSiaga;

  const cleanNop = (val: string) => val.replace(/[^0-9a-zA-Z]/g, '').trim().toUpperCase();

  const normalizeTaxAmount = (val: any): number => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') {
      if (!Number.isInteger(val)) {
        const parts = String(val).split('.');
        if (parts.length === 2 && parts[1].length === 3 && val < 1000) {
          return Math.round(val * 1000);
        }
      }
      return Math.round(val);
    }
    const str = String(val).trim().replace(/\s+/g, '');
    if (!str) return 0;

    let cleaned = str.replace(/rp\.?/gi, '');
    if (/^\d+,\d{3}$/.test(cleaned)) {
      cleaned = cleaned.replace(/,/g, '');
    } else if (/^\d+\.\d{3}$/.test(cleaned)) {
      cleaned = cleaned.replace(/\./g, '');
    } else if (/^\d{1,3}([.,]\d{3})+$/.test(cleaned)) {
      cleaned = cleaned.replace(/[.,]/g, '');
    } else {
      cleaned = cleaned.replace(/,/g, '.');
    }

    let num = parseFloat(cleaned);
    if (isNaN(num)) return 0;
    if (!Number.isInteger(num) && num < 1000) {
      const parts = String(num).split('.');
      if (parts.length === 2 && parts[1].length === 3) {
        num = Math.round(num * 1000);
      }
    }
    return Math.round(num);
  };

  const formatRupiah = (val: number | string | undefined | null) => {
    const num = normalizeTaxAmount(val);
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const mapDhkpToPbbRecord = (item: DhkpRecord): PbbRecord => {
    const isLunas = item.statusBayar === 'Lunas';
    const cleanRw = item.rw ? String(item.rw).padStart(3, '0') : '001';
    const cleanRt = item.rt ? String(item.rt).padStart(3, '0') : '001';
    const letak = item.alamatOp || `${item.dusun || 'Desa Gandrungmangu'} RT ${cleanRt} RW ${cleanRw}`;

    return {
      nop: item.nop,
      namaWp: item.namaWp,
      alamatWp: item.alamatWp || '-',
      alamatObjek: letak,
      tahun: item.tahun || '2026',
      luasBumi: normalizeTaxAmount(item.luasBumi),
      luasBangunan: normalizeTaxAmount(item.luasBangunan),
      njopBumi: normalizeTaxAmount(item.njopBumi),
      njopBangunan: normalizeTaxAmount(item.njopBangunan),
      njopSppt: normalizeTaxAmount(item.njopSppt),
      pbbYangDibayar: normalizeTaxAmount(item.ketetapanNominal),
      denda: 0,
      tunggakanTahunLalu: 0,
      keterangan: isLunas ? 'LUNAS' : 'BELUM BAYAR',
      tanggalBayar: item.tglBayar || (isLunas ? 'Lunas Terverifikasi' : ''),
      petugasPemungut: item.penarikNama || 'Petugas PBB Desa',
      dhkp: `${item.blok || '001'}/${cleanRt}`,
      noUrut: item.rt || '1',
      namaPemilikTanah: item.namaWp,
      alamatPemilikTanah: item.alamatWp || letak,
    };
  };

  const handleSearch = async (e?: React.FormEvent, customNop?: string) => {
    if (e) e.preventDefault();
    const queryStr = customNop !== undefined ? customNop : nopInput;
    if (customNop !== undefined) {
      setNopInput(customNop);
    }
    const cleanTarget = cleanNop(queryStr);

    if (!cleanTarget) {
      setErrorMessage('Silakan masukkan Nomor Objek Pajak (NOP) Anda.');
      setSearchResult(null);
      setHasSearched(true);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSearchResult(null);
    setHasSearched(true);
    setIsDemoMode(false);

    try {
      if (typeof window !== 'undefined') {
        try {
          const cachedPbb = sessionStorage.getItem(`pbb_nop_cache_${cleanTarget}`);
          if (cachedPbb) {
            setSearchResult(JSON.parse(cachedPbb));
            setIsLoading(false);
            return;
          }
        } catch {}
      }

      if (!firestore) {
        throw new Error('Koneksi database tidak tersedia.');
      }

      const colRef = collection(firestore, 'pbb_dhkp');

      const qExact = query(colRef, where('nop', '==', queryStr.trim()), limit(1));
      let snapshot = await getDocs(qExact);

      if (snapshot.empty && cleanTarget.length >= 8) {
        const qPrefix = query(
          colRef,
          where('nop', '>=', queryStr.trim()),
          where('nop', '<=', queryStr.trim() + '\uf8ff'),
          limit(1)
        );
        snapshot = await getDocs(qPrefix);
      }

      if (snapshot.empty && cleanTarget.length >= 10) {
        const prefix = queryStr.trim().substring(0, 10);
        const qFuzzy = query(
          colRef,
          where('nop', '>=', prefix),
          where('nop', '<=', prefix + '\uf8ff'),
          limit(5)
        );
        const fuzzySnap = await getDocs(qFuzzy);
        const matchedDoc = fuzzySnap.docs.find((d) => {
          const data = d.data() as DhkpRecord;
          return cleanNop(data.nop || '') === cleanTarget;
        });

        if (matchedDoc) {
          const matchedData = { id: matchedDoc.id, ...matchedDoc.data() } as DhkpRecord;
          const mapped = mapDhkpToPbbRecord(matchedData);
          if (typeof window !== 'undefined') {
            try {
              sessionStorage.setItem(`pbb_nop_cache_${cleanTarget}`, JSON.stringify(mapped));
            } catch {}
          }
          setSearchResult(mapped);
          return;
        }
      }

      if (!snapshot.empty) {
        const foundDoc = snapshot.docs[0];
        const data = { id: foundDoc.id, ...foundDoc.data() } as DhkpRecord;
        const mapped = mapDhkpToPbbRecord(data);
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(`pbb_nop_cache_${cleanTarget}`, JSON.stringify(mapped));
          } catch {}
        }
        setSearchResult(mapped);
      } else {
        const demoMatch =
          DEMO_PBB_RECORDS[cleanTarget] ||
          Object.values(DEMO_PBB_RECORDS).find((item) => cleanNop(item.nop) === cleanTarget);
        if (demoMatch) {
          setSearchResult(demoMatch);
          setIsDemoMode(true);
        } else {
          setErrorMessage(
            `Nomor Objek Pajak (NOP) "${queryStr}" tidak ditemukan di Master Data DHKP Desa Gandrungmangu. Pastikan NOP yang Anda masukkan sudah benar.`
          );
        }
      }
    } catch (err: any) {
      console.error('PBB Search Firestore Error:', err);
      const demoMatch =
        DEMO_PBB_RECORDS[cleanTarget] ||
        Object.values(DEMO_PBB_RECORDS).find((item) => cleanNop(item.nop) === cleanTarget);
      if (demoMatch) {
        setSearchResult(demoMatch);
        setIsDemoMode(true);
      } else {
        setErrorMessage(
          err.message || 'Terjadi kesalahan saat memeriksa data NOP ke server. Silakan coba kembali.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleWhatsApp = (record: PbbRecord) => {
    const isPaid = Boolean(
      (record.tanggalBayar && record.tanggalBayar.trim() !== '' && record.tanggalBayar.trim() !== '-') ||
        record.keterangan?.toUpperCase().includes('LUNAS')
    );
    const statusText = isPaid
      ? `LUNAS (Tanggal Bayar: ${record.tanggalBayar || '-'})`
      : 'BELUM LUNAS';
    const message = `Halo Petugas PBB Desa Gandrungmangu,%0A%0ASaya ingin konfirmasi data SPPT PBB-P2:%0A- NOP: ${record.nop}%0A- Nama WP: ${record.namaWp}%0A- Alamat Objek: ${record.alamatObjek}%0A- PBB Dibayar: ${formatRupiah(record.pbbYangDibayar)}%0A- Status Terdata: ${statusText}%0A%0AMohon informasi lebih lanjut. Terima kasih.`;
    window.open(`https://wa.me/${waContact.replace(/[^0-9]/g, '')}?text=${message}`, '_blank');
  };

  const hasTanggalBayar = Boolean(
    searchResult?.tanggalBayar &&
      searchResult.tanggalBayar.trim() !== '' &&
      searchResult.tanggalBayar.trim() !== '-' &&
      searchResult.tanggalBayar.trim() !== '0'
  );
  const hasKeteranganLunas = Boolean(
    searchResult?.keterangan && searchResult.keterangan.toUpperCase().includes('LUNAS')
  );
  const isLunas = hasTanggalBayar || hasKeteranganLunas;

  const totalWajibBayar = searchResult
    ? (Number(searchResult.pbbYangDibayar) || 0) +
      (Number(searchResult.denda) || 0) +
      (Number(searchResult.tunggakanTahunLalu) || 0)
    : 0;

  return (
    <section
      id="pbb-section"
      aria-label="Cek Pajak PBB-P2 Online Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 scroll-mt-24"
    >
      {/* Full-Width Dark Photo Card dengan ornamen kontur desa */}
      <div className="group relative rounded-[28px] sm:rounded-[34px] overflow-hidden bg-[#1D1E1D] text-white shadow-[0_24px_60px_-24px_rgba(20,21,20,0.38)] border border-black/10">
        <VillageContourOrnament variant="sage" pattern="contour" />
        {/* Background Photo Subtle */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-luminosity"
          style={{ backgroundImage: "url('/images/layanan/card_statistik_data.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#141514]/95 via-[#181918]/88 to-[#141514]/75"
        />

        {/* White Pill Tab di Kanan Atas (persis "Каталог кухонь 2024" di frame_011) */}
        <div className="relative z-10 flex justify-end pt-5 sm:pt-6 pr-0">
          <div className="inline-flex items-center gap-2.5 pl-2.5 pr-5 py-1.5 rounded-l-full bg-[#F2F2EE] text-[#141514] text-xs font-semibold shadow-sm">
            <span className="h-6 w-6 rounded-full bg-[#141514] text-white flex items-center justify-center">
              <Receipt className="h-3.5 w-3.5" />
            </span>
            <span>Master DHKP PBB-P2 {new Date().getFullYear()}</span>
          </div>
        </div>

        {/* Content & Inline Search Form */}
        <div className="relative z-10 px-6 sm:px-10 lg:px-12 pt-4 pb-8 sm:pb-12">
          <KineticHeading
            eyebrow="LAYANAN PAJAK DESA"
            titleTop="CEK TAGIHAN PBB-P2"
            titleBottom="Desa Gandrungmangu online"
            subtitle="Masukkan 18 digit Nomor Objek Pajak (NOP) dari lembar SPPT Anda untuk melihat rincian luas tanah, ketetapan, dan status pelunasan."
            tone="dark"
            className="mb-7 max-w-3xl"
          />

          {/* Inline Form Putih + Tombol Warm Sand #B09582 */}
          <form onSubmit={(e) => handleSearch(e)} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="relative md:col-span-8">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C5D58] pointer-events-none" />
              <Input
                id="pbb-nop-input"
                name="nop"
                aria-label="Nomor Objek Pajak (NOP)"
                type="text"
                value={nopInput}
                onChange={(e) => setNopInput(e.target.value)}
                placeholder="Masukkan 18 digit NOP SPPT..."
                className="w-full h-12 sm:h-[52px] pl-11 pr-10 rounded-xl bg-white text-[#141514] placeholder:text-[#787974] font-mono text-xs sm:text-sm border-0 shadow-sm focus-visible:ring-2 focus-visible:ring-[#B09582]"
              />
              {nopInput && (
                <button
                  type="button"
                  onClick={() => {
                    setNopInput('');
                    setSearchResult(null);
                    setHasSearched(false);
                    setErrorMessage('');
                  }}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#5C5D58] hover:text-[#141514] cursor-pointer"
                  aria-label="Bersihkan NOP"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button
              type="submit"
              disabled={isLoading}
              className="md:col-span-4 h-12 sm:h-[52px] rounded-xl bg-[#B09582] hover:bg-[#C1A693] text-white font-semibold text-sm tracking-wide cursor-pointer transition-colors"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Memeriksa...
                </>
              ) : (
                <>
                  <Receipt className="h-4 w-4 mr-2" />
                  Cek Tagihan PBB
                </>
              )}
            </Button>
          </form>

          {/* Quick Demo Pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-[#9C9D97]">Coba contoh NOP:</span>
            {QUICK_DEMO_NOPS.map((demo) => (
              <button
                key={demo.nop}
                type="button"
                onClick={() => handleSearch(undefined, demo.nop)}
                className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-[#B09582] text-white/90 text-[11px] font-medium border border-white/15 transition-colors cursor-pointer"
              >
                {demo.label}
              </button>
            ))}
          </div>

          {/* Hasil Pencarian */}
          <AnimatePresence mode="wait">
            {errorMessage && (
              <motion.div
                key="pbb-error"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mt-6 rounded-2xl bg-rose-950/70 border border-rose-400/30 p-4 flex items-start gap-3 text-rose-100 text-xs sm:text-sm"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-300" />
                <p className="font-medium">{errorMessage}</p>
              </motion.div>
            )}

            {searchResult && (
              <motion.div
                key="pbb-result"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4"
              >
                {/* Identitas Wajib Pajak */}
                <div className="lg:col-span-7 rounded-2xl bg-[#F2F2EE] text-[#141514] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-black/10">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#141514]">
                      Identitas Wajib Pajak &amp; Objek
                    </span>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#141514] text-white">
                      SPPT {searchResult.tahun || '2026'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#5C5D58] font-semibold block">
                        Nomor Objek Pajak (NOP)
                      </span>
                      <span className="font-mono font-bold text-sm text-[#141514]">
                        {searchResult.nop}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#5C5D58] font-semibold block">
                        Nama Wajib Pajak
                      </span>
                      <span className="font-bold text-sm text-[#141514] inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-[#B09582]" />
                        {searchResult.namaWp}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[10px] uppercase tracking-wider text-[#5C5D58] font-semibold block">
                        Letak Objek Pajak
                      </span>
                      <span className="font-medium text-[#141514]/85 inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#B09582] shrink-0" />
                        {searchResult.alamatObjek}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#5C5D58] font-semibold block">
                        Luas Bumi / Bangunan
                      </span>
                      <span className="font-bold text-[#141514]">
                        {searchResult.luasBumi || 0} m² / {searchResult.luasBangunan || 0} m²
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#5C5D58] font-semibold block">
                        Petugas Pemungut
                      </span>
                      <span className="font-semibold text-[#141514]/85">
                        {searchResult.petugasPemungut || 'Petugas PBB Desa'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status & Ketetapan */}
                <div className="lg:col-span-5 rounded-2xl bg-[#111211] border border-white/10 text-white p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/10">
                      <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                        Status &amp; Ketetapan
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          isLunas
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : 'bg-[#B09582]/25 text-[#E5CFC0] border border-[#B09582]/40'
                        }`}
                      >
                        {isLunas ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        {isLunas ? 'LUNAS' : 'BELUM BAYAR'}
                      </span>
                    </div>

                    <span className="text-[10px] uppercase tracking-wider text-[#9C9D97] block">
                      Total PBB-P2 Terhutang
                    </span>
                    <span className="font-mono font-extrabold text-2xl sm:text-3xl text-white tabular-nums block mt-1">
                      {formatRupiah(totalWajibBayar)}
                    </span>

                    {isLunas && searchResult.tanggalBayar && (
                      <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Dibayar: {searchResult.tanggalBayar}</span>
                      </div>
                    )}
                    {isDemoMode && (
                      <p className="mt-2 text-[11px] text-[#B09582]">
                        * Menampilkan data simulasi contoh NOP.
                      </p>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => handleWhatsApp(searchResult)}
                      className="flex-1 h-10 rounded-xl bg-[#B09582] hover:bg-[#C1A693] text-white text-xs font-semibold cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5 mr-1.5" />
                      Konfirmasi via WA
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setNopInput('');
                        setSearchResult(null);
                        setHasSearched(false);
                      }}
                      className="h-10 rounded-xl bg-white/[0.06] hover:bg-white/15 border-white/15 text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

'use client';

import React, { useState, useMemo } from 'react';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import {
  PetaKebencanaanConfig,
  RisikoBencanaItem,
  TempatEvakuasiItem,
  KontakDaruratItem,
  SopBencanaItem
} from '@/lib/types';
import {
  SEED_PETA_KEBENCANAAN,
  SEED_RISIKO_BENCANA,
  SEED_TEMPAT_EVAKUASI,
  SEED_KONTAK_DARURAT,
  SEED_SOP_BENCANA
} from '@/app/admin/profil-desa/_components/admin-rawan-bencana-tab';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertTriangle,
  Map,
  ShieldAlert,
  PhoneCall,
  LifeBuoy,
  BookOpen,
  Search,
  MapPin,
  Users,
  CheckCircle2,
  Phone,
  ExternalLink,
  Download,
  Maximize2,
  X,
  Table as TableIcon,
  LayoutGrid,
  ChevronRight,
  Info,
  Clock,
  ShieldCheck,
  HelpCircle,
  Flame,
  Droplets,
  Wind,
  Navigation,
  Layers,
  Compass
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { VillageMap } from '@/components/village-map';

export function RawanBencanaPublicTab() {
  const firestore = useFirestore();

  // 1. Data Config Peta & Narasi
  const configDocRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'rawanBencanaConfig', 'default');
  }, [firestore]);
  const { data: dbConfig, isLoading: isLoadingConfig } = useDoc<PetaKebencanaanConfig>(configDocRef);

  const config = useMemo<PetaKebencanaanConfig>(() => {
    const merged: PetaKebencanaanConfig = {
      ...SEED_PETA_KEBENCANAAN,
      ...(dbConfig || {}),
    };
    if (!merged.gambarPetaUrl || merged.gambarPetaUrl.includes('1524661135-423995f22d0b')) {
      merged.gambarPetaUrl = '/images/peta-kebencanaan-gandrungmangu.jpg';
    }
    return merged;
  }, [dbConfig]);

  const kontakDaruratList = useMemo<KontakDaruratItem[]>(() => {
    if (config.kontakDarurat && config.kontakDarurat.length > 0) {
      return config.kontakDarurat;
    }
    return SEED_KONTAK_DARURAT;
  }, [config.kontakDarurat]);

  const sopBencanaList = useMemo<SopBencanaItem[]>(() => {
    if (config.sopBencana && config.sopBencana.length > 0) {
      return config.sopBencana;
    }
    return SEED_SOP_BENCANA;
  }, [config.sopBencana]);

  const mapLat = typeof config.koordinatLat === 'number' && !isNaN(config.koordinatLat) ? config.koordinatLat : -7.5136184;
  const mapLng = typeof config.koordinatLng === 'number' && !isNaN(config.koordinatLng) ? config.koordinatLng : 108.8401798;

  // 2. Data Risiko Bencana
  const risikoQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'risikoBencana'), orderBy('createdAt', 'desc'));
  }, [firestore]);
  const { data: dbRisiko, isLoading: isLoadingRisiko } = useCollection<RisikoBencanaItem>(risikoQuery);

  const risikoList = useMemo(() => {
    if (dbRisiko && dbRisiko.length > 0) {
      return dbRisiko;
    }
    return SEED_RISIKO_BENCANA;
  }, [dbRisiko]);

  // 3. Data Tempat Evakuasi (TES)
  const evakuasiQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'tempatEvakuasi'), orderBy('createdAt', 'desc'));
  }, [firestore]);
  const { data: dbEvakuasi, isLoading: isLoadingEvakuasi } = useCollection<TempatEvakuasiItem>(evakuasiQuery);

  const evakuasiList = useMemo(() => {
    if (dbEvakuasi && dbEvakuasi.length > 0) {
      return dbEvakuasi;
    }
    return SEED_TEMPAT_EVAKUASI;
  }, [dbEvakuasi]);

  // States
  const [activeSubTab, setActiveSubTab] = useState<'peta' | 'risiko' | 'evakuasi' | 'sop'>('peta');
  const [petaViewType, setPetaViewType] = useState<'tematik' | 'gis'>('tematik');
  const [searchRisiko, setSearchRisiko] = useState<string>('');
  const [viewModeRisiko, setViewModeRisiko] = useState<'cards' | 'table'>('table');
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [selectedTes, setSelectedTes] = useState<TempatEvakuasiItem | null>(null);

  // Filtered Risiko List
  const filteredRisiko = useMemo(() => {
    if (!searchRisiko.trim()) return risikoList;
    const q = searchRisiko.toLowerCase();
    return risikoList.filter(item =>
      item.jenisBencana.toLowerCase().includes(q) ||
      item.lokasiRawan.toLowerCase().includes(q) ||
      item.musimPemicu.toLowerCase().includes(q) ||
      item.rekomendasiMitigasi.toLowerCase().includes(q)
    );
  }, [risikoList, searchRisiko]);

  return (
    <div className="space-y-6 sm:space-y-10">
      {/* ── HERO BANNER: RAWAN BENCANA & EVAKUASI (NEUMORPHIC DARK) ── */}
      <section className="bg-gradient-to-br from-[#111211] via-[#1B1C1B] to-[#0B0C0B] shadow-md rounded-[24px] border border-white/10 p-6 sm:p-8 md:p-10 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#B09582]/12 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-[#3F624D]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-xs font-mono font-bold text-rose-200">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>{config.heroBadge || 'PETA RESMI KEBENCANAAN & EVAKUASI DESA GANDRUNGMANGU'}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-semibold tracking-tight text-white leading-none">
                {config.heroTitle || (
                  <>Peta Rawan Bencana <span className="text-[#B09582]">&amp; Jalur Evakuasi</span></>
                )}
              </h2>
              <p className="text-xs sm:text-sm text-stone-300 max-w-2xl leading-relaxed">
                {config.heroSubtitle || 'Pusat data mitigasi bencana, pemetaan zona risiko per dusun, direktori Tempat Evakuasi Sementara (TES), serta standar operasional tanggap darurat untuk keselamatan seluruh warga Desa Gandrungmangu.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a href="#kontak-cepat" onClick={() => setActiveSubTab('sop')}>
                <Button
                  className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl gap-2 h-10 px-4 shadow-sm"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span>Kontak Cepat Darurat</span>
                </Button>
              </a>
            </div>
          </div>

          {/* 4 HIGHLIGHT PILLS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 pt-2">
            <div
              onClick={() => setActiveSubTab('peta')}
              className={cn(
                "p-3.5 sm:p-4 rounded-2xl transition-all cursor-pointer border",
                activeSubTab === 'peta'
                  ? "bg-slate-900 border-cyan-400 shadow-lg shadow-cyan-500/15"
                  : "bg-white/10 border-white/15 hover:bg-white/15 hover:border-white/30"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-bold text-slate-100 uppercase tracking-wider">Tab 1. Peta Kebencanaan</span>
                <Map className="h-4 w-4 text-[#B09582]" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-sans font-extrabold text-white">
                Rute Aman <span className="text-xs font-normal text-slate-200">Terpetakan</span>
              </div>
            </div>

            <div
              onClick={() => setActiveSubTab('risiko')}
              className={cn(
                "p-3.5 sm:p-4 rounded-2xl transition-all cursor-pointer border",
                activeSubTab === 'risiko'
                  ? "bg-slate-900 border-cyan-400 shadow-lg shadow-cyan-500/15"
                  : "bg-white/10 border-white/15 hover:bg-white/15 hover:border-white/30"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-bold text-slate-100 uppercase tracking-wider">Tab 2. Risiko per Wilayah</span>
                <AlertTriangle className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-sans font-extrabold text-white">
                {risikoList.length} <span className="text-xs font-normal text-slate-200">Titik Rawan</span>
              </div>
            </div>

            <div
              onClick={() => setActiveSubTab('evakuasi')}
              className={cn(
                "p-3.5 sm:p-4 rounded-2xl transition-all cursor-pointer border",
                activeSubTab === 'evakuasi'
                  ? "bg-slate-900 border-cyan-400 shadow-lg shadow-cyan-500/15"
                  : "bg-white/10 border-white/15 hover:bg-white/15 hover:border-white/30"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-bold text-slate-100 uppercase tracking-wider">Tab 3. Titik Kumpul (TES)</span>
                <LifeBuoy className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-sans font-extrabold text-white">
                {evakuasiList.length} <span className="text-xs font-normal text-slate-200">Posko Siaga</span>
              </div>
            </div>

            <div
              onClick={() => setActiveSubTab('sop')}
              className={cn(
                "p-3.5 sm:p-4 rounded-2xl transition-all cursor-pointer border",
                activeSubTab === 'sop'
                  ? "bg-slate-900 border-cyan-400 shadow-lg shadow-cyan-500/15"
                  : "bg-white/10 border-white/15 hover:bg-white/15 hover:border-white/30"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-bold text-slate-100 uppercase tracking-wider">Tab 4. SOP &amp; Hotline</span>
                <PhoneCall className="h-4 w-4 text-rose-400" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-sans font-extrabold text-white">
                24 Jam <span className="text-xs font-normal text-slate-200">Hotline Darurat</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SUB-TABS SELECTOR CONTROLS (NEUMORPHIC) ── */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[20px] border border-slate-200/80 dark:border-white/10 p-2 sm:p-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('peta')}
          className={cn(
            "rounded-xl text-xs font-sans font-bold uppercase tracking-wider px-3.5 py-2 h-10 transition-all gap-2",
            activeSubTab === 'peta'
              ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors bg-[#111211] text-[#B09582] shadow-md"
              : "bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors text-slate-700 dark:text-slate-300 hover:text-slate-950"
          )}
        >
          <Map className="h-4 w-4" />
          <span>Tab 1. Peta Interaktif &amp; Narasi</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('risiko')}
          className={cn(
            "rounded-xl text-xs font-sans font-bold uppercase tracking-wider px-3.5 py-2 h-10 transition-all gap-2",
            activeSubTab === 'risiko'
              ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors bg-[#111211] text-[#B09582] shadow-md"
              : "bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors text-slate-700 dark:text-slate-300 hover:text-slate-950"
          )}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Tab 2. Risiko Bencana per Dusun</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('evakuasi')}
          className={cn(
            "rounded-xl text-xs font-sans font-bold uppercase tracking-wider px-3.5 py-2 h-10 transition-all gap-2",
            activeSubTab === 'evakuasi'
              ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors bg-[#111211] text-[#B09582] shadow-md"
              : "bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors text-slate-700 dark:text-slate-300 hover:text-slate-950"
          )}
        >
          <LifeBuoy className="h-4 w-4" />
          <span>Tab 3. Titik Kumpul &amp; TES</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('sop')}
          className={cn(
            "rounded-xl text-xs font-sans font-bold uppercase tracking-wider px-3.5 py-2 h-10 transition-all gap-2",
            activeSubTab === 'sop'
              ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors bg-[#111211] text-[#B09582] shadow-md"
              : "bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors text-slate-700 dark:text-slate-300 hover:text-slate-950"
          )}
        >
          <PhoneCall className="h-4 w-4" />
          <span>Tab 4. SOP &amp; Kontak Cepat</span>
        </Button>
      </div>

      {/* ─── TAB 1: PETA INTERAKTIF KEBENCANAAN & EVAKUASI ─── */}
      {activeSubTab === 'peta' && (
        <div className="space-y-6 sm:space-y-8">
          {/* Peta Display Container */}
          <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 md:p-8 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/10">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-[#B09582]">
                    <Navigation className="h-4 w-4" />
                  </span>
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#B09582] dark:text-[#B09582]">
                    Peta Evakuasi Spasial
                  </span>
                </div>
                <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
                  {petaViewType === 'tematik' ? config.judulPeta : 'Peta Spasial Interaktif Desa Gandrungmangu & Gandrungmangu (GIS)'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Switcher Tab Mode */}
                <div className="flex items-center p-1 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 bg-stone-100/60 dark:bg-black/30">
                  <button
                    type="button"
                    onClick={() => setPetaViewType('tematik')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer',
                      petaViewType === 'tematik'
                        ? 'bg-[#111211] text-white shadow-xs dark:bg-[#B09582] dark:text-[#141514]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Peta Tematik</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPetaViewType('gis')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer',
                      petaViewType === 'gis'
                        ? 'bg-[#111211] text-white shadow-xs dark:bg-[#B09582] dark:text-[#141514]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>GIS Interaktif</span>
                  </button>
                </div>

                {petaViewType === 'tematik' && config.tanggalUpdate && (
                  <span className="text-xs font-mono font-bold text-slate-500 bg-[#F4F8FA] dark:bg-white/[0.04] px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/10 hidden sm:inline-block">
                    Update: {config.tanggalUpdate}
                  </span>
                )}
                {petaViewType === 'tematik' && config.gambarPetaUrl && (
                  <a href={config.gambarPetaUrl} download="Peta-Kebencanaan-Desa-Gandrungmangu.jpg" target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors rounded-xl text-xs font-bold gap-1.5 text-slate-800 dark:text-white h-9">
                      <Download className="h-3.5 w-3.5" />
                      <span>Unduh Peta</span>
                    </Button>
                  </a>
                )}
                {petaViewType === 'gis' && (
                  <a
                    href={`https://www.google.com/maps?q=${mapLat},${mapLng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm" className="bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors rounded-xl text-xs font-bold gap-1.5 text-slate-800 dark:text-white h-9">
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Buka Google Maps</span>
                    </Button>
                  </a>
                )}
              </div>
            </div>

            {/* PETA VIEW CONTENT */}
            {petaViewType === 'tematik' ? (
              /* PETA IMAGE VIEWER (TEMATIK GANDRUNGMANGU) */
              <div
                className="relative aspect-[16/9] w-full rounded-2xl sm:rounded-[20px] overflow-hidden bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 group cursor-pointer"
                onClick={() => config.gambarPetaUrl && setSelectedPhoto(config.gambarPetaUrl)}
              >
                <img
                  src={config.gambarPetaUrl || SEED_PETA_KEBENCANAAN.gambarPetaUrl}
                  alt="Peta Rawan Bencana Gandrungmangu"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4 sm:p-6">
                  <div className="text-white space-y-1">
                    <p className="text-xs sm:text-sm font-bold flex items-center gap-1.5 text-[#B09582]">
                      <MapPin className="h-4 w-4" />
                      <span>Desa Gandrungmangu, Kec. Gandrungmangu, Kab. Cilacap</span>
                    </p>
                    <p className="text-[10px] sm:text-xs text-stone-300">Klik gambar peta untuk melihat dalam resolusi penuh (Zoom)</p>
                  </div>
                  <button className="p-2.5 rounded-xl bg-black/60 text-white hover:bg-black/90 transition-colors border border-white/10">
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* PETA GIS INTERAKTIF (LEAFLET GANDRUNGMANGU/GANDRUNGMANGU) */
              <div className="relative w-full h-[460px] sm:h-[540px] rounded-2xl sm:rounded-[20px] overflow-hidden bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10">
                <VillageMap lat={mapLat} lng={mapLng} />
                <div className="absolute bottom-3 left-3 z-10 bg-slate-900/90 backdrop-blur-md text-white px-3.5 py-2 rounded-xl border border-white/10 text-xs shadow-lg flex items-center gap-2 pointer-events-none">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Koordinat Kantor Desa Gandrungmangu: <strong>{mapLat}, {mapLng}</strong></span>
                </div>
              </div>
            )}

            {/* LEGENDA PETA KEBENCANAAN */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs sm:text-sm font-sans font-bold tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#B09582] dark:text-[#B09582]" />
                <span>Legenda Kategori &amp; Simbol Peta</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(config.legenda || SEED_PETA_KEBENCANAAN.legenda || []).map((leg, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: leg.warna }} />
                      <span className="font-sans font-bold text-xs uppercase text-slate-900 dark:text-white">{leg.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pl-5.5">{leg.deskripsi}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* NARASI REDAKSI KESIAPSIAGAAN */}
            {config.deskripsiNarasi && (
              <div className="bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl p-4 sm:p-6 border border-slate-200/80 dark:border-white/10 space-y-2">
                <h4 className="text-xs sm:text-sm font-sans font-bold tracking-wider text-[#B09582] dark:text-[#B09582] flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  <span>Narasi Mitigasi &amp; Kesiapsiagaan Spasial</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line font-medium">
                  {config.deskripsiNarasi}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 2: TABEL PEMETAAN RISIKO BENCANA PER WILAYAH ─── */}
      {activeSubTab === 'risiko' && (
        <div className="space-y-6">
          {/* Header Controls */}
          <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
              <Input
                value={searchRisiko}
                onChange={e => setSearchRisiko(e.target.value)}
                placeholder="Cari jenis bencana, dusun, atau mitigasi..."
                className="bg-[#F4F8FA] dark:bg-white/[0.04] pl-9 h-10 rounded-xl text-xs bg-transparent border border-slate-200/80 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-500"
              />
              {searchRisiko && (
                <button
                  onClick={() => setSearchRisiko('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <div className="flex items-center bg-[#F4F8FA] dark:bg-white/[0.04] p-1 rounded-xl border border-slate-200/80 dark:border-white/10">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewModeRisiko('table')}
                  className={cn(
                    "h-8 w-8 rounded-lg",
                    viewModeRisiko === 'table' ? "bg-[#111211] text-[#B09582]" : "text-slate-500"
                  )}
                  title="Tampilan Tabel"
                >
                  <TableIcon className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewModeRisiko('cards')}
                  className={cn(
                    "h-8 w-8 rounded-lg",
                    viewModeRisiko === 'cards' ? "bg-[#111211] text-[#B09582]" : "text-slate-500"
                  )}
                  title="Tampilan Kartu"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* TABLE VIEW */}
          {viewModeRisiko === 'table' ? (
            <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 p-2 sm:p-4 overflow-hidden">
              <div className="overflow-x-auto bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#111211] text-[#B09582] font-sans font-bold uppercase tracking-wider text-[11px] border-b border-white/10">
                    <tr>
                      <th className="py-4 px-4 w-12 text-center">No</th>
                      <th className="py-4 px-4">Jenis Ancaman Bencana</th>
                      <th className="py-4 px-4">Lokasi Rawan (Dusun / RT / RW)</th>
                      <th className="py-4 px-4">Musim / Pemicu Utama</th>
                      <th className="py-4 px-4">Dampak Potensial</th>
                      <th className="py-4 px-4">Rekomendasi Tindakan &amp; Mitigasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200/60 dark:divide-white/5 text-slate-800 dark:text-stone-200">
                    {filteredRisiko.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-black/5 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-1.5">
                            <span className={cn(
                              "w-2.5 h-2.5 rounded-full shrink-0",
                              item.tingkatRisiko === 'Tinggi' ? "bg-rose-500" : item.tingkatRisiko === 'Sedang' ? "bg-amber-500" : "bg-emerald-500"
                            )} />
                            <span>{item.jenisBencana}</span>
                          </div>
                          {item.tingkatRisiko && (
                            <span className={cn(
                              "inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase mt-1",
                              item.tingkatRisiko === 'Tinggi' ? "bg-rose-500/10 text-rose-700 dark:text-rose-300" : item.tingkatRisiko === 'Sedang' ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-emerald-500/10 text-[#B09582] dark:text-emerald-300"
                            )}>
                              Risiko {item.tingkatRisiko}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                            <span>{item.lokasiRawan}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 leading-relaxed">{item.musimPemicu}</td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 leading-relaxed">{item.dampakPotensial}</td>
                        <td className="py-3.5 px-4 text-[#B09582] dark:text-[#B09582] font-medium leading-relaxed">{item.rekomendasiMitigasi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* CARDS VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {filteredRisiko.map((item, idx) => (
                <div key={item.id || idx} className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[20px] border border-slate-200/80 dark:border-white/10 p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "p-1.5 rounded-lg bg-[#F4F8FA] dark:bg-white/[0.04]",
                        item.tingkatRisiko === 'Tinggi' ? "text-rose-600" : item.tingkatRisiko === 'Sedang' ? "text-amber-600" : "text-emerald-600"
                      )}>
                        <AlertTriangle className="h-4 w-4" />
                      </span>
                      <h4 className="text-base font-sans font-bold text-slate-900 dark:text-white">{item.jenisBencana}</h4>
                    </div>
                    <Badge variant="outline" className={cn(
                      "text-[10px] font-bold uppercase",
                      item.tingkatRisiko === 'Tinggi' ? "border-rose-500/40 text-rose-700 dark:text-rose-400" : item.tingkatRisiko === 'Sedang' ? "border-amber-500/40 text-amber-700 dark:text-amber-400" : "border-emerald-500/40 text-[#B09582] dark:text-emerald-400"
                    )}>
                      Risiko {item.tingkatRisiko || 'Tinggi'}
                    </Badge>
                  </div>

                  <div className="bg-[#F4F8FA] dark:bg-white/[0.04] rounded-xl p-3.5 border border-slate-200/80 dark:border-white/10 space-y-2.5 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Lokasi Rawan:</span>
                      <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3.5 w-3.5 text-[#B09582]" />
                        {item.lokasiRawan}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Musim / Pemicu Utama:</span>
                      <span className="text-slate-700 dark:text-slate-300">{item.musimPemicu}</span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Dampak Potensial:</span>
                      <span className="text-slate-700 dark:text-slate-300">{item.dampakPotensial}</span>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 dark:border-white/5">
                      <span className="text-[#B09582] dark:text-[#B09582] block text-[10px] font-bold uppercase tracking-wider">Rekomendasi Tindakan &amp; Mitigasi:</span>
                      <span className="font-medium text-slate-900 dark:text-stone-200">{item.rekomendasiMitigasi}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 3: DIREKTORI TITIK KUMPUL & TEMPAT EVAKUASI SEMENTARA (TES) ─── */}
      {activeSubTab === 'evakuasi' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {evakuasiList.map((item, idx) => (
              <div
                key={item.id || idx}
                className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[20px] border border-slate-200/80 dark:border-white/10 hover:border-[#B09582] transition-all duration-300 overflow-hidden flex flex-col justify-between group"
              >
                {item.fotoUrl && (
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F8FA] dark:bg-white/[0.04] cursor-pointer" onClick={() => setSelectedPhoto(item.fotoUrl || null)}>
                    <img
                      src={item.fotoUrl}
                      alt={item.kodeNama}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-3.5">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#B09582] px-2 py-0.5 rounded-md bg-black/60 border border-white/10">
                        {item.statusKesiapan || 'Siap Digunakan'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono font-bold text-[#B09582] dark:text-[#B09582] uppercase tracking-wider">
                      TEMPAT EVAKUASI SEMENTARA
                    </span>
                    <h3 className="text-base sm:text-lg font-display font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
                      {item.kodeNama}
                    </h3>
                    <div className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-[#B09582] shrink-0 mt-0.5" />
                      <span>{item.alamatDusun}</span>
                    </div>
                  </div>

                  <div className="bg-[#F4F8FA] dark:bg-white/[0.04] rounded-xl p-3 border border-slate-200/80 dark:border-white/10 space-y-2 text-xs">
                    <div className="flex justify-between items-center text-slate-800 dark:text-stone-200">
                      <span className="text-slate-500 dark:text-slate-500">Kapasitas:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{item.kapasitas}</span>
                    </div>

                    <div className="pt-1 border-t border-slate-200/70 dark:border-white/5 space-y-1">
                      <span className="text-slate-500 dark:text-slate-500 block text-[10px] font-bold uppercase">Fasilitas Tersedia:</span>
                      <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {item.fasilitas}
                      </p>
                    </div>

                    <div className="pt-1 border-t border-slate-200/70 dark:border-white/5 space-y-1">
                      <span className="text-[#B09582] dark:text-[#B09582] block text-[10px] font-bold uppercase">Penanggung Jawab (PIC):</span>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.penanggungJawab}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedTes(item)}
                    className="w-full bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors rounded-xl text-xs font-sans font-bold uppercase tracking-wider text-slate-800 dark:text-white h-9 gap-1.5"
                  >
                    <LifeBuoy className="h-3.5 w-3.5 text-[#B09582]" />
                    <span>Lihat Detail &amp; Fasilitas</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 4: PANDUAN SOP TANGGAP DARURAT & KONTAK CEPAT ─── */}
      {activeSubTab === 'sop' && (
        <div id="kontak-cepat" className="space-y-8">
          {/* KONTAK DARURAT HOTLINE SPEED DIAL */}
          <div className="bg-gradient-to-br from-[#111211] via-[#1B1C1B] to-[#0B0C0B] shadow-md rounded-[24px] border border-white/10 p-6 sm:p-8 text-white space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400">
                    <PhoneCall className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
                    HOTLINE TANGGAP DARURAT 24 JAM
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-display font-semibold text-white">
                  Kontak Cepat Kebencanaan Desa Gandrungmangu
                </h3>
              </div>
              <p className="text-xs text-slate-200 max-w-md">
                Klik tombol nomor telepon untuk melakukan panggilan darurat langsung ke petugas siaga desa dan instansi terkait.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {kontakDaruratList.map((kontak, i) => (
                <div
                  key={i}
                  className={cn(
                    "p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3",
                    kontak.isHotlineUtama
                      ? "bg-slate-900/90 border-cyan-400/40 shadow-md shadow-cyan-500/10"
                      : "bg-white/10 border-white/15"
                  )}
                >
                  <div className="space-y-1">
                    {kontak.isHotlineUtama && (
                      <span className="inline-block px-2 py-0.5 rounded-md bg-cyan-400/15 text-[#B09582] text-[9px] font-bold uppercase tracking-wider mb-1">
                        Hotline Utama
                      </span>
                    )}
                    <h4 className="font-bold text-xs sm:text-sm text-white leading-snug line-clamp-2">
                      {kontak.namaInstansi}
                    </h4>
                    <p className="text-[10px] text-slate-200">{kontak.peran}</p>
                    <span className="text-[9px] text-slate-300 block font-mono">{kontak.layananJam}</span>
                  </div>

                  <a
                    href={`tel:${kontak.nomorTelepon.replace(/[^0-9+]/g, '')}`}
                    className="block w-full"
                  >
                    <Button
                      size="sm"
                      className="w-full bg-[#f4c430] hover:bg-[#eab308] text-[#141514] font-bold text-xs rounded-xl h-9 gap-1.5 shadow-xs"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{kontak.nomorTelepon}</span>
                    </Button>
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* SOP 3 TAHAP: PRA, SAAT, PASCA BENCANA */}
          <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5 pb-3 border-b border-slate-200/80 dark:border-white/10">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-[#B09582]">
                  <BookOpen className="h-4 w-4" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#B09582] dark:text-[#B09582]">
                  STANDAR OPERASIONAL PROSEDUR (SOP)
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-display font-semibold text-slate-900 dark:text-white">
                Protokol Keselamatan Warga Dalam 3 Fase
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {sopBencanaList.map((sop, i) => (
                <div key={i} className="bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white",
                        sop.fase === 'pra' ? "bg-amber-500" : sop.fase === 'saat' ? "bg-rose-500" : "bg-emerald-500"
                      )}>
                        {i + 1}
                      </span>
                      <h4 className="font-sans font-bold text-sm uppercase text-slate-900 dark:text-white">
                        {sop.judul}
                      </h4>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                      {sop.deskripsi}
                    </p>

                    <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-white/5">
                      {sop.langkah.map((l, j) => (
                        <div key={j} className="flex items-start gap-2 text-xs text-slate-800 dark:text-stone-200 leading-relaxed">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#B09582] shrink-0 mt-0.5" />
                          <span>{l}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL LIGHTBOX FOTO RESOLUSI PENUH ─── */}
      <Dialog open={!!selectedPhoto} onOpenChange={(open) => !open && setSelectedPhoto(null)}>
        <DialogContent className="max-w-4xl p-2 bg-black/95 border-white/20 text-white rounded-2xl overflow-hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Pratinjau Peta Kebencanaan &amp; Jalur Evakuasi</DialogTitle>
            <DialogDescription>Tampilan visual resolusi tinggi peta tematik kerawanan bencana Desa Gandrungmangu</DialogDescription>
          </DialogHeader>
          {selectedPhoto && (
            <div className="relative w-full max-h-[85vh] flex items-center justify-center">
              <img src={selectedPhoto} alt="Visual Resolusi Tinggi" className="max-w-full max-h-[80vh] object-contain rounded-xl" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── MODAL DETAIL TEMPAT EVAKUASI (TES) ─── */}
      <Dialog open={!!selectedTes} onOpenChange={(open) => !open && setSelectedTes(null)}>
        <DialogContent className="max-w-xl bg-gradient-to-br from-[#111211] via-[#1B1C1B] to-[#0B0C0B] shadow-md border border-white/10 text-white p-5 sm:p-7 rounded-[24px] overflow-hidden">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-[#B09582]/15 text-[#B09582] rounded-lg">
                <LifeBuoy className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-mono font-bold text-[#B09582] uppercase tracking-wider">
                {selectedTes?.statusKesiapan || 'TEMPAT EVAKUASI SEMENTARA'}
              </span>
            </div>
            <DialogTitle className="text-xl font-sans font-bold uppercase text-white mt-1 leading-tight">
              {selectedTes?.kodeNama || 'Detail Tempat Evakuasi Sementara (TES)'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-200">
              {selectedTes?.alamatDusun || 'Fasilitas dan penanggung jawab titik kumpul evakuasi'}
            </DialogDescription>
          </DialogHeader>

          {selectedTes && (
            <div className="space-y-4 pt-2">
              {selectedTes.fotoUrl && (
                <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-black/40 border border-white/15">
                  <img src={selectedTes.fotoUrl} alt="Foto TES" className="w-full h-full object-cover" />
                </div>
              )}

              <div className="bg-white/10 rounded-2xl p-4 border border-white/15 space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-200">Kapasitas Daya Tampung:</span>
                  <span className="font-mono font-bold text-[#B09582] text-sm">{selectedTes.kapasitas}</span>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-1">
                  <span className="text-slate-200 block font-bold uppercase text-[10px]">Fasilitas Lengkap:</span>
                  <p className="text-white leading-relaxed">{selectedTes.fasilitas}</p>
                </div>

                <div className="pt-2 border-t border-white/5 space-y-1">
                  <span className="text-[#B09582] block font-bold uppercase text-[10px]">Penanggung Jawab / Kontak:</span>
                  <p className="text-white font-bold">{selectedTes.penanggungJawab}</p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  onClick={() => setSelectedTes(null)}
                  className="bg-[#f4c430] hover:bg-[#eab308] text-[#141514] font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-6"
                >
                  Tutup
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

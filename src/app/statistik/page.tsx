'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Logo } from '@/components/logo';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { KineticHeading, VillageContourOrnament } from '@/components/motion/VillageMotion';
import { BackgroundPattern } from '@/components/landing/BackgroundPattern';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users,
  GraduationCap,
  Activity,
  Heart,
  TrendingUp,
  Building2,
  Target,
  Award,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  Download,
  FileDown,
  Home,
  UserCheck,
  CheckCircle2,
  Calendar,
  MapPin,
  Stethoscope,
  BookOpen,
  Sparkles,
  Layers,
  Coins,
  Store,
  Sprout,
  HeartPulse,
  Scale,
  HandHeart,
  Check,
  Info,
  AlertTriangle,
  Trees,
  Laptop,
  Search,
  Zap,
  Briefcase,
  Truck,
  Sun,
  Filter,
  BarChart3
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { VillageStatisticsData } from '@/lib/types';
import { DEFAULT_VILLAGE_STATISTICS } from '@/lib/statistik-default-data';
import { SosialPublicTab } from './_components/sosial-public-tab';

const COLORS = ['#1e293b', '#eab308', '#059669', '#0d9488', '#8b5cf6', '#f43f5e'];

// Formatter angka deterministik standar Indonesia (pemisah ribuan titik)
// Menjamin output string 100% identik pada SSR Server dan Browser Client untuk mencegah React Hydration Mismatch
const formatNumberId = (num: number | string | undefined | null): string => {
  if (num === null || num === undefined) return '0';
  const parts = num.toString().split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return parts.join(',');
};

const tabs = [
  { id: 'kependudukan', label: 'Kependudukan', icon: Users, desc: 'Demografi & Sebaran Penduduk Desa Gandrungmangu' },
  { id: 'pendidikan', label: 'Pendidikan', icon: GraduationCap, desc: 'Tingkat Pendidikan & Satuan Sekolah Terdaftar' },
  { id: 'kesehatan', label: 'Kesehatan', icon: Activity, desc: 'Fasilitas Kesehatan & Layanan Masyarakat Desa' },
  { id: 'sosial', label: 'Sosial', icon: HandHeart, desc: 'Bantuan Sosial & Kemasyarakatan' },
  { id: 'ekonomi', label: 'Ekonomi', icon: TrendingUp, desc: 'Pertanian, Peternakan & Potensi Wilayah' },
  { id: 'pembangunan', label: 'Pembangunan Desa', icon: Building2, desc: 'Infrastruktur Jalan, Aksesibilitas & Wilayah' },
  { id: 'sdgs', label: 'SDGs Desa', icon: Target, desc: '18 Gol Pembangunan Berkelanjutan' },
  { id: 'indeks', label: 'Indeks Desa', icon: Award, desc: 'Evaluasi Capaian Kinerja Desa Menuju Status Mandiri' },
];

export default function StatistikPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#F2F2EE]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-700"></div>
      </div>
    }>
      <StatistikContent />
    </Suspense>
  );
}

function StatistikContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryTab = searchParams?.get('tab');
  const initialTab = queryTab && tabs.some(t => t.id === queryTab) ? queryTab : 'kependudukan';
  const [activeTab, setActiveTab] = useState(initialTab);

  // Firestore: Ambil statistik agregat real-time yang dikelola admin
  const firestore = useFirestore();
  const statsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'statistics');
  }, [firestore]);

  const { data: statsData } = useDoc<VillageStatisticsData>(statsRef, { suppressGlobalError: true });

  useEffect(() => {
    if (queryTab && tabs.some(t => t.id === queryTab)) {
      setActiveTab(queryTab);
    }
  }, [queryTab]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    router.replace(`/statistik?tab=${tabId}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeTabObj = tabs.find(t => t.id === activeTab) || tabs[0];

  const sidebar = statsData?.sidebarInfo || DEFAULT_VILLAGE_STATISTICS.sidebarInfo;
  const currentTotal = statsData?.total || DEFAULT_VILLAGE_STATISTICS.total;
  const currentDensity = statsData?.density || DEFAULT_VILLAGE_STATISTICS.density;
  const currentSexRatio = statsData?.sexRatio || DEFAULT_VILLAGE_STATISTICS.sexRatio;

  return (
    <div className="relative flex flex-col min-h-screen bg-[#F2F2EE] text-slate-900 font-sans overflow-x-hidden w-full">
      <BackgroundPattern />
      <Header />

      <main className="relative flex-1 pt-24 sm:pt-28 pb-12 sm:pb-20">
        {/* MAIN CONTAINER */}
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8 w-full min-w-0">
          {/* PAGE TITLE — EDITORIAL OBSIDIAN HERO */}
          <div className="group relative overflow-hidden rounded-[26px] sm:rounded-[32px] bg-[#111211] text-white border border-white/[0.08] p-6 sm:p-8 md:p-10 mb-8 shadow-[0_20px_50px_-22px_rgba(17,18,17,0.5)]">
            <VillageContourOrnament variant="sage" pattern="contour" />
            <div className="relative z-10">
              <KineticHeading
                eyebrow="PUSAT DATA & STATISTIK BPS"
                titleTop="STATISTIK & INDIKATOR"
                titleBottom="Desa Gandrungmangu"
                subtitle="Data kependudukan, pendidikan, kesehatan, ekonomi, infrastruktur, dan capaian SDGs Desa yang disajikan terbuka untuk masyarakat."
                tone="dark"
              />
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-10 items-start w-full min-w-0">

            {/* SIDEBAR NAVIGATION */}
            <aside className="lg:col-span-3 lg:sticky lg:top-28 z-40 w-full min-w-0">
              {/* Desktop Navigation List */}
              <div className="hidden lg:flex neu-card-elevated rounded-[28px] p-4 border border-white/60 flex-col gap-2">
                <div className="px-3 py-1.5 border-b border-black/5 mb-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700 font-sans">Kategori Statistik</p>
                </div>
                {tabs.map((tab) => {
                  const isCurrent = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleTabChange(tab.id)}
                      className={cn(
                        "flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-all duration-300 whitespace-nowrap w-full group text-left",
                        isCurrent
                          ? "neu-btn-dark text-[#E5CFC0] font-bold shadow-md scale-[1.02]"
                          : "text-slate-700 hover:text-slate-950 hover:bg-black/5 font-bold"
                      )}
                    >
                      <tab.icon className={cn("h-4 w-4 shrink-0 transition-transform group-hover:scale-110", isCurrent ? "text-[#E5CFC0]" : "text-slate-600")} />
                      <div className="flex flex-col overflow-hidden">
                        <span className="font-sans font-bold uppercase text-xs tracking-wider leading-tight">{tab.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Navigation */}
              <div className="block lg:hidden w-full mb-5 space-y-2.5">
                {/* Quick Dropdown Selector for instant switching */}
                <div className="flex items-center gap-2">
                  <Select value={activeTab} onValueChange={handleTabChange}>
                    <SelectTrigger className="w-full h-11 neu-card-elevated border border-white/60 rounded-xl font-sans font-bold uppercase tracking-wider text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <activeTabObj.icon className="h-4 w-4 text-emerald-700 shrink-0" />
                        <span className="truncate">{activeTabObj.label}</span>
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-[#F2F2EE] rounded-2xl shadow-xl border border-white/60 max-h-72">
                      {tabs.map((tab) => (
                        <SelectItem key={tab.id} value={tab.id} className="font-sans font-bold uppercase text-xs py-2.5">
                          <div className="flex items-center gap-2">
                            <tab.icon className="h-4 w-4 text-emerald-700 shrink-0" />
                            <span>{tab.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Wrapped Chip Pills - Fits Mobile Screen Perfectly (Zero Horizontal Scroll) */}
                <div className="flex flex-wrap items-center gap-2 w-full pt-0.5">
                  {tabs.map((tab) => {
                    const isCurrent = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => handleTabChange(tab.id)}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider transition-all",
                          isCurrent
                            ? "neu-btn-dark text-[#E5CFC0] shadow-sm"
                            : "neu-pill text-slate-800 hover:text-slate-950 font-bold"
                        )}
                      >
                        <tab.icon className={cn("h-3 w-3 shrink-0", isCurrent ? "text-[#E5CFC0]" : "text-slate-700")} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Tab Subtitle Info Banner */}
                <div className="flex items-center gap-2 px-3.5 py-2 neu-inset rounded-xl border border-white/40 dark:border-white/10 dark:bg-stone-900/60 text-emerald-950 dark:text-emerald-200 text-[10px] sm:text-[11px]">
                  <activeTabObj.icon className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <p className="truncate font-medium">
                    <span className="font-sans font-bold uppercase text-slate-900 dark:text-white">{activeTabObj.label}</span>
                    <span className="text-slate-700 dark:text-slate-300 ml-1.5 hidden min-[380px]:inline font-medium">— {activeTabObj.desc}</span>
                  </p>
                </div>
              </div>

              {/* Quick Summary Card (Desktop Only to keep mobile scroll focused) */}
              <div className="hidden lg:block neu-card-elevated p-5 rounded-[28px] border border-white/60 space-y-3 mt-5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">
                  <MapPin className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Indikator Pokok Wilayah</span>
                </div>
                <div className="neu-inset rounded-2xl p-3.5 space-y-2 text-xs text-slate-700 dark:text-slate-300 divide-y divide-black/5 dark:divide-white/10 dark:border-white/10 dark:bg-stone-900/60">
                  <div className="flex justify-between py-1">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">Jumlah Penduduk:</span>
                    <span className="font-bold text-slate-950 dark:text-white">{formatNumberId(currentTotal)} Jiwa ({sidebar?.pendudukKecPercent || '9,63%'})</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">Luas Wilayah:</span>
                    <span className="font-bold text-slate-950 dark:text-white">
                      {String(sidebar?.luasWilayah ?? '').includes('(')
                        ? sidebar?.luasWilayah
                        : `${sidebar?.luasWilayah || '7,55 km²'} (${sidebar?.luasKecPercent || '6,34%'})`}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">Kepadatan:</span>
                    <span className="font-bold text-slate-950 dark:text-white">{formatNumberId(currentDensity)} jiwa/km²</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">Rasio Jenis Kelamin:</span>
                    <span className="font-bold text-slate-950 dark:text-white">{currentSexRatio}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">RW / RT:</span>
                    <span className="font-bold text-slate-950 dark:text-white">{sidebar?.rwRt || '8 RW / 56 RT'}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">Ke Ibu Kota Kec:</span>
                    <span className="font-bold text-slate-950 dark:text-white">{sidebar?.jarakKecamatan || '5 km'}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">Ke Ibu Kota Kab:</span>
                    <span className="font-bold text-slate-950 dark:text-white">{sidebar?.jarakKabupaten || '46 km'}</span>
                  </div>
                </div>
              </div>

              {/* Quick Access Card (Desktop Only) */}
              <div className="hidden lg:block mt-6 p-6 neu-card-elevated-dark rounded-[28px] text-white relative overflow-hidden border border-white/10 shadow-lg">
                <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none"><ShieldCheck className="w-24 h-24 text-white" /></div>
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#E5CFC0] uppercase">
                    <span className="w-4 h-[2px] bg-[#B09582] shrink-0" />
                    <span>Akses Cepat</span>
                  </div>
                  <h4 className="text-xl font-sans font-bold uppercase tracking-tight text-white leading-snug">
                    Butuh bantuan administrasi desa?
                  </h4>
                  <p className="text-xs text-slate-200 leading-relaxed font-medium">
                    Layanan pengajuan surat dan dokumen kependudukan kini dapat diakses secara daring 24 jam.
                  </p>
                  <Link href="/layanan-surat/">
                    <Button className="neu-btn-gold text-slate-950 font-bold uppercase tracking-wider text-xs w-full h-11 rounded-full mt-2">
                      Buka Layanan Surat
                    </Button>
                  </Link>
                </div>
              </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <main className="lg:col-span-9 space-y-4 sm:space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full min-w-0">
              {activeTab === 'kependudukan' && <KependudukanTab statsDoc={statsData} />}
              {activeTab === 'pendidikan' && <PendidikanTab data={statsData?.pendidikan} />}
              {activeTab === 'kesehatan' && <KesehatanTab data={statsData?.kesehatan} />}
              {activeTab === 'sosial' && <SosialPublicTab />}
              {activeTab === 'ekonomi' && <EkonomiTab data={statsData?.ekonomi} />}
              {activeTab === 'pembangunan' && <PembangunanTab data={statsData?.pembangunan} />}
              {activeTab === 'sdgs' && <SDGsTab data={statsData?.sdgs} />}
              {activeTab === 'indeks' && <IndeksTab data={statsData?.indeks} />}
            </main>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <Footer />
    </div>
  );
}

// ==========================================
// 1. TAB KEPENDUDUKAN
// ==========================================
function KependudukanTab({ statsDoc: propStatsDoc }: { statsDoc?: any } = {}) {
  const [filterDusun, setFilterDusun] = useState('Semua Wilayah');
  const firestore = useFirestore();
  const { toast } = useToast();

  const statsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'statistics');
  }, [firestore]);

  const { data: statsDocLocal, isLoading } = useDoc<any>(statsRef);
  const statsDoc = propStatsDoc || statsDocLocal;

  const stats = useMemo(() => {
    // Data resmi BPS Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025 - Data Tahun 2024)
    const defaultData = {
      total: 7254,
      totalKK: 2710,
      male: 3679,
      female: 3575,
      density: 1012,
      malePercent: 50.72,
      femalePercent: 49.28,
      sexRatio: 102.91,
      rwBreakdown: [
        { rw: 'RW 01', rt: 7, label: 'Wilayah RW 01' },
        { rw: 'RW 02', rt: 6, label: 'Wilayah RW 02' },
        { rw: 'RW 03', rt: 6, label: 'Wilayah RW 03' },
        { rw: 'RW 04', rt: 6, label: 'Wilayah RW 04' },
        { rw: 'RW 05', rt: 6, label: 'Wilayah RW 05' },
        { rw: 'RW 06', rt: 7, label: 'Wilayah RW 06' },
      ],
      ageData: [
        { name: 'Anak (0-14 Th)', value: 2128 },
        { name: 'Produktif (15-64 Th)', value: 5495 },
        { name: 'Lansia (65+ Th)', value: 780 },
      ],
      jobData: [
        { name: 'Petani / Tanaman Pangan', value: 3920 },
        { name: 'Buruh Tani / Harian', value: 1610 },
        { name: 'Pedagang / UMKM', value: 995 },
        { name: 'Karyawan Swasta', value: 790 },
        { name: 'Jasa & Transportasi', value: 550 },
        { name: 'PNS / Guru / TNI / Polri', value: 215 },
        { name: 'Pelajar / Mahasiswa', value: 1450 },
      ],
      religionData: [
        { name: 'Islam', value: 8325 },
        { name: 'Kristen', value: 54 },
        { name: 'Katolik', value: 18 },
        { name: 'Lainnya', value: 6 },
      ],
      mutationData: [
        { month: 'Jan', lahir: 14, mati: 5, datang: 9, pindah: 4 },
        { month: 'Feb', lahir: 16, mati: 4, datang: 11, pindah: 6 },
        { month: 'Mar', lahir: 12, mati: 6, datang: 14, pindah: 3 },
        { month: 'Apr', lahir: 19, mati: 4, datang: 8, pindah: 7 },
        { month: 'Mei', lahir: 15, mati: 3, datang: 16, pindah: 5 },
        { month: 'Jun', lahir: 18, mati: 4, datang: 10, pindah: 4 },
      ]
    };

    if (!statsDoc) return defaultData;

    let target = statsDoc;
    if (filterDusun !== 'Semua Wilayah' && statsDoc.dusunData?.[filterDusun]) {
      target = statsDoc.dusunData[filterDusun];
    }

    return {
      total: target.total || defaultData.total,
      totalKK: target.totalKK || defaultData.totalKK,
      male: target.male || target.maleCount || defaultData.male,
      female: target.female || target.femaleCount || defaultData.female,
      density: target.density || defaultData.density,
      malePercent: target.malePercent || defaultData.malePercent,
      femalePercent: target.femalePercent || defaultData.femalePercent,
      sexRatio: target.sexRatio || defaultData.sexRatio,
      rwBreakdown: target.rwBreakdown || defaultData.rwBreakdown,
      ageData: target.ageData || defaultData.ageData,
      jobData: target.jobData || defaultData.jobData,
      religionData: target.religionData || defaultData.religionData,
      mutationData: statsDoc.mutationData || defaultData.mutationData,
    };
  }, [statsDoc, filterDusun]);

  const handleDownloadExcel = () => {
    const dataRows = [
      { Kategori: 'Desa', Nilai: 'Gandrungmangu', Satuan: 'Kecamatan Gandrungmangu, Kabupaten Cilacap' },
      { Kategori: 'Luas Wilayah', Nilai: 7.17, Satuan: 'km² (6,01% dari Kec. Gandrungmangu)' },
      { Kategori: 'Total Penduduk (2024)', Nilai: stats.total, Satuan: 'Jiwa (7,17% dari total Kec)' },
      { Kategori: 'Penduduk Laki-Laki', Nilai: stats.male, Satuan: 'Jiwa (50,72%)' },
      { Kategori: 'Penduduk Perempuan', Nilai: stats.female, Satuan: 'Jiwa (49,28%)' },
      { Kategori: 'Kepadatan Penduduk', Nilai: stats.density, Satuan: 'Jiwa/km²' },
      { Kategori: 'Rasio Jenis Kelamin', Nilai: stats.sexRatio, Satuan: 'Laki-laki per 100 Perempuan (102,91)' },
      { Kategori: 'Wilayah Administratif', Nilai: '7 RW / 43 RT', Satuan: 'Desa Gandrungmangu' },
      { Kategori: 'Jarak ke Ibu Kota Kecamatan', Nilai: 2, Satuan: 'km (Gandrungmangu)' },
      { Kategori: 'Jarak ke Ibu Kota Kabupaten', Nilai: 45, Satuan: 'km (Cilacap)' },
      { Kategori: 'Sumber Data Resmi', Nilai: 'BPS Cilacap', Satuan: 'Kecamatan Gandrungmangu Dalam Angka 2025' },
    ];
    const ws = XLSX.utils.json_to_sheet(dataRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Kependudukan");
    XLSX.writeFile(wb, `Statistik_Kependudukan_Gandrungmangu.xlsx`);
    toast({ title: "Berhasil Unduh", description: "Data statistik resmi telah disimpan dalam format Excel." });
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(15);
    doc.text('Data Statistik Kependudukan Desa Gandrungmangu', 14, 18);
    doc.setFontSize(9);
    doc.text(`Wilayah: Desa Gandrungmangu | Kecamatan Gandrungmangu, Kabupaten Cilacap`, 14, 25);
    doc.text(`Sumber: BPS Kabupaten Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025)`, 14, 30);

    autoTable(doc, {
      startY: 36,
      head: [['Indikator Kependudukan', 'Jumlah / Nilai', 'Keterangan Resmi BPS 2024']],
      body: [
        ['Total Penduduk', `${formatNumberId(stats.total)} Jiwa`, '7,17% dari total penduduk Kecamatan Gandrungmangu'],
        ['Penduduk Laki-Laki', `${formatNumberId(stats.male)} Jiwa`, `${stats.malePercent}% dari populasi desa`],
        ['Penduduk Perempuan', `${formatNumberId(stats.female)} Jiwa`, `${stats.femalePercent}% dari populasi desa`],
        ['Kepadatan Penduduk', `${stats.density} Jiwa/km²`, 'Luas wilayah 7,17 km² (6,01% luas kecamatan)'],
        ['Rasio Jenis Kelamin', `${stats.sexRatio}`, '102,91 (laki-laki sedikit lebih banyak dari perempuan)'],
        ['Wilayah Administrasi', '7 RW / 43 RT', 'Unit pemerintahan kemasyarakatan Desa Gandrungmangu'],
        ['Jarak ke Pusat Kecamatan', '14 km', 'Akses ke pusat pemerintahan Gandrungmangu'],
        ['Jarak ke Pusat Kabupaten', '58 km', 'Akses ke ibu kota Kabupaten Cilacap'],
      ],
    });

    doc.save(`Statistik_Kependudukan_Gandrungmangu.pdf`);
    toast({ title: "Berhasil Cetak", description: "Dokumen PDF kependudukan sedang diunduh." });
  };

  return (
    <div className="space-y-5 sm:space-y-6 w-full min-w-0">
      {/* Header filter & exports */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 neu-card-elevated p-5 sm:p-6 rounded-[28px] border border-white/60">
        <div>
          <h2 className="text-lg sm:text-2xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white">
            Statistik Kependudukan & Kewilayahan
          </h2>
          <p className="text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">
            Data kependudukan & administrasi Desa Gandrungmangu mengacu pada BPS Kabupaten Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Select value={filterDusun} onValueChange={setFilterDusun}>
            <SelectTrigger className="w-full sm:w-[220px] h-10 rounded-full neu-inset border border-white/60 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-white">
              <SelectValue placeholder="Pilih Lingkup Wilayah" />
            </SelectTrigger>
            <SelectContent className="bg-[#F2F2EE] dark:bg-stone-900 dark:text-slate-100 rounded-2xl shadow-xl border border-white/60 dark:border-white/10">
              <SelectItem value="Semua Wilayah">Semua Wilayah (7 RW / 43 RT)</SelectItem>
              <SelectItem value="RW 01">Wilayah RW 01 (7 RT)</SelectItem>
              <SelectItem value="RW 02">Wilayah RW 02 (6 RT)</SelectItem>
              <SelectItem value="RW 03">Wilayah RW 03 (6 RT)</SelectItem>
              <SelectItem value="RW 04">Wilayah RW 04 (6 RT)</SelectItem>
              <SelectItem value="RW 05">Wilayah RW 05 (6 RT)</SelectItem>
              <SelectItem value="RW 06">Wilayah RW 06 (7 RT)</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button onClick={handleDownloadExcel} variant="ghost" size="sm" className="neu-btn flex-1 sm:flex-initial gap-1.5 rounded-full text-xs font-bold text-slate-800 dark:text-slate-100 h-10 px-4">
              <Download className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>Excel</span>
            </Button>
            <Button onClick={handleDownloadPDF} variant="ghost" size="sm" className="neu-btn flex-1 sm:flex-initial gap-1.5 rounded-full text-xs font-bold text-slate-800 dark:text-slate-100 h-10 px-4">
              <FileDown className="h-3.5 w-3.5 text-red-600 shrink-0" />
              <span>PDF</span>
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Card className="rounded-[28px] border border-white/10 neu-card-elevated-dark p-5 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-[#E5CFC0] uppercase tracking-wider">Total Penduduk</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold text-white">{formatNumberId(stats.total)}</h3>
          <p className="text-[10px] sm:text-xs text-slate-200 flex items-center gap-1.5 truncate font-medium">
            <Users className="h-3.5 w-3.5 text-[#E5CFC0] shrink-0" /> 7,17% Penduduk Kec.
          </p>
        </Card>

        <Card className="rounded-[28px] border border-white/60 neu-card-elevated p-5 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Kepadatan Wilayah</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold text-slate-900 dark:text-white">{formatNumberId(stats.density)}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5 truncate">
            <Home className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" /> Jiwa / km² (Luas 7,17 km²)
          </p>
        </Card>

        <Card className="rounded-[28px] border border-white/60 neu-card-elevated p-5 space-y-1 hover:border-blue-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Laki-Laki</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold text-[#3F624D] dark:text-blue-400">{formatNumberId(stats.male)}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5 truncate">
            <UserCheck className="h-3.5 w-3.5 text-[#3F624D] dark:text-blue-400 shrink-0" /> {stats.malePercent}% (Rasio: {stats.sexRatio})
          </p>
        </Card>

        <Card className="rounded-[28px] border border-white/60 neu-card-elevated p-5 space-y-1 hover:border-pink-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Perempuan</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold text-pink-700 dark:text-pink-400">{formatNumberId(stats.female)}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5 truncate">
            <UserCheck className="h-3.5 w-3.5 text-pink-600 dark:text-pink-400 shrink-0" /> {stats.femalePercent}% Komposisi
          </p>
        </Card>
      </div>

      {/* 7 RW dan 43 RT Administrasi Cards */}
      <div className="neu-card-elevated p-5 sm:p-6 rounded-[28px] border border-white/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Wilayah Administrasi Rukun Warga (RW) & Rukun Tetangga (RT)
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
              Desa Gandrungmangu terbagi atas 6 Rukun Warga (RW) dan 38 Rukun Tetangga (RT) sebagai pilar pelayanan pemerintahan desa (BPS 2024).
            </p>
          </div>
          <Badge className="neu-btn-dark text-[#E5CFC0] font-bold text-[9px] sm:text-[10px] w-fit rounded-full px-3 py-1">
            Total 7.254 Jiwa • 7 RW / 43 RT
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(stats.rwBreakdown || []).map((item: any, idx: number) => (
            <div key={idx} className="p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 space-y-1 text-center">
              <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-600/30 px-2.5 py-0.5 rounded-full inline-block">
                {item.rw}
              </span>
              <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{item.rt} RT</h4>
              <p className="text-[10px] text-slate-700 dark:text-slate-400 font-semibold">Pelayanan Warga</p>
            </div>
          ))}
        </div>

        {/* Catatan Konfirmasi Dusun BPS */}
        <div className="p-4 rounded-2xl neu-inset bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-amber-950 dark:text-amber-200 text-xs">
          <Info className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-[11px] sm:text-xs text-amber-950 dark:text-amber-200">Catatan Wilayah Dusun</p>
            <p className="text-[10px] sm:text-[11px] text-amber-900 dark:text-amber-300 leading-relaxed font-medium">
              Publikasi resmi BPS Kabupaten Cilacap (<em>Kecamatan Gandrungmangu Dalam Angka 2025</em>) tidak mencantumkan daftar lengkap nama dusun di Desa Gandrungmangu. Rincian pembagian dusun terkelola secara langsung melalui Pemerintah Desa Gandrungmangu.
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row: Kelompok Umur & Pekerjaan */}
      <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
        <Card className="rounded-[28px] border border-white/60 neu-card-elevated p-5 sm:p-6 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">Kelompok Usia Penduduk</h3>
            <span className="text-[10px] text-slate-800 dark:text-slate-200 font-bold bg-stone-200/80 dark:bg-stone-800/80 px-2 py-0.5 rounded-md">BPS Cilacap</span>
          </div>
          <div className="h-52 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.ageData} layout="vertical" margin={{ left: 5, right: 10, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal vertical={false} stroke="#d5cfc5" />
                <XAxis type="number" tick={{ fontSize: 9, fill: '#334155' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#1e293b', fontWeight: 600 }} width={95} />
                <Tooltip formatter={(value: any) => [`${value} Jiwa`, 'Jumlah']} />
                <Bar dataKey="value" fill="#d97706" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="rounded-[28px] border border-white/60 neu-card-elevated p-5 sm:p-6 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">Mata Pencaharian Utama</h3>
            <span className="text-[10px] text-slate-800 dark:text-slate-200 font-bold bg-stone-200/80 dark:bg-stone-800/80 px-2 py-0.5 rounded-md">Profil Desa</span>
          </div>
          <div className="h-52 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.jobData} layout="vertical" margin={{ left: 5, right: 10, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal vertical={false} stroke="#d5cfc5" />
                <XAxis type="number" tick={{ fontSize: 9, fill: '#334155' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 8.5, fill: '#1e293b', fontWeight: 600 }} width={105} />
                <Tooltip formatter={(value: any) => [`${value} Orang`, 'Jumlah']} />
                <Bar dataKey="value" fill="#0c1913" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Mutasi Penduduk Bulanan */}
      <Card className="rounded-[28px] border border-white/60 neu-card-elevated p-5 sm:p-6 space-y-3">
        <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-1">
          <div>
            <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">Dinamika Mutasi Penduduk</h3>
            <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">Pencatatan kelahiran, kematian, kepindahan, dan kedatangan warga.</p>
          </div>
          <Badge className="neu-btn-dark text-[#E5CFC0] font-bold text-[9px] sm:text-[10px] w-fit rounded-full px-3 py-1">Pembaruan Bulanan</Badge>
        </div>
        <div className="h-52 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats.mutationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#d5cfc5" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#334155', fontWeight: 600 }} />
              <YAxis tick={{ fontSize: 10, fill: '#334155' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '10px', color: '#1e293b', fontWeight: 600 }} />
              <Line type="monotone" dataKey="lahir" stroke="#059669" name="Lahir" strokeWidth={2.5} />
              <Line type="monotone" dataKey="mati" stroke="#dc2626" name="Mati" strokeWidth={2.5} />
              <Line type="monotone" dataKey="datang" stroke="#0284c7" name="Masuk" strokeWidth={2.5} />
              <Line type="monotone" dataKey="pindah" stroke="#d97706" name="Keluar" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

// ==========================================
// 2. TAB PENDIDIKAN
// ==========================================
function PendidikanTab({ data }: { data?: any } = {}) {
  const def = DEFAULT_VILLAGE_STATISTICS.pendidikan!;
  const eduStats = data?.eduStats || def.eduStats;
  const localSchools = data?.localSchools || def.localSchools;
  const kecamatanSchools = data?.kecamatanSchools || def.kecamatanSchools;
  const educationalPillars = data?.educationalPillars || def.educationalPillars;
  const melekHuruf = data?.melekHuruf || def.melekHuruf;
  const wajibBelajar = data?.wajibBelajar || def.wajibBelajar;
  const satuanDasar = data?.satuanDasar || def.satuanDasar;
  const satuanPaud = data?.satuanPaud || def.satuanPaud;
  const bannerTitle = data?.bannerTitle || def.bannerTitle;
  const bannerDesc = data?.bannerDesc || def.bannerDesc;

  const pendingDataItems = [
    'Jumlah satuan pendidikan menurut jenjang dan status sekolah definitif.',
    'Jumlah peserta didik laki-laki dan perempuan pada setiap jenjang.',
    'Peserta didik berkebutuhan khusus & penerima Program Indonesia Pintar (PIP).',
    'Angka kelulusan, melanjutkan pendidikan, atau putus sekolah.',
    'Jumlah guru dan tenaga kependidikan berdasar status kepegawaian.',
    'Kondisi ruang kelas (baik, rusak ringan, sedang, dan rusak berat).',
    'Ketersediaan perpustakaan, laboratorium, UKS, sanitasi, dan akses internet.',
    'Data akreditasi, sekolah inklusif/sehat, prestasi peserta didik & ekstrakurikuler.',
    'Data pendidikan nonformal (PKBM dan program Paket A, Paket B, serta Paket C).',
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Narrative Header Banner */}
      <div className="p-5 sm:p-7 rounded-[28px] bg-gradient-to-r from-[#070b10] via-[#0c141d] to-[#070b10] text-white relative overflow-hidden shadow-xs border border-white/10">
        <div className="relative z-10 space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[2px] bg-[#B09582] shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#E5CFC0]">
              Pembangunan Sumber Daya Manusia & Pendidikan
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-sans font-bold uppercase tracking-tight text-white">
            {bannerTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
            {bannerDesc}
          </p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated-dark border border-white/10 shadow-xs space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-[#E5CFC0] uppercase tracking-wider">Melek Huruf</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-white mt-1">{melekHuruf}</h3>
          <p className="text-[10px] sm:text-xs text-slate-200 mt-0.5 leading-tight font-medium line-clamp-2">Bebas buta aksara</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Wajib Belajar</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-emerald-800 dark:text-emerald-400 mt-1">{wajibBelajar}</h3>
          <p className="text-[10px] sm:text-xs text-emerald-800 dark:text-emerald-400 font-bold mt-0.5 leading-tight line-clamp-2">12 Tahun tuntas</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Pendidikan Dasar</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{satuanDasar}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5 leading-tight line-clamp-2">SDN & MI di Desa</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-blue-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">PAUD & TK</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-blue-800 dark:text-blue-400 mt-1">{satuanPaud}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5 leading-tight line-clamp-2">TK Kasih Ibu & PAUD Al-Amin</p>
        </Card>
      </div>

      {/* Daftar Sekolah di Desa Gandrungmangu */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/60 pb-3">
          <div>
            <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Satuan Pendidikan Teridentifikasi di Desa Gandrungmangu
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
              Lembaga pendidikan formal dan anak usia dini penopang pemenuhan hak belajar masyarakat Desa Gandrungmangu.
            </p>
          </div>
          <Badge className="neu-btn-dark text-[#E5CFC0] font-bold text-[9px] sm:text-[10px] px-3 py-1 rounded-full shrink-0 border border-white/10 self-start sm:self-auto">
            7 Satuan Terdata
          </Badge>
        </div>

        {/* Mobile View: Compact Cards */}
        <div className="block sm:hidden space-y-2">
          {localSchools.map((item: any, idx: number) => (
            <div key={idx} className="p-3.5 neu-inset rounded-2xl border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 border",
                  item.status === 'Negeri' ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-600/40" : "bg-[#DFDFD9]0/10 text-blue-800 dark:text-blue-300 border-blue-300/60 dark:border-blue-600/40"
                )}>
                  {item.status}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300 font-medium pt-0.5">
                <span>{item.jenjang}</span>
                <span className="font-bold text-slate-900 dark:text-white">{item.kategori}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop View: Full Table */}
        <div className="hidden sm:block overflow-x-auto neu-inset rounded-2xl border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 p-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-300/40 dark:border-white/10 text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-bold">Nama Lembaga Pendidikan</th>
                <th className="py-3 px-4 font-bold">Jenjang Pendidikan</th>
                <th className="py-3 px-4 font-bold">Kategori</th>
                <th className="py-3 px-4 font-bold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/50 dark:divide-white/10 text-slate-800 dark:text-slate-300">
              {localSchools.map((item: any, idx: number) => (
                <tr key={idx} className="hover:bg-white/40 dark:hover:bg-white/5 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-950 dark:text-white flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-emerald-800 dark:text-emerald-400 shrink-0" />
                    <span>{item.name}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-300 font-medium">{item.jenjang}</td>
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-300 font-medium">{item.kategori}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={cn(
                      "px-3 py-0.5 rounded-full text-[10px] font-bold border",
                      item.status === 'Negeri' ? "bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border-emerald-600/30" : "bg-[#DFDFD9]0/15 text-blue-900 dark:text-blue-300 border-blue-600/30"
                    )}>
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Catatan Korwilbidik */}
        <div className="p-3.5 sm:p-4 rounded-2xl neu-inset bg-amber-500/10 border border-amber-500/30 dark:bg-amber-950/40 dark:border-amber-700/50 flex items-start gap-2.5 text-amber-950 dark:text-amber-200 text-xs">
          <Info className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <p className="text-[10px] sm:text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
            <strong>Catatan Verifikasi:</strong> Lembaga pendidikan anak usia dini lainnya serta rincian lengkap (NPSN, alamat, jumlah siswa, guru, sarpras) perlu dikonfirmasi kembali melalui data resmi Korwilbidik Kecamatan Gandrungmangu dan Pemerintah Desa Gandrungmangu.
          </p>
        </div>
      </Card>

      {/* Gambaran Pendidikan Kecamatan Gandrungmangu (BPS 2025) */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-stone-200/60 pb-3">
          <div>
            <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Gambaran Pendidikan Kecamatan Gandrungmangu (TA 2024/2025)
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
              Publikasi <em>Kecamatan Gandrungmangu Dalam Angka 2025</em> (BPS Kabupaten Cilacap, Vol. 36).
            </p>
          </div>
          <Badge className="text-slate-800 dark:text-slate-200 bg-stone-200/80 dark:bg-stone-800 font-bold text-[9px] sm:text-[10px] px-3 py-1 rounded-full self-start sm:self-auto border border-stone-300/40 dark:border-white/10">
            Data Agregat Kecamatan
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
          {kecamatanSchools.map((item: any, idx: number) => (
            <div key={idx} className="p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-center space-y-1">
              <span className="text-[10px] text-slate-700 dark:text-slate-300 font-bold block truncate">{item.jenjang}</span>
              <p className="text-xl sm:text-2xl font-sans font-bold text-slate-950 dark:text-white">{item.jumlah} <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Sekolah</span></p>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-2xl neu-inset bg-[#DFDFD9]0/10 border border-blue-500/30 dark:bg-blue-950/40 dark:border-blue-700/50 flex items-start gap-2.5 text-blue-950 dark:text-blue-100 text-xs">
          <Info className="h-4 w-4 text-[#3F624D] dark:text-blue-300 shrink-0 mt-0.5" />
          <p className="text-[10px] sm:text-[11px] text-blue-900 dark:text-blue-200 leading-relaxed font-medium">
            <strong>Peringatan Data Agregat:</strong> Angka sekolah pada tabel di atas merupakan total tingkat Kecamatan Gandrungmangu dan <strong>tidak boleh dianggap sebagai jumlah sekolah yang berada di Desa Gandrungmangu</strong>. Selain sekolah umum, BPS mencatat lembaga keagamaan (RA, MI, MTs, MA) di mana sebagian data tahun ajaran 2024/2025 dalam tabel BPS ditandai belum tersedia.
          </p>
        </div>
      </Card>

      {/* Tingkat Pendidikan Breakdown Penduduk */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <div>
          <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Estimasi Tingkat Pendidikan Terakhir Penduduk
          </h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
            Komposisi jenjang pendidikan warga Desa Gandrungmangu berdasarkan proporsi profil kependudukan (Populasi 7.254 Jiwa).
          </p>
        </div>

        <div className="space-y-3 sm:space-y-4 neu-inset p-4 sm:p-5 rounded-2xl border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60">
          {eduStats.map((item: any, idx: number) => (
            <div key={idx} className="space-y-1 sm:space-y-1.5">
              <div className="flex justify-between text-[10px] sm:text-xs font-bold">
                <span className="text-slate-800 dark:text-slate-200">{item.label}</span>
                <span className="text-slate-950 dark:text-white">{formatNumberId(item.count)} Jiwa ({item.percent}%)</span>
              </div>
              <div className="w-full bg-stone-200/60 h-2 sm:h-2.5 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 4 Pilar Kebijakan Pendidikan */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        {educationalPillars.map((pillar: any, idx: number) => {
          const PillarIcon = pillar.icon || [GraduationCap, Award, Laptop, Users][idx % 4];
          return (
            <Card key={idx} className="rounded-[28px] p-5 neu-card-elevated border border-white/80 space-y-2 hover:border-emerald-500/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-600/30 px-2.5 py-0.5 rounded-full">
                  {pillar.tag}
                </span>
                <PillarIcon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              </div>
              <h4 className="font-sans font-bold uppercase text-slate-900 dark:text-white text-xs sm:text-sm">{pillar.title}</h4>
              <p className="text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{pillar.desc}</p>
            </Card>
          );
        })}
      </div>

      {/* Data Pendidikan yang Perlu Dihimpun / Dilengkapi */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <div>
          <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Agenda Penghimpunan Data Pendidikan Lanjutan
          </h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
            Untuk menyajikan profil pendidikan Desa Gandrungmangu secara presisi dan komprehensif, data berkut terus dihimpun bersama Korwilbidik Gandrungmangu dan Pemerintah Desa:
          </p>
        </div>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {pendingDataItems.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 flex items-start gap-2.5 text-[11px] text-slate-800 dark:text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-medium">{item}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ==========================================
// 3. TAB KESEHATAN
// ==========================================
function KesehatanTab({ data }: { data?: any } = {}) {
  const def = DEFAULT_VILLAGE_STATISTICS.kesehatan!;
  const bpjsPercent = data?.bpjsPercent || def.bpjsPercent;
  const stuntingStatus = data?.stuntingStatus || def.stuntingStatus;
  const posyanduCount = data?.posyanduCount || def.posyanduCount;
  const aksesFaskes = data?.aksesFaskes || def.aksesFaskes;
  const bannerTitle = data?.bannerTitle || def.bannerTitle;
  const bannerDesc = data?.bannerDesc || def.bannerDesc;
  const healthServices = data?.healthServices || def.healthServices;
  const healthInitiatives = data?.healthInitiatives || def.healthInitiatives;

  // Gambaran Fasilitas Kesehatan Kecamatan Gandrungmangu (BPS 2024 / 2025)
  const kecamatanHealthFacilities = [
    { jenis: 'Rumah Sakit', desaMemiliki: 0, satuan: 'Desa', keterangan: 'Tidak ada RS di tingkat kecamatan' },
    { jenis: 'Puskesmas Rawat Inap', desaMemiliki: 1, satuan: 'Desa', keterangan: 'Tersedia di pusat kecamatan' },
    { jenis: 'Puskesmas Tanpa Rawat Inap', desaMemiliki: 4, satuan: 'Desa', keterangan: 'Melayani jejaring desa' },
    { jenis: 'Apotek', desaMemiliki: 6, satuan: 'Desa', keterangan: 'Toko obat / farmasi berizin' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Narrative Header Banner */}
      <div className="p-5 sm:p-7 rounded-[28px] bg-gradient-to-r from-[#070b10] via-[#0c141d] to-[#070b10] text-white relative overflow-hidden shadow-xs border border-white/10">
        <div className="relative z-10 space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[2px] bg-emerald-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-emerald-400">
              Pelayanan Promotif, Preventif & Kesehatan Lingkungan
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-sans font-bold uppercase tracking-tight text-white">
            {bannerTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
            {bannerDesc}
          </p>
        </div>
      </div>

      {/* Top Health Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated-dark border border-white/10 shadow-xs space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-[#E5CFC0] uppercase tracking-wider">BPJS / KIS</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-white mt-1">{bpjsPercent}</h3>
          <p className="text-[10px] sm:text-xs text-slate-200 mt-0.5 font-medium">Jaminan kesehatan warga</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Stunting</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-emerald-800 dark:text-emerald-400 mt-1">{stuntingStatus}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">Konvergensi RDS & PMT</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Posyandu</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{posyanduCount}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">Melayani 43 RT di Gandrungmangu</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Akses Faskes</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{aksesFaskes}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">Ke Puskesmas Gandrungmangu</p>
        </Card>
      </div>

      {/* Gambaran Fasilitas Kesehatan Kecamatan Gandrungmangu (BPS 2024) */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-stone-200/60 pb-3">
          <div>
            <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Gambaran Fasilitas Kesehatan Kecamatan Gandrungmangu (Tahun 2024)
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
              Publikasi BPS Kabupaten Cilacap (<em>Kecamatan Gandrungmangu Dalam Angka 2025</em>, Tabel 4.2.1).
            </p>
          </div>
          <Badge className="text-slate-800 dark:text-slate-200 bg-stone-200/80 dark:bg-stone-800 font-bold text-[9px] sm:text-[10px] px-3 py-1 rounded-full self-start sm:self-auto border border-stone-300/40 dark:border-white/10">
            Data Agregat Kecamatan
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {kecamatanHealthFacilities.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-center space-y-1">
              <span className="text-[10px] text-slate-700 dark:text-slate-300 font-bold block truncate">{item.jenis}</span>
              <p className="text-xl sm:text-2xl font-sans font-bold text-slate-950 dark:text-white">{item.desaMemiliki} <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Desa</span></p>
              <p className="text-[9px] text-slate-600 dark:text-slate-400 font-semibold">{item.keterangan}</p>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-2xl neu-inset bg-[#DFDFD9]0/10 border border-blue-500/30 dark:bg-blue-950/40 dark:border-blue-700/50 flex items-start gap-2.5 text-blue-950 dark:text-blue-100 text-xs">
          <Info className="h-4 w-4 text-[#3F624D] dark:text-blue-300 shrink-0 mt-0.5" />
          <p className="text-[10px] sm:text-[11px] text-blue-900 dark:text-blue-200 leading-relaxed font-medium">
            <strong>Catatan Keterangan BPS:</strong> Angka di atas merupakan jumlah desa di tingkat kecamatan yang memiliki fasilitas sesuai kategori pada tabel BPS, <strong>bukan jumlah fasilitas kesehatan yang berada di Desa Gandrungmangu</strong>.
          </p>
        </div>
      </Card>

      {/* Sarana & Layanan Kesehatan Desa Gandrungmangu */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <div>
          <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Sarana dan Layanan Kesehatan Masyarakat Desa Gandrungmangu
          </h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
            Cakupan layanan kesehatan berbasis komunitas yang diselenggarakan secara berkelanjutan di wilayah desa:
          </p>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {healthServices.map((srv: any, idx: number) => {
            const ServiceIcon = srv.icon || [Users, Heart, Activity, CheckCircle2, ShieldCheck, Stethoscope][idx % 6];
            return (
              <div key={idx} className="p-4 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-600/30 px-2.5 py-0.5 rounded-full">
                    {srv.tag}
                  </span>
                  <ServiceIcon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                </div>
                <h4 className="font-sans font-bold uppercase text-slate-900 dark:text-white text-xs sm:text-sm">{srv.title}</h4>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{srv.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Catatan Verifikasi Pemdes & Instansi Kesehatan */}
        <div className="p-3.5 sm:p-4 rounded-2xl neu-inset bg-amber-500/10 border border-amber-500/30 dark:bg-amber-950/40 dark:border-amber-700/50 flex items-start gap-2.5 text-amber-950 dark:text-amber-200 text-xs">
          <Info className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <p className="text-[10px] sm:text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
            <strong>Catatan Verifikasi:</strong> Informasi detail mengenai nama dan titik lokasi posyandu, praktik mandiri bidan, praktik dokter, apotek, poskesdes, serta jadwal operasional layanan kesehatan khusus Desa Gandrungmangu terus dimutakhirkan melalui koordinasi Pemerintah Desa Gandrungmangu dan instansi kesehatan terkait.
          </p>
        </div>
      </Card>

      {/* 3 Program Inovasi Kesehatan Unggulan */}
      <div className="space-y-3">
        <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          Inisiatif Strategis & Pencegahan Kesehatan Komunitas
        </h3>
        <div className="grid md:grid-cols-3 gap-3 sm:gap-4">
          {healthInitiatives.map((item: any, idx: number) => {
            const InitiativeIcon = item.icon || [Activity, Heart, CheckCircle2][idx % 3];
            return (
              <Card key={idx} className="rounded-[28px] p-5 neu-card-elevated border border-white/80 space-y-2.5 hover:border-emerald-500/40 transition-colors">
                <div className="flex items-center justify-between">
                  <span className={cn("text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border", item.color || "bg-emerald-50 text-emerald-800 border-emerald-200")}>
                    {item.badge}
                  </span>
                  <InitiativeIcon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                </div>
                <h4 className="font-sans font-bold uppercase text-slate-900 dark:text-white text-xs sm:text-sm">{item.title}</h4>
                <p className="text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. TAB SOSIAL
// ==========================================
function SosialTab() {
  const bansosList = [
    { program: 'Program Keluarga Harapan (PKH)', kpm: '480 KPM', desc: 'Bantuan bersyarat bidang kesehatan & pendidikan', budget: 'Kemensos RI' },
    { program: 'Bantuan Pangan Non Tunai (BPNT)', kpm: '640 KPM', desc: 'Penyaluran sembako pangan bergizi', budget: 'Kemensos RI' },
    { program: 'Bantuan Langsung Tunai (BLT Dana Desa)', kpm: '70 KPM', desc: 'Keluarga miskin ekstrem dan lansia tunggal', budget: 'APBDes Gandrungmangu' },
    { program: 'Penerima Bantuan Iuran JKN (PBI-JK)', kpm: '3.850 Jiwa', desc: 'Iuran jaminan kesehatan BPJS gratis', budget: 'Pemerintah Pusat' },
  ];

  const socialPillars = [
    {
      title: 'Modal Sosial & Gotong Royong',
      desc: 'Kehidupan sosial tumbuh dari kebersamaan dan kepedulian yang mengakar kuat. Menjadi modal sosial penting dalam mendukung pemerintahan, kebersihan lingkungan, dan ketertiban desa.',
      tag: 'Kearifan Lokal',
      icon: HandHeart,
    },
    {
      title: 'Partisipasi Lembaga & Tokoh Masyarakat',
      desc: 'Sinergi aktif Pemerintah Desa, BPD, LKD, tokoh agama, tokoh masyarakat, pemuda (Karang Taruna), perempuan (PKK), serta kelompok warga dalam menjaga keharmonisan.',
      tag: 'Partisipatif',
      icon: Users,
    },
    {
      title: 'Pemberdayaan Inklusif & Kelompok Rentan',
      desc: 'Menciptakan masyarakat yang peduli terhadap kelompok yang membutuhkan perhatian (lansia, disabilitas, dhuafa), peningkatan kapasitas warga, serta penguatan peran perempuan.',
      tag: 'Inklusif',
      icon: Heart,
    },
    {
      title: 'Keamanan Lingkungan (Satkamling 43 RT)',
      desc: 'Ronda malam terpadu di seluruh Pos Ronda/Satkamling aktif untuk menjaga ketenteraman, ketertiban umum, dan kesiapsiagaan sosial warga di 7 RW dan 43 RT Desa Gandrungmangu.',
      tag: 'Keamanan 100%',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Narrative Header Banner */}
      <div className="p-5 sm:p-7 rounded-[28px] bg-gradient-to-r from-[#070b10] via-[#0c141d] to-[#070b10] text-white relative overflow-hidden shadow-xs border border-white/10">
        <div className="relative z-10 space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[2px] bg-blue-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-400">
              Kebersamaan, Gotong Royong & Ketahanan Sosial
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-sans font-bold uppercase tracking-tight text-white">
            Sosial dan Kemasyarakatan
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
            Kehidupan sosial Desa Gandrungmangu tumbuh dari semangat kebersamaan, kepedulian, dan gotong royong yang menjadi modal sosial utama desa. Pembangunan sosial diarahkan mewujudkan masyarakat yang inklusif, harmonis, serta tangguh menghadapi berbagai dinamika sosial.
          </p>
        </div>
      </div>

      {/* Overview Cards: Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated-dark border border-white/10 shadow-xs space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-[#E5CFC0] uppercase tracking-wider">Penerima Bantuan</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-white mt-1">1.190</h3>
          <p className="text-[10px] sm:text-xs text-slate-200 mt-0.5 leading-tight font-medium">KPM Terdata di DTKS Kemensos</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Lembaga Kemasyarakatan</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">6 LKD</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5 leading-tight">PKK, Karang Taruna, BPD, RT/RW</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Keamanan Satkamling</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-emerald-800 dark:text-emerald-400 mt-1">100%</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5 leading-tight">Aktif di seluruh 43 RT</p>
        </Card>
      </div>

      {/* 4 Pilar Sosial Kemasyarakatan */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        {socialPillars.map((item, idx) => (
          <Card key={idx} className="rounded-[28px] p-5 neu-card-elevated border border-white/80 space-y-2 hover:border-blue-400/80 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300 bg-[#DFDFD9]0/15 border border-blue-600/30 px-2.5 py-0.5 rounded-full">
                {item.tag}
              </span>
              <item.icon className="h-4 w-4 text-[#3F624D] dark:text-blue-400" />
            </div>
            <h4 className="font-sans font-bold uppercase text-slate-900 dark:text-white text-xs sm:text-sm">{item.title}</h4>
            <p className="text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{item.desc}</p>
          </Card>
        ))}
      </div>

      {/* Tabel Bantuan Sosial */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <div>
          <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">Penyaluran Program Jaring Pengaman Sosial</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">Program bansos resmi terverifikasi DTKS Kemensos di Gandrungmangu.</p>
        </div>

        {/* Mobile View: Compact Cards (Zero Horizontal Scroll) */}
        <div className="block sm:hidden space-y-2">
          {bansosList.map((item, idx) => (
            <div key={idx} className="p-3.5 neu-inset rounded-2xl border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-xs text-slate-900 dark:text-white truncate">{item.program}</span>
                <span className="font-bold text-emerald-800 dark:text-emerald-400 text-xs shrink-0">{item.kpm}</span>
              </div>
              <p className="text-[11px] text-slate-700 dark:text-slate-300 font-medium leading-snug">{item.desc}</p>
              <div className="pt-1 flex items-center justify-between text-[10px]">
                <span className="text-slate-700 dark:text-slate-300 font-semibold">Sumber Anggaran:</span>
                <span className="bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border border-emerald-600/30 px-2.5 py-0.5 rounded-full font-bold">{item.budget}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop View: Full Table */}
        <div className="hidden sm:block overflow-x-auto neu-inset rounded-2xl border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 p-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-300/40 dark:border-white/10 text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-bold">Nama Program</th>
                <th className="py-3 px-4 font-bold">Deskripsi Manfaat</th>
                <th className="py-3 px-4 font-bold text-center">Penerima</th>
                <th className="py-3 px-4 font-bold text-right">Sumber Anggaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/50 dark:divide-white/10 text-slate-800 dark:text-slate-300">
              {bansosList.map((item, idx) => (
                <tr key={idx} className="hover:bg-white/40 dark:hover:bg-white/5 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-950 dark:text-white text-xs">
                    {item.program}
                  </td>
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-300 font-medium">{item.desc}</td>
                  <td className="py-3.5 px-4 text-center font-bold text-emerald-800 dark:text-emerald-400">{item.kpm}</td>
                  <td className="py-3.5 px-4 text-right">
                    <span className="bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border border-emerald-600/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold">{item.budget}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ==========================================
// 5. TAB EKONOMI
// ==========================================
function EkonomiTab({ data }: { data?: any } = {}) {
  const def = DEFAULT_VILLAGE_STATISTICS.ekonomi!;
  const pertanianPercent = data?.pertanianPercent || def.pertanianPercent;
  const padiTahunanTon = data?.padiTahunanTon || def.padiTahunanTon;
  const umkmCount = data?.umkmCount || def.umkmCount;
  const bumdesName = data?.bumdesName || def.bumdesName;
  const bumdesSubtitle = data?.bumdesSubtitle || def.bumdesSubtitle;
  const bumdesUnits = data?.bumdesUnits || def.bumdesUnits;
  const komoditas = data?.komoditas || def.komoditas;
  const ternak = data?.ternak || def.ternak;
  const peluangDesc = data?.peluangDesc || def.peluangDesc;
  const bannerTitle = data?.bannerTitle || def.bannerTitle;
  const bannerDesc = data?.bannerDesc || def.bannerDesc;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Narrative Header Banner */}
      <div className="p-5 sm:p-7 rounded-[28px] bg-gradient-to-r from-[#070b10] via-[#0c141d] to-[#070b10] text-white relative overflow-hidden shadow-xs border border-white/10">
        <div className="relative z-10 space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[2px] bg-[#B09582] shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#E5CFC0]">
              Pertanian, Peternakan, Perkebunan, UMKM & BUMDes
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-sans font-bold uppercase tracking-tight text-white">
            {bannerTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
            {bannerDesc}
          </p>
        </div>
      </div>

      {/* Top Economic Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated-dark border border-white/10 shadow-xs space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-[#E5CFC0] uppercase tracking-wider">Pertanian</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-white mt-1">{pertanianPercent}</h3>
          <p className="text-[10px] sm:text-xs text-slate-200 mt-0.5 font-medium">Sektor utama penopang</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Padi Tahunan</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{padiTahunanTon}</h3>
          <p className="text-[10px] sm:text-xs text-emerald-800 dark:text-emerald-400 font-bold mt-0.5">Sawah produktif desa</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">UMKM Terdata</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{umkmCount}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">Usaha mikro & toko warga</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">BUMDes</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-emerald-800 dark:text-emerald-400 mt-1 truncate">{bumdesName}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5 truncate">{bumdesSubtitle}</p>
        </Card>
      </div>

      {/* Program Unggulan BUMDes Mitra Sari Nusantara */}
      <Card className="rounded-[28px] p-5 sm:p-7 neu-card-elevated border border-white/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/60 pb-3">
          <div>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-600/30 px-3 py-1 rounded-full">
              Kelembagaan Ekonomi Desa Resmi
            </span>
            <h3 className="text-base sm:text-xl font-sans font-bold uppercase text-slate-900 dark:text-white mt-2">
              {bumdesName} — Motor Kemandirian Ekonomi & Ketahanan Pangan
            </h3>
          </div>
          <Badge className="neu-btn-dark text-[#E5CFC0] font-bold text-[10px] px-3 py-1 rounded-full self-start sm:self-auto border border-white/10">
            Monitoring Ketahanan Pangan 2026
          </Badge>
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-xs text-slate-700 dark:text-slate-300">
          {bumdesUnits.map((unit: any, idx: number) => {
            const UnitIcon = idx === 0 ? Sprout : Store;
            return (
              <div key={idx} className="p-4 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 space-y-2">
                <h4 className="font-sans font-bold uppercase text-slate-900 dark:text-white text-xs sm:text-sm flex items-center gap-2">
                  <UnitIcon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" /> {unit.title}
                </h4>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                  {unit.desc}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Komoditas & Peternakan */}
      <div className="grid md:grid-cols-2 gap-3 sm:gap-6">
        <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
          <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2">
            <Sprout className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            Komoditas Pertanian, Perkebunan & Pangan
          </h3>
          <div className="space-y-2.5 sm:space-y-3">
            {komoditas.map((item: any, idx: number) => (
              <div key={idx} className="flex justify-between items-center p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-[10px] sm:text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                  <p className="text-[9px] text-slate-600 dark:text-slate-400 font-semibold">Estimasi: {item.area}</p>
                </div>
                <span className="font-bold text-emerald-900 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-600/30 px-2.5 py-0.5 rounded-full shrink-0">{item.yield}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
          <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2">
            <Store className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            Populasi Peternakan Warga & BUMDes
          </h3>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-center">
                <p className="text-[8px] min-[380px]:text-[9px] sm:text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">Sapi</p>
                <p className="text-base min-[380px]:text-lg sm:text-xl font-sans font-bold text-slate-950 dark:text-white mt-0.5 sm:mt-1">{ternak?.sapi ?? 260}</p>
                <p className="text-[8px] min-[380px]:text-[9px] sm:text-[10px] text-slate-600 dark:text-slate-400 font-bold">Ekor</p>
              </div>
              <div className="p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-center">
                <p className="text-[8px] min-[380px]:text-[9px] sm:text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">Kambing</p>
                <p className="text-base min-[380px]:text-lg sm:text-xl font-sans font-bold text-slate-950 dark:text-white mt-0.5 sm:mt-1">{ternak?.kambing ?? 940}</p>
                <p className="text-[8px] min-[380px]:text-[9px] sm:text-[10px] text-slate-600 dark:text-slate-400 font-bold">Ekor</p>
              </div>
              <div className="p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-center">
                <p className="text-[8px] min-[380px]:text-[9px] sm:text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">Unggas</p>
                <p className="text-base min-[380px]:text-lg sm:text-xl font-sans font-bold text-slate-950 dark:text-white mt-0.5 sm:mt-1">{ternak?.unggas ?? '14K+'}</p>
                <p className="text-[8px] min-[380px]:text-[9px] sm:text-[10px] text-slate-600 dark:text-slate-400 font-bold">Ekor</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl neu-inset border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-950/40 dark:border-emerald-700/50 space-y-1.5">
              <h4 className="font-sans font-bold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 text-xs sm:text-sm">Peluang Nilai Tambah Ekonomi Desa</h4>
              <p className="text-[11px] sm:text-xs text-emerald-900 dark:text-emerald-300 leading-relaxed font-medium">
                {peluangDesc}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Catatan Statistik Pertanian BPS */}
      <div className="p-3.5 sm:p-4 rounded-2xl neu-inset bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-amber-950 text-xs">
        <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-[10px] sm:text-[11px] text-amber-900 leading-relaxed font-medium">
          <strong>Catatan Rujukan BPS:</strong> Publikasi <em>Kecamatan Gandrungmangu Dalam Angka 2025</em> memuat statistik pertanian dan perekonomian pada tingkat kecamatan. Angka agregat kecamatan tidak dapat langsung digunakan sebagai angka produksi atau potensi ekonomi Desa Gandrungmangu secara spesifik. Luas lahan pertanian, komoditas utama, hasil panen, dan kelompok tani di atas mengacu pada estimasi luasan produktif lokal dan konfirmasi Pemdes Gandrungmangu.
        </p>
      </div>
    </div>
  );
}

// ==========================================
// 6. TAB PEMBANGUNAN DESA
// ==========================================
function PembangunanTab({ data }: { data?: any } = {}) {
  const def = DEFAULT_VILLAGE_STATISTICS.pembangunan!;
  const jalanDesaPanjang = data?.jalanDesaPanjang || def.jalanDesaPanjang;
  const aksesKabupaten = data?.aksesKabupaten || def.aksesKabupaten;
  const transportasiDarat = data?.transportasiDarat || def.transportasiDarat;
  const pjuTitik = data?.pjuTitik || def.pjuTitik;
  const bannerTitle = data?.bannerTitle || def.bannerTitle;
  const bannerDesc = data?.bannerDesc || def.bannerDesc;
  const catatanAksesibilitas = data?.catatanAksesibilitas || def.catatanAksesibilitas;
  const tenDirections = data?.tenDirections || def.tenDirections;
  const prioritasInfrastruktur = data?.prioritasInfrastruktur || def.prioritasInfrastruktur;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Narrative Header Banner */}
      <div className="p-5 sm:p-7 rounded-[28px] bg-gradient-to-r from-[#070b10] via-[#0c141d] to-[#070b10] text-white relative overflow-hidden shadow-xs border border-white/10">
        <div className="relative z-10 space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[2px] bg-[#B09582] shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#E5CFC0]">
              Partisipatif, Transparan, Berkelanjutan & Tepat Kebutuhan
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-sans font-bold uppercase tracking-tight text-white">
            {bannerTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
            {bannerDesc}
          </p>
        </div>
      </div>

      {/* Overview Indikator Akses & Pembangunan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated-dark border border-white/10 shadow-xs space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-[#E5CFC0] uppercase tracking-wider">Jalan Desa</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-white mt-1">{jalanDesaPanjang}</h3>
          <p className="text-[10px] sm:text-xs text-slate-200 mt-0.5 font-medium">Konektivitas 7 RW</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Akses Kabupaten</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{aksesKabupaten}</h3>
          <p className="text-[10px] sm:text-xs text-emerald-800 dark:text-emerald-400 font-bold mt-0.5">Ke ibu kota Kab. Cilacap</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Transportasi Darat</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{transportasiDarat}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">14 desa terhubung (BPS)</p>
        </Card>

        <Card className="rounded-[28px] p-4 sm:p-5 neu-card-elevated border border-white/80 space-y-1 hover:border-emerald-500/40 transition-colors">
          <p className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Penerangan Jalan</p>
          <h3 className="text-xl sm:text-3xl font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-1">{pjuTitik}</h3>
          <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">PJU di 7 RW & 43 RT</p>
        </Card>
      </div>

      {/* Catatan BPS Aksesibilitas & Transportasi */}
      <div className="p-3.5 sm:p-4 rounded-2xl neu-inset bg-[#DFDFD9]0/10 border border-blue-500/30 dark:bg-blue-950/40 dark:border-blue-700/50 flex items-start gap-2.5 text-blue-950 dark:text-blue-100 text-xs">
        <Info className="h-4 w-4 text-[#3F624D] dark:text-blue-300 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-[11px] sm:text-xs text-blue-950 dark:text-blue-100">Infrastruktur, Transportasi & Aksesibilitas Wilayah (BPS 2024)</p>
          <p className="text-[10px] sm:text-[11px] text-blue-900 dark:text-blue-200 leading-relaxed font-medium">
            {catatanAksesibilitas}
          </p>
        </div>
      </div>

      {/* 10 Arah Pembangunan Desa Gandrungmangu */}
      <Card className="rounded-[28px] p-5 sm:p-7 neu-card-elevated border border-white/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-stone-200/60 pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              10 Arah Kebijakan Pembangunan Desa Gandrungmangu
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
              Pilar komprehensif mewujudkan Desa Gandrungmangu yang maju, mandiri, berkarakter, dan sejahtera.
            </p>
          </div>
          <Badge className="neu-btn-dark text-[#E5CFC0] font-bold text-[10px] px-3 py-1 rounded-full self-start sm:self-auto border border-white/10">
            Roadmap RPJMDes
          </Badge>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-1">
          {tenDirections.map((dir: any) => (
            <div key={dir.no} className="p-3.5 sm:p-4 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 space-y-1 hover:border-emerald-500/40 transition-colors">
              <div className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-[#0B0C0B] text-[#E5CFC0] font-sans font-bold text-[10px] flex items-center justify-center shrink-0">
                  {dir.no}
                </span>
                <h4 className="font-sans font-bold uppercase text-slate-900 dark:text-white text-xs sm:text-sm">
                  {dir.title}
                </h4>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 leading-relaxed pl-7 font-medium">
                {dir.desc}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Program Pembangunan Prioritas */}
      <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
        <h3 className="text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">Capaian Infrastruktur & Fasilitas Publik</h3>
        <div className="grid md:grid-cols-2 gap-3 sm:gap-4">
          {prioritasInfrastruktur.map((item: any, idx: number) => (
            <div key={idx} className="p-4 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-600/30 px-2.5 py-0.5 rounded-full">
                  {item.tag}
                </span>
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> {item.status}
                </span>
              </div>
              <h4 className="font-sans font-bold uppercase text-slate-900 dark:text-white text-xs sm:text-sm">{item.title}</h4>
              <p className="text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{item.desc}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ==========================================
// 7. TAB SDGS DESA (18 GOL PEMBANGUNAN)
// ==========================================
function SDGsTab({ data }: { data?: any } = {}) {
  const def = DEFAULT_VILLAGE_STATISTICS.sdgs!;
  const skorTotal = data?.skorTotal ?? def.skorTotal;
  const bannerTitle = data?.bannerTitle || `Skor SDGs Desa: ${skorTotal}`;
  const bannerDesc = data?.bannerDesc || def.bannerDesc;
  const sdgsGoals = data?.goals || def.goals;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Banner SDGs */}
      <div className="p-5 sm:p-7 rounded-[28px] bg-gradient-to-r from-[#070b10] via-[#0c141d] to-[#070b10] text-white relative overflow-hidden shadow-xs border border-white/10">
        <div className="relative z-10 max-w-2xl space-y-2 sm:space-y-3">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[2px] bg-[#B09582] shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#E5CFC0]">
              18 Tujuan Pembangunan Berkelanjutan (SDGs Desa)
            </span>
          </div>
          <h2 className="text-lg sm:text-2xl md:text-3xl font-sans font-bold uppercase tracking-tight text-white">
            {bannerTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
            {bannerDesc}
          </p>
        </div>
      </div>

      {/* 18 Goals Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {sdgsGoals.map((g: any) => (
          <div
            key={g.no}
            className="p-4 sm:p-5 rounded-2xl neu-card-elevated border border-white/80 hover:border-emerald-500/40 transition-all flex flex-col justify-between min-h-[140px] space-y-3 relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span
                className="h-6 w-6 sm:h-7 sm:w-7 rounded-lg text-white font-sans font-bold text-xs flex items-center justify-center shrink-0 shadow-xs"
                style={{ backgroundColor: g.color }}
              >
                {g.no}
              </span>
              <span className="text-[8px] min-[380px]:text-[9px] sm:text-[10px] font-bold text-slate-800 dark:text-slate-200 bg-stone-300/70 dark:bg-stone-800 px-2.5 py-0.5 rounded-full truncate max-w-[85px] sm:max-w-none text-center">
                {g.status}
              </span>
            </div>

            <h4 className="font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white text-xs sm:text-sm leading-snug line-clamp-2">
              {g.title}
            </h4>

            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[9px] sm:text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-300 text-[8px] sm:text-[10px] uppercase tracking-wider font-bold">Capaian</span>
                <span className="text-slate-950 dark:text-white font-sans font-bold">{g.score}%</span>
              </div>
              <div className="w-full bg-stone-200/60 h-2 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${g.score}%`, backgroundColor: g.color }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 8. TAB INDEKS DESA (STATUS: DESA MANDIRI)
// ==========================================
interface DimensiMeta {
  id: string;
  no: number;
  name: string;
  fullName: string;
  icon: any;
  scoreAvg: number;
  status: string;
  badgeClass: string;
  starIcon: string;
  desc: string;
  totalIndicators: number;
  color: string;
}

interface IndikatorRecord {
  dimensiId: string;
  dimensiNo: number;
  dimensiName: string;
  no: number;
  indicator: string;
  achievement: string;
  score: number;
}

const DIMENSION_ICONS: Record<number, any> = {
  1: GraduationCap,
  2: Activity,
  3: HandHeart,
  4: TrendingUp,
  5: Sprout,
  6: Building2,
  7: Scale,
};

function IndeksTab({ data }: { data?: any } = {}) {
  const { toast } = useToast();
  const [activeSubView, setActiveSubView] = useState<'dashboard' | 'indikator' | 'strategis'>('dashboard');
  const [selectedDimensiFilter, setSelectedDimensiFilter] = useState<string>('all');
  const [selectedScoreFilter, setSelectedScoreFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const def = DEFAULT_VILLAGE_STATISTICS.indeks!;
  const statusMandiri = data?.status || def.status;
  const rawDims = data?.dimensions || def.dimensions;

  // 7 Dimensi Indeks Desa
  const dimensions: DimensiMeta[] = useMemo(() => {
    return rawDims.map((d: any) => ({
      ...d,
      icon: DIMENSION_ICONS[d.no] || Award,
      fullName: d.fullName || `Dimensi ${d.name}`,
    }));
  }, [rawDims]);

  // 127 Rincian Indikator Lengkap
  const allIndicators: IndikatorRecord[] = [
    // 1. DIMENSI PENDIDIKAN (13 Indikator)
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 1, indicator: 'Keberadaan PAUD/TK/Sederajat', achievement: 'Tersedia ≥ 5 unit', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 2, indicator: 'Akses Menuju PAUD/TK/Sederajat', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 3, indicator: 'APM PAUD/TK (3–6 Tahun)', achievement: '>80% – 100%', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 4, indicator: 'Akses Menuju SD/MI/Sederajat', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 5, indicator: 'APM SD/MI (7–12 Tahun)', achievement: '>80% – 100%', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 6, indicator: 'Akses Menuju SMP/MTs/Sederajat', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 7, indicator: 'APM SMP/MTs (13–15 Tahun)', achievement: '>80% – 100%', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 8, indicator: 'Akses Menuju SMA/SMK/MA/Sederajat', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 9, indicator: 'APM SMA/SMK (16–18 Tahun)', achievement: '>80% – 100%', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 10, indicator: 'Pusat Keterampilan / Pelatihan Non-Formal', achievement: 'Tersedia', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 11, indicator: 'Penyerapan Angkatan Kerja di Pelatihan', achievement: 'Melibatkan ≥ 50% angkatan kerja belum bekerja', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 12, indicator: 'Taman Bacaan / Perpustakaan Desa', achievement: 'Tersedia', score: 5 },
    { dimensiId: '1', dimensiNo: 1, dimensiName: 'Pendidikan', no: 13, indicator: 'Operasional Perpustakaan Desa', achievement: 'Buka 6–7 hari seminggu', score: 5 },

    // 2. DIMENSI KESEHATAN & SANITASI (30 Indikator)
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 1, indicator: 'Akses Menuju Sarana Kesehatan', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 2, indicator: 'Ketersediaan Pustu / Poskesdes / Polindes', achievement: 'Tersedia Poskesdes/Polindes', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 3, indicator: 'Akses Menuju Pustu/Poskesdes', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 4, indicator: 'Ketersediaan Fasilitas Posyandu', achievement: 'Tersedia', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 5, indicator: 'Aktivitas Rutin Posyandu', achievement: 'Aktif ≥ 8 kali per tahun', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 6, indicator: 'Akses Menuju Posyandu', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 7, indicator: 'Ketersediaan Tenaga Dokter', achievement: 'Tersedia di desa', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 8, indicator: 'Jam Praktik / Operasional Dokter', achievement: '> 1 kali seminggu', score: 3 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 9, indicator: 'Sumber Layanan Dokter', achievement: 'Yayasan / Swasta / Mandiri', score: 3 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 10, indicator: 'Transportasi Penunjang ke Dokter', achievement: 'Tersedia', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 11, indicator: 'Ketersediaan Tenaga Bidan', achievement: 'Tersedia di desa', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 12, indicator: 'Jam Operasional Bidan', achievement: '> 1 kali seminggu', score: 3 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 13, indicator: 'Sumber Layanan Bidan', achievement: 'Pemerintah (Puskesmas/Poskesdes)', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 14, indicator: 'Transportasi Penunjang ke Bidan', achievement: 'Tersedia', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 15, indicator: 'Ketersediaan Tenaga Kesehatan (Nakes) Lain', achievement: 'Tersedia', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 16, indicator: 'Operasional Nakes Lain', achievement: 'Tidak terjadwal tetap', score: 1 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 17, indicator: 'Sumber Layanan Nakes Lain', achievement: 'Pemerintah', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 18, indicator: 'Transportasi Penunjang ke Nakes', achievement: 'Tersedia', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 19, indicator: 'Cakupan Kepesertaan BPJS Kesehatan', achievement: '>60% – 80% penduduk', score: 4 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 20, indicator: 'Edukasi & Sosialisasi JKN/BPJS', achievement: 'Terlaksana aktif', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 21, indicator: 'Kontinuitas Pasokan Air Minum', achievement: 'Tersedia setiap hari', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 22, indicator: 'Ketercakupan Air Bersih Warga', achievement: '100% warga terlayani', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 23, indicator: 'Kemudahan Akses Air Minum', achievement: 'Sedang (kombinasi PDAM & sumur gali terlindung)', score: 3 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 24, indicator: 'Kualitas Fisik Air Minum', achievement: 'Layak (tidak berbau, berwarna, dan berasa)', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 25, indicator: 'Kondisi Rumah Tidak Layak Huni (RTLH)', achievement: 'Rendah (0% – 20%)', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 26, indicator: 'Kepemilikan Jamban Sehat Mandiri', achievement: 'Sebagian besar keluarga (≥ 50%)', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 27, indicator: 'Kondisi Keberfungsian Jamban', achievement: 'Berfungsi baik', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 28, indicator: 'Tangki Septik (Septic Tank)', achievement: 'Menggunakan tangki perorangan/individu', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 29, indicator: 'Keberfungsian Tangki Septik', achievement: 'Berfungsi baik', score: 5 },
    { dimensiId: '2', dimensiNo: 2, dimensiName: 'Kesehatan & Sanitasi', no: 30, indicator: 'Pengelolaan Limbah Cair RT (SPAL)', achievement: 'Tersedia saluran / sumur resapan khusus', score: 5 },

    // 3. DIMENSI SOSIAL, BUDAYA, & KEAMANAN (15 Indikator)
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 1, indicator: 'Pelestarian Tradisi & Kearifan Lokal', achievement: 'Ada, aktif menjadi identitas desa', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 2, indicator: 'Keragaman Tradisi yang Dipertahankan', achievement: '> 3 ragam seni/budaya/kearifan', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 3, indicator: 'Budaya Gotong Royong', achievement: 'Berjalan aktif', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 4, indicator: 'Frekuensi Kerja Bakti / Gotong Royong', achievement: '1–2 kali per bulan', score: 3 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 5, indicator: 'Partisipasi Warga dalam Gotong Royong', achievement: 'Tinggi (≥ 50% warga hadir)', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 6, indicator: 'Kegiatan Olahraga Masyarakat', achievement: '2–3 kali per bulan', score: 3 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 7, indicator: 'Mediasi dan Penyelesaian Konflik', achievement: 'Diselesaikan secara musyawarah mufakat / damai', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 8, indicator: 'Peran Penengah: Babinsa/Bhabinkamtibmas', achievement: 'Aktif', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 9, indicator: 'Peran Penengah: Pemerintah Desa', achievement: 'Aktif', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 10, indicator: 'Peran Penengah: Tokoh Masyarakat', achievement: 'Aktif', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 11, indicator: 'Peran Penengah: Tokoh Agama', achievement: 'Aktif', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 12, indicator: 'Keberadaan Satkamling / Pos Ronda', achievement: 'Tersedia', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 13, indicator: 'Intensitas Ronda Satkamling', achievement: 'Rutin > 3 kali per minggu', score: 5 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 14, indicator: 'Kondisi Prasarana Olahraga Desa', achievement: 'Rusak parah (prioritas pemugaran)', score: 2 },
    { dimensiId: '3', dimensiNo: 3, dimensiName: 'Sosial Budaya', no: 15, indicator: 'Kondisi Ruang Terbuka Hijau / Publik', achievement: 'Rusak parah (prioritas pemugaran)', score: 2 },

    // 4. DIMENSI PENGUATAN EKONOMI DESA (30 Indikator)
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 1, indicator: 'Diversifikasi Sektor Perekonomian', achievement: '> 2 sektor usaha riil', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 2, indicator: 'Geliat Produksi Barang & Jasa', achievement: 'Aktif menghasilkan produk lokal', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 3, indicator: 'Komoditas / Produk Unggulan Desa', achievement: 'Tersedia produk unggulan', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 4, indicator: 'Jangkauan Pasar Produk Desa', achievement: 'Lokal (masih di lingkup desa)', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 5, indicator: 'Perlindungan Merek / HKI Produk Unggulan', achievement: 'Belum memiliki izin edar/merek paten', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 6, indicator: 'Nilai Ekonomi Kearifan Tradisi', achievement: 'Berhasil membuka peluang nafkah masyarakat', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 7, indicator: 'Kerjasama Antar Desa (BKAD)', achievement: 'Sudah terlaksana', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 8, indicator: 'Kemitraan Usaha dengan Pihak Ketiga', achievement: 'Belum ada kemitraan terjalin', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 9, indicator: 'Keberadaan Bangunan Pasar Tradisional', achievement: 'Belum ada pasar desa fisik', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 10, indicator: 'Aksesibilitas Menuju Pasar Terdekat', achievement: 'Akses sedang', score: 3 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 11, indicator: 'Toko Kelontong / Kios Perdagangan', achievement: 'Tersedia merata', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 12, indicator: 'Akses ke Pusat Pertokoan', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 13, indicator: 'Rumah Makan / Warung Makan', achievement: 'Tersedia merata', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 14, indicator: 'Akses ke Warung Makan', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 15, indicator: 'Fasilitas Penginapan / Homestay', achievement: 'Belum tersedia di desa', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 16, indicator: 'Akses ke Tempat Penginapan Luar Desa', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 17, indicator: 'Jasa Pengiriman Barang & Logistik', achievement: 'Tersedia agen pos/ekspedisi', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 18, indicator: 'Akses Menuju Agen Logistik', achievement: 'Sangat Mudah', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 19, indicator: 'Badan Usaha Milik Desa (BUM Desa)', achievement: 'Beroperasi aktif', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 20, indicator: 'Legalitas Hukum BUM Desa', achievement: 'Terdaftar Berbadan Hukum Kemenkumham', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 21, indicator: 'Jam Kerja Operasional BUM Desa', achievement: 'Buka > 5 hari seminggu', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 22, indicator: 'Lembaga Keuangan Non-BUMDes', achievement: 'Tersedia lembaga simpan pinjam/ekonomi', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 23, indicator: 'Koperasi Unit Desa (KUD)', achievement: 'Tidak tersedia', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 24, indicator: 'Ekosistem UMKM Warga', achievement: 'Tumbuh aktif', score: 5 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 25, indicator: 'Fasilitas Kantor Bank Resmi', achievement: 'Belum memiliki kantor kas/cabang pembantu', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 26, indicator: 'Layanan Transaksi Perbankan', achievement: 'Belum tersedia di desa', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 27, indicator: 'Fasilitas Kredit Usaha Rakyat (KUR)', achievement: 'Belum tersedia agen resmi KUR di desa', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 28, indicator: 'Penyaluran Kredit KKP-E', achievement: 'Belum terfasilitasi', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 29, indicator: 'Penyaluran Kredit Usaha Kecil (KUK)', achievement: 'Belum terfasilitasi', score: 1 },
    { dimensiId: '4', dimensiNo: 4, dimensiName: 'Ekonomi Desa', no: 30, indicator: 'Saluran Pembiayaan Alternatif', achievement: 'Lembaga informal/belum tersertifikasi', score: 1 },

    // 5. DIMENSI LINGKUNGAN HIDUP & KEBENCANAAN (13 Indikator)
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 1, indicator: 'Konservasi & Daya Tarik Wisata Alam', achievement: 'Belum dikembangkan secara terstruktur', score: 1 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 2, indicator: 'Payung Regulasi (Perdes) Lingkungan', achievement: 'Belum disahkan', score: 1 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 3, indicator: 'Gerakan Hijau Berbasis Adat/Kearifan', achievement: 'Belum ada kegiatan spesifik', score: 1 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 4, indicator: 'Energi Baru Terbarukan (EBT / Surya / Biogas)', achievement: 'Belum dimanfaatkan', score: 1 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 5, indicator: 'Tempat Penampungan Sampah (TPS)', achievement: 'Tersedia sarana TPS terpadu', score: 5 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 6, indicator: 'Pemilahan & Pengolahan Sampah', achievement: 'Berjalan di tingkat desa', score: 5 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 7, indicator: 'Nilai Ekonomi Pengolahan Sampah', achievement: 'Sampah diolah menjadi produk bernilai', score: 5 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 8, indicator: 'Rekam Jejak Pencemaran Tanah/Air', achievement: '0 kasus (Bebas pencemaran)', score: 5 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 9, indicator: 'Dokumen & Sistem Peta Rawan Bencana', achievement: 'Data, indeks, dan peta risiko lengkap', score: 5 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 10, indicator: 'Rambu Evakuasi & Sarana Mitigasi', achievement: 'Tersedia jalur evakuasi & peringatan dini', score: 5 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 11, indicator: 'Jalur Akses Menuju Jalur/Posko Evakuasi', achievement: 'Sangat Sulit diakses', score: 1 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 12, indicator: 'Kebijakan & Alokasi Anggaran Kebencanaan', achievement: 'Termuat dalam APBDes & teralisasi', score: 5 },
    { dimensiId: '5', dimensiNo: 5, dimensiName: 'Lingkungan & Bencana', no: 13, indicator: 'Pos Komando Siaga & Perlengkapan Bencana', achievement: 'Posko siap siaga dan alat keselamatan lengkap', score: 5 },

    // 6. DIMENSI AKSESIBILITAS & SARANA TRANSPORTASI (10 Indikator)
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 1, indicator: 'Material Permukaan Jalan Utama', achievement: 'Aspal / Beton semen cor', score: 5 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 2, indicator: 'Kondisi Permukaan Jalan', achievement: 'Rusak sedang (lancar dilalui motor & mobil)', score: 4 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 3, indicator: 'Fasilitas Tiang PJU Jalan Utama', achievement: 'Terpasang merata', score: 5 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 4, indicator: 'Suplai Tenaga Listrik untuk PJU', achievement: 'Belum teraliri arus listrik secara optimal', score: 1 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 5, indicator: 'Ketersediaan Angkutan Umum Perdesaan', achievement: 'Tersedia angkutan desa/trayek', score: 5 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 6, indicator: 'Jadwal Trayek Angkutan Umum', achievement: 'Aktif 4–6 hari per minggu', score: 4 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 7, indicator: 'Sambungan Jaringan Listrik Rumah', achievement: 'Menjangkau mayoritas rumah tangga (>50%)', score: 5 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 8, indicator: 'Keandalan Aliran Daya Listrik PLN', achievement: 'Nyala penuh 24 jam (>12 jam sehari)', score: 5 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 9, indicator: 'Kualitas Sinyal Telekomunikasi', achievement: 'Sinyal seluler sangat kuat', score: 5 },
    { dimensiId: '6', dimensiNo: 6, dimensiName: 'Infrastruktur', no: 10, indicator: 'Infrastruktur Jaringan Internet Data', achievement: 'Mendukung kecepatan tinggi 4G & 5G', score: 5 },

    // 7. DIMENSI TATA KELOLA PEMERINTAHAN & ASET DESA (16 Indikator)
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 1, indicator: 'Jam Operasional Kantor Pelayanan Desa', achievement: 'Terbuka di hari & jam kerja resmi', score: 3 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 2, indicator: 'Transparansi Pelayanan & Anggaran', achievement: 'Dipublikasikan secara terbuka kepada warga', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 3, indicator: 'Kecepatan Layanan Surat Administrasi', achievement: 'Sangat responsif & tertib', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 4, indicator: 'Meja Pengaduan / Aspirasi Warga', achievement: 'Tersedia kanal pengaduan langsung & digital', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 5, indicator: 'Berbagai Layanan Sipil Lainnya', achievement: 'Terpenuhi secara maksimal', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 6, indicator: 'Intensitas Forum Musdes', achievement: 'Terlaksana ≥ 10 kali dalam setahun', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 7, indicator: 'Keterwakilan Komponen Masyarakat di Musdes', achievement: 'Representatif (RT/RW, BPD, tokoh perempuan, pemuda)', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 8, indicator: 'Kemampuan Menghasilkan PADes', achievement: 'Memiliki penerimaan asli desa', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 9, indicator: 'Tren Pertumbuhan Nilai PADes', achievement: 'Mengalami kenaikan berkelanjutan (>1%)', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 10, indicator: 'Alokasi Penyertaan Modal BUMDes', achievement: 'Dialokasikan secara bertahap lewat Dana Desa', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 11, indicator: 'Pemanfaatan Tanah Kas Desa (TKD)', achievement: 'Sangat produktif untuk kemaslahatan warga', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 12, indicator: 'Pemanfaatan Gedung / Balai Desa', achievement: 'Produktif & multifungsi', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 13, indicator: 'Aset Pasar Desa', achievement: 'Tidak memiliki bangunan pasar milik desa', score: 1 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 14, indicator: 'Optimalisasi Aset Desa Lainnya', achievement: 'Dikelola secara produktif', score: 5 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 15, indicator: 'Persentase Produktivitas Seluruh Aset', achievement: 'Tinggi (>60% – 80% aset menghasilkan)', score: 4 },
    { dimensiId: '7', dimensiNo: 7, dimensiName: 'Tata Kelola & Aset', no: 16, indicator: 'Ketertiban Buku Inventarisasi Aset', achievement: 'Terdaftar dan terdata secara digital/buku aset', score: 5 },
  ];

  // 5 Langkah Strategis Mempertahankan Status Mandiri
  const strategicSteps = [
    {
      no: 1,
      title: 'Revitalisasi Fasilitas Umum & Ruang Terbuka',
      desc: 'Mengalokasikan pos pemeliharaan sarana olahraga dan ruang publik yang saat ini rusak parah agar indeks kenyamanan sosial semakin kuat.',
      target: 'Pemugaran Lapangan & RTH Desa',
      icon: Trees,
      dimensi: 'Sosial Budaya',
      urgency: 'Prioritas Tinggi',
    },
    {
      no: 2,
      title: 'Komersialisasi & Legalitas Produk Lokal',
      desc: 'Mendorong sertifikasi halal, PIRT, dan pendaftaran HKI/merek dagang untuk produk unggulan desa agar dapat menembus pasar luar daerah atau marketplace.',
      target: 'Sertifikasi Halal, PIRT, & Pendaftaran HKI',
      icon: Award,
      dimensi: 'Ekonomi Desa',
      urgency: 'Akselerasi Pasar',
    },
    {
      no: 3,
      title: 'Pemberdayaan Akses Keuangan Desa',
      desc: 'Memfasilitasi agen laku pandai (BRILink/Mandiri Agen) atau gerai perbankan mikro agar warga dan UMKM mudah mengakses pinjaman modal resmi (KUR).',
      target: 'Integrasi Agen Perbankan & Penyaluran KUR',
      icon: Coins,
      dimensi: 'Ekonomi Desa',
      urgency: 'Inklusi Keuangan',
    },
    {
      no: 4,
      title: 'Penerbitan Perdes Konservasi Lingkungan',
      desc: 'Menyusun regulasi desa perlindungan mata air/lingkungan serta merintis Pembangkit Listrik Tenaga Surya (PLTS) hemat energi untuk lampu PJU.',
      target: 'Perdes Kelestarian & Rintisan EBT/PLTS',
      icon: Sun,
      dimensi: 'Lingkungan Hidup',
      urgency: 'Energi Bersih',
    },
    {
      no: 5,
      title: 'Perbaikan Akses Jalur Evakuasi Bencana',
      desc: 'Memperbaiki akses jalan menuju titik kumpul evakuasi agar mitigasi bencana responsif dan aman bagi seluruh warga.',
      target: 'Pelebaran & Pengerasan Jalur Evakuasi',
      icon: ShieldCheck,
      dimensi: 'Mitigasi Bencana',
      urgency: 'Keselamatan Warga',
    },
  ];

  // Filtered Indicators
  const filteredIndicators = useMemo(() => {
    return allIndicators.filter((item) => {
      const matchDimensi = selectedDimensiFilter === 'all' || item.dimensiId === selectedDimensiFilter;
      const matchScore = selectedScoreFilter === 'all' || item.score.toString() === selectedScoreFilter;
      const matchSearch =
        searchQuery.trim() === '' ||
        item.indicator.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.achievement.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.dimensiName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDimensi && matchScore && matchSearch;
    });
  }, [allIndicators, selectedDimensiFilter, selectedScoreFilter, searchQuery]);

  // Statistik Skor
  const scoreStats = useMemo(() => {
    const s5 = allIndicators.filter((i) => i.score === 5).length;
    const s4 = allIndicators.filter((i) => i.score === 4).length;
    const s3 = allIndicators.filter((i) => i.score === 3).length;
    const s2 = allIndicators.filter((i) => i.score === 2).length;
    const s1 = allIndicators.filter((i) => i.score === 1).length;
    return { s5, s4, s3, s2, s1, total: allIndicators.length };
  }, [allIndicators]);

  // Chart Data untuk 7 Dimensi
  const chartDimensiData = useMemo(() => {
    return dimensions.map((d) => ({
      name: d.name,
      skor: d.scoreAvg,
      target: 5.0,
      status: d.status,
    }));
  }, [dimensions]);

  // Unduh Excel
  const handleExportExcel = () => {
    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: 7 Dimensi
      const wsDimensi = XLSX.utils.json_to_sheet(
        dimensions.map((d) => ({
          'No Dimensi': d.no,
          'Nama Dimensi': d.fullName,
          'Skor Rata-rata': d.scoreAvg,
          'Status Capaian': d.status,
          'Jumlah Indikator': d.totalIndicators,
          'Keterangan Singkat': d.desc,
        }))
      );
      XLSX.utils.book_append_sheet(wb, wsDimensi, '7 Dimensi Mandiri');

      // Sheet 2: 127 Indikator
      const wsIndikator = XLSX.utils.json_to_sheet(
        allIndicators.map((item, idx) => ({
          'No Urut': idx + 1,
          'Dimensi': item.dimensiName,
          'No Indikator Dimensi': item.no,
          'Nama Indikator': item.indicator,
          'Capaian Lapangan': item.achievement,
          'Skor': item.score,
        }))
      );
      XLSX.utils.book_append_sheet(wb, wsIndikator, '127 Indikator Lengkap');

      XLSX.writeFile(wb, 'Indeks_Desa_Mandiri_Gandrungmangu_2025.xlsx');
      toast({
        title: 'Ekspor Excel Berhasil',
        description: 'Data Indeks Desa Mandiri telah disimpan dalam file Excel.',
      });
    } catch {
      toast({
        title: 'Gagal Ekspor',
        description: 'Terjadi kesalahan saat mengekspor data Excel.',
        variant: 'destructive',
      });
    }
  };

  // Unduh PDF
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text('Laporan Evaluasi Indeks Desa (ID) — Status: DESA MANDIRI', 14, 20);
      doc.setFontSize(10);
      doc.text('Desa: Gandrungmangu | Kode: 3301102013 | Kec. Gandrungmangu, Kab. Cilacap, Jawa Tengah', 14, 27);
      doc.text('Status Indeks Desa: DESA MANDIRI (Meningkat dari status penetapan sebelumnya: Maju)', 14, 33);

      // Tabel 7 Dimensi
      autoTable(doc, {
        startY: 40,
        head: [['No', 'Dimensi', 'Skor Rata-rata', 'Status Capaian', 'Keterangan']],
        body: dimensions.map((d) => [
          d.no.toString(),
          d.name,
          d.scoreAvg.toFixed(2),
          d.status,
          d.desc,
        ]),
        headStyles: { fillColor: [8, 20, 38] },
      });

      doc.save('Laporan_Indeks_Desa_Mandiri_Gandrungmangu.pdf');
      toast({
        title: 'Ekspor PDF Berhasil',
        description: 'Dokumen PDF Indeks Desa Mandiri sedang diunduh.',
      });
    } catch {
      toast({
        title: 'Gagal Ekspor',
        description: 'Terjadi kesalahan saat menyusun dokumen PDF.',
        variant: 'destructive',
      });
    }
  };

  const getScoreBadge = (score: number) => {
    switch (score) {
      case 5:
        return <Badge className="bg-emerald-500 text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full shadow-xs">Skor 5 • Sangat Baik</Badge>;
      case 4:
        return <Badge className="bg-teal-600 text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full shadow-xs">Skor 4 • Baik</Badge>;
      case 3:
        return <Badge className="bg-amber-500 text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full shadow-xs">Skor 3 • Sedang</Badge>;
      case 2:
        return <Badge className="bg-orange-500 text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full shadow-xs">Skor 2 • Rendah</Badge>;
      case 1:
        return <Badge className="bg-rose-500 text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full shadow-xs">Skor 1 • Prioritas</Badge>;
      default:
        return <Badge className="bg-slate-500 text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full">Skor {score}</Badge>;
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* HEADER BANNER: STATUS DESA MANDIRI */}
      <div className="rounded-[28px] p-5 sm:p-8 bg-gradient-to-br from-[#070b10] via-[#0c141d] to-[#070b10] text-white shadow-md relative overflow-hidden border border-white/10">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <Award className="w-56 h-56 text-[#E5CFC0]" />
        </div>

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] sm:text-xs font-bold uppercase tracking-widest">
              <Award className="h-3.5 w-3.5 text-emerald-400" />
              Target & Proyeksi Tahun Berjalan
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-slate-200 text-[10px] sm:text-xs font-semibold">
              <MapPin className="h-3.5 w-3.5 text-[#E5CFC0]" />
              Kode Desa: 3301102013 • Gandrungmangu, Cilacap
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-2.5">
              <div className="inline-flex items-center gap-2">
                <span className="w-6 h-[2px] bg-[#B09582] shrink-0" />
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#E5CFC0]">
                  Evaluasi Kinerja Indeks Desa (ID)
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-sans font-bold uppercase tracking-tight text-white leading-tight">
                Pencapaian Status <span className="text-[#E5CFC0] underline decoration-[#d4e157]/50 underline-offset-8">{statusMandiri}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl font-medium">
                Pemerintah Desa Gandrungmangu berkomitmen menjaga akselerasi pembangunan terintegrasi di <strong>7 RW dan 43 RT</strong> dengan target pemantapan status menjadi <strong>DESA MANDIRI</strong> <em>(meningkat dari status penetapan sebelumnya: Maju)</em>.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2.5 pt-2">
                <Button
                  onClick={handleExportPDF}
                  size="sm"
                  className="bg-[#B09582] hover:bg-[#c2cf38] text-slate-950 font-bold text-xs rounded-full h-10 px-5 shadow-sm"
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  Unduh Laporan (PDF)
                </Button>
                <Button
                  onClick={handleExportExcel}
                  size="sm"
                  className="bg-white hover:bg-slate-100 text-slate-900 dark:bg-stone-800 dark:hover:bg-stone-700 dark:text-white border border-slate-200 dark:border-white/10 font-bold text-xs rounded-full h-10 px-5 shadow-xs transition-colors"
                >
                  <Download className="h-4 w-4 mr-2 text-emerald-600 shrink-0" />
                  <span className="text-slate-900 dark:text-white font-bold">Unduh Data (XLSX)</span>
                </Button>
              </div>
            </div>

            {/* Status Highlight Card */}
            <div className="lg:col-span-4 bg-white/5 backdrop-blur-md rounded-[28px] p-5 border border-white/15 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#B09582]/15 text-[#E5CFC0] text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="h-3 w-3" /> Status Indeks Desa
              </div>
              <div className="text-3xl sm:text-4xl font-sans font-bold text-emerald-400 uppercase tracking-wider drop-shadow-sm">
                {statusMandiri.toUpperCase()}
              </div>
              <p className="text-[11px] text-slate-200 font-medium italic">
                Meningkat dari status sebelumnya: <strong>Maju</strong>
              </p>

              <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-center">
                <div className="p-2.5 rounded-2xl bg-white/5">
                  <p className="text-[9px] uppercase font-bold text-slate-200">Total Indikator</p>
                  <p className="text-xl font-sans font-bold text-[#E5CFC0]">127</p>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/5">
                  <p className="text-[9px] uppercase font-bold text-slate-200">Cakupan Dimensi</p>
                  <p className="text-xl font-sans font-bold text-[#E5CFC0]">7 Dimensi</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SUB-NAVIGASI VIEW: 3 TAB VIEW */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2 p-1.5 neu-inset rounded-2xl sm:rounded-full border border-stone-300/40 w-full">
        <button
          onClick={() => setActiveSubView('dashboard')}
          className={cn(
            "w-full py-2.5 px-4 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2",
            activeSubView === 'dashboard'
              ? "neu-btn-dark text-[#E5CFC0] shadow-sm border border-white/10"
              : "text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/5 font-bold"
          )}
        >
          <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#E5CFC0]" />
          <span>Dashboard 7 Dimensi</span>
        </button>

        <button
          onClick={() => setActiveSubView('indikator')}
          className={cn(
            "w-full py-2.5 px-4 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2",
            activeSubView === 'indikator'
              ? "neu-btn-dark text-[#E5CFC0] shadow-sm border border-white/10"
              : "text-slate-700 hover:text-slate-950 hover:bg-white/40 font-bold"
          )}
        >
          <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#E5CFC0]" />
          <span>127 Indikator Lapangan</span>
        </button>

        <button
          onClick={() => setActiveSubView('strategis')}
          className={cn(
            "w-full py-2.5 px-4 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2",
            activeSubView === 'strategis'
              ? "neu-btn-dark text-[#E5CFC0] shadow-sm border border-white/10"
              : "text-slate-700 hover:text-slate-950 hover:bg-white/40 font-bold"
          )}
        >
          <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#E5CFC0]" />
          <span>5 Langkah Strategis</span>
        </button>
      </div>

      {/* ========================================= */}
      {/* 1. VIEW: DASHBOARD 7 DIMENSI              */}
      {/* ========================================= */}
      {activeSubView === 'dashboard' && (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
          {/* Ringkasan Skor Indikator Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
            <Card className="rounded-2xl p-3.5 sm:p-4 neu-card-elevated border border-emerald-500/30 space-y-1">
              <p className="text-[9px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">Skor 5 (Sangat Baik)</p>
              <h4 className="text-xl sm:text-2xl font-sans font-bold text-emerald-800 dark:text-emerald-400">
                {scoreStats.s5} <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Indikator</span>
              </h4>
              <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {((scoreStats.s5 / scoreStats.total) * 100).toFixed(1)}% Maksimal
              </p>
            </Card>

            <Card className="rounded-2xl p-3.5 sm:p-4 neu-card-elevated border border-teal-500/30 space-y-1">
              <p className="text-[9px] font-bold text-teal-800 dark:text-teal-400 uppercase tracking-wider">Skor 4 (Baik)</p>
              <h4 className="text-xl sm:text-2xl font-sans font-bold text-teal-800 dark:text-teal-400">
                {scoreStats.s4} <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Indikator</span>
              </h4>
              <p className="text-[10px] font-bold text-teal-700 dark:text-teal-300">
                {((scoreStats.s4 / scoreStats.total) * 100).toFixed(1)}% Memadai
              </p>
            </Card>

            <Card className="rounded-2xl p-3.5 sm:p-4 neu-card-elevated border border-amber-500/30 space-y-1">
              <p className="text-[9px] font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider">Skor 3 (Sedang)</p>
              <h4 className="text-xl sm:text-2xl font-sans font-bold text-amber-800 dark:text-amber-400">
                {scoreStats.s3} <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Indikator</span>
              </h4>
              <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                {((scoreStats.s3 / scoreStats.total) * 100).toFixed(1)}% Menengah
              </p>
            </Card>

            <Card className="rounded-2xl p-3.5 sm:p-4 neu-card-elevated border border-orange-500/30 space-y-1">
              <p className="text-[9px] font-bold text-orange-800 dark:text-orange-400 uppercase tracking-wider">Skor 2 (Rendah)</p>
              <h4 className="text-xl sm:text-2xl font-sans font-bold text-orange-800 dark:text-orange-400">
                {scoreStats.s2} <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Indikator</span>
              </h4>
              <p className="text-[10px] font-bold text-orange-700 dark:text-orange-300">
                {((scoreStats.s2 / scoreStats.total) * 100).toFixed(1)}% Terbatas
              </p>
            </Card>

            <Card className="rounded-2xl p-3.5 sm:p-4 neu-card-elevated border border-rose-500/30 space-y-1 col-span-2 sm:col-span-1">
              <p className="text-[9px] font-bold text-rose-800 dark:text-rose-400 uppercase tracking-wider">Skor 1 (Prioritas)</p>
              <h4 className="text-xl sm:text-2xl font-sans font-bold text-rose-800 dark:text-rose-400">
                {scoreStats.s1} <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Indikator</span>
              </h4>
              <p className="text-[10px] font-bold text-rose-700 dark:text-rose-300">
                {((scoreStats.s1 / scoreStats.total) * 100).toFixed(1)}% Benahi
              </p>
            </Card>
          </div>

          {/* Grafik Bar Capaian 7 Dimensi */}
          <Card className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/60 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Grafik Capaian Kinerja 7 Dimensi Indeks Desa
                </h3>
                <p className="text-[10px] sm:text-xs text-slate-700 dark:text-slate-300 font-medium">
                  Perbandingan skor perolehan aktual dengan target maksimal (5.00) menuju status Desa Mandiri.
                </p>
              </div>
              <Badge className="neu-btn-dark text-[#E5CFC0] text-[10px] font-bold px-3 py-1 rounded-full self-start sm:self-auto border border-white/10">
                Skala Maksimal: 5.00
              </Badge>
            </div>

            <div className="h-[280px] sm:h-[320px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartDimensiData} margin={{ top: 10, right: 10, left: -15, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} stroke="#d5cfc5" />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#1e293b' }}
                  />
                  <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 10, fontWeight: 700, fill: '#1e293b' }} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#0B0C0B] text-white p-3 rounded-xl border border-white/10 shadow-xl text-xs space-y-1">
                            <p className="font-bold text-[#E5CFC0]">{d.name}</p>
                            <p className="text-slate-200">Skor: <strong className="text-white">{d.skor.toFixed(2)}</strong> / 5.00</p>
                            <p className="text-[10px] text-emerald-400 font-semibold">{d.status}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="skor" fill="#0d9488" radius={[8, 8, 0, 0]} barSize={34}>
                    {chartDimensiData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.skor >= 4.5
                            ? '#059669'
                            : entry.skor >= 4.0
                              ? '#0d9488'
                              : entry.skor >= 3.5
                                ? '#ca8a04'
                                : '#d97706'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Kartu Rincian 7 Dimensi */}
          <div className="space-y-3">
            <h3 className="text-sm font-sans font-bold uppercase tracking-wider text-slate-800 dark:text-white">
              Rincian Capaian Kinerja 7 Dimensi
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {dimensions.map((dim) => (
                <Card
                  key={dim.id}
                  className="rounded-[1.4rem] p-4 sm:p-5 neu-card-elevated border border-white/60 hover:shadow-md transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-10 w-10 rounded-xl flex items-center justify-center font-bold text-white shrink-0 shadow-xs"
                        style={{ backgroundColor: dim.color }}
                      >
                        <dim.icon className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                          Dimensi {dim.no} • {dim.totalIndicators} Indikator
                        </span>
                        <h4 className="text-sm sm:text-base font-sans font-bold text-slate-900 dark:text-white leading-tight">
                          {dim.fullName}
                        </h4>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xl sm:text-2xl font-sans font-bold text-slate-900 dark:text-white">
                        {dim.scoreAvg.toFixed(2)}
                      </div>
                      <Badge className={cn('text-[9px] font-bold px-2 py-0.5 rounded-full border', dim.badgeClass)}>
                        {dim.starIcon} {dim.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Progress Bar ke 5.0 */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300">
                      <span>Progres Nilai</span>
                      <span className="text-slate-900 dark:text-white font-bold">{((dim.scoreAvg / 5) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${(dim.scoreAvg / 5) * 100}%`, backgroundColor: dim.color }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed pt-1 border-t border-stone-200/60 dark:border-white/10">
                    {dim.desc}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================= */}
      {/* 2. VIEW: 127 INDIKATOR LAPANGAN LENGKAP   */}
      {/* ========================================= */}
      {activeSubView === 'indikator' && (
        <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
          {/* Filter & Search Bar */}
          <Card className="rounded-[28px] p-5 neu-card-elevated border border-white/80 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Search Bar */}
              <div className="sm:col-span-6 relative">
                <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-600 dark:text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari indikator (contoh: Posyandu, BUMDes, Air Minum, Jalan)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Filter Dimensi */}
              <div className="sm:col-span-3">
                <Select value={selectedDimensiFilter} onValueChange={setSelectedDimensiFilter}>
                  <SelectTrigger className="w-full h-10 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <SelectValue placeholder="Semua Dimensi" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#F2F2EE] dark:bg-stone-900 dark:text-slate-100 rounded-2xl shadow-xl border border-stone-300/60 dark:border-white/10">
                    <SelectItem value="all">Semua Dimensi (127)</SelectItem>
                    {dimensions.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.no}. {d.name} ({d.totalIndicators})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Filter Skor */}
              <div className="sm:col-span-3">
                <Select value={selectedScoreFilter} onValueChange={setSelectedScoreFilter}>
                  <SelectTrigger className="w-full h-10 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <SelectValue placeholder="Semua Skor" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#F2F2EE] rounded-2xl shadow-xl border border-stone-300/60">
                    <SelectItem value="all">Semua Skor</SelectItem>
                    <SelectItem value="5">Skor 5 (Sangat Baik)</SelectItem>
                    <SelectItem value="4">Skor 4 (Baik)</SelectItem>
                    <SelectItem value="3">Skor 3 (Sedang)</SelectItem>
                    <SelectItem value="2">Skor 2 (Rendah)</SelectItem>
                    <SelectItem value="1">Skor 1 (Prioritas)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Quick Status Count */}
            <div className="flex flex-wrap items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium pt-1 border-t border-stone-200/60 dark:border-white/10">
              <p>
                Menampilkan <strong>{filteredIndicators.length}</strong> dari <strong>127</strong> Indikator Evaluasi
              </p>
              {(selectedDimensiFilter !== 'all' || selectedScoreFilter !== 'all' || searchQuery !== '') && (
                <button
                  onClick={() => {
                    setSelectedDimensiFilter('all');
                    setSelectedScoreFilter('all');
                    setSearchQuery('');
                  }}
                  className="text-emerald-800 dark:text-emerald-400 hover:underline font-bold text-[11px]"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </Card>

          {/* Table / Card Container */}
          <Card className="rounded-[28px] neu-card-elevated border border-white/80 overflow-hidden p-2 sm:p-3">
            {/* Mobile View: Compact Cards (Zero Horizontal Scroll) */}
            <div className="block sm:hidden divide-y divide-stone-200/50 dark:divide-white/10">
              {filteredIndicators.length === 0 ? (
                <div className="py-8 text-center text-slate-600 font-semibold text-xs px-4">
                  Tidak ada indikator yang sesuai dengan kriteria pencarian atau filter.
                </div>
              ) : (
                filteredIndicators.map((item, idx) => (
                  <div key={`${item.dimensiId}-${item.no}`} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-900 dark:text-emerald-300 text-[10px] uppercase tracking-wider bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-400/60 truncate">
                        {item.dimensiName}
                      </span>
                      <div className="shrink-0">
                        {getScoreBadge(item.score)}
                      </div>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white text-xs leading-snug">
                      <span className="text-slate-600 dark:text-slate-400 font-bold mr-1">#{idx + 1}</span>
                      {item.indicator}
                    </p>
                    <div className="text-[11px] text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5 pt-0.5">
                      <span className="text-slate-700 dark:text-slate-300 font-bold text-[10px]">Capaian:</span>
                      <span className="font-medium neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 px-2.5 py-0.5 rounded-lg text-[10px] text-slate-900 dark:text-slate-200 break-words">
                        {item.achievement}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop View: Full Table */}
            <div className="hidden sm:block overflow-x-auto neu-inset rounded-2xl border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 p-1">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-300/40 dark:border-white/10 text-slate-800 dark:text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3.5 font-bold w-12 text-center">No</th>
                    <th className="py-3 px-3.5 font-bold w-36">Dimensi</th>
                    <th className="py-3 px-3.5 font-bold">Nama Indikator Evaluasi</th>
                    <th className="py-3 px-3.5 font-bold">Capaian Lapangan</th>
                    <th className="py-3 px-3.5 font-bold w-32 text-center">Skor Capaian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/50 dark:divide-white/10 text-slate-800 dark:text-slate-300">
                  {filteredIndicators.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-600 dark:text-slate-400 font-semibold">
                        Tidak ada indikator yang sesuai dengan kriteria pencarian atau filter.
                      </td>
                    </tr>
                  ) : (
                    filteredIndicators.map((item, idx) => (
                      <tr key={`${item.dimensiId}-${item.no}`} className="hover:bg-white/40 dark:hover:bg-white/5 transition-colors">
                        <td className="py-3 px-3.5 text-center font-bold text-slate-600 dark:text-slate-400 text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3.5">
                          <span className="font-bold text-emerald-900 dark:text-emerald-400 text-[11px]">
                            {item.dimensiName}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">
                          {item.indicator}
                        </td>
                        <td className="py-3 px-3.5 text-slate-800 dark:text-slate-300 font-medium">
                          <span className="inline-block neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 px-2 py-0.5 rounded-md font-medium text-[11px] text-slate-900 dark:text-slate-200">
                            {item.achievement}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          {getScoreBadge(item.score)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ========================================= */}
      {/* 3. VIEW: 5 LANGKAH STRATEGIS              */}
      {/* ========================================= */}
      {activeSubView === 'strategis' && (
        <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
          <div className="p-5 rounded-[28px] neu-inset bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-500/20 text-emerald-950 dark:text-emerald-100 space-y-1">
            <h3 className="text-sm sm:text-base font-sans font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              5 Langkah Strategis Mempertahankan & Memperkuat Status &ldquo;Desa Mandiri&rdquo;
            </h3>
            <p className="text-xs text-emerald-900 dark:text-emerald-300 leading-relaxed font-medium">
              Fokus intervensi kebijakan Pemerintah Desa Gandrungmangu untuk menguatkan indikator bernilai berkembang dan memantapkan kemandirian desa berkelanjutan.
            </p>
          </div>

          <div className="grid gap-4">
            {strategicSteps.map((step) => (
              <Card
                key={step.no}
                className="rounded-[28px] p-5 sm:p-6 neu-card-elevated border border-white/80 hover:shadow-md transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/60 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold shrink-0 border border-emerald-300/40 dark:border-emerald-700/50">
                      <step.icon className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                          Langkah {step.no} • Dimensi {step.dimensi}
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-sans font-bold text-slate-900 dark:text-white uppercase">
                        {step.title}
                      </h4>
                    </div>
                  </div>
                  <Badge className="neu-btn-dark text-[#E5CFC0] font-bold text-[10px] px-3 py-1 rounded-full self-start sm:self-auto border border-white/10">
                    {step.urgency}
                  </Badge>
                </div>

                <div className="grid sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-8 text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                    {step.desc}
                  </div>
                  <div className="sm:col-span-4 p-3.5 rounded-2xl neu-inset border border-stone-300/40 dark:border-white/10 dark:bg-stone-900/60 space-y-0.5">
                    <p className="text-[9px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Target Utama</p>
                    <p className="font-bold text-slate-900 dark:text-white text-xs">{step.target}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

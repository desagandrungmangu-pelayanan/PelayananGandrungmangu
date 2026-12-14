'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Logo } from '@/components/logo';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { BackgroundPattern } from '@/components/landing/BackgroundPattern';
import { useVillageIdentity } from '@/lib/village-identity';
import { SOLID_JALAN_KABUPATEN_GANDRUNGMANGU, SOLID_JALAN_DESA_GANDRUNGMANGU } from '@/lib/solid-jalan-gandrungmangu';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ArrowLeft,
  User,
  Users,
  History,
  Map as MapIcon,
  Milestone,
  Zap,
  Image as ImageIcon,
  PlayCircle,
  MapPin,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  Landmark,
  UserCircle2,
  Calendar,
  Compass,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Activity,
  Heart,
  GraduationCap,
  Stethoscope,
  Sprout,
  Store,
  Target,
  ShieldAlert,
  HeartHandshake,
  Sparkles,
  Trees,
  Laptop,
  Check,
  Building2,
  Scale,
  BookOpen,
  FileText,
  AlertCircle,
  Info,
  School,
  Play,
  Table as TableIcon,
  LayoutGrid,
  Maximize2,
  X,
  Search,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { VillageMap } from '@/components/village-map';
import { JalanKabupatenItem, JalanDesaItem, ProfilDesaContent as VillageProfileData } from '@/lib/types';
import { RawanBencanaPublicTab } from './_components/rawan-bencana-public-tab';

type Official = {
  id: string;
  name: string;
  position: string;
  imageUrl?: string;
  category: 'perangkat' | 'bpd' | 'rtrw' | 'linmas' | 'posyandu';
};

function ProfilDesaContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams?.get('tab');
  const [activeTab, setActiveTab] = useState(tabParam || 'sambutan');
  const firestore = useFirestore();

  useEffect(() => {
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Data for Kenali Kami (Tab 2)
  const officialsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'officials'), orderBy('name', 'asc'));
  }, [firestore]);

  const { data: officials, isLoading: isLoadingOfficials } = useCollection<Official>(officialsQuery, { realtime: true });

  // Get news data for Dokumentasi Kegiatan (Tab 7 - Galeri)
  const newsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'news'), orderBy('updatedAt', 'desc'));
  }, [firestore]);

  const { data: newsData, isLoading: isLoadingNews } = useCollection<any>(newsQuery);

  // Get village profile data for video URL and editorial content
  const profileRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'default');
  }, [firestore]);

  const { data: profileData } = useDoc<any>(profileRef, { realtime: true, cacheTtl: 0 });

  // Data for Jalan Kabupaten (Tab 7)
  const jalanKabQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'jalanKabupaten'), orderBy('noRuas', 'asc'));
  }, [firestore]);
  const { data: jalanKabList, isLoading: isLoadingJalanKab } = useCollection<JalanKabupatenItem>(jalanKabQuery, { realtime: true });

  // Data for Jalan Desa (Tab 8)
  const jalanDesaQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'jalanDesa'), orderBy('no', 'asc'));
  }, [firestore]);
  const { data: jalanDesaList, isLoading: isLoadingJalanDesa } = useCollection<JalanDesaItem>(jalanDesaQuery, { realtime: true });

  const getYoutubeEmbedUrl = (url: string | undefined) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([\w-]{11})/);
    const videoId = match ? match[1] : url;
    return `https://www.youtube.com/embed/${videoId}`;
  };

  const youtubeEmbedUrl = getYoutubeEmbedUrl(profileData?.youtubeVideoUrl);

  const processedOfficials = useMemo(() => {
    if (!officials) return { perangkat: [], bpd: [], rtrwGroups: [], linmas: [], posyandu: [], posyanduGroups: [] };

    const getPerangkatRank = (pos: string) => {
      const p = pos.toLowerCase();
      if (p.includes('staf') || p.includes('staff')) return 5;
      if (p.includes('kepala desa') || p.includes('kades')) return 1;
      if (p.includes('sekretaris') || p.includes('sekdes')) return 2;
      if (p.includes('kasi') || p.includes('kaur')) return 3;
      if (p.includes('kadus') || p.includes('kepala dusun')) return 4;
      return 6;
    };

    const perangkat = officials
      .filter(o => o.category === 'perangkat')
      .sort((a, b) => getPerangkatRank(a.position) - getPerangkatRank(b.position));

    const bpd = officials
      .filter(o => o.category === 'bpd')
      .sort((a, b) => {
        if (a.position.toLowerCase().includes('ketua') && !b.position.toLowerCase().includes('ketua')) return -1;
        if (!a.position.toLowerCase().includes('ketua') && b.position.toLowerCase().includes('ketua')) return 1;
        return a.name.localeCompare(b.name);
      });

    const rtrwRaw = officials.filter(o => o.category === 'rtrw');
    const rwGroups: Record<string, Official[]> = {};

    rtrwRaw.forEach(item => {
      const rwMatch = item.position.match(/RW\s?(\d+)/i);
      const rwNum = rwMatch ? rwMatch[1].padStart(2, '0') : '99';
      if (!rwGroups[rwNum]) rwGroups[rwNum] = [];
      rwGroups[rwNum].push(item);
    });

    const sortedRwKeys = Object.keys(rwGroups).sort();
    const rtrwGroups = sortedRwKeys.map(key => {
      return {
        rwLabel: `Wilayah RW ${key}`,
        members: rwGroups[key].sort((a, b) => {
          if (a.position.toLowerCase().includes('ketua rw') && !b.position.toLowerCase().includes('ketua rw')) return -1;
          if (!a.position.toLowerCase().includes('ketua rw') && b.position.toLowerCase().includes('ketua rw')) return 1;
          const rtA = a.position.match(/RT\s?(\d+)/i)?.[1] || '0';
          const rtB = b.position.match(/RT\s?(\d+)/i)?.[1] || '0';
          return parseInt(rtA) - parseInt(rtB);
        })
      };
    });

    const linmas = officials
      .filter(o => o.category === 'linmas')
      .sort((a, b) => {
        const getLinmasRank = (pos: string) => {
          const p = pos.toLowerCase();
          if (p.includes('danton') || p.includes('komandan pleton') || p.includes('kepala')) return 1;
          if (p.includes('danru') || p.includes('komandan regu') || p.includes('wakil')) return 2;
          return 3;
        };
        const rankDiff = getLinmasRank(a.position) - getLinmasRank(b.position);
        if (rankDiff !== 0) return rankDiff;
        return a.name.localeCompare(b.name);
      });

    const getPosyanduRank = (pos: string) => {
      const p = (pos || '').toLowerCase();
      if (p.includes('ketua') || p.includes('koordinator')) return 1;
      if (p.includes('sekretaris')) return 2;
      if (p.includes('bendahara')) return 3;
      return 4;
    };

    const extractPosyanduGroup = (pos?: string): string => {
      const raw = (pos || '').trim();
      if (!raw) return 'LAINNYA';
      const cleaned = raw
        .replace(/\b(ketua|wakil|sekretaris|bendahara|koordinator|kader|anggota|pengurus|posyandu|posy\.?|desa|gandrungmangu|balita|lansia|ibu\s+hamil)\b/gi, ' ')
        .replace(/[-–—:,()\/|]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length > 0) return cleaned.toUpperCase();
      const rwMatch = raw.match(/RW\s*0?(\d+)/i);
      if (rwMatch) return `RW ${rwMatch[1].padStart(2, '0')}`;
      return 'LAINNYA';
    };

    const romanToInt = (roman: string): number => {
      const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
      let total = 0;
      const upper = roman.toUpperCase();
      for (let i = 0; i < upper.length; i++) {
        const curr = map[upper[i]] || 0;
        const next = map[upper[i + 1]] || 0;
        total += curr < next ? -curr : curr;
      }
      return total;
    };

    const getPosyanduSortKey = (groupName: string) => {
      if (groupName === 'LAINNYA') return { isOther: 1, prefix: 'zzz', num: 9999 };
      const arabic = groupName.match(/(\d+)/);
      if (arabic) {
        const prefix = groupName.replace(/\d+/g, '').trim().toLowerCase();
        return { isOther: 0, prefix, num: parseInt(arabic[1], 10) };
      }
      const roman = groupName.match(/\b(X|IX|VIII|VII|VI|V|IV|III|II|I)\b$/i);
      if (roman) {
        const prefix = groupName.replace(/\b(X|IX|VIII|VII|VI|V|IV|III|II|I)\b$/i, '').trim().toLowerCase();
        return { isOther: 0, prefix, num: romanToInt(roman[1]) };
      }
      return { isOther: 0, prefix: groupName.toLowerCase(), num: 0 };
    };

    const posyanduMap = new Map<string, Official[]>();
    officials
      .filter(o => o.category === 'posyandu')
      .forEach((item) => {
        const g = extractPosyanduGroup(item.position);
        if (!posyanduMap.has(g)) posyanduMap.set(g, []);
        posyanduMap.get(g)!.push(item);
      });

    const posyanduGroups = Array.from(posyanduMap.entries())
      .map(([groupName, members]) => ({
        groupName,
        label: groupName === 'LAINNYA' ? 'Posyandu Lainnya' : `Posyandu ${groupName}`,
        members: members.sort((a, b) => {
          const rankDiff = getPosyanduRank(a.position) - getPosyanduRank(b.position);
          if (rankDiff !== 0) return rankDiff;
          return a.name.localeCompare(b.name);
        }),
      }))
      .sort((a, b) => {
        const kA = getPosyanduSortKey(a.groupName);
        const kB = getPosyanduSortKey(b.groupName);
        if (kA.isOther !== kB.isOther) return kA.isOther - kB.isOther;
        if (kA.prefix !== kB.prefix) return kA.prefix.localeCompare(kB.prefix);
        if (kA.num !== kB.num) return kA.num - kB.num;
        return a.groupName.localeCompare(b.groupName);
      });

    const posyandu = posyanduGroups.flatMap((g) => g.members);

    return { perangkat, bpd, rtrwGroups, linmas, posyandu, posyanduGroups };
  }, [officials]);

  const tabs = [
    { id: 'sambutan', label: 'Profil & Sambutan', icon: User },
    { id: 'kenali', label: 'Kenali Kami', icon: Users },
    { id: 'sejarah', label: 'Sejarah Desa', icon: History },
    { id: 'peta', label: 'Peta & Batas', icon: MapIcon },
    { id: 'wilayah', label: 'Data Wilayah', icon: Milestone },
    { id: 'potensi', label: 'Potensi Unggulan', icon: Zap },
    { id: 'jalan-kabupaten', label: 'Jalan Kabupaten', icon: Milestone },
    { id: 'jalan-desa', label: 'Jalan Desa', icon: MapPin },
    { id: 'rawan-bencana', label: 'Rawan Bencana & Evakuasi', icon: AlertTriangle },
    { id: 'galeri', label: 'Galeri Media', icon: ImageIcon },
  ];

  const activeTabObj = tabs.find(t => t.id === activeTab) || tabs[0];

  return (
    <div className="relative flex flex-col min-h-screen bg-[#F2F2EE] dark:bg-[#0B0C0B] text-[#141514] dark:text-slate-100 font-sans overflow-x-hidden w-full">
      <BackgroundPattern />
      <Header />

      <main className="relative flex-1 pt-24 sm:pt-28 pb-16 sm:pb-24">
        <div className="container mx-auto px-3 sm:px-5 lg:px-8 py-4 sm:py-6 max-w-7xl">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">

            {/* SIDEBAR NAVIGATION (Desktop) / TOP CONTROLS (Mobile) */}
            <aside className="lg:col-span-3 lg:sticky lg:top-24 z-30 space-y-5">
              {/* Desktop Navigation List */}
              <div className="hidden lg:flex bg-white dark:bg-[#161716] rounded-[22px] p-2.5 border border-slate-200/80 dark:border-white/10 shadow-[0_2px_12px_rgba(6,30,43,0.04)] flex-col gap-1">
                <div className="px-3.5 py-2 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-white/10 mb-1">
                  Navigasi Profil Desa
                </div>
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 w-full group text-left cursor-pointer",
                        isActive
                          ? "bg-[#111211] text-white dark:bg-[#B09582] dark:text-[#141514] font-semibold shadow-xs"
                          : "text-slate-700 dark:text-slate-300 hover:bg-[#DFDFD9] dark:hover:bg-white/[0.06] hover:text-[#B09582] dark:hover:text-[#B09582] font-medium"
                      )}
                    >
                      <tab.icon className={cn("h-4 w-4 transition-transform group-hover:scale-105 shrink-0", isActive ? "text-[#f4c430] dark:text-[#141514]" : "text-slate-400 dark:text-slate-500 group-hover:text-[#B09582] dark:group-hover:text-[#B09582]")} />
                      <span className="text-[13px] tracking-tight truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Navigation */}
              <div className="block lg:hidden w-full space-y-2.5">
                <Select
                  value={activeTab}
                  onValueChange={(val) => {
                    setActiveTab(val);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <SelectTrigger className="w-full h-11 bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/15 rounded-xl font-semibold text-xs shadow-xs text-[#141514] dark:text-white">
                    <div className="flex items-center gap-2 truncate">
                      <activeTabObj.icon className="h-4 w-4 text-[#B09582] dark:text-[#B09582] shrink-0" />
                      <span className="truncate">{activeTabObj.label}</span>
                    </div>
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-[#161716] rounded-xl shadow-xl border-slate-200/80 dark:border-white/10 max-h-72">
                    {tabs.map((tab) => (
                      <SelectItem key={tab.id} value={tab.id} className="font-medium text-xs py-2.5">
                        <div className="flex items-center gap-2">
                          <tab.icon className="h-4 w-4 text-[#B09582] dark:text-[#B09582] shrink-0" />
                          <span>{tab.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Horizontal Scrollable Chip Strip */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {tabs.map((tab) => {
                    const isCurrent = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer",
                          isCurrent
                            ? "bg-[#111211] text-white dark:bg-[#B09582] dark:text-[#141514] shadow-xs"
                            : "bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#B09582]"
                        )}
                      >
                        <tab.icon className={cn("h-3.5 w-3.5 shrink-0", isCurrent ? "text-[#f4c430] dark:text-[#141514]" : "text-slate-400")} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Summary Card (Desktop Only) */}
              <div className="hidden lg:block bg-white dark:bg-[#161716] p-5 rounded-[22px] border border-slate-200/80 dark:border-white/10 shadow-[0_2px_12px_rgba(6,30,43,0.04)] space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#B09582] dark:text-[#B09582]">
                  <MapPin className="h-4 w-4" />
                  <span>Ringkasan Wilayah (BPS 2025)</span>
                </div>
                <div className="space-y-1 text-xs divide-y divide-slate-100 dark:divide-white/10">
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Luas Wilayah</span>
                    <span className="font-mono font-bold tabular-nums text-[#141514] dark:text-white">
                      {profileData?.luasWilayah ? `${profileData.luasWilayah} km²` : profileData?.luasWilayahKm2 ? `${profileData.luasWilayahKm2} km²` : '7,55 km²'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Penduduk</span>
                    <span className="font-mono font-bold tabular-nums text-[#141514] dark:text-white">
                      {profileData?.totalPenduduk ? `${Number(profileData.totalPenduduk).toLocaleString('id-ID')} jiwa` : profileData?.jumlahPenduduk ? `${Number(profileData.jumlahPenduduk).toLocaleString('id-ID')} jiwa` : '11.287 jiwa'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Kepadatan</span>
                    <span className="font-mono font-bold tabular-nums text-[#141514] dark:text-white">{profileData?.kepadatanPenduduk || '1.495 jiwa/km²'}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Rasio Gender</span>
                    <span className="font-mono font-bold tabular-nums text-[#141514] dark:text-white">{profileData?.rasioJenisKelamin || '105,70'}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">RW / RT</span>
                    <span className="font-mono font-bold tabular-nums text-[#141514] dark:text-white">
                      {profileData?.jumlahRw || profileData?.jumlahRW || '8'} RW / {profileData?.jumlahRt || profileData?.jumlahRT || '56'} RT
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Ke Ibu Kota Kec.</span>
                    <span className="font-mono font-bold tabular-nums text-[#141514] dark:text-white">
                      {profileData?.jarakKecamatan ? `${profileData.jarakKecamatan} km` : profileData?.jarakKecamatanKm ? `${profileData.jarakKecamatanKm} km` : '5 km'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Ke Ibu Kota Kab.</span>
                    <span className="font-mono font-bold tabular-nums text-[#141514] dark:text-white">
                      {profileData?.jarakKabupaten ? `${profileData.jarakKabupaten} km` : profileData?.jarakKabupatenKm ? `${profileData.jarakKabupatenKm} km` : '46 km'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden lg:block p-5 rounded-[22px] bg-gradient-to-br from-[#111211] via-[#1A1B1A] to-[#0B0C0B] text-white border border-white/10 relative overflow-hidden">
                <div className="relative z-10 space-y-2.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#B09582]">
                    <span className="w-2 h-2 rounded-full bg-[#3F624D] shrink-0" />
                    <span>Layanan Mandiri 24 Jam</span>
                  </div>
                  <h4 className="text-base font-display font-semibold tracking-tight leading-snug text-white">
                    Butuh bantuan administrasi?
                  </h4>
                  <p className="text-xs text-cyan-100/80 leading-relaxed">
                    Pengajuan surat dan dokumen kependudukan Desa Gandrungmangu kini dapat diakses daring secara gratis.
                  </p>
                  <Link href="/layanan-surat/" className="block pt-1">
                    <Button className="bg-[#f4c430] hover:bg-[#eab308] text-[#141514] font-semibold text-xs w-full h-10 rounded-full transition-colors">
                      Buka Layanan Surat
                    </Button>
                  </Link>
                </div>
              </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <main className="lg:col-span-9 space-y-6 sm:space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 w-full min-w-0">
              {activeTab === 'sambutan' && <SambutanTab profileData={profileData} />}
              {activeTab === 'kenali' && <KenaliTab data={processedOfficials} isLoading={isLoadingOfficials} profileData={profileData} />}
              {activeTab === 'sejarah' && <SejarahTab profileData={profileData} />}
              {activeTab === 'peta' && <PetaTab profileData={profileData} />}
              {activeTab === 'wilayah' && <WilayahTab profileData={profileData} />}
              {activeTab === 'potensi' && <PotensiTab profileData={profileData} />}
              {activeTab === 'jalan-kabupaten' && <JalanKabupatenTab data={jalanKabList || []} isLoading={isLoadingJalanKab} />}
              {activeTab === 'jalan-desa' && <JalanDesaTab data={jalanDesaList || []} isLoading={isLoadingJalanDesa} />}
              {activeTab === 'rawan-bencana' && <RawanBencanaPublicTab />}
              {activeTab === 'galeri' && <GaleriTab youtubeEmbedUrl={youtubeEmbedUrl} newsData={newsData} isLoadingNews={isLoadingNews} profileData={profileData} />}
            </main>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <Footer />
    </div>
  );
}

// --- TAB COMPONENTS ---

const DEFAULT_KARAKTERISTIK_PUBLIC = [
  {
    title: 'Wilayah Strategis & Berpenduduk Terbesar',
    desc: 'Salah satu dari 14 desa di Kecamatan Gandrungmangu (kode wilayah 33.01.10.2004, kode pos 53254) dengan luas 7,55 km² (6,34%), 8 RW dan 56 RT, serta penduduk 11.287 jiwa.',
    icon: History,
    color: 'text-[#B09582] dark:text-[#B09582]'
  },
  {
    title: 'Harmoni & Gotong Royong',
    desc: 'Masyarakat Desa Gandrungmangu memelihara semangat kebersamaan, musyawarah mufakat, kekeluargaan, serta gotong royong dalam setiap denyut pembangunan desa.',
    icon: HeartHandshake,
    color: 'text-emerald-600 dark:text-emerald-400'
  },
  {
    title: 'Pertanian & Ketahanan Pangan',
    desc: 'Ketersediaan lahan sawah produktif dan kekayaan agraris menjadi penopang utama ketahanan pangan serta kemandirian keluarga warga desa.',
    icon: Sprout,
    color: 'text-green-600 dark:text-green-400'
  },
  {
    title: 'Perekonomian & UMKM',
    desc: 'Aktivitas perdagangan, usaha mikro dan kecil, pengolahan produk lokal, serta peningkatan kapasitas dan perluasan jaringan pemasaran digital.',
    icon: Store,
    color: 'text-orange-600 dark:text-orange-400'
  },
  {
    title: 'Seni, Budaya & Kearifan Lokal',
    desc: 'Tradisi gotong royong, musyawarah, kesenian lokal, dan keteladanan leluhur yang menjunjung tinggi kebaikan dan kejujuran hidup.',
    icon: Sparkles,
    color: 'text-purple-600 dark:text-purple-400'
  },
  {
    title: 'Transformasi Digital Desa',
    desc: 'Penyelenggaraan tata kelola desa berbasis teknologi informasi untuk meningkatkan kualitas pelayanan publik yang transparan, mudah, dan cepat.',
    icon: Laptop,
    color: 'text-[#3F624D] dark:text-blue-400'
  },
];

const DEFAULT_ARAH_PEMBANGUNAN_PUBLIC = [
  {
    title: 'Peningkatan Kualitas Pelayanan Publik',
    desc: 'Mewujudkan pelayanan pemerintahan yang cepat, mudah, transparan, dan responsif bagi seluruh lapisan masyarakat.',
    icon: ShieldCheck
  },
  {
    title: 'Penguatan Ekonomi Masyarakat',
    desc: 'Mengembangkan pertanian, UMKM, perdagangan, jasa, dan kegiatan ekonomi berbasis potensi lokal desa.',
    icon: TrendingUp
  },
  {
    title: 'Peningkatan Kualitas Sumber Daya Manusia',
    desc: 'Mendorong pendidikan, keterampilan, kesehatan, kepemudaan, dan pemberdayaan masyarakat secara terpadu.',
    icon: GraduationCap
  },
  {
    title: 'Penguatan Ketahanan Pangan',
    desc: 'Mengembangkan potensi pertanian tanaman pangan dan usaha masyarakat untuk mendukung ketahanan pangan mandiri.',
    icon: Sprout
  },
  {
    title: 'Pengembangan Infrastruktur',
    desc: 'Meningkatkan kualitas jalan desa, jalan lingkungan, saluran irigasi, dan sarana umum penunjang aktivitas warga.',
    icon: Milestone
  },
  {
    title: 'Pelestarian Budaya Lokal',
    desc: 'Menjaga sejarah, tradisi, kesenian, gotong royong, dan kearifan lokal sebagai identitas luhur desa.',
    icon: Landmark
  },
  {
    title: 'Transformasi Digital Desa',
    desc: 'Memanfaatkan teknologi informasi untuk pelayanan, transparansi anggaran, administrasi surat, dan publikasi desa.',
    icon: Laptop
  },
];

const DEFAULT_PRINSIP_TATA_KELOLA_PUBLIC = [
  { label: 'Pelayanan Masyarakat', desc: 'Pelayanan yang cepat, ramah, adil, dan mengutamakan kepentingan warga.' },
  { label: 'Transparansi', desc: 'Keterbukaan informasi publik dan akuntabilitas pengelolaan keuangan desa.' },
  { label: 'Akuntabilitas', desc: 'Setiap kebijakan dan program pembangunan dapat dipertanggungjawabkan secara terbuka.' },
  { label: 'Partisipasi Masyarakat', desc: 'Perencanaan pembangunan yang partisipatif melibatkan seluruh elemen masyarakat.' },
  { label: 'Keterbukaan Informasi', desc: 'Akses informasi pembangunan yang terbuka dan mudah dijangkau seluruh warga.' },
  { label: 'Efektivitas & Efisiensi', desc: 'Pemanfaatan sumber daya desa secara tepat sasaran, berdaya guna, dan berkelanjutan.' },
  { label: 'Pemanfaatan Teknologi', desc: 'Pengembangan pelayanan publik berbasis digital untuk efisiensi birokrasi desa.' },
];

function SambutanTab({ profileData }: { profileData?: any }) {
  const { identity } = useVillageIdentity();
  const imageUrl =
    profileData?.kadesPhotoUrl ||
    "https://res.cloudinary.com/bloitwcz/image/upload/v1793929224/pemerintahan-desa/inrjz83hif3krkcrbelj.jpg";
  const kadesName =
    identity.namaKepalaDesa ||
    profileData?.kadesName ||
    "NURYANI";
  const kadesTitle = profileData?.kadesTitle || `Kepala ${identity.sebutanDesa} ${identity.namaDesa}`;
  const kadesSlogan = profileData?.kadesSlogan || "Tumbuh dalam Kebersamaan, Berkarya untuk Kemajuan Desa.";
  const description = profileData?.description;

  const tags = (profileData?.tagsSambutan && profileData.tagsSambutan.length > 0)
    ? profileData.tagsSambutan
    : [
      `Luas ${profileData?.luasWilayah || profileData?.luasWilayahKm2 || '7,55'} km² (6,34%)`,
      `Penduduk ${profileData?.totalPenduduk ? Number(profileData.totalPenduduk).toLocaleString('id-ID') : profileData?.jumlahPenduduk ? Number(profileData.jumlahPenduduk).toLocaleString('id-ID') : '11.287'} Jiwa (2024)`,
      `${profileData?.jumlahRw || profileData?.jumlahRW || '8'} RW & ${profileData?.jumlahRt || profileData?.jumlahRT || '56'} RT`,
      `${profileData?.jarakKecamatan || profileData?.jarakKecamatanKm || '5'} km ke Pusat Kecamatan`,
      `${profileData?.jarakKabupaten || profileData?.jarakKabupatenKm || '46'} km ke Ibu Kota Kabupaten`,
      `Kepadatan ${profileData?.kepadatanPenduduk || '1.495 jiwa/km²'}`,
      "Pertanian & Ketahanan Pangan",
      "Pemberdayaan UMKM",
      "Transformasi Digital Desa"
    ];

  const karakteristik = (profileData?.karakteristikList && profileData.karakteristikList.length > 0)
    ? profileData.karakteristikList
    : DEFAULT_KARAKTERISTIK_PUBLIC;

  const arahPembangunan = (profileData?.arahPembangunanList && profileData.arahPembangunanList.length > 0)
    ? profileData.arahPembangunanList
    : DEFAULT_ARAH_PEMBANGUNAN_PUBLIC;

  const prinsipTataKelola = (profileData?.prinsipTataKelolaList && profileData.prinsipTataKelolaList.length > 0)
    ? profileData.prinsipTataKelolaList
    : DEFAULT_PRINSIP_TATA_KELOLA_PUBLIC;

  const visiMisiBawah = profileData?.visiMisiTextBawah || "Desa Gandrungmangu memiliki modal yang kuat untuk terus berkembang. Letak wilayah, potensi pertanian, sumber daya manusia, aktivitas ekonomi masyarakat, serta kehidupan sosial yang tumbuh dari semangat kebersamaan menjadi bagian penting dalam perjalanan pembangunan desa. Ke depan, pembangunan Gandrungmangu tidak hanya berorientasi pada pembangunan fisik, tetapi juga peningkatan kualitas manusia, penguatan ekonomi masyarakat, pelestarian budaya, perlindungan lingkungan, serta peningkatan kualitas tata kelola pemerintahan berbasis digital.";

  return (
    <div className="space-y-6 sm:space-y-10">
      {/* SAMBUTAN & PROFIL UTAMA */}
      <div className="grid md:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <div className="md:col-span-4 lg:col-span-4">
          <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] overflow-hidden border border-slate-200/80 dark:border-white/10 md:sticky md:top-28">
            <div className="aspect-[4/3] sm:aspect-[3/4] relative bg-slate-200">
              <img
                src={imageUrl}
                alt={kadesTitle}
                className="w-full h-full object-cover object-top sm:object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a]/90 via-transparent to-transparent" />
            </div>
            <div className="p-4 sm:p-6 text-center bg-[#0f172a] text-white border-t border-white/10">
              <h3 className="text-xl sm:text-2xl font-display font-semibold tracking-tight text-white">{kadesName}</h3>
              <p className="text-[10px] sm:text-xs font-bold text-emerald-400 uppercase tracking-widest mt-1">{kadesTitle}</p>
            </div>
          </div>
        </div>
        <div className="md:col-span-8 lg:col-span-8 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5 sm:space-y-6">
          <div className="space-y-2 sm:space-y-3">
            <div className="inline-flex items-center gap-2 bg-[#DFDFD9] dark:bg-[#B09582]/15 border border-[#B09582]/15 dark:border-[#B09582]/30 rounded-full text-[#B09582] text-xs font-bold uppercase tracking-wider px-3.5 py-1">
              <span className="w-2 h-2 rounded-full bg-[#B09582] shrink-0" />
              <span>Profil Resmi Desa Gandrungmangu</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-display font-semibold tracking-tight text-slate-900 leading-tight">
              Gambaran Umum <span className="text-[#B09582]">Desa Gandrungmangu</span>
            </h2>
            <p className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">
              Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah
            </p>
          </div>

          <div className="prose prose-slate max-w-none space-y-4 text-slate-700 text-xs sm:text-base leading-relaxed">
            <div className="bg-[#F4F8FA] dark:bg-white/[0.04] p-4 sm:p-5 rounded-2xl">
              <p className="text-xs sm:text-base leading-relaxed text-emerald-950 font-bold italic">
                &ldquo;{kadesSlogan}&rdquo;
              </p>
            </div>
            {description ? (
              <div className="whitespace-pre-line leading-relaxed space-y-3">
                {description}
              </div>
            ) : (
              <>
                <p>
                  Desa Gandrungmangu merupakan salah satu desa yang berada di wilayah Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah. Sebagai bagian dari wilayah Kecamatan Gandrungmangu, Desa Gandrungmangu memiliki karakter wilayah pedesaan dengan kehidupan masyarakat yang erat dengan sektor pertanian, aktivitas perdagangan, kegiatan sosial kemasyarakatan, serta berbagai potensi usaha masyarakat.
                </p>
                <p>
                  Desa Gandrungmangu merupakan desa yang terus berkembang seiring dengan pertumbuhan penduduk, peningkatan kebutuhan pelayanan masyarakat, pembangunan infrastruktur, serta perkembangan aktivitas ekonomi warga. Pemerintah Desa bersama masyarakat secara berkelanjutan berupaya membangun desa melalui perencanaan yang partisipatif, pemanfaatan potensi lokal, penguatan sumber daya manusia, dan peningkatan kualitas pelayanan publik.
                </p>
                <p>
                  Secara administratif, Desa Gandrungmangu merupakan salah satu dari 14 desa yang berada di Kecamatan Gandrungmangu. Berdasarkan data BPS Kabupaten Cilacap dalam <em>Kecamatan Gandrungmangu Dalam Angka 2025</em>, Desa Gandrungmangu memiliki luas wilayah sebesar <strong>7,55 km²</strong> atau sekitar <strong>6,34 persen dari luas Kecamatan Gandrungmangu</strong>. Jarak Desa Gandrungmangu ke ibu kota Kecamatan Gandrungmangu sekitar <strong>5 km</strong>, sedangkan jarak ke ibu kota Kabupaten Cilacap sekitar <strong>46 km</strong>.
                </p>
              </>
            )}
          </div>

          <div className="pt-2 sm:pt-4 flex flex-wrap gap-2">
            {tags.map((tag: string, tIdx: number) => (
              <span key={tIdx} className="bg-[#DFDFD9] dark:bg-[#B09582]/15 border border-[#B09582]/15 dark:border-[#B09582]/30 rounded-full flex items-center gap-1.5 px-3 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-700">
                <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#B09582] shrink-0" /> {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 6 PILAR KARAKTERISTIK & JATI DIRI DESA */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5 sm:space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Karakteristik & Nilai Luhur</span>
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
          </div>
          <h3 className="text-xl sm:text-3xl md:text-4xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Karakteristik & Identitas <span className="text-[#B09582] dark:text-[#B09582]">Desa Gandrungmangu</span>
          </h3>
          <p className="text-slate-600 dark:text-slate-300 font-medium text-xs sm:text-sm">Nilai fundamental yang membentuk jati diri, modal sosial, dan arah pembangunan desa</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
          {karakteristik.map((item: any, i: number) => {
            const IconComp = item.icon || Sparkles;
            return (
              <Card key={i} className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[20px] border border-slate-200/80 dark:border-white/10 hover:border-[#B09582]/50 dark:hover:border-[#B09582]/60 transition-all duration-300 p-4 sm:p-6 space-y-3 group">
                <div className={cn("w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] flex items-center justify-center transition-transform group-hover:scale-110 shrink-0 border border-slate-200/80 dark:border-white/10", item.color || 'text-[#B09582] dark:text-[#B09582]')}>
                  <IconComp className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs sm:text-base font-sans font-bold tracking-tight text-slate-900 dark:text-white">{item.title}</h4>
                  <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">{item.desc}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* ARAH PEMBANGUNAN DESA */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5 sm:space-y-6">
        <div className="space-y-1.5 sm:space-y-2 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Fokus Pembangunan Masa Depan</span>
          </div>
          <h3 className="text-xl sm:text-3xl md:text-4xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Arah Pembangunan <span className="text-[#B09582] dark:text-[#B09582]">Desa Gandrungmangu</span>
          </h3>
          <p className="text-slate-600 dark:text-slate-300 font-medium text-xs sm:text-sm">
            Pembangunan Desa Gandrungmangu diarahkan untuk mewujudkan desa yang berkembang secara berkelanjutan dengan tetap mempertahankan karakter dan nilai-nilai masyarakat melalui fokus utama:
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {arahPembangunan.map((item: any, idx: number) => (
            <div key={idx} className="p-3.5 sm:p-4.5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-2 hover:border-emerald-500/40 transition-all">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <span className="flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-lg bg-[#111211] hover:bg-[#B09582] text-white transition-colors text-[#B09582] text-[10px] sm:text-xs font-bold">
                  {idx + 1}
                </span>
                <h4 className="font-sans font-bold text-slate-900 dark:text-white text-xs sm:text-sm tracking-tight leading-tight">
                  {item.title}
                </h4>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium pl-7 sm:pl-8">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* PRINSIP TATA KELOLA PEMERINTAHAN DESA */}
      <div className="bg-gradient-to-br from-[#111211] via-[#1A1B1A] to-[#0B0C0B] shadow-md p-5 sm:p-8 md:p-10 rounded-[24px] text-white border border-white/10 space-y-5 sm:space-y-8">
        <div className="max-w-3xl space-y-1.5 sm:space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Penyelenggaraan Pemerintahan</span>
          </div>
          <h3 className="text-xl sm:text-3xl md:text-4xl font-display font-semibold tracking-tight text-white">
            Prinsip Tata Kelola <span className="text-[#B09582]">Pemerintah Desa</span>
          </h3>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-medium">
            Pemerintah Desa Gandrungmangu merupakan unsur penyelenggara pemerintahan desa yang memiliki tugas memberikan pelayanan kepada masyarakat, melaksanakan pembangunan, melakukan pembinaan kemasyarakatan, serta memberdayakan masyarakat dengan mengedepankan prinsip:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {prinsipTataKelola.map((principle: any, i: number) => (
            <div key={i} className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5 hover:border-[#B09582]/50 hover:bg-white/10 transition-all">
              <div className="flex items-center gap-2 text-[#B09582] font-bold text-xs uppercase tracking-wider">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B09582]" />
                <span>{principle.label || principle.title}</span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 font-medium pl-6 leading-relaxed">{principle.desc}</p>
            </div>
          ))}
        </div>

        {/* GANDRUNGMANGU MENUJU DESA MANDIRI DAN BERKELANJUTAN */}
        <div className="pt-6 border-t border-white/10 space-y-3">
          <h4 className="text-lg sm:text-xl font-sans font-bold text-[#B09582] tracking-tight">
            Gandrungmangu Menuju Desa Mandiri dan Berkelanjutan
          </h4>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
            {visiMisiBawah}
          </p>
        </div>
      </div>
    </div>
  );
}

function KenaliTab({ data, isLoading, profileData }: { data: any, isLoading: boolean, profileData?: any }) {
  const [subTab, setSubTab] = useState('perangkat');

  const visiText =
    profileData?.visiText ||
    'Mewujudkan Desa Gandrungmangu yang Mandiri, Sejahtera, Berkarakter, dan Berkelanjutan melalui Tata Kelola Pemerintahan yang Bersih, Partisipatif, dan Berorientasi Pelayanan.';
  const misiList: string[] =
    Array.isArray(profileData?.misiList) && profileData.misiList.length > 0
      ? profileData.misiList
      : [
          'Meningkatkan kualitas tata kelola pemerintahan desa yang transparan, akuntabel, dan berbasis teknologi informasi.',
          'Mengembangkan perekonomian desa berbasis potensi lokal pertanian, UMKM, dan penguatan kelembagaan BUMDes.',
          'Meningkatkan ketersediaan dan kualitas infrastruktur pedesaan yang merata dan berwawasan lingkungan.',
          'Meningkatkan kualitas sumber daya manusia melalui pelayanan pendidikan, kesehatan, dan pembinaan generasi muda.',
          'Memperkokoh kerukunan masyarakat berlandaskan nilai-nilai keagamaan, kearifan lokal, dan semangat gotong royong.',
        ];
  const budayaKerja =
    profileData?.budayaKerja || 'RESPONSIF, TRANSPARAN, AKUNTABEL, DAN GOTONG ROYONG';

  const subCategories = [
    { id: 'perangkat', label: 'Perangkat Desa', icon: UserCircle2, count: data.perangkat?.length || 0 },
    { id: 'bpd', label: 'BPD Desa', icon: ShieldCheck, count: data.bpd?.length || 0 },
    { id: 'rtrw', label: 'RT / RW', icon: Landmark, count: data.rtrwGroups?.reduce((acc: number, g: any) => acc + (g.members?.length || 0), 0) || 0 },
    { id: 'posyandu', label: 'Kader Posyandu', icon: HeartHandshake, count: data.posyandu?.length || 0 },
    { id: 'linmas', label: 'Linmas Desa', icon: ShieldAlert, count: data.linmas?.length || 0 },
  ];

  return (
    <div className="space-y-6 sm:space-y-10">
      <div className="space-y-2 sm:space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
          <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
          <span>Aparatur, Visi Misi &amp; Kelembagaan</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
          Kenali <span className="text-[#B09582] dark:text-[#B09582]">Pemerintah Desa</span>
        </h2>
        <p className="text-slate-600 dark:text-slate-300 font-medium text-xs sm:text-sm md:text-base border-l-4 border-[#B09582] pl-3 sm:pl-4 uppercase tracking-tight">
          Mengenal Visi, Misi, Budaya Kerja, Pelayan Masyarakat &amp; Lembaga Desa Gandrungmangu
        </p>
      </div>

      {/* VISI, MISI & BUDAYA KERJA (SINKRON LANGSUNG DARI /admin/profil-desa TAB 2) */}
      <div className="bg-[#111211] text-white rounded-[22px] p-5 sm:p-8 border border-white/10 shadow-lg space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#E5CFC0]">
            Visi, Misi &amp; Budaya Kerja
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[10px] font-mono font-bold uppercase tracking-wider text-[#E5CFC0]">
            {budayaKerja}
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#B09582]">Visi Desa</p>
          <p className="text-sm sm:text-base md:text-lg font-display font-medium text-white leading-relaxed">
            &ldquo;{visiText}&rdquo;
          </p>
        </div>

        <div className="space-y-2 pt-2 border-t border-white/10">
          <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#B09582]">Misi Pembangunan</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {misiList.map((misi, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-200 leading-relaxed"
              >
                <CheckCircle2 className="h-4 w-4 text-[#B09582] shrink-0 mt-0.5" />
                <span>{misi.replace(/^\d+\.\s*/, '')}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Tabs value={subTab} onValueChange={setSubTab} className="w-full space-y-4 sm:space-y-8">
        {/* SUB-TABS NAVIGATION (WRAPPED, NO HORIZONTAL SCROLL) */}
        <div className="w-full">
          <TabsList className="bg-[#F4F8FA] dark:bg-white/[0.04] p-1.5 sm:p-2 rounded-2xl sm:rounded-full h-auto flex flex-wrap items-center justify-center border border-slate-200/80 dark:border-white/10 gap-1 sm:gap-1.5 w-full">
            {subCategories.map((cat) => (
              <TabsTrigger
                key={cat.id}
                value={cat.id}
                className="rounded-xl sm:rounded-full px-2.5 sm:px-4 md:px-5 py-1.5 sm:py-2.5 font-sans font-bold uppercase text-[10px] sm:text-xs tracking-wider transition-all gap-1 sm:gap-1.5 flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white data-[state=active]:bg-[#111211] data-[state=active]:text-white data-[state=active]:shadow-sm"
              >
                <cat.icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                <span>{cat.label}</span>
                {!isLoading && cat.count > 0 && (
                  <span className={cn(
                    "ml-0.5 sm:ml-1 px-1.5 py-0.2 rounded-full text-[8px] sm:text-[9px] font-bold shrink-0",
                    subTab === cat.id ? "bg-white/20 text-white" : "bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200"
                  )}>
                    {cat.count}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* TAB 1: PERANGKAT DESA */}
        <TabsContent value="perangkat" className="space-y-4 sm:space-y-8 focus-visible:outline-none animate-in fade-in-50 duration-300">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-[#B09582] rounded-2xl flex items-center justify-center">
              <UserCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">Perangkat Desa</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-500 font-medium">Pemerintah Desa Gandrungmangu</p>
            </div>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />)}
            </div>
          ) : data.perangkat?.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
              {data.perangkat.map((o: Official) => <OfficialCard key={o.id} official={o} />)}
            </div>
          ) : (
            <div className="p-6 sm:p-12 text-center bg-[#F4F8FA] dark:bg-white/[0.04] rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-2">
              <UserCircle2 className="h-8 w-8 sm:h-12 sm:w-12 text-slate-500 dark:text-slate-500 mx-auto mb-2 sm:mb-3" />
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-500 font-medium">Data Perangkat Desa dapat dikelola melalui Admin Panel.</p>
            </div>
          )}
        </TabsContent>

        {/* TAB 2: BPD DESA */}
        <TabsContent value="bpd" className="space-y-4 sm:space-y-8 focus-visible:outline-none animate-in fade-in-50 duration-300">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-[#B09582] rounded-2xl flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">Badan Permusyawaratan Desa (BPD)</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-500 font-medium">Lembaga Permusyawaratan & Pengawasan Desa</p>
            </div>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />)}
            </div>
          ) : data.bpd?.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
              {data.bpd.map((o: Official) => <OfficialCard key={o.id} official={o} />)}
            </div>
          ) : (
            <div className="p-6 sm:p-12 text-center bg-[#F4F8FA] dark:bg-white/[0.04] rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-2">
              <ShieldCheck className="h-8 w-8 sm:h-12 sm:w-12 text-slate-500 dark:text-slate-500 mx-auto mb-2 sm:mb-3" />
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-500 font-medium">Data BPD Desa dapat dikelola melalui Admin Panel.</p>
            </div>
          )}
        </TabsContent>

        {/* TAB 3: RT / RW */}
        <TabsContent value="rtrw" className="space-y-4 sm:space-y-8 focus-visible:outline-none animate-in fade-in-50 duration-300">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-[#B09582] rounded-2xl flex items-center justify-center">
              <Landmark className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">Lembaga Kemasyarakatan (RT / RW)</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-500 font-medium">Terbagi dalam 8 Rukun Warga (RW) dan 56 Rukun Tetangga (RT)</p>
            </div>
          </div>
          {isLoading ? (
            <div className="space-y-4 sm:space-y-6">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 sm:h-48 w-full rounded-[22px]" />)}
            </div>
          ) : data.rtrwGroups?.length > 0 ? (
            <div className="space-y-4 sm:space-y-8">
              {data.rtrwGroups.map((group: any, i: number) => (
                <div key={i} className="space-y-4 sm:space-y-5 p-4 sm:p-6 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="h-px flex-1 bg-stone-300/60 dark:bg-white/10" />
                    <span className="bg-[#DFDFD9] dark:bg-[#B09582]/15 border border-[#B09582]/15 dark:border-[#B09582]/30 rounded-full text-[#B09582] dark:text-[#B09582] font-sans font-bold uppercase text-[10px] sm:text-xs tracking-wider px-4 py-1.5">
                      {group.rwLabel}
                    </span>
                    <div className="h-px flex-1 bg-stone-300/60 dark:bg-white/10" />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 md:gap-5">
                    {group.members.map((o: Official) => <OfficialCard key={o.id} official={o} isSmall />)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 sm:p-12 text-center bg-[#F4F8FA] dark:bg-white/[0.04] rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-2">
              <Landmark className="h-8 w-8 sm:h-12 sm:w-12 text-slate-500 dark:text-slate-500 mx-auto" />
              <p className="text-xs sm:text-sm text-slate-800 dark:text-white font-bold uppercase tracking-wider">Wilayah Terdiri atas 8 RW dan 56 RT</p>
              <p className="text-xs text-slate-500 dark:text-slate-500 font-medium">Data pengurus RT & RW dapat dikelola melalui Admin Panel.</p>
            </div>
          )}
        </TabsContent>

        {/* TAB 4: KADER POSYANDU */}
        <TabsContent value="posyandu" className="space-y-4 sm:space-y-8 focus-visible:outline-none animate-in fade-in-50 duration-300">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#F4F8FA] dark:bg-white/[0.04] text-rose-600 dark:text-rose-400 rounded-2xl flex items-center justify-center">
              <HeartHandshake className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">Kader Posyandu Desa</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-500 font-medium">Kader Pelayanan Kesehatan & Posyandu Desa Gandrungmangu</p>
            </div>
          </div>
          {isLoading ? (
            <div className="space-y-4 sm:space-y-6">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 sm:h-48 w-full rounded-[22px]" />)}
            </div>
          ) : data.posyanduGroups?.length > 0 ? (
            <div className="space-y-4 sm:space-y-8">
              {data.posyanduGroups.map((group: any, i: number) => (
                <div key={group.groupName || i} className="space-y-4 sm:space-y-5 p-4 sm:p-6 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="h-px flex-1 bg-stone-300/60 dark:bg-white/10" />
                    <span className="bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/25 rounded-full text-rose-700 dark:text-rose-300 font-sans font-bold uppercase text-[10px] sm:text-xs tracking-wider px-4 py-1.5">
                      {group.label} ({group.members.length})
                    </span>
                    <div className="h-px flex-1 bg-stone-300/60 dark:bg-white/10" />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 md:gap-5">
                    {group.members.map((o: Official) => <OfficialCard key={o.id} official={o} isSmall />)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 sm:p-12 text-center bg-[#F4F8FA] dark:bg-white/[0.04] rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-2">
              <HeartHandshake className="h-8 w-8 sm:h-12 sm:w-12 text-slate-500 dark:text-slate-500 mx-auto mb-2 sm:mb-3" />
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-500 font-medium">Data Kader Posyandu dapat dikelola melalui Admin Panel.</p>
            </div>
          )}
        </TabsContent>

        {/* TAB 5: LINMAS DESA */}
        <TabsContent value="linmas" className="space-y-4 sm:space-y-8 focus-visible:outline-none animate-in fade-in-50 duration-300">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-[#B09582] rounded-2xl flex items-center justify-center">
              <ShieldAlert className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">Satuan Linmas (Satlinmas)</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-500 font-medium">Satuan Perlindungan Masyarakat Desa Gandrungmangu</p>
            </div>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />)}
            </div>
          ) : data.linmas?.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
              {data.linmas.map((o: Official) => <OfficialCard key={o.id} official={o} />)}
            </div>
          ) : (
            <div className="p-6 sm:p-12 text-center bg-[#F4F8FA] dark:bg-white/[0.04] rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-2">
              <ShieldAlert className="h-8 w-8 sm:h-12 sm:w-12 text-slate-500 dark:text-slate-500 mx-auto mb-2 sm:mb-3" />
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-500 font-medium">Data Satuan Linmas dapat dikelola melalui Admin Panel.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

const DEFAULT_HISTORY_TIMELINE = [
  {
    period: 'Toponimi & Babad Alas',
    title: 'Asal-Usul Nama "Gandrungmangu" & Pembukaan Lahan',
    desc: 'Berada di wilayah Kecamatan Gandrungmangu dengan kekayaan budaya Jawa Banyumasan, nama "Gandrungmangu" mencerminkan semangat pelayanan yang tulus dan kesuburan lahan agraris yang dibuka para sesepuh perintis menjadi permukiman produktif.',
    icon: History
  },
  {
    period: 'Penataan Wilayah Administratif',
    title: 'Pembentukan Dusun, 8 RW & 56 RT',
    desc: 'Desa Gandrungmangu (Kode Wilayah Kemendagri 33.01.10.2004, Kode Pos 53254) menata wilayah seluas 7,55 km² (6,34% luas kecamatan) ke dalam wilayah dusun serta 8 RW dan 56 RT (BPS MFD 2024).',
    icon: Landmark
  },
  {
    period: 'Penguatan Ekonomi & Infrastruktur',
    title: 'Pertanian Produktif, UMKM & 19 Ruas Jalan Desa',
    desc: 'Didukung jaringan 3 ruas Jalan Kabupaten (8,04 km) dan 19 ruas Jalan Desa sepanjang 10,85 km (SOLID Gandrungmangu), aktivitas pertanian, perdagangan rakyat, UMKM, dan satuan pendidikan berkembang pesat.',
    icon: Sparkles
  },
  {
    period: 'Era Transformasi Digital (2024–2025)',
    title: 'Pelayanan Publik Digital & Keterbukaan Data',
    desc: 'Dengan penduduk 11.287 jiwa (BPS 2025, 68,94% usia produktif), Pemerintah Desa Gandrungmangu menghadirkan layanan surat online, transparansi APBDes, dan keterbukaan statistik desa berbasis digital.',
    icon: TrendingUp
  },
];

function SejarahTab({ profileData }: { profileData?: any }) {
  const historyTimeline = (profileData?.sejarahTimeline && profileData.sejarahTimeline.length > 0)
    ? profileData.sejarahTimeline
    : DEFAULT_HISTORY_TIMELINE;

  return (
    <div className="space-y-6 sm:space-y-12 max-w-4xl mx-auto">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
          <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
          <span>Sejarah & Penelusuran Desa</span>
          <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
        </div>
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-display font-semibold tracking-tight text-slate-900 dark:text-white leading-none">
          {profileData?.sejarahTitle || (
            <>Sejarah <span className="text-[#B09582] dark:text-[#B09582]">Desa Gandrungmangu</span></>
          )}
        </h2>
        <p className="text-slate-600 dark:text-slate-300 font-bold uppercase text-[10px] sm:text-xs tracking-wider">
          Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah
        </p>
      </div>

      {/* Rincian Sejarah Narrative Card */}
      <Card className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 p-5 sm:p-8 md:p-10 space-y-5 sm:space-y-6">
        <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#DFDFD9] dark:bg-[#B09582]/15 border border-[#B09582]/15 dark:border-[#B09582]/30 rounded-full px-3.5 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#B09582] dark:text-[#B09582]">
          <History className="h-3.5 w-3.5 text-[#B09582] dark:text-[#B09582]" /> Narasi Sejarah Desa Gandrungmangu
        </div>
        <div className="prose prose-slate max-w-none text-slate-800 dark:text-slate-200 space-y-6 text-xs sm:text-base leading-relaxed">
          {profileData?.sejarahContent || profileData?.sejarahAsalUsul ? (
            <div className="whitespace-pre-line space-y-4">
              {profileData.sejarahContent || profileData.sejarahAsalUsul}
            </div>
          ) : (
            <>
              {/* Bagian 1: Toponimi & Asal-Usul Nama Gandrungmangu */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#B09582] dark:bg-[#B09582] shrink-0" />
                  <h3 className="text-base sm:text-xl font-display font-semibold tracking-tight text-slate-900 dark:text-white m-0">
                    Toponimi &amp; Asal-Usul Nama Gandrungmangu
                  </h3>
                </div>
                <p>
                  Secara geografis dan kultural, <strong>Desa Gandrungmangu</strong> berada di wilayah Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah yang kental dengan tradisi gotong royong dan budaya Jawa Banyumasan. Nama <em>&ldquo;Gandrungmangu&rdquo;</em> merepresentasikan cita-cita luhur masyarakat sejak masa pembukaan lahan (<em>babad alas</em>) oleh para sesepuh perintis sebagai desa yang subur, rukun, dan mengutamakan pelayanan bagi sesama.
                </p>
              </div>

              {/* Bagian 2: Kedudukan & Perkembangan Wilayah Administratif */}
              <div className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#B09582] dark:bg-[#B09582] shrink-0" />
                  <h3 className="text-base sm:text-xl font-display font-semibold tracking-tight text-slate-900 dark:text-white m-0">
                    Kedudukan &amp; Perkembangan Wilayah Desa
                  </h3>
                </div>
                <p>
                  Desa Gandrungmangu merupakan salah satu dari 14 desa administratif di wilayah Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah (Kode Wilayah Kemendagri <strong>33.01.10.2004</strong>, Kode Pos <strong>53254</strong>). Wilayah Desa Gandrungmangu memiliki luas <strong>7,55 km²</strong> (6,34% luas kecamatan), berjarak <strong>5 km</strong> dari ibu kota Kecamatan Gandrungmangu dan <strong>46 km</strong> dari ibu kota Kabupaten Cilacap.
                </p>
                <p>
                  Dalam tata kelola pemerintahan dan kemasyarakatan, wilayah Desa Gandrungmangu terbagi ke dalam wilayah dusun serta mencakup <strong>8 Rukun Warga (RW) dan 56 Rukun Tetangga (RT)</strong> berdasarkan Pemutakhiran Master File Desa (MFD) BPS 2024.
                </p>
              </div>

              {/* Bagian 3: Pusat Aktivitas Ekonomi & Infrastruktur */}
              <div className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#B09582] dark:bg-[#B09582] shrink-0" />
                  <h3 className="text-base sm:text-xl font-display font-semibold tracking-tight text-slate-900 dark:text-white m-0">
                    Dinamika Sosial, Ekonomi &amp; Infrastruktur Desa
                  </h3>
                </div>
                <p>
                  Kehidupan ekonomi masyarakat Desa Gandrungmangu bertumpu pada sektor pertanian pangan, perkebunan, peternakan, serta perdagangan rakyat dan UMKM. Berdasarkan publikasi resmi <em>BPS Kabupaten Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025)</em>, penduduk Desa Gandrungmangu berjumlah <strong>11.287 jiwa</strong> (5.800 laki-laki dan 5.487 perempuan — terbesar di Kecamatan Gandrungmangu), dengan <strong>7.781 jiwa (68,94%)</strong> berada pada kelompok usia produktif 15–64 tahun.
                </p>
                <p>
                  Di bidang konektivitas dan layanan dasar, Desa Gandrungmangu terhubung melalui <strong>3 ruas Jalan Kabupaten</strong> (Gandrungmangu–Ciloning, Jl. Lingkar Kecamatan Gandrungmangu, dan Jl. SMPN 1 Gandrungmangu sepanjang 8,04 km) serta <strong>19 ruas Jalan Desa</strong> sepanjang 10,85 km, didukung satuan pendidikan formal dan keagamaan (PAUD/TK/RA, SD/MI, dan TPQ) serta layanan kesehatan Posyandu di setiap wilayah RW.
                </p>
              </div>

              {/* Bagian 4: Pelestarian Arsip & Silsilah Kepemimpinan */}
              <div className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#B09582] dark:bg-[#B09582] shrink-0" />
                  <h3 className="text-base sm:text-xl font-display font-semibold tracking-tight text-slate-900 dark:text-white m-0">
                    Dokumentasi Arsip &amp; Ingatan Kolektif
                  </h3>
                </div>
                <p>
                  Pemerintah Desa Gandrungmangu terus mendokumentasikan arsip resmi desa, silsilah kepemimpinan Kepala Desa dari masa ke masa, serta cerita tutur (<em>folklore</em>) para sesepuh secara proporsional sebagai warisan pengetahuan bagi generasi penerus.
                </p>
                <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 font-medium text-slate-900 dark:text-slate-100 text-xs sm:text-sm italic">
                  Redaksi sejarah rinci (tokoh perintis/ki buyut, tahun berdiri definitif, serta daftar Kepala Desa dari periode awal hingga kini) dapat dilengkapi dan diperbarui kapan saja oleh Admin melalui menu <strong>/admin/profil-desa → Tab Sejarah</strong>.
                </div>
              </div>
            </>
          )}
        </div>

        {/* CATATAN RESMI VERIFIKASI SEJARAH */}
        <div className="pt-4 sm:pt-6 border-t border-slate-200/70 dark:border-white/10 space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-amber-400/40 dark:border-amber-500/20 space-y-2 text-slate-800 dark:text-slate-200">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-sans font-bold uppercase text-xs sm:text-sm tracking-wide">
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Catatan Verifikasi Sumber Sejarah Resmi</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {profileData?.catatanVerifikasiSejarah || 'Narasi sejarah Desa Gandrungmangu bersumber dari dokumen sejarah desa, arsip pemerintahan, keterangan tokoh masyarakat, atau hasil penelusuran yang telah dikonfirmasi oleh pemerintah desa. Publikasi resmi BPS Kecamatan Gandrungmangu Dalam Angka 2025 tidak menyediakan uraian khusus mengenai asal-usul nama Gandrungmangu, tahun berdiri desa, tokoh pendiri, maupun filosofi nama desa. Oleh sebab itu, rincian naratif sejarah terus diverifikasi dan disempurnakan bersama Pemerintah Desa Gandrungmangu.'}
            </p>
          </div>

          <div className="p-5 sm:p-7 rounded-[22px] bg-gradient-to-br from-[#111211] via-[#0A3A4A] to-[#111211] shadow-md text-white space-y-2.5 border border-white/10">
            <p className="text-[10px] sm:text-xs font-bold text-[#B09582] uppercase tracking-wider">Amanat Nilai Luhur Desa</p>
            <p className="text-xs sm:text-base text-slate-200 leading-relaxed font-medium italic">
              &ldquo;{profileData?.amanatNilaiLuhur || 'Membangun desa berpijak pada sejarah kebersamaan, menghargai jasa para perintis dan tokoh desa, serta melangkah maju dengan semangat gotong royong untuk kemakmuran seluruh warga Gandrungmangu.'}&rdquo;
            </p>
            <p className="text-[11px] sm:text-sm font-bold text-[#B09582] pt-2 border-t border-white/10 uppercase tracking-wider">
              Gandrungmangu — Tumbuh dalam Kebersamaan, Berkarya untuk Kemajuan Desa.
            </p>
          </div>
        </div>
      </Card>

      {/* TIMELINE JEJAK HISTORIS */}
      <div className="space-y-6">
        <h3 className="text-xl sm:text-3xl font-display font-semibold text-slate-900 dark:text-white uppercase tracking-tight text-center">
          Tahapan <span className="text-[#B09582] dark:text-[#B09582]">Perjalanan Desa</span>
        </h3>

        <div className="relative space-y-4 sm:space-y-6">
          {/* Vertical Line */}
          <div className="absolute left-5 md:left-1/2 top-0 bottom-0 w-1 bg-slate-200/90 dark:bg-white/10 -translate-x-1/2" />

          {historyTimeline.map((event: any, i: number) => {
            const IconComp = (typeof event.icon === 'function') ? event.icon : History;
            return (
              <div key={i} className={cn(
                "relative flex items-center gap-4 sm:gap-10",
                i % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
              )}>
                {/* Timeline Dot */}
                <div className="absolute left-5 md:left-1/2 -translate-x-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#111211] hover:bg-[#B09582] text-white transition-colors border-2 border-white/80 dark:border-white/20 shadow-md flex items-center justify-center z-10 text-[#B09582]">
                  <IconComp className="h-4 w-4" />
                </div>

                {/* Content Side */}
                <div className="flex-1 pl-12 sm:pl-14 md:pl-0 min-w-0">
                  <Card className={cn(
                    "bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[20px] border border-slate-200/80 dark:border-white/10 hover:border-[#B09582]/50 dark:hover:border-[#B09582]/60 transition-all duration-300 group overflow-hidden",
                    i % 2 === 0 ? "md:mr-8" : "md:ml-8"
                  )}>
                    <div className={cn("h-1.5 w-full", i % 2 === 0 ? "bg-[#111211] dark:bg-emerald-500" : "bg-[#B09582] dark:bg-[#B09582]")} />
                    <CardContent className="p-4 sm:p-6 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] sm:text-xs font-sans font-bold text-[#B09582] dark:text-[#B09582] uppercase tracking-wider">{event.period}</span>
                        <Calendar className="h-4 w-4 text-slate-500" />
                      </div>
                      <h4 className="text-sm sm:text-lg font-sans font-bold text-slate-900 dark:text-white tracking-tight">{event.title}</h4>
                      <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed font-medium">
                        {event.desc}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Empty Side */}
                <div className="hidden md:flex flex-1" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PetaTab({ profileData }: { profileData?: any }) {
  const batasUtara = profileData?.batasUtara || 'Desa Gandrungmanis / Desa Gandrungmangu';
  const batasTimur = profileData?.batasTimur || 'Desa Gandrungmanis / Kecamatan Kawunganten';
  const batasSelatan = profileData?.batasSelatan || 'Desa Cisumur / Desa Sidaurip';
  const batasBarat = profileData?.batasBarat || 'Desa Wringinharjo / Desa Bulusari';
  const jarakKec = profileData?.jarakKecamatan || profileData?.jarakKecamatanKm || '5';
  const jarakKab = profileData?.jarakKabupaten || profileData?.jarakKabupatenKm || '46';
  const luasWilayah = profileData?.luasWilayah || profileData?.luasWilayahKm2 || '7,55';
  const latNum = profileData?.koordinatLat ? parseFloat(profileData.koordinatLat) : -7.5522;
  const lngNum = profileData?.koordinatLng ? parseFloat(profileData.koordinatLng) : 108.8595;
  const coordDisplay = `${latNum}°, ${lngNum}°`;

  return (
    <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10">
      <div className="lg:col-span-8 space-y-4 sm:space-y-6">
        <Card className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] overflow-hidden border border-slate-200/80 dark:border-white/10 h-[280px] sm:h-[450px] md:h-[550px] relative group">
          <VillageMap lat={latNum} lng={lngNum} />
          <div className="absolute top-4 left-4 pointer-events-none z-10">
            <div className="bg-[#111211] hover:bg-[#B09582] text-white transition-colors text-[#B09582] font-sans font-bold uppercase text-xs tracking-wider px-4 py-2 rounded-full border border-white/10 shadow-xs">
              Peta Geografis Desa Gandrungmangu
            </div>
          </div>
        </Card>

        {/* Titik Koordinat & Ringkasan Jarak */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] border border-slate-200/80 dark:border-white/10 space-y-2 flex flex-col justify-between">
            <div className="space-y-0.5">
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-500 uppercase tracking-wider">Titik Koordinat</p>
              <p className="text-xs sm:text-sm font-mono font-bold text-slate-800 dark:text-white break-all select-all">{coordDisplay}</p>
            </div>
            <a
              href={`https://www.google.com/maps?q=${latNum},${lngNum}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#B09582] dark:text-[#B09582] hover:underline transition-colors pt-2 border-t border-slate-200/70 dark:border-white/10 uppercase tracking-wider"
            >
              <span>Buka di Google Maps</span> <ArrowRight className="h-3 w-3 shrink-0" />
            </a>
          </div>
          <div className="grid grid-cols-2 sm:contents gap-2.5">
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] border border-slate-200/80 dark:border-white/10 space-y-1">
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-500 uppercase tracking-wider">Ke Kecamatan</p>
              <p className="text-xl sm:text-3xl font-sans font-bold text-slate-900 dark:text-white">{jarakKec} KM</p>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-500 font-medium break-words">Gandrungmangu</p>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] border border-slate-200/80 dark:border-white/10 space-y-1">
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-500 uppercase tracking-wider">Ke Kabupaten</p>
              <p className="text-xl sm:text-3xl font-sans font-bold text-slate-900 dark:text-white">{jarakKab} KM</p>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-500 font-medium break-words">Cilacap</p>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4 sm:space-y-6">
        {/* 5. BATAS WILAYAH DESA */}
        <Card className="bg-gradient-to-br from-[#111211] via-[#0A3A4A] to-[#111211] shadow-md rounded-[22px] border border-white/10 text-white overflow-hidden">
          <CardContent className="p-5 sm:p-7 space-y-4 sm:space-y-6">
            <div className="space-y-1.5 sm:space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] uppercase">
                <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
                <span>Geografis & Batas</span>
              </div>
              <h3 className="text-xl sm:text-3xl font-display font-semibold tracking-tight text-white">Batas Wilayah</h3>
              <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed font-medium">
                Berdasarkan data monografi dan batas wilayah administrasi desa Gandrungmangu di Kecamatan Gandrungmangu:
              </p>
            </div>

            {/* Batas Wilayah Card */}
            <div className="space-y-2">
              {[
                { dir: 'SEBELAH UTARA', label: batasUtara, icon: 'U' },
                { dir: 'SEBELAH TIMUR', label: batasTimur, icon: 'T' },
                { dir: 'SEBELAH SELATAN', label: batasSelatan, icon: 'S' },
                { dir: 'SEBELAH BARAT', label: batasBarat, icon: 'B' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5 sm:gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#B09582]/15 dark:bg-[#B09582]/15 text-[#B09582] flex items-center justify-center font-bold text-xs sm:text-sm shrink-0 border border-[#B09582]/30 dark:border-cyan-400/30">
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[8px] sm:text-[9px] font-bold text-[#B09582]/80 uppercase tracking-wider">{item.dir}</p>
                    <p className="font-bold text-xs sm:text-sm text-white break-words leading-tight">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 sm:pt-4 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-[#B09582] text-xs font-bold uppercase tracking-wider">
                <Compass className="h-4 w-4 shrink-0" />
                <span>Luas Wilayah Total</span>
              </div>
              <div className="p-3 sm:p-3.5 rounded-2xl bg-white/10 border border-white/15 font-mono text-[11px] sm:text-xs text-white flex justify-between items-center">
                <span>Luas: {luasWilayah} km²</span>
                <span className="text-[#B09582] font-bold">6,34% Luas Kec.</span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 italic">
                *Data bersumber dari BPS Kabupaten Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025, Tabel 1.1 & 1.2).
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 4. KONDISI GEOGRAFIS DESA */}
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-6 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-2 sm:space-y-3">
          <h4 className="text-xs font-bold text-[#B09582] dark:text-[#B09582] uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            <span>Karakter Geografis Wilayah</span>
          </h4>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            {profileData?.deskripsiPeta || 'Secara umum, wilayah Desa Gandrungmangu memiliki karakter pedesaan dengan kawasan permukiman warga yang asri, bentangan persawahan subur, lahan pertanian tanaman pangan, perkebunan, serta berbagai denyut aktivitas ekonomi masyarakat.'}
          </p>
        </div>
      </div>
    </div>
  );
}

function WilayahTab({ profileData }: { profileData?: any }) {
  const rawLuas = profileData?.luasWilayah ?? profileData?.luasWilayahKm2;
  const luasWilayahStr =
    typeof rawLuas === 'number'
      ? rawLuas.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : rawLuas || '7,55';
  const totalPendudukNum = profileData?.totalPenduduk
    ? Number(profileData.totalPenduduk)
    : profileData?.jumlahPenduduk
      ? Number(profileData.jumlahPenduduk)
      : 11287;
  const totalPendudukStr = totalPendudukNum.toLocaleString('id-ID');
  const rawKepadatan = profileData?.kepadatanPenduduk;
  const kepadatanStr =
    typeof rawKepadatan === 'number'
      ? `${rawKepadatan.toLocaleString('id-ID')} jiwa/km²`
      : rawKepadatan
        ? String(rawKepadatan).includes('jiwa')
          ? String(rawKepadatan)
          : `${rawKepadatan} jiwa/km²`
        : '1.495 jiwa/km²';
  const rasioGenderStr = profileData?.rasioJenisKelamin
    ? String(profileData.rasioJenisKelamin).replace('.', ',')
    : '105,70';
  const rwStr = profileData?.jumlahRW ?? profileData?.jumlahRw ?? '8';
  const rtStr = profileData?.jumlahRT ?? profileData?.jumlahRt ?? '56';
  const jarakKecStr = profileData?.jarakKecamatanKm ?? profileData?.jarakKecamatan ?? '5';
  const jarakKabStr = profileData?.jarakKabupatenKm ?? profileData?.jarakKabupaten ?? '46';
  const rawLaki = profileData?.jumlahLakiLaki ?? profileData?.pendudukLakiLaki;
  const rawPerem = profileData?.jumlahPerempuan ?? profileData?.pendudukPerempuan;
  const lakiStr =
    typeof rawLaki === 'number' ? rawLaki.toLocaleString('id-ID') : rawLaki || '5.800';
  const peremStr =
    typeof rawPerem === 'number' ? rawPerem.toLocaleString('id-ID') : rawPerem || '5.487';
  const catatanSumberBps =
    profileData?.catatanSumberBps ||
    'Berdasarkan data kependudukan resmi yang dimuat dalam Kecamatan Gandrungmangu Dalam Angka 2025 (BPS Kabupaten Cilacap).';

  // 1. Data Singkat & Indikator Resmi BPS 2025 (Kondisi 2024 / Pembaruan Profil)
  const dataSingkat = [
    { label: 'Nama Desa', val: 'Gandrungmangu' },
    { label: 'Kecamatan', val: 'Gandrungmangu' },
    { label: 'Kabupaten', val: 'Cilacap' },
    { label: 'Provinsi', val: 'Jawa Tengah' },
    { label: 'Luas Wilayah', val: `${luasWilayahStr} km²` },
    { label: 'Persentase Luas Kecamatan', val: '6,34%' },
    { label: 'Jarak ke Ibu Kota Kecamatan', val: `${jarakKecStr} km` },
    { label: 'Jarak ke Ibu Kota Kabupaten', val: `${jarakKabStr} km` },
    { label: 'Jumlah RW', val: `${rwStr} RW` },
    { label: 'Jumlah RT', val: `${rtStr} RT` },
    { label: 'Jumlah Penduduk (2024)', val: `${totalPendudukStr} jiwa` },
    { label: 'Penduduk Laki-laki', val: `${lakiStr} jiwa` },
    { label: 'Penduduk Perempuan', val: `${peremStr} jiwa` },
    { label: 'Persentase Penduduk Kecamatan', val: '9,63%' },
    { label: 'Kepadatan Penduduk', val: kepadatanStr },
    { label: 'Rasio Jenis Kelamin', val: rasioGenderStr },
  ];

  // 5. Pendidikan Kecamatan Gandrungmangu (BPS Tabel 4.1.2 — 2023/2024 & 2024/2025)
  const pendidikanKecamatan = [
    { jenjang: 'Taman Kanak-Kanak (TK)', jumlah: 21 },
    { jenjang: 'Raudatul Athfal (RA)', jumlah: 18 },
    { jenjang: 'Sekolah Dasar (SD)', jumlah: 59 },
    { jenjang: 'Madrasah Ibtidaiyah (MI)', jumlah: 18 },
    { jenjang: 'Sekolah Menengah Pertama (SMP)', jumlah: 13 },
    { jenjang: 'Madrasah Tsanawiyah (MTs)', jumlah: 5 },
    { jenjang: 'Sekolah Menengah Atas (SMA)', jumlah: 2 },
    { jenjang: 'Sekolah Menengah Kejuruan (SMK)', jumlah: 2 },
    { jenjang: 'Madrasah Aliyah (MA)', jumlah: 1 },
  ];

  // Satuan Pendidikan Teridentifikasi di Desa Gandrungmangu (Kemendikdasmen & Data Desa)
  const sekolahGandrungmangu = {
    paudTk: [
      { nama: 'TK / RA Desa Gandrungmangu', status: 'Layanan Pendidikan Anak Usia Dini di Wilayah RW Desa Gandrungmangu' },
      { nama: 'PAUD / KB & TPQ Desa Gandrungmangu', status: 'Tersebar di Lingkungan 8 RW Desa Gandrungmangu' },
    ],
    dasar: [
      { nama: 'SD Negeri di Desa Gandrungmangu', tipe: 'Satuan Pendidikan Dasar Negeri Desa Gandrungmangu' },
      { nama: 'Madrasah Ibtidaiyah (MI) Desa Gandrungmangu', tipe: 'Pendidikan Dasar Keagamaan di Desa Gandrungmangu' },
      { nama: 'Pendidikan Menengah & Keagamaan', tipe: 'Akses SMP/MTs/SMA/SMK di Kecamatan Gandrungmangu (5 km)' },
    ],
  };

  // 6. Fasilitas Kesehatan Kecamatan Gandrungmangu (BPS 2024)
  const faskesKecamatan = [
    { jenis: 'Rumah sakit', jumlah: 0 },
    { jenis: 'Puskesmas rawat inap', jumlah: 1 },
    { jenis: 'Puskesmas tanpa rawat inap', jumlah: 4 },
    { jenis: 'Apotek', jumlah: 6 },
  ];

  return (
    <div className="space-y-6 sm:space-y-10">
      {/* 1. GAMBARAN UMUM DESA */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Bagian 1 • Gambaran Umum Desa</span>
          </div>
          <h2 className="text-xl sm:text-3xl md:text-4xl font-display font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
            Profil & Gambaran Umum <span className="text-[#B09582] dark:text-[#B09582]">Desa Gandrungmangu</span>
          </h2>
          <p className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">
            Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah
          </p>
        </div>

        <div className="prose prose-slate max-w-none text-slate-700 dark:text-slate-300 text-xs sm:text-sm leading-relaxed space-y-2.5">
          <p>
            Desa Gandrungmangu merupakan salah satu desa di Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah. Desa ini memiliki luas wilayah <strong>{luasWilayahStr} km²</strong> dan berjarak sekitar <strong>{jarakKecStr} km dari ibu kota Kecamatan Gandrungmangu</strong> serta sekitar <strong>{jarakKabStr} km dari ibu kota Kabupaten Cilacap</strong>.
          </p>
          <p>
            Data kewilayahan dan kependudukan dalam profil ini mengacu pada publikasi resmi <em>Kecamatan Gandrungmangu Dalam Angka 2025</em> yang diterbitkan oleh Badan Pusat Statistik (BPS) Kabupaten Cilacap. Data yang disajikan terutama menggambarkan kondisi tahun 2024.
          </p>
        </div>

        {/* 2. DATA SINGKAT DESA GRID STATS */}
        <div className="pt-2">
          <div className="flex items-center gap-2 pb-3 text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">
            <CheckCircle2 className="h-4 w-4 text-[#B09582] dark:text-[#B09582]" />
            <span>Bagian 2 • Data Singkat Desa</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3.5">
            <div className="p-3 sm:p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-center sm:text-left">
              <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">Luas Wilayah</p>
              <p className="text-sm sm:text-xl font-sans font-black text-slate-900 dark:text-white">{luasWilayahStr} <span className="text-[10px] font-normal text-slate-500">km²</span></p>
              <p className="text-[9px] text-[#B09582] dark:text-[#B09582] font-bold">6,34% luas kec.</p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-center sm:text-left">
              <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">Penduduk</p>
              <p className="text-sm sm:text-xl font-sans font-black text-slate-900 dark:text-white">{totalPendudukStr} <span className="text-[10px] font-normal text-slate-500">jiwa</span></p>
              <p className="text-[9px] text-[#B09582] dark:text-[#B09582] font-bold">9,63% penduduk kec.</p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-center sm:text-left">
              <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">Kepadatan</p>
              <p className="text-sm sm:text-xl font-sans font-black text-slate-900 dark:text-white">{kepadatanStr.split(' ')[0]} <span className="text-[10px] font-normal text-slate-500">/km²</span></p>
              <p className="text-[9px] text-slate-500 font-medium">jiwa per km²</p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-center sm:text-left">
              <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">Rasio Gender</p>
              <p className="text-sm sm:text-xl font-sans font-black text-slate-900 dark:text-white">{rasioGenderStr}</p>
              <p className="text-[9px] text-slate-500 font-medium">L: {lakiStr} / P: {peremStr}</p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-center sm:text-left">
              <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">Wilayah RT / RW</p>
              <p className="text-sm sm:text-xl font-sans font-black text-slate-900 dark:text-white">{rwStr} RW / {rtStr} RT</p>
              <p className="text-[9px] text-slate-500 font-medium">Unit Administrasi</p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-center sm:text-left">
              <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">Jarak Akses</p>
              <p className="text-sm sm:text-xl font-sans font-black text-slate-900 dark:text-white">{jarakKecStr} km / {jarakKabStr} km</p>
              <p className="text-[9px] text-slate-500 font-medium">Kecamatan / Kab.</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DATA KEWILAYAHAN DAN ADMINISTRASI */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Bagian 3 • Data Kewilayahan dan Administrasi</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Kewilayahan dan Struktur Administrasi
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Berdasarkan publikasi BPS Kabupaten Cilacap, luas wilayah Desa Gandrungmangu tercatat sebesar <strong>{luasWilayahStr} km²</strong>, atau sekitar <strong>6,34% dari luas Kecamatan Gandrungmangu</strong>. Dalam data wilayah administrasi tahun 2024, Desa Gandrungmangu terdiri atas <strong>{rwStr} Rukun Warga (RW) dan {rtStr} Rukun Tetangga (RT)</strong>. RT dan RW menjadi bagian penting dalam penyelenggaraan pemerintahan desa, pelayanan masyarakat, pendataan penduduk, serta koordinasi kegiatan kemasyarakatan.
          </p>
        </div>

        {/* Tabel Kewilayahan */}
        <div className="grid md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-7 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111211] text-white uppercase text-[10px] sm:text-xs font-sans tracking-wider">
                <tr>
                  <th className="px-3 sm:px-4 py-2.5 font-bold">Indikator Kewilayahan</th>
                  <th className="px-3 sm:px-4 py-2.5 font-bold text-right">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 bg-transparent">
                <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Luas wilayah</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">{luasWilayahStr} km²</td>
                </tr>
                <tr className="bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Persentase terhadap luas kecamatan</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-[#B09582] dark:text-[#B09582] text-right">6,34%</td>
                </tr>
                <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Jumlah Rukun Warga (RW)</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">{rwStr} RW</td>
                </tr>
                <tr className="bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Jumlah Rukun Tetangga (RT)</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">{rtStr} RT</td>
                </tr>
                <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Jarak ke ibu kota kecamatan</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">{jarakKecStr} km</td>
                </tr>
                <tr className="bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Jarak ke ibu kota kabupaten</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">{jarakKabStr} km</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="md:col-span-5 p-4 sm:p-5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-amber-500/30 bg-amber-500/5 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-sans font-bold uppercase text-xs">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Catatan Kewilayahan Dusun</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {profileData?.catatanWilayahDusun || 'Berdasarkan data administrasi dan BPS Master File Desa (MFD) 2024, Desa Gandrungmangu (Kode Kemendagri 33.01.10.2004, Kode Pos 53254) terbagi ke dalam 8 RW dan 56 RT dengan jumlah penduduk 11.287 jiwa (terbesar di Kecamatan Gandrungmangu). Rincian daftar dusun definitif dapat diperbarui melalui menu /admin/profil-desa.'}
            </p>
          </div>
        </div>
      </div>

      {/* 4. DATA KEPENDUDUKAN */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Bagian 4 • Data Kependudukan</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Dinamika & Komposisi Kependudukan
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            {catatanSumberBps} Jumlah penduduk Desa Gandrungmangu tercatat mencapai <strong>{totalPendudukStr} jiwa</strong>, terdiri atas <strong>{lakiStr} jiwa laki-laki</strong> dan <strong>{peremStr} jiwa perempuan</strong> dengan kepadatan <strong>{kepadatanStr}</strong>.
          </p>
        </div>

        {/* Tabel Kependudukan */}
        <div className="grid md:grid-cols-12 gap-5 items-stretch">
          <div className="md:col-span-7 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111211] text-white uppercase text-[10px] sm:text-xs font-sans tracking-wider">
                <tr>
                  <th className="px-3 sm:px-4 py-2.5 font-bold">Indikator Kependudukan</th>
                  <th className="px-3 sm:px-4 py-2.5 font-bold text-right">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 bg-transparent">
                <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Penduduk laki-laki</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-[#B09582] dark:text-[#B09582] text-right">{lakiStr} jiwa</td>
                </tr>
                <tr className="bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Penduduk perempuan</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-orange-600 dark:text-orange-400 text-right">{peremStr} jiwa</td>
                </tr>
                <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-bold">
                  <td className="px-3 sm:px-4 py-2.5 text-slate-900 dark:text-white">Jumlah penduduk total</td>
                  <td className="px-3 sm:px-4 py-2.5 text-slate-900 dark:text-white text-right text-sm">{totalPendudukStr} jiwa</td>
                </tr>
                <tr className="bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Persentase penduduk kecamatan</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">9,63%</td>
                </tr>
                <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Kepadatan penduduk</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">{kepadatanStr}</td>
                </tr>
                <tr className="bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">Rasio jenis kelamin</td>
                  <td className="px-3 sm:px-4 py-2.5 font-black text-slate-900 dark:text-white text-right">{rasioGenderStr}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="md:col-span-5 p-5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-3 flex flex-col justify-center">
            <h4 className="text-xs font-bold uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#B09582] dark:text-[#B09582]" />
              <span>Komposisi Kelompok Umur (BPS Tabel 3.6–3.8)</span>
            </h4>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-white/70 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                <p className="text-[9px] font-bold uppercase text-slate-500">Anak (0–14)</p>
                <p className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">2.580</p>
                <p className="text-[10px] font-semibold text-[#B09582] dark:text-[#B09582]">22,86%</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/70 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                <p className="text-[9px] font-bold uppercase text-slate-500">Produktif (15–64)</p>
                <p className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">7.781</p>
                <p className="text-[10px] font-semibold text-[#B09582] dark:text-[#B09582]">68,94%</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/70 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                <p className="text-[9px] font-bold uppercase text-slate-500">Lansia (65+)</p>
                <p className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">926</p>
                <p className="text-[10px] font-semibold text-[#B09582] dark:text-[#B09582]">8,20%</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Dengan rasio jenis kelamin <strong>{rasioGenderStr}</strong>, kepadatan <strong>{kepadatanStr}</strong>, dan rasio ketergantungan <strong>45,06%</strong>, mayoritas warga Desa Gandrungmangu berada pada usia produktif — modal demografi kuat bagi pembangunan desa.
            </p>
          </div>
        </div>
      </div>

      {/* 5. PENDIDIKAN */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Bagian 5 • Pendidikan</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Kondisi Pendidikan & Fasilitas Pembelajaran
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Pendidikan merupakan salah satu unsur penting dalam pembangunan sumber daya manusia Desa Gandrungmangu. Keberadaan lembaga pendidikan mendukung peningkatan pengetahuan, keterampilan, dan kesempatan belajar bagi masyarakat.
          </p>
        </div>

        {/* SATUAN PENDIDIKAN DI DESA GANDRUNGMANGU */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-sans font-bold uppercase text-xs sm:text-base">
            <School className="h-4 w-4 sm:h-5 sm:w-5 text-[#B09582] dark:text-[#B09582]" />
            <span>Satuan Pendidikan di Desa Gandrungmangu (Teridentifikasi)</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
            Berdasarkan data satuan pendidikan yang telah teridentifikasi, lembaga pendidikan di wilayah Desa Gandrungmangu meliputi:
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* PAUD & TK */}
            <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-2.5">
              <h5 className="font-sans font-bold uppercase text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#B09582] dark:bg-[#B09582]" />
                <span>1. PAUD dan Taman Kanak-Kanak</span>
              </h5>
              <div className="space-y-1.5 pt-1">
                {sekolahGandrungmangu.paudTk.map((item, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5 flex items-start gap-2 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#B09582] dark:text-[#B09582] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{item.nama}</p>
                      <p className="text-[10px] text-slate-500">{item.status}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 italic pt-1">
                *Lembaga anak usia dini lainnya perlu dikonfirmasi kembali melalui data resmi Korwilbidik Kecamatan Gandrungmangu.
              </p>
            </div>

            {/* PENDIDIKAN DASAR */}
            <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-2.5">
              <h5 className="font-sans font-bold uppercase text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#B09582] dark:bg-[#B09582]" />
                <span>2. Pendidikan Dasar (SD / MI)</span>
              </h5>
              <div className="space-y-1.5 pt-1">
                {sekolahGandrungmangu.dasar.map((item, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-100">{item.nama}</span>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#B09582]/15 dark:bg-[#B09582]/15 text-[#B09582] dark:text-[#B09582] font-semibold">{item.tipe}</span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 italic pt-1">
                *Keberadaan lembaga pendidikan tersebut menjadi bagian penting dalam mendukung pemenuhan hak pendidikan warga Desa Gandrungmangu.
              </p>
            </div>
          </div>
        </div>

        {/* KONTEKS AGREGAT BPS KECAMATAN VS DESA */}
        <div className="grid md:grid-cols-12 gap-5 items-start pt-2">
          <div className="md:col-span-6 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
            <div className="p-3.5 bg-[#111211] text-white">
              <p className="font-sans font-bold uppercase text-xs tracking-wider">Gambaran Pendidikan Kecamatan Gandrungmangu</p>
              <p className="text-[10px] text-[#B09582]">Data Agregat BPS TA 2024/2025 (Tingkat Kecamatan)</p>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-300 uppercase text-[10px] font-sans">
                <tr>
                  <th className="px-3 sm:px-4 py-2 font-bold">Jenjang Pendidikan</th>
                  <th className="px-3 sm:px-4 py-2 font-bold text-right">Jumlah Sekolah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 bg-transparent">
                {pendidikanKecamatan.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? "hover:bg-black/5 dark:hover:bg-white/5 transition-colors" : "bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"}>
                    <td className="px-3 sm:px-4 py-2 font-medium text-slate-800 dark:text-slate-200">{row.jenjang}</td>
                    <td className="px-3 sm:px-4 py-2 font-black text-slate-900 dark:text-white text-right">{row.jumlah}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-3 bg-slate-50/70 dark:bg-white/[0.02] border-t border-slate-200/70 dark:border-white/5 text-[10px] text-slate-500 leading-relaxed">
              Publikasi BPS juga mencatat RA, MI, MTs, dan MA (beberapa jenjang madrasah ditandai belum tersedia dalam publikasi BPS).
            </div>
          </div>

          <div className="md:col-span-6 space-y-3">
            <div className="p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-amber-500/30 bg-amber-500/5 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
              <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-300 font-bold uppercase text-[11px]">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Peringatan Perbedaan Data Agregat</span>
              </div>
              <p className="leading-relaxed">
                Angka sekolah pada tabel di atas merupakan data agregat tingkat Kecamatan Gandrungmangu dan <strong>tidak boleh dianggap sebagai jumlah sekolah yang berada di Desa Gandrungmangu</strong>. Daftar sekolah yang berada langsung di Desa Gandrungmangu disusun berdasarkan data resmi Korwilbidik dan konfirmasi Pemdes Gandrungmangu.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
              <h5 className="font-bold text-slate-900 dark:text-white uppercase text-[11px] flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-[#B09582] dark:text-[#B09582]" />
                <span>Data Pendidikan yang Terus Dihimpun</span>
              </h5>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Data yang terus dihimpun meliputi: jumlah peserta didik L/P, penerima Program Indonesia Pintar (PIP), kelulusan, kualifikasi pendidik, kondisi ruang kelas (baik/rusak), perpustakaan, UKS, sanitasi, akses internet, akreditasi, serta program pendidikan nonformal (PKBM / Paket A, B, C).
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 6. KESEHATAN */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Bagian 6 • Kesehatan</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Pelayanan Kesehatan & Sarana Masyarakat
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Pelayanan kesehatan berperan penting dalam menjaga kualitas hidup masyarakat, meningkatkan derajat kesehatan, serta mendukung pencegahan dan penanganan penyakit. Pelayanan mencakup kesehatan dasar, kesehatan ibu dan anak (KIA), imunisasi, pemantauan tumbuh kembang balita, keluarga berencana, serta pencegahan stunting.
          </p>
        </div>

        <div className="grid md:grid-cols-12 gap-5 items-start">
          {/* Faskes Kecamatan BPS */}
          <div className="md:col-span-5 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
            <div className="p-3.5 bg-[#111211] text-white">
              <p className="font-sans font-bold uppercase text-xs tracking-wider">Fasilitas Kesehatan Kecamatan</p>
              <p className="text-[10px] text-[#B09582]">BPS Gandrungmangu Dalam Angka 2025 (Tahun 2024)</p>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-300 uppercase text-[10px] font-sans">
                <tr>
                  <th className="px-3 sm:px-4 py-2 font-bold">Jenis Fasilitas</th>
                  <th className="px-3 sm:px-4 py-2 font-bold text-right">Desa yang Memiliki</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 bg-transparent">
                {faskesKecamatan.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? "hover:bg-black/5 dark:hover:bg-white/5 transition-colors" : "bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"}>
                    <td className="px-3 sm:px-4 py-2 font-medium text-slate-800 dark:text-slate-200">{row.jenis}</td>
                    <td className="px-3 sm:px-4 py-2 font-black text-slate-900 dark:text-white text-right">{row.jumlah} desa</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-2.5 bg-slate-50/70 dark:bg-white/[0.02] border-t border-slate-200/70 dark:border-white/5 text-[10px] text-slate-500 italic">
              *Angka di atas merupakan jumlah desa di tingkat kecamatan yang memiliki fasilitas, bukan jumlah fasilitas di Desa Gandrungmangu.
            </div>
          </div>

          {/* Layanan Kesehatan Desa Gandrungmangu */}
          <div className="md:col-span-7 p-5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-sans font-bold uppercase text-xs sm:text-sm">
              <Stethoscope className="h-4 w-4 text-[#B09582] dark:text-[#B09582]" />
              <span>Sarana dan Layanan Kesehatan Desa Gandrungmangu</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Informasi mengenai nama dan lokasi Posyandu, praktik bidan desa, dokter, apotek, dan puskesmas pembantu diverifikasi bersama Pemerintah Desa Gandrungmangu dan instansi kesehatan terkait. Fokus pelayanan di desa mencakup:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                { title: 'Jaringan Posyandu Warga', desc: 'Pelayanan rutin per wilayah RW di Desa Gandrungmangu' },
                { title: 'Kesehatan Ibu & Anak (KIA)', desc: 'Pemeriksaan kehamilan & pasca persalinan' },
                { title: 'Tumbuh Kembang & Imunisasi', desc: 'Penimbangan balita, vitamin A, & imunisasi lengkap' },
                { title: 'Pencegahan Stunting', desc: 'Pemberian makanan tambahan (PMT) & edukasi gizi' },
                { title: 'Keluarga Berencana (KB)', desc: 'Konseling dan pelayanan kontrasepsi masyarakat' },
                { title: 'Rujukan Puskesmas', desc: 'Akses mudah sekitar 5 km menuju pusat kecamatan' },
              ].map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] border border-slate-200/80 dark:border-white/10 space-y-0.5">
                  <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-500 leading-tight">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 7 & 8. PERTANIAN, PEREKONOMIAN, DAN INFRASTRUKTUR */}
      <div className="grid md:grid-cols-12 gap-5 items-stretch">
        {/* 7. PERTANIAN & PEREKONOMIAN */}
        <div className="md:col-span-6 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-7 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
              <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
              <span>Bagian 7 • Pertanian & Perekonomian</span>
            </div>
            <h4 className="text-base sm:text-xl font-sans font-bold tracking-tight text-slate-900 dark:text-white">
              Sektor Pertanian & Ekonomi Kerakyatan
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Sektor pertanian merupakan salah satu aspek yang relevan dalam menggambarkan kehidupan dan potensi ekonomi masyarakat Desa Gandrungmangu. Ketersediaan lahan sawah produktif, perkebunan rakyat, kelompok tani, peternakan, serta usaha mikro dan perdagangan menjadi penggerak perekonomian desa.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-bold text-slate-900 dark:text-white uppercase text-[10px]">Catatan Metodologi BPS:</p>
            <p className="leading-relaxed">
              Publikasi <em>Kecamatan Gandrungmangu Dalam Angka 2025</em> memuat data pertanian dan perekonomian tingkat kecamatan. Angka agregat kecamatan tidak langsung digunakan sebagai angka produksi Desa Gandrungmangu tanpa data inventarisasi lokal desa.
            </p>
          </div>
        </div>

        {/* 8. INFRASTRUKTUR, TRANSPORTASI & KOMUNIKASI */}
        <div className="md:col-span-6 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-7 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
              <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
              <span>Bagian 8 • Infrastruktur & Transportasi</span>
            </div>
            <h4 className="text-base sm:text-xl font-sans font-bold tracking-tight text-slate-900 dark:text-white">
              Aksesibilitas & Sarana Penghubung
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Desa Gandrungmangu berjarak <strong>5 km dari ibu kota Kecamatan Gandrungmangu</strong> dan <strong>46 km dari ibu kota Kabupaten Cilacap</strong>. Data BPS Podes 2024 mencatat bahwa seluruh 14 desa di Kecamatan Gandrungmangu memiliki akses transportasi darat aktif sepanjang tahun, penerangan jalan utama listrik pemerintah (PLN), serta bahan bakar memasak mayoritas Elpiji 3 kg.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-bold text-slate-900 dark:text-white uppercase text-[10px]">Inventarisasi Sarana Fisik:</p>
            <p className="leading-relaxed">
              Informasi rinci tentang kondisi jalan desa, jembatan, saluran irigasi teknis, penerangan lingkungan, jaringan internet desa, sarana air bersih, dan fasilitas umum terus dimutakhirkan melalui dokumen inventarisasi Pemerintah Desa Gandrungmangu.
            </p>
          </div>
        </div>
      </div>

      {/* 10. POTENSI DAN ARAH PEMBANGUNAN DESA */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Bagian 10 • Potensi dan Arah Pembangunan</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Arah Prioritas Pembangunan Desa Gandrungmangu
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Pengembangan Desa Gandrungmangu diarahkan secara terpadu berdasarkan data desa mutakhir, kebutuhan masyarakat, dokumen perencanaan (RPJMDes & RKPDes), serta hasil musyawarah desa melalui fokus prioritas:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-1">
          {[
            {
              title: 'Pelayanan Publik',
              desc: 'Peningkatan kualitas layanan administrasi yang cepat, ramah, dan berbasis digital.',
              icon: ShieldCheck,
            },
            {
              title: 'Kelembagaan Warga',
              desc: 'Penguatan kapasitas RT, RW, BPD, PKK, Posyandu, dan Karang Taruna desa.',
              icon: Users,
            },
            {
              title: 'Ekonomi Lokal',
              desc: 'Pengembangan pertanian pangan, usaha mikro (UMKM), dan perdagangan warga.',
              icon: Store,
            },
            {
              title: 'Infrastruktur Desa',
              desc: 'Peningkatan jalan desa, saluran irigasi sawah, dan fasilitas publik.',
              icon: Milestone,
            },
            {
              title: 'Pendidikan & Kesehatan',
              desc: 'Perlindungan kesehatan keluarga, pencegahan stunting, dan akses sekolah.',
              icon: GraduationCap,
            },
          ].map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-2">
              <div className="p-2 rounded-xl bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] text-[#B09582] dark:text-[#B09582] w-fit">
                <item.icon className="h-4 w-4" />
              </div>
              <p className="font-sans font-bold uppercase text-xs text-slate-900 dark:text-white">{item.title}</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 11. SUMBER DATA DAN KETERANGAN */}
      <div className="bg-gradient-to-br from-[#111211] via-[#0A3A4A] to-[#111211] shadow-md p-5 sm:p-8 md:p-10 rounded-[22px] border border-white/10 text-white space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Bagian 11 • Sumber Data dan Keterangan Resmi</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-white">
            Rujukan Statistik Resmi Profil Desa Gandrungmangu
          </h3>
          <p className="text-xs text-slate-300">
            Sumber utama data statistik dalam profil ini bersumber dari publikasi resmi:
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5 text-xs">
          <p className="font-bold text-[#B09582] text-sm">
            Badan Pusat Statistik Kabupaten Cilacap. <em>Kecamatan Gandrungmangu Dalam Angka 2025</em>, Volume 36, 2025.
          </p>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2 text-slate-300">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="font-mono text-[10px] text-[#B09582]">Tabel 1.1</p>
              <p className="text-[11px]">Luas daerah menurut desa/kelurahan, tahun 2024 (7,55 km²).</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="font-mono text-[10px] text-[#B09582]">Tabel 1.2</p>
              <p className="text-[11px]">Jarak ke ibu kota kecamatan (5 km) dan kabupaten (46 km).</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="font-mono text-[10px] text-[#B09582]">Tabel 2.1.1</p>
              <p className="text-[11px]">Jumlah wilayah administrasi: 8 RW dan 56 RT (tahun 2024).</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="font-mono text-[10px] text-[#B09582]">Tabel 3.1</p>
              <p className="text-[11px]">Penduduk (11.287 jiwa), kepadatan (1.495 jiwa/km²), sex ratio (105,70).</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="font-mono text-[10px] text-[#B09582]">Tabel 4.1.1–4.1.4</p>
              <p className="text-[11px]">Fasilitas, sekolah, guru, dan murid di tingkat kecamatan.</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="font-mono text-[10px] text-[#B09582]">Tabel 4.2.1</p>
              <p className="text-[11px]">Keberadaan sarana kesehatan menurut jenis fasilitas di kecamatan.</p>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-600 dark:text-slate-300 italic leading-relaxed">
          <strong>Keterangan:</strong> Data statistik dalam profil ini merujuk pada tahun sebagaimana tercantum dalam publikasi BPS, terutama tahun 2024. Data tersebut tidak otomatis menggambarkan kondisi terkini secara harian. Rincian yang tidak tersedia dalam publikasi BPS dilengkapi melalui sumber resmi Pemerintah Desa Gandrungmangu atau instansi terkait.
        </p>
      </div>

      {/* TABEL LENGKAP REKAPITULASI DATA */}
      <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 md:p-10 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
            <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
            <span>Rekapitulasi Indikator Utama</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">
            Tabel Lengkap Ringkasan <span className="text-[#B09582] dark:text-[#B09582]">Desa Gandrungmangu</span>
          </h3>
          <p className="text-slate-500 text-[11px] sm:text-xs font-medium">
            Rangkuman lengkap indikator geografis, kependudukan, dan administratif berdasarkan data resmi.
          </p>
        </div>

        <div className="bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden w-full">
          <table className="w-full text-left text-[11px] sm:text-xs">
            <thead className="bg-[#111211] text-white uppercase text-[9px] sm:text-xs font-sans tracking-wider">
              <tr>
                <th className="px-3 sm:px-4 py-2.5 sm:py-3.5 font-bold w-1/2">Data Indikator</th>
                <th className="px-3 sm:px-4 py-2.5 sm:py-3.5 font-bold w-1/2">Keterangan / Nilai Resmi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 bg-transparent">
              {dataSingkat.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? "hover:bg-black/5 dark:hover:bg-white/5 transition-colors" : "bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"}>
                  <td className="px-3 sm:px-4 py-2.5 sm:py-3 font-bold text-slate-900 dark:text-white break-words leading-tight">{row.label}</td>
                  <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-slate-600 dark:text-slate-300 font-medium break-words leading-tight">{row.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PotensiTab({ profileData }: { profileData?: any }) {
  const sevenPotentials = (profileData?.potensiList && profileData.potensiList.length > 0)
    ? profileData.potensiList.map((p: any, idx: number) => ({
      title: p.title || `Potensi ${idx + 1}`,
      desc: p.desc || '',
      icon: Sprout,
      color: p.color || 'text-[#B09582] dark:text-emerald-400',
    }))
    : [
      {
        title: '1. Potensi Pertanian & Hortikultura',
        desc: profileData?.potensiPertanian || profileData?.sektorPertanian || 'Dengan luas wilayah 7,55 km² (755 Ha), sektor pertanian pangan (padi sawah, palawija, hortikultura, dan tanaman biofarmaka) menjadi penopang utama ekonomi warga Desa Gandrungmangu.',
        icon: Sprout,
        color: 'text-[#B09582] dark:text-emerald-400',
      },
      {
        title: '2. Potensi Perdagangan & UMKM',
        desc: profileData?.potensiUmkm || profileData?.sektorUMKM || 'Usaha mikro, perdagangan rakyat, dan jasa rumah tangga di 8 RW / 56 RT menjadi penggerak perputaran ekonomi lokal, diperkuat sinergi BUMDes & BUMDesma Mandiri Gandrungmangu.',
        icon: Store,
        color: 'text-orange-600 dark:text-orange-400',
      },
      {
        title: '3. Potensi Peternakan & Perikanan',
        desc: profileData?.sektorPeternakan || 'Pengembangan peternakan rakyat (unggas, kambing, sapi) dan budidaya perikanan air tawar untuk diversifikasi pendapatan dan pemenuhan protein warga desa.',
        icon: Users,
        color: 'text-[#B09582] dark:text-[#B09582]',
      },
      {
        title: '4. Bonus Demografi & Pemuda Produktif',
        desc: 'Sebanyak 7.781 jiwa (68,94% penduduk Desa Gandrungmangu berdasarkan BPS 2025) berada pada usia produktif 15–64 tahun — modal SDM unggul bagi kewirausahaan muda, Karang Taruna, dan inovasi desa.',
        icon: Target,
        color: 'text-[#3F624D] dark:text-blue-400',
      },
      {
        title: '5. Potensi Sosial Budaya & Kearifan Lokal',
        desc: 'Pelestarian tradisi leluhur, kesenian lokal, semangat gotong royong warga, musyawarah desa, dan nilai keteladanan yang diwariskan turun-temurun.',
        icon: Sparkles,
        color: 'text-purple-600 dark:text-purple-400',
      },
      {
        title: '6. Potensi Ekonomi Digital',
        desc: 'Pemanfaatan teknologi informasi untuk pelayanan publik online, transparansi informasi, promosi produk UMKM desa, dan publikasi potensi desa ke pasar luas.',
        icon: Laptop,
        color: 'text-[#3F624D] dark:text-[#B09582]',
      },
      {
        title: '7. Potensi Ketahanan Pangan',
        desc: 'Pengembangan sektor pertanian dan aktivitas ekonomi masyarakat desa untuk memperkuat ketersediaan, keterjangkauan, dan ketahanan pangan desa secara mandiri.',
        icon: Sprout,
        color: 'text-green-700 dark:text-green-400',
      },
    ];

  const strategiList = (profileData?.strategiUmkm && profileData.strategiUmkm.length > 0)
    ? profileData.strategiUmkm
    : [
      "Peningkatan kualitas produk lokal",
      "Pengemasan & standardisasi produk",
      "Pemasaran digital berbasis media sosial & web",
      "Perluasan jaringan pemasaran antarwilayah",
      "Peningkatan kapasitas & pelatihan pelaku usaha",
      "Penguatan kelembagaan ekonomi masyarakat",
      "Pengembangan produk unggulan khas desa",
      "Pemanfaatan teknologi informasi pemasaran",
    ];

  const infraList = (profileData?.infrastrukturPembangunan && profileData.infrastrukturPembangunan.length > 0)
    ? profileData.infrastrukturPembangunan
    : [
      "Pembangunan dan pemeliharaan jalan desa serta jalan lingkungan",
      "Normalisasi dan perbaikan saluran irigasi pertanian",
      "Penyediaan dan peningkatan sarana air bersih warga",
      "Fasilitas umum, fasilitas sosial, dan sarana ekonomi",
    ];

  return (
    <div className="space-y-6 sm:space-y-12">
      <div className="text-center space-y-2 max-w-3xl mx-auto">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold tracking-wider text-[#B09582] dark:text-[#B09582] uppercase">
          <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
          <span>Potensi Unggulan & Pilar Ekonomi</span>
          <span className="w-5 h-[2px] bg-[#B09582] dark:bg-[#B09582] shrink-0" />
        </div>
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-display font-semibold tracking-tight text-slate-900 dark:text-white leading-none">
          Potensi <span className="text-[#B09582] dark:text-[#B09582]">Unggulan Desa</span>
        </h2>
        <p className="text-slate-500 font-bold uppercase text-[10px] sm:text-xs tracking-wider">
          Pertanian • UMKM • Sumber Daya Manusia • Kepemudaan • Budaya • Ekonomi Digital • Ketahanan Pangan
        </p>
        {profileData?.ringkasanPotensi && (
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium pt-1">
            {profileData.ringkasanPotensi}
          </p>
        )}
      </div>

      {/* 7 POTENSI UNGGULAN GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {sevenPotentials.map((item: any, i: number) => {
          const IconComp = item.icon || Sprout;
          return (
            <div
              key={i}
              className={cn(
                "bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[22px] border border-slate-200/80 dark:border-white/10 hover:border-[#B09582]/60 transition-all duration-300 group flex flex-col justify-between p-5 sm:p-7",
                i === 6 ? "sm:col-span-2 lg:col-span-1" : ""
              )}
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5 flex items-center justify-center transition-transform group-hover:scale-110 shrink-0">
                  <IconComp className={cn("h-6 w-6", item.color)} />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-sm sm:text-base font-sans font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    {item.desc}
                  </p>
                </div>
              </div>
              <div className="w-8 h-1 bg-[#B09582] dark:bg-[#B09582] rounded-full group-hover:w-full transition-all duration-300 mt-4" />
            </div>
          );
        })}
      </div>

      {/* STRATEGI PENGEMBANGAN UMKM & INFRASTRUKTUR */}
      <div className="grid md:grid-cols-12 gap-5 sm:gap-8">
        {/* 10. PEREKONOMIAN & UMKM */}
        <div className="md:col-span-7 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl text-[#B09582] dark:text-[#B09582]">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base sm:text-xl font-sans font-bold text-slate-900 dark:text-white">Arah Pengembangan UMKM Desa</h4>
              <p className="text-[10px] sm:text-xs text-slate-500 font-bold uppercase tracking-wider">Pemberdayaan Usaha Mikro & Rumah Tangga</p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Selain sektor pertanian, usaha mikro, kecil, perdagangan, jasa, serta berbagai usaha rumah tangga memiliki potensi besar untuk dikembangkan sebagai sumber pendapatan masyarakat melalui strategi:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] sm:text-xs">
            {strategiList.map((pt: string, idx: number) => (
              <div key={idx} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5 text-slate-800 dark:text-slate-200">
                <Check className="h-3.5 w-3.5 text-[#B09582] dark:text-[#B09582] shrink-0" />
                <span className="font-semibold leading-tight">{pt}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 17. INFRASTRUKTUR & PEMBANGUNAN DESA */}
        <div className="md:col-span-5 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-5 sm:p-8 rounded-[22px] border border-slate-200/80 dark:border-white/10 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-2xl text-[#B09582] dark:text-[#B09582]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-base sm:text-xl font-sans font-bold text-slate-900 dark:text-white">Infrastruktur & Pembangunan</h4>
                <p className="text-[10px] sm:text-xs text-slate-500 font-bold uppercase tracking-wider">Pondasi Mobilitas & Perekonomian</p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Pembangunan infrastruktur merupakan salah satu bagian penting dalam mendukung aktivitas masyarakat Desa Gandrungmangu secara berkelanjutan:
            </p>
            <div className="space-y-2 text-[11px] sm:text-xs">
              {infraList.map((infra: string, idx: number) => (
                <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5 text-slate-800 dark:text-slate-200">
                  <CheckCircle2 className="h-4 w-4 text-[#B09582] dark:text-[#B09582] shrink-0 mt-0.5" />
                  <span className="font-medium leading-tight">{infra}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 italic pt-3 border-t border-slate-200/70 dark:border-white/10">
            Dilaksanakan dengan mengedepankan prinsip perencanaan partisipatif, pemerataan, keberlanjutan, dan pemanfaatan potensi lokal.
          </p>
        </div>
      </div>

      {/* 12. KEHIDUPAN SOSIAL, 13. KEAGAMAAN, 15. KESEHATAN */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="p-5 sm:p-6 rounded-2xl sm:rounded-[20px] bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] border border-slate-200/80 dark:border-white/10 space-y-2.5">
          <div className="p-2 bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-[#B09582] w-fit rounded-xl shrink-0"><Users className="h-5 w-5" /></div>
          <h4 className="text-xs sm:text-base font-sans font-black text-slate-900 dark:text-white uppercase tracking-tight">Sosial & Gotong Royong</h4>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Kehidupan sosial tumbuh dari semangat kebersamaan, musyawarah desa, partisipasi aktif warga, dan gotong royong yang menjadi modal sosial utama pembangunan desa.
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl sm:rounded-[20px] bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] border border-slate-200/80 dark:border-white/10 space-y-2.5">
          <div className="p-2 bg-[#F4F8FA] dark:bg-white/[0.04] text-orange-600 dark:text-orange-400 w-fit rounded-xl shrink-0"><Heart className="h-5 w-5" /></div>
          <h4 className="text-xs sm:text-base font-sans font-black text-slate-900 dark:text-white uppercase tracking-tight">Kehidupan Keagamaan</h4>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Majelis taklim, kegiatan peribadatan, peringatan hari besar keagamaan, serta solidaritas sosial memperkuat nilai kebersamaan, toleransi, dan keharmonisan antarwarga.
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl sm:rounded-[20px] bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] border border-slate-200/80 dark:border-white/10 space-y-2.5">
          <div className="p-2 bg-[#F4F8FA] dark:bg-white/[0.04] text-[#B09582] dark:text-emerald-400 w-fit rounded-xl shrink-0"><Stethoscope className="h-5 w-5" /></div>
          <h4 className="text-xs sm:text-base font-sans font-black text-slate-900 dark:text-white uppercase tracking-tight">Kesehatan Masyarakat</h4>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Didukung kader kesehatan, Posyandu, program pencegahan stunting, kesehatan ibu & anak (KIA), lansia, serta sosialisasi pola hidup bersih dan sehat (PHBS).
          </p>
        </div>
      </div>
    </div>
  );
}

// --- DEFAULT DATA JALAN KABUPATEN & JALAN DESA (SUMBER: SOLID GANDRUNGMANGU) ---
const DEFAULT_JALAN_KABUPATEN: JalanKabupatenItem[] = SOLID_JALAN_KABUPATEN_GANDRUNGMANGU;

const DEFAULT_JALAN_DESA: JalanDesaItem[] = SOLID_JALAN_DESA_GANDRUNGMANGU;

function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const cleanUrl = url.trim();
  if (!cleanUrl) return null;

  // 1. Direct 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(cleanUrl)) {
    return cleanUrl;
  }

  // 2. Standard watch URL with v parameter anywhere: ?v=ID or &v=ID
  const vParamMatch = cleanUrl.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (vParamMatch && vParamMatch[1]) {
    return vParamMatch[1];
  }

  // 3. youtu.be/ID, youtube.com/shorts/ID, youtube.com/embed/ID, youtube.com/live/ID, youtube.com/v/ID
  const pathMatch = cleanUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/);
  if (pathMatch && pathMatch[1]) {
    return pathMatch[1];
  }

  // 4. Fallback broad regex for any 11-char ID preceded by slash or equal sign
  const broadMatch = cleanUrl.match(/(?:[=\/])([a-zA-Z0-9_-]{11})(?:[?&#\s]|$)/);
  if (broadMatch && broadMatch[1]) {
    return broadMatch[1];
  }

  return null;
}

function getYouTubeThumbnail(url?: string): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

// --- KOMPONEN TAB: JALAN KABUPATEN ---
function JalanKabupatenTab({ data, isLoading }: { data: JalanKabupatenItem[]; isLoading: boolean }) {
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [search, setSearch] = useState('');
  const [activeMedia, setActiveMedia] = useState<{ type: 'photo' | 'video'; url: string; title: string } | null>(null);

  const effectiveSource = useMemo(() => {
    const isLegacyGandrungmanis =
      data &&
      data.length > 0 &&
      data.every((item) => item.id === 'solid-kab-217' || item.noRuas === '217');
    return data && data.length > 0 && !isLegacyGandrungmanis ? data : DEFAULT_JALAN_KABUPATEN;
  }, [data]);

  const displayData = useMemo(() => {
    const source = effectiveSource;
    if (!search.trim()) return source;
    const q = search.toLowerCase();
    return source.filter(item =>
      item.namaRuas.toLowerCase().includes(q) ||
      item.noRuas.toLowerCase().includes(q) ||
      (item.pangkalRuas && item.pangkalRuas.toLowerCase().includes(q)) ||
      (item.ujungRuas && item.ujungRuas.toLowerCase().includes(q))
    );
  }, [effectiveSource, search]);

  const stats = useMemo(() => {
    const source = effectiveSource;
    const totalPanjang = source.reduce((acc, curr) => acc + (Number(curr.panjangRuas) || 0), 0);
    const totalBaik = source.reduce((acc, curr) => acc + (Number(curr.kondisiBaik) || 0), 0);
    const totalSedang = source.reduce((acc, curr) => acc + (Number(curr.kondisiSedang) || 0), 0);
    const totalRusak = source.reduce((acc, curr) => acc + (Number(curr.kondisiRusakRingan) || 0) + (Number(curr.kondisiRusakBerat) || 0), 0);
    const mantapPercent = totalPanjang > 0 ? Math.round(((totalBaik + totalSedang) / totalPanjang) * 100) : 100;
    return {
      count: source.length,
      totalPanjangKm: (totalPanjang / 1000).toFixed(2),
      mantapPercent,
      totalRusakM: totalRusak
    };
  }, [effectiveSource]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 bg-[#DFDFD9] dark:bg-[#B09582]/15 border border-[#B09582]/15 dark:border-[#B09582]/30 rounded-full text-[#B09582] dark:text-[#B09582] text-xs font-bold uppercase tracking-wider px-3.5 py-1">
            <span className="w-2 h-2 rounded-full bg-[#B09582] shrink-0" />
            <span>Infrastruktur Wilayah</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-display font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
            Data Ruas <span className="text-[#B09582] dark:text-[#B09582]">Jalan Kabupaten</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
            Inventarisasi teknis ruas jalan kabupaten yang melintasi dan menghubungkan Desa Gandrungmangu dengan pusat kecamatan dan daerah sekitar.
          </p>
        </div>

        {/* VIEW TOGGLE */}
        <div className="flex items-center gap-1.5 p-1.5 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-full border border-slate-200/80 dark:border-white/10 self-start md:self-auto">
          <Button
            type="button"
            size="sm"
            onClick={() => setViewMode('card')}
            className={cn(
              "rounded-full text-xs font-bold uppercase tracking-wider gap-1.5 h-8 px-3.5 transition-all",
              viewMode === 'card' ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors text-white" : "bg-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Kartu Visual</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setViewMode('table')}
            className={cn(
              "rounded-full text-xs font-bold uppercase tracking-wider gap-1.5 h-8 px-3.5 transition-all",
              viewMode === 'table' ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors text-white" : "bg-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>Tabel Lengkap</span>
          </Button>
        </div>
      </div>

      {/* STATISTIK RINGKAS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Total Ruas Terdaftar</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-slate-900 dark:text-white">{stats.count} <span className="text-xs font-sans font-bold text-slate-500">Ruas</span></p>
        </div>
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Total Panjang</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-[#B09582] dark:text-[#B09582]">{stats.totalPanjangKm} <span className="text-xs font-sans font-bold text-slate-500">KM</span></p>
        </div>
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Tingkat Kemantapan</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-emerald-600 dark:text-emerald-400">{stats.mantapPercent}% <span className="text-xs font-sans font-bold text-slate-500">Mantap</span></p>
        </div>
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Perlu Penanganan</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-amber-600 dark:text-amber-400">{stats.totalRusakM} <span className="text-xs font-sans font-bold text-slate-500">Meter</span></p>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nomor ruas, nama jalan, pangkal, atau ujung ruas..."
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-700 dark:focus:ring-cyan-400 text-slate-900 dark:text-white placeholder:text-slate-500"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600 text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* CONTENT: CARD VIEW ATAU TABLE VIEW */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      ) : displayData.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-dashed border-slate-200/80 dark:border-white/20 space-y-2">
          <Milestone className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">Tidak ada ruas jalan yang sesuai pencarian.</p>
          <p className="text-xs text-slate-500">Silakan ubah kata kunci atau hapus pencarian.</p>
        </div>
      ) : viewMode === 'card' ? (
        <div className="grid sm:grid-cols-2 gap-5">
          {displayData.map((item) => {
            const panjang = Number(item.panjangRuas) || 0;
            const baik = Number(item.kondisiBaik) || 0;
            const sedang = Number(item.kondisiSedang) || 0;
            const rRingan = Number(item.kondisiRusakRingan) || 0;
            const rBerat = Number(item.kondisiRusakBerat) || 0;
            const baikPct = panjang > 0 ? (baik / panjang) * 100 : 0;
            const sedangPct = panjang > 0 ? (sedang / panjang) * 100 : 0;
            const rRinganPct = panjang > 0 ? (rRingan / panjang) * 100 : 0;
            const rBeratPct = panjang > 0 ? (rBerat / panjang) * 100 : 0;
            const cleanFotoUrl = item.fotoUrl?.trim() || null;
            const videoLink = (item.youtubeUrl || item.videoUrl)?.trim() || null;
            const ytThumbnail = getYouTubeThumbnail(videoLink || undefined);
            const displayImage = cleanFotoUrl || ytThumbnail;
            const isVideoThumb = !cleanFotoUrl && !!ytThumbnail;

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 overflow-hidden flex flex-col justify-between group hover:border-emerald-700/40 dark:hover:border-cyan-400/40 transition-all duration-300"
              >
                {/* MEDIA PREVIEW JIKA ADA FOTO ATAU VIDEO */}
                <div className="relative aspect-[16/9] w-full bg-slate-200 overflow-hidden">
                  {displayImage ? (
                    <div className="relative w-full h-full group/media">
                      <img
                        src={displayImage}
                        alt={item.namaRuas}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 cursor-pointer"
                        onClick={() => {
                          if (isVideoThumb && videoLink) {
                            setActiveMedia({ type: 'video', url: videoLink, title: item.namaRuas });
                          } else if (cleanFotoUrl) {
                            setActiveMedia({ type: 'photo', url: cleanFotoUrl, title: item.namaRuas });
                          }
                        }}
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src.includes('hqdefault.jpg')) {
                            target.src = target.src.replace('hqdefault.jpg', 'mqdefault.jpg');
                          }
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                      {/* TOMBOL PLAY BESAR DI TENGAH BILA CUPLIKAN VIDEO YOUTUBE */}
                      {isVideoThumb && videoLink && (
                        <button
                          type="button"
                          onClick={() => setActiveMedia({ type: 'video', url: videoLink, title: item.namaRuas })}
                          className="absolute inset-0 flex items-center justify-center cursor-pointer group-hover/media:scale-110 transition-transform"
                          title="Putar Video YouTube"
                        >
                          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-rose-600/95 text-white flex items-center justify-center shadow-xl backdrop-blur-xs hover:bg-rose-600 transition-colors">
                            <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white ml-0.5" />
                          </div>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-slate-500 gap-1.5">
                      <Milestone className="w-10 h-10 text-stone-300" />
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Dokumentasi Ruas Belum Diunggah</span>
                    </div>
                  )}

                  <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-white font-mono text-[10px] font-bold px-3 py-1 rounded-full border border-white/20 shadow-xs">
                    RUAS NO. {item.noRuas}
                  </div>

                  {/* BADGE CUPLIKAN VIDEO YOUTUBE */}
                  {isVideoThumb && (
                    <div className="absolute top-3 right-3 bg-rose-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs border border-white/20">
                      <Play className="w-2.5 h-2.5 fill-white" />
                      <span>Cuplikan Video</span>
                    </div>
                  )}

                  {/* TOMBOL AKSI MEDIA (FOTO / VIDEO) */}
                  <div className="absolute bottom-3 right-3 flex items-center gap-2">
                    {cleanFotoUrl && (
                      <button
                        onClick={() => setActiveMedia({ type: 'photo', url: cleanFotoUrl, title: item.namaRuas })}
                        className="bg-white/90 hover:bg-white text-slate-900 p-2 rounded-full shadow-md backdrop-blur-md transition-transform hover:scale-110"
                        title="Perbesar Foto Ruas"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {videoLink && (
                      <button
                        onClick={() => setActiveMedia({ type: 'video', url: videoLink, title: item.namaRuas })}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3 py-1.5 rounded-full shadow-md backdrop-blur-md transition-transform hover:scale-105 flex items-center gap-1.5"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Video</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* DETAIL RUAS KARTU */}
                <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="text-lg sm:text-xl font-display font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.namaRuas}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#B09582] dark:text-[#B09582] shrink-0" />
                      <span className="truncate">{item.pangkalRuas || '-'}</span>
                      <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="truncate">{item.ujungRuas || '-'}</span>
                    </div>
                  </div>

                  {/* METRIK PANJANG & LEBAR */}
                  <div className="grid grid-cols-2 gap-2 p-3.5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500">Panjang Ruas</p>
                      <p className="font-sans font-black text-slate-900 dark:text-white text-base">{item.panjangRuas.toLocaleString('id-ID')} <span className="text-xs font-normal text-slate-500">Meter</span></p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500">Lebar Ruas</p>
                      <p className="font-sans font-black text-slate-900 dark:text-white text-base">{item.lebarRuas} <span className="text-xs font-normal text-slate-500">Meter</span></p>
                    </div>
                  </div>

                  {/* KONDISI PERKERASAN PROGRESS BAR */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      <span>Kondisi Ruas Jalan</span>
                      <span className="text-[#B09582] dark:text-[#B09582]">Baik: {item.kondisiBaik}m</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-[#F4F8FA] dark:bg-white/[0.04] overflow-hidden flex bg-slate-200/50 dark:bg-black/30 border border-slate-200/80 dark:border-white/5">
                      {baikPct > 0 && <div style={{ width: `${baikPct}%` }} className="bg-emerald-500 h-full" title={`Baik: ${baik}m`} />}
                      {sedangPct > 0 && <div style={{ width: `${sedangPct}%` }} className="bg-amber-400 h-full" title={`Sedang: ${sedang}m`} />}
                      {rRinganPct > 0 && <div style={{ width: `${rRinganPct}%` }} className="bg-orange-500 h-full" title={`Rusak Ringan: ${rRingan}m`} />}
                      {rBeratPct > 0 && <div style={{ width: `${rBeratPct}%` }} className="bg-rose-600 h-full" title={`Rusak Berat: ${rBerat}m`} />}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1 text-[9px] font-bold text-slate-600 dark:text-slate-500">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Baik ({item.kondisiBaik}m)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> Sedang ({item.kondisiSedang}m)</span>
                      {rRingan > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> Rusak Rng ({rRingan}m)</span>}
                      {rBerat > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-600" /> Rusak Brt ({rBerat}m)</span>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW (10 KOLOM TEKNIS RESMI) */
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-[#111211] text-white uppercase text-[10px] font-sans tracking-wider">
                <tr>
                  <th className="px-3 py-3.5 font-bold text-center">1. NO RUAS</th>
                  <th className="px-4 py-3.5 font-bold">2. NAMA RUAS JALAN</th>
                  <th className="px-3 py-3.5 font-bold">3. PANGKAL RUAS</th>
                  <th className="px-3 py-3.5 font-bold">4. UJUNG RUAS</th>
                  <th className="px-3 py-3.5 font-bold text-right">5. PANJANG (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right">6. LEBAR (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right text-emerald-400">7. BAIK (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right text-amber-300">8. SEDANG (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right text-orange-400">9. RUSAK RG (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right text-rose-400">10. RUSAK BR (M)</th>
                  <th className="px-3 py-3.5 font-bold text-center">MEDIA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 bg-transparent">
                {displayData.map((row, idx) => (
                  <tr key={row.id} className={idx % 2 === 0 ? "hover:bg-black/5 dark:hover:bg-white/5 transition-colors" : "bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"}>
                    <td className="px-3 py-3 font-mono font-bold text-center text-slate-800 dark:text-slate-200">{row.noRuas}</td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{row.namaRuas}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{row.pangkalRuas || '-'}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{row.ujungRuas || '-'}</td>
                    <td className="px-3 py-3 font-mono font-bold text-right text-slate-900 dark:text-white">{Number(row.panjangRuas).toLocaleString('id-ID')}</td>
                    <td className="px-3 py-3 font-mono text-right text-slate-700 dark:text-slate-300">{row.lebarRuas}</td>
                    <td className="px-3 py-3 font-mono text-right text-[#B09582] dark:text-emerald-400 font-bold">{row.kondisiBaik}</td>
                    <td className="px-3 py-3 font-mono text-right text-amber-700 dark:text-amber-400">{row.kondisiSedang}</td>
                    <td className="px-3 py-3 font-mono text-right text-orange-700 dark:text-orange-400">{row.kondisiRusakRingan}</td>
                    <td className="px-3 py-3 font-mono text-right text-rose-700 dark:text-rose-400">{row.kondisiRusakBerat}</td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {row.fotoUrl && (
                          <button
                            onClick={() => setActiveMedia({ type: 'photo', url: row.fotoUrl!, title: row.namaRuas })}
                            className="p-1.5 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                            title="Lihat Foto"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {(row.videoUrl || row.youtubeUrl) && (
                          <button
                            onClick={() => setActiveMedia({ type: 'video', url: (row.videoUrl || row.youtubeUrl)!, title: row.namaRuas })}
                            className="p-1.5 bg-rose-600 hover:bg-rose-700 rounded-lg text-white transition-colors shadow-xs"
                            title="Tonton Video"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                          </button>
                        )}
                        {!row.fotoUrl && !row.videoUrl && !row.youtubeUrl && (
                          <span className="text-[10px] text-slate-500 italic">-</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DIALOG LIGHTBOX FOTO / VIDEO PLAYER */}
      {activeMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-300"
          onClick={() => setActiveMedia(null)}
        >
          <div
            className="relative bg-[#0f172a] rounded-[22px] overflow-hidden max-w-3xl w-full border border-white/20 shadow-2xl space-y-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 px-6 border-b border-white/10 text-white">
              <h4 className="text-sm font-sans font-bold tracking-wider truncate pr-4">
                {activeMedia.title}
              </h4>
              <button
                onClick={() => setActiveMedia(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-black flex items-center justify-center">
              {activeMedia.type === 'photo' ? (
                <img
                  src={activeMedia.url}
                  alt={activeMedia.title}
                  className="max-h-[75vh] w-auto object-contain rounded-xl"
                />
              ) : (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                  {extractYouTubeId(activeMedia.url) ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${extractYouTubeId(activeMedia.url)}?autoplay=1`}
                      title={activeMedia.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-500 text-xs">
                      Tautan video YouTube tidak valid.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- KOMPONEN TAB: JALAN DESA ---
function JalanDesaTab({ data, isLoading }: { data: JalanDesaItem[]; isLoading: boolean }) {
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [search, setSearch] = useState('');
  const [activeMedia, setActiveMedia] = useState<{ type: 'photo' | 'video'; url: string; title: string } | null>(null);

  const effectiveSource = useMemo(() => {
    const isLegacyGandrungmanis =
      data &&
      data.length > 0 &&
      data.some((item) => item.id === 'solid-desa-01' && item.namaJalan === 'Jl. Tengiri');
    return data && data.length > 0 && !isLegacyGandrungmanis ? data : DEFAULT_JALAN_DESA;
  }, [data]);

  const displayData = useMemo(() => {
    const source = effectiveSource;
    if (!search.trim()) return source;
    const q = search.toLowerCase();
    return source.filter(item =>
      item.namaJalan.toLowerCase().includes(q) ||
      item.noUrut.toLowerCase().includes(q) ||
      (item.pangkal && item.pangkal.toLowerCase().includes(q)) ||
      (item.ujung && item.ujung.toLowerCase().includes(q)) ||
      (item.jenisPerkerasan && item.jenisPerkerasan.toLowerCase().includes(q))
    );
  }, [effectiveSource, search]);

  const stats = useMemo(() => {
    const source = effectiveSource;
    const totalPanjang = source.reduce((acc, curr) => acc + (Number(curr.panjang ?? curr.panjangMeter) || 0), 0);
    const totalBaik = source.reduce((acc, curr) => acc + (Number(curr.kondisiBaik) || 0), 0);
    const totalSedang = source.reduce((acc, curr) => acc + (Number(curr.kondisiSedang) || 0), 0);
    const totalRusak = source.reduce((acc, curr) => acc + (Number(curr.kondisiRusakRingan) || 0) + (Number(curr.kondisiRusakBerat) || 0), 0);
    const mantapPercent = totalPanjang > 0 ? Math.round(((totalBaik + totalSedang) / totalPanjang) * 100) : 100;
    return {
      count: source.length,
      totalPanjangM: totalPanjang,
      mantapPercent,
      totalRusakM: totalRusak
    };
  }, [effectiveSource]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 bg-[#DFDFD9] dark:bg-[#B09582]/15 border border-[#B09582]/15 dark:border-[#B09582]/30 rounded-full text-[#B09582] dark:text-[#B09582] text-xs font-bold uppercase tracking-wider px-3.5 py-1">
            <span className="w-2 h-2 rounded-full bg-[#B09582] shrink-0" />
            <span>Konektivitas Lingkungan</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-display font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
            Data Ruas <span className="text-[#B09582] dark:text-[#B09582]">Jalan Desa</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
            Daftar inventarisasi jalan lingkungan, jalan poros desa, serta akses usaha tani di wilayah Pemerintah Desa Gandrungmangu.
          </p>
        </div>

        {/* VIEW TOGGLE */}
        <div className="flex items-center gap-1.5 p-1.5 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-full border border-slate-200/80 dark:border-white/10 self-start md:self-auto">
          <Button
            type="button"
            size="sm"
            onClick={() => setViewMode('card')}
            className={cn(
              "rounded-full text-xs font-bold uppercase tracking-wider gap-1.5 h-8 px-3.5 transition-all",
              viewMode === 'card' ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors text-white" : "bg-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Kartu Visual</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setViewMode('table')}
            className={cn(
              "rounded-full text-xs font-bold uppercase tracking-wider gap-1.5 h-8 px-3.5 transition-all",
              viewMode === 'table' ? "bg-[#111211] hover:bg-[#B09582] text-white transition-colors text-white" : "bg-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>Tabel Lengkap</span>
          </Button>
        </div>
      </div>

      {/* STATISTIK RINGKAS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Total Jalan Desa</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-slate-900 dark:text-white">{stats.count} <span className="text-xs font-sans font-bold text-slate-500">Ruas</span></p>
        </div>
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Total Panjang</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-[#B09582] dark:text-[#B09582]">{stats.totalPanjangM.toLocaleString('id-ID')} <span className="text-xs font-sans font-bold text-slate-500">Meter</span></p>
        </div>
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Kondisi Mantap</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-emerald-600 dark:text-emerald-400">{stats.mantapPercent}% <span className="text-xs font-sans font-bold text-slate-500">Mantap</span></p>
        </div>
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-1">
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Perlu Peningkatan</p>
          <p className="text-2xl sm:text-3xl font-sans font-black text-amber-600 dark:text-amber-400">{stats.totalRusakM} <span className="text-xs font-sans font-bold text-slate-500">Meter</span></p>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari no urut, nama jalan desa, pangkal, ujung, atau jenis perkerasan..."
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-700 dark:focus:ring-cyan-400 text-slate-900 dark:text-white placeholder:text-slate-500"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600 text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* CONTENT: CARD VIEW ATAU TABLE VIEW */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      ) : displayData.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-dashed border-slate-200/80 dark:border-white/20 space-y-2">
          <Milestone className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">Tidak ada jalan desa yang sesuai pencarian.</p>
          <p className="text-xs text-slate-500">Silakan ubah kata kunci atau hapus pencarian.</p>
        </div>
      ) : viewMode === 'card' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayData.map((item) => {
            const pjg = Number(item.panjang ?? item.panjangMeter) || 0;
            const lbr = Number(item.lebar ?? item.lebarMeter) || 0;
            const baik = Number(item.kondisiBaik) || 0;
            const sedang = Number(item.kondisiSedang) || 0;
            const rRingan = Number(item.kondisiRusakRingan) || 0;
            const rBerat = Number(item.kondisiRusakBerat) || 0;
            const baikPct = pjg > 0 ? (baik / pjg) * 100 : 0;
            const sedangPct = pjg > 0 ? (sedang / pjg) * 100 : 0;
            const rRinganPct = pjg > 0 ? (rRingan / pjg) * 100 : 0;
            const rBeratPct = pjg > 0 ? (rBerat / pjg) * 100 : 0;
            const cleanFotoUrl = item.fotoUrl?.trim() || null;
            const videoLink = (item.youtubeUrl || item.videoUrl)?.trim() || null;
            const ytThumbnail = getYouTubeThumbnail(videoLink || undefined);
            const displayImage = cleanFotoUrl || ytThumbnail;
            const isVideoThumb = !cleanFotoUrl && !!ytThumbnail;

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 overflow-hidden flex flex-col justify-between group hover:border-emerald-700/40 transition-all duration-300"
              >
                {/* MEDIA PREVIEW JIKA ADA FOTO ATAU VIDEO */}
                <div className="relative aspect-[16/9] w-full bg-slate-200 overflow-hidden">
                  {displayImage ? (
                    <div className="relative w-full h-full group/media">
                      <img
                        src={displayImage}
                        alt={item.namaJalan}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 cursor-pointer"
                        onClick={() => {
                          if (isVideoThumb && videoLink) {
                            setActiveMedia({ type: 'video', url: videoLink, title: item.namaJalan });
                          } else if (cleanFotoUrl) {
                            setActiveMedia({ type: 'photo', url: cleanFotoUrl, title: item.namaJalan });
                          }
                        }}
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src.includes('hqdefault.jpg')) {
                            target.src = target.src.replace('hqdefault.jpg', 'mqdefault.jpg');
                          }
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                      {/* TOMBOL PLAY BESAR DI TENGAH BILA CUPLIKAN VIDEO YOUTUBE */}
                      {isVideoThumb && videoLink && (
                        <button
                          type="button"
                          onClick={() => setActiveMedia({ type: 'video', url: videoLink, title: item.namaJalan })}
                          className="absolute inset-0 flex items-center justify-center cursor-pointer group-hover/media:scale-110 transition-transform"
                          title="Putar Video YouTube"
                        >
                          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-rose-600/95 text-white flex items-center justify-center shadow-xl backdrop-blur-xs hover:bg-rose-600 transition-colors">
                            <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white ml-0.5" />
                          </div>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-slate-500 gap-1.5">
                      <Milestone className="w-10 h-10 text-stone-300" />
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Belum Ada Foto Ruas</span>
                    </div>
                  )}

                  <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-white font-mono text-[10px] font-bold px-3 py-1 rounded-full border border-white/20 shadow-xs">
                    NO. {item.noUrut || item.no}
                  </div>

                  {item.jenisPerkerasan && (
                    <div className="absolute top-3 right-3 bg-[#111211]/90 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                      {item.jenisPerkerasan}
                    </div>
                  )}

                  {/* BADGE CUPLIKAN VIDEO YOUTUBE */}
                  {isVideoThumb && (
                    <div className="absolute bottom-3 left-3 bg-rose-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs border border-white/20">
                      <Play className="w-2.5 h-2.5 fill-white" />
                      <span>Cuplikan Video</span>
                    </div>
                  )}

                  {/* TOMBOL AKSI MEDIA (FOTO / VIDEO) */}
                  <div className="absolute bottom-3 right-3 flex items-center gap-2">
                    {cleanFotoUrl && (
                      <button
                        onClick={() => setActiveMedia({ type: 'photo', url: cleanFotoUrl, title: item.namaJalan })}
                        className="bg-white/90 hover:bg-white text-slate-900 p-2 rounded-full shadow-md backdrop-blur-md transition-transform hover:scale-110"
                        title="Perbesar Foto"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {videoLink && (
                      <button
                        onClick={() => setActiveMedia({ type: 'video', url: videoLink, title: item.namaJalan })}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3 py-1.5 rounded-full shadow-md backdrop-blur-md transition-transform hover:scale-105 flex items-center gap-1.5"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Video</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* DETAIL RUAS KARTU */}
                <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-lg font-display font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.namaJalan}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#B09582] dark:text-[#B09582] shrink-0" />
                      <span className="truncate">{item.pangkal || '-'}</span>
                      <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="truncate">{item.ujung || '-'}</span>
                    </div>
                  </div>

                  {/* METRIK PANJANG & LEBAR */}
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500">Panjang</p>
                      <p className="font-sans font-black text-slate-900 dark:text-white text-base">{pjg} <span className="text-xs font-normal text-slate-500">M</span></p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500">Lebar</p>
                      <p className="font-sans font-black text-slate-900 dark:text-white text-base">{lbr} <span className="text-xs font-normal text-slate-500">M</span></p>
                    </div>
                  </div>

                  {/* KONDISI PERKERASAN PROGRESS BAR */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      <span>Kondisi Fisik</span>
                      <span className="text-[#B09582] dark:text-[#B09582]">Baik: {item.kondisiBaik}m</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#F4F8FA] dark:bg-white/[0.04] overflow-hidden flex bg-slate-200/50 dark:bg-black/30 border border-slate-200/80 dark:border-white/5">
                      {baikPct > 0 && <div style={{ width: `${baikPct}%` }} className="bg-emerald-500 h-full" title={`Baik: ${baik}m`} />}
                      {sedangPct > 0 && <div style={{ width: `${sedangPct}%` }} className="bg-amber-400 h-full" title={`Sedang: ${sedang}m`} />}
                      {rRinganPct > 0 && <div style={{ width: `${rRinganPct}%` }} className="bg-orange-500 h-full" title={`Rusak Ringan: ${rRingan}m`} />}
                      {rBeratPct > 0 && <div style={{ width: `${rBeratPct}%` }} className="bg-rose-600 h-full" title={`Rusak Berat: ${rBerat}m`} />}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-0.5 text-[9px] font-bold text-slate-600 dark:text-slate-500">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Baik ({item.kondisiBaik}m)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> Sedang ({item.kondisiSedang}m)</span>
                      {rRingan > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> R.Ringan ({rRingan}m)</span>}
                      {rBerat > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-600" /> R.Berat ({rBerat}m)</span>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW (13 KOLOM TEKNIS RESMI) */
        <div className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-[#111211] text-white uppercase text-[10px] font-sans tracking-wider">
                <tr>
                  <th className="px-3 py-3.5 font-bold text-center">1. NO</th>
                  <th className="px-3 py-3.5 font-bold">2. DESA</th>
                  <th className="px-3 py-3.5 font-bold text-center">3. NO URUT</th>
                  <th className="px-4 py-3.5 font-bold">4. NAMA JALAN</th>
                  <th className="px-3 py-3.5 font-bold text-right">5. PANJANG (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right">6. LEBAR (M)</th>
                  <th className="px-3 py-3.5 font-bold">7. PANGKAL</th>
                  <th className="px-3 py-3.5 font-bold">8. UJUNG</th>
                  <th className="px-3 py-3.5 font-bold text-[#B09582]">9. JENIS PERKERASAN</th>
                  <th className="px-3 py-3.5 font-bold text-right text-emerald-400">10. BAIK (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right text-amber-300">11. SEDANG (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right text-orange-400">12. RUSAK RG (M)</th>
                  <th className="px-3 py-3.5 font-bold text-right text-rose-400">13. RUSAK BR (M)</th>
                  <th className="px-3 py-3.5 font-bold text-center">MEDIA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 bg-transparent">
                {displayData.map((row, idx) => {
                  const pjg = Number(row.panjang ?? row.panjangMeter) || 0;
                  const lbr = Number(row.lebar ?? row.lebarMeter) || 0;
                  const videoLink = row.youtubeUrl || row.videoUrl;

                  return (
                    <tr key={row.id} className={idx % 2 === 0 ? "hover:bg-black/5 dark:hover:bg-white/5 transition-colors" : "bg-slate-50/70 dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"}>
                      <td className="px-3 py-3 font-mono font-bold text-center text-slate-800 dark:text-slate-200">{row.no || idx + 1}</td>
                      <td className="px-3 py-3 font-bold text-slate-800 dark:text-slate-200">{row.desa || 'Gandrungmangu'}</td>
                      <td className="px-3 py-3 font-mono text-center text-slate-700 dark:text-slate-300">{row.noUrut}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{row.namaJalan}</td>
                      <td className="px-3 py-3 font-mono font-bold text-right text-slate-900 dark:text-white">{pjg.toLocaleString('id-ID')}</td>
                      <td className="px-3 py-3 font-mono text-right text-slate-700 dark:text-slate-300">{lbr}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{row.pangkal || '-'}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{row.ujung || '-'}</td>
                      <td className="px-3 py-3 font-bold text-[#B09582] dark:text-[#B09582]">{row.jenisPerkerasan || '-'}</td>
                      <td className="px-3 py-3 font-mono text-right text-[#B09582] dark:text-emerald-400 font-bold">{row.kondisiBaik}</td>
                      <td className="px-3 py-3 font-mono text-right text-amber-700 dark:text-amber-400">{row.kondisiSedang}</td>
                      <td className="px-3 py-3 font-mono text-right text-orange-700 dark:text-orange-400">{row.kondisiRusakRingan}</td>
                      <td className="px-3 py-3 font-mono text-right text-rose-700 dark:text-rose-400">{row.kondisiRusakBerat}</td>
                      <td className="px-3 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {row.fotoUrl && (
                            <button
                              onClick={() => setActiveMedia({ type: 'photo', url: row.fotoUrl!, title: row.namaJalan })}
                              className="p-1.5 bg-[#F4F8FA] dark:bg-white/[0.04] rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                              title="Lihat Foto"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {videoLink && (
                            <button
                              onClick={() => setActiveMedia({ type: 'video', url: videoLink, title: row.namaJalan })}
                              className="p-1.5 bg-rose-600 hover:bg-rose-700 rounded-lg text-white transition-colors shadow-xs"
                              title="Tonton Video"
                            >
                              <Play className="w-3.5 h-3.5 fill-white" />
                            </button>
                          )}
                          {!row.fotoUrl && !videoLink && (
                            <span className="text-[10px] text-slate-500 italic">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DIALOG LIGHTBOX FOTO / VIDEO PLAYER */}
      {activeMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-300"
          onClick={() => setActiveMedia(null)}
        >
          <div
            className="relative bg-[#0f172a] rounded-[22px] overflow-hidden max-w-3xl w-full border border-white/20 shadow-2xl space-y-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 px-6 border-b border-white/10 text-white">
              <h4 className="text-sm font-sans font-bold tracking-wider truncate pr-4">
                {activeMedia.title}
              </h4>
              <button
                onClick={() => setActiveMedia(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-black flex items-center justify-center">
              {activeMedia.type === 'photo' ? (
                <img
                  src={activeMedia.url}
                  alt={activeMedia.title}
                  className="max-h-[75vh] w-auto object-contain rounded-xl"
                />
              ) : (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                  {extractYouTubeId(activeMedia.url) ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${extractYouTubeId(activeMedia.url)}?autoplay=1`}
                      title={activeMedia.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-500 text-xs">
                      Tautan video YouTube tidak valid.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function GaleriTab({ youtubeEmbedUrl, newsData, isLoadingNews, profileData }: { youtubeEmbedUrl: string | null, newsData?: any[] | null, isLoadingNews?: boolean, profileData?: VillageProfileData | null }) {
  const documentationPhotos = useMemo(() => {
    if (!newsData) return [];
    return newsData
      .filter(news => news.imageUrl && news.mediaType !== 'video')
      .map(news => ({
        url: news.imageUrl,
        title: news.title,
        date: news.date,
      }));
  }, [newsData]);

  const videoHeading = profileData?.videoTitle || "Video Profil Resmi Desa";

  return (
    <div className="space-y-6 sm:space-y-12">
      {/* Video Profile Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 rounded-xl bg-[#F4F8FA] dark:bg-white/[0.04]"><PlayCircle className="h-5 w-5" /></div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">{videoHeading}</h3>
        </div>
        <div className="bg-gradient-to-br from-[#111211] via-[#0A3A4A] to-[#111211] shadow-md rounded-[22px] overflow-hidden border border-white/10 aspect-video bg-[#111211] group relative">
          {youtubeEmbedUrl ? (
            <iframe
              src={youtubeEmbedUrl}
              title={videoHeading}
              className="w-full h-full opacity-90 group-hover:opacity-100 transition-opacity"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full min-h-[180px] sm:min-h-[240px] md:min-h-[320px] items-center justify-center bg-[#111211] text-center text-slate-200">
              <div className="space-y-2 sm:space-y-3 px-4 sm:px-6">
                <div className="mx-auto flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-rose-600 text-white">
                  <PlayCircle className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <p className="text-sm sm:text-base font-semibold">Video profil desa belum dikonfigurasi.</p>
                <p className="text-xs text-slate-400">Silakan atur tautan YouTube di Pengaturan Admin.</p>
              </div>
            </div>
          )}
        </div>
        {profileData?.videoDescription && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F8FA] dark:bg-white/[0.04] bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-white/10 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <p className="leading-relaxed whitespace-pre-line">{profileData.videoDescription}</p>
          </div>
        )}
      </section>

      {/* Photo Gallery Grid */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#111211] text-[#B09582] rounded-xl"><ImageIcon className="h-5 w-5" /></div>
          <h3 className="text-lg sm:text-2xl font-display font-semibold tracking-tight text-slate-900 dark:text-white">Dokumentasi Kegiatan</h3>
        </div>

        {isLoadingNews ? (
          <div className="columns-2 sm:columns-2 lg:columns-3 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-36 sm:h-64 rounded-2xl sm:rounded-[20px] bg-[#F4F8FA] dark:bg-white/[0.04]" />
            ))}
          </div>
        ) : documentationPhotos.length === 0 ? (
          <div className="text-center py-10 sm:py-16 px-4 sm:px-6 bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-[22px] border border-slate-200/80 dark:border-white/10">
            <div className="inline-flex p-3 sm:p-4 bg-slate-100 dark:bg-stone-800 rounded-full mb-3 sm:mb-4 bg-[#F4F8FA] dark:bg-white/[0.04]">
              <ImageIcon className="h-6 w-6 sm:h-8 sm:w-8 text-slate-400" />
            </div>
            <p className="text-xs sm:text-base text-slate-700 dark:text-slate-300 font-semibold">Belum ada dokumentasi kegiatan.</p>
            <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-500">Foto dokumentasi akan muncul otomatis dari berita terkini.</p>
          </div>
        ) : (
          <div className="columns-2 sm:columns-2 lg:columns-3 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
            {documentationPhotos.map((photo, i) => (
              <div key={i} className="bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[20px] overflow-hidden border border-slate-200/80 dark:border-white/10 hover:border-[#B09582]/60 transition-all duration-300 cursor-pointer group relative bg-white dark:bg-[#121820]">
                <img
                  src={photo.url}
                  alt={photo.title}
                  className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070b10]/90 via-transparent to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2.5 sm:p-4">
                  <p className="text-white text-[11px] sm:text-sm font-semibold line-clamp-2 leading-tight">{photo.title}</p>
                  {photo.date && (
                    <p className="text-[#B09582] text-[9px] sm:text-xs mt-0.5 sm:mt-1">{photo.date}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-center py-4 sm:py-8">
          <Link href="/BeritaDesa/">
            <Button variant="outline" className="bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/15 hover:border-[#B09582] transition-colors rounded-full font-sans font-bold uppercase tracking-wider text-xs gap-2 border-slate-200 dark:border-white/10 text-slate-800 dark:text-white hover:bg-[#B09582]/15 dark:hover:bg-cyan-400/15 hover:border-[#B09582]/60 h-11 px-8 transition-colors">
              Lihat Seluruh Berita
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

function OfficialCard({ official, isSmall = false }: { official: Official, isSmall?: boolean }) {
  const photoUrl = typeof official.imageUrl === 'string' ? official.imageUrl.trim() : '';
  return (
    <div className="group bg-white dark:bg-[#161716] shadow-[0_2px_12px_rgba(6,30,43,0.04)] rounded-2xl sm:rounded-[20px] border border-slate-200/80 dark:border-white/10 hover:border-[#B09582]/60 transition-all duration-300 overflow-hidden flex flex-col justify-between w-full">
      <div className="relative aspect-[3/4] w-full bg-[#F4F8FA] dark:bg-white/[0.04] overflow-hidden">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={official.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-50 dark:bg-stone-900/50">
            <UserCircle2 className="h-8 w-8 sm:h-12 sm:w-12 text-slate-300 dark:text-slate-600" />
          </div>
        )}
      </div>
      <div className="p-3 sm:p-4 space-y-1 sm:space-y-1.5">
        <div className="w-6 h-1 bg-[#B09582] dark:bg-[#B09582] rounded-full group-hover:w-full transition-all duration-300" />
        <h3 className="text-xs sm:text-sm font-display font-semibold tracking-tight text-slate-900 dark:text-white leading-tight line-clamp-2 break-words">
          {official.name}
        </h3>
        <p className="text-[10px] sm:text-xs font-bold text-[#B09582] dark:text-[#B09582] uppercase tracking-wider line-clamp-2 break-words">
          {official.position}
        </p>
      </div>
    </div>
  );
}

export default function ProfilDesaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-full items-center justify-center bg-[#F2F2EE] dark:bg-[#0B0C0B]">
          <div className="flex flex-col items-center">
            <Loader2 className="h-10 w-10 animate-spin text-[#B09582] dark:text-[#B09582] mb-4" />
            <p className="text-[10px] font-black tracking-[0.4em] text-slate-500 uppercase">
              Memuat Profil Desa...
            </p>
          </div>
        </div>
      }
    >
      <ProfilDesaContent />
    </Suspense>
  );
}

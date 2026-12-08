'use client';

import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/page-header';
import { useCollection, useFirestore, useMemoFirebase, useUser, invalidateCollectionCache } from '@/firebase';
import { collection, query, orderBy, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, UserPlus, FileUp, UserCircle2, ShieldCheck, Landmark, ShieldAlert, HeartHandshake } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { OfficialForm, OfficialCategory, Official } from './_components/official-form';
import { ImportOfficialDialog } from './_components/import-official-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function AdminPemerintahanPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<OfficialCategory>('perangkat');
  const [editingOfficial, setEditingOfficial] = useState<Official | null>(null);

  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();

  const officialsQuery = useMemoFirebase(() => {
    if (!firestore) {
      return null;
    }
    return query(collection(firestore, 'officials'), orderBy('name', 'asc'));
  }, [firestore]);

  const { data: officials, isLoading, refresh } = useCollection<Official>(officialsQuery, { realtime: true });

  const processedData = useMemo(() => {
    if (!officials) return { perangkat: [], bpd: [], rtrw: [], linmas: [], posyandu: [], posyanduGroups: [], getPosyanduGroup: () => 'LAINNYA' };

    const getPerangkatRank = (pos?: string) => {
      const p = (pos || '').toLowerCase();
      if (p.includes('staf') || p.includes('staff')) return 5;
      if (p.includes('kepala desa') || p.includes('kades')) return 1;
      if (p.includes('sekretaris') || p.includes('sekdes')) return 2;
      if (p.includes('kasi') || p.includes('kaur')) return 3;
      if (p.includes('kadus') || p.includes('kepala dusun')) return 4;
      return 6;
    };

    const perangkat = [...officials]
      .filter(o => o.category === 'perangkat')
      .sort((a, b) => getPerangkatRank(a.position) - getPerangkatRank(b.position));

    const bpd = [...officials]
      .filter(o => o.category === 'bpd')
      .sort((a, b) => {
        const posA = (a.position || '').toLowerCase();
        const posB = (b.position || '').toLowerCase();
        if (posA.includes('ketua') && !posB.includes('ketua')) return -1;
        if (!posA.includes('ketua') && posB.includes('ketua')) return 1;
        return (a.name || '').localeCompare(b.name || '');
      });

    const rtrw = [...officials]
      .filter(o => o.category === 'rtrw')
      .sort((a, b) => {
        const posA = a.position || '';
        const posB = b.position || '';
        const rwA = posA.match(/RW\s?(\d+)/i)?.[1] || '0';
        const rwB = posB.match(/RW\s?(\d+)/i)?.[1] || '0';
        if (rwA !== rwB) return parseInt(rwA) - parseInt(rwB);

        const isRwHeadA = posA.toLowerCase().includes('ketua rw');
        const isRwHeadB = posB.toLowerCase().includes('ketua rw');
        if (isRwHeadA && !isRwHeadB) return -1;
        if (!isRwHeadA && isRwHeadB) return 1;

        const rtA = posA.match(/RT\s?(\d+)/i)?.[1] || '0';
        const rtB = posB.match(/RT\s?(\d+)/i)?.[1] || '0';
        return parseInt(rtA) - parseInt(rtB);
      });

    const linmas = [...officials]
      .filter(o => o.category === 'linmas')
      .sort((a, b) => {
        const getLinmasRank = (pos?: string) => {
          const p = (pos || '').toLowerCase();
          if (p.includes('danton') || p.includes('komandan pleton') || p.includes('kepala')) return 1;
          if (p.includes('danru') || p.includes('komandan regu') || p.includes('wakil')) return 2;
          return 3;
        };
        const rankDiff = getLinmasRank(a.position) - getLinmasRank(b.position);
        if (rankDiff !== 0) return rankDiff;
        return (a.name || '').localeCompare(b.name || '');
      });

    const getPosyanduRank = (pos?: string) => {
      const p = (pos || '').toLowerCase();
      if (p.includes('ketua') || p.includes('koordinator')) return 1;
      if (p.includes('sekretaris')) return 2;
      if (p.includes('bendahara')) return 3;
      return 4;
    };

    const extractPosyanduGroup = (pos?: string): string => {
      const raw = (pos || '').trim();
      if (!raw) return 'LAINNYA';

      // Hapus kata jabatan/generik sehingga tersisa nama unit Posyandu (misal: "Ketua Puspasari 1" / "Kader Posyandu Puspasari 1" -> "PUSPASARI 1")
      const cleaned = raw
        .replace(/\b(ketua|wakil|sekretaris|bendahara|koordinator|kader|anggota|pengurus|posyandu|posy\.?|desa|gandrungmangu|balita|lansia|ibu\s+hamil)\b/gi, ' ')
        .replace(/[-–—:,()\/|]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (cleaned.length > 0) {
        return cleaned.toUpperCase();
      }

      const rwMatch = raw.match(/RW\s*0?(\d+)/i);
      if (rwMatch) {
        return `RW ${rwMatch[1].padStart(2, '0')}`;
      }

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

    const getGroupSortKey = (groupName: string) => {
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

    const posyanduRaw = [...officials].filter(o => o.category === 'posyandu');
    const posyanduMap = new Map<string, Official[]>();
    posyanduRaw.forEach((item) => {
      const group = extractPosyanduGroup(item.position);
      if (!posyanduMap.has(group)) posyanduMap.set(group, []);
      posyanduMap.get(group)!.push(item);
    });

    const posyanduGroups = Array.from(posyanduMap.entries())
      .map(([groupName, members]) => ({
        groupName,
        members: members.sort((a, b) => {
          const rankDiff = getPosyanduRank(a.position) - getPosyanduRank(b.position);
          if (rankDiff !== 0) return rankDiff;
          return (a.name || '').localeCompare(b.name || '');
        }),
      }))
      .sort((a, b) => {
        const kA = getGroupSortKey(a.groupName);
        const kB = getGroupSortKey(b.groupName);
        if (kA.isOther !== kB.isOther) return kA.isOther - kB.isOther;
        if (kA.prefix !== kB.prefix) return kA.prefix.localeCompare(kB.prefix);
        if (kA.num !== kB.num) return kA.num - kB.num;
        return a.groupName.localeCompare(b.groupName);
      });

    const posyandu = posyanduGroups.flatMap((g) => g.members);

    return { perangkat, bpd, rtrw, linmas, posyandu, posyanduGroups, getPosyanduGroup: extractPosyanduGroup };
  }, [officials]);

  const handleDelete = async (id: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'officials', id));
      invalidateCollectionCache('officials');
      refresh();
      toast({ title: "Data Dihapus" });
    } catch (e: any) {
      toast({ title: "Gagal Menghapus", description: e?.message, variant: "destructive" });
    }
  };

  const handleDeleteAllInTab = async (cat: OfficialCategory) => {
    if (!firestore) return;
    const targets = processedData[cat].filter((o) => o.id);
    if (targets.length === 0) return;
    if (typeof window !== 'undefined' && !window.confirm(`Hapus semua ${targets.length} data ${getTabLabel(cat)}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    try {
      const CHUNK_SIZE = 400;
      for (let i = 0; i < targets.length; i += CHUNK_SIZE) {
        const batch = writeBatch(firestore);
        targets.slice(i, i + CHUNK_SIZE).forEach((item) => {
          if (item.id) batch.delete(doc(firestore, 'officials', item.id));
        });
        await batch.commit();
      }
      invalidateCollectionCache('officials');
      refresh();
      toast({ title: 'Semua Data Dihapus', description: `${targets.length} data ${getTabLabel(cat)} berhasil dihapus.` });
    } catch (e: any) {
      toast({ title: 'Gagal Menghapus Semua', description: e?.message, variant: 'destructive' });
    }
  };

  const getTabLabel = (tab: OfficialCategory) => {
    switch (tab) {
      case 'perangkat': return 'Perangkat Desa';
      case 'bpd': return 'BPD Desa';
      case 'rtrw': return 'RT / RW';
      case 'linmas': return 'Satuan Linmas';
      case 'posyandu': return 'Kader Posyandu';
    }
  };

  if (isUserLoading || !user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-1/3" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Pemerintahan & Kelembagaan Desa"
        description="Manajemen pengurus Perangkat Desa, BPD, RT/RW, Satuan Linmas, dan Kader Posyandu Desa Gandrungmangu."
      />

      <Tabs value={activeTab} className="w-full space-y-4 sm:space-y-6" onValueChange={(v) => setActiveTab(v as OfficialCategory)}>
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 sm:gap-4">
          <TabsList className="bg-[#070b10] border border-white/10 p-1.5 rounded-2xl h-auto flex-wrap justify-start gap-1">
            <TabsTrigger value="perangkat" className="rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 font-extrabold uppercase text-[10px] tracking-wider text-slate-400 hover:text-white data-[state=active]:bg-[#d4e157] data-[state=active]:text-slate-950 transition-all">
              <UserCircle2 className="mr-1.5 h-3.5 w-3.5" /> Perangkat Desa
            </TabsTrigger>
            <TabsTrigger value="bpd" className="rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 font-extrabold uppercase text-[10px] tracking-wider text-slate-400 hover:text-white data-[state=active]:bg-[#d4e157] data-[state=active]:text-slate-950 transition-all">
              <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> BPD Desa
            </TabsTrigger>
            <TabsTrigger value="rtrw" className="rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 font-extrabold uppercase text-[10px] tracking-wider text-slate-400 hover:text-white data-[state=active]:bg-[#d4e157] data-[state=active]:text-slate-950 transition-all">
              <Landmark className="mr-1.5 h-3.5 w-3.5" /> RT / RW
            </TabsTrigger>
            <TabsTrigger value="posyandu" className="rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 font-extrabold uppercase text-[10px] tracking-wider text-slate-400 hover:text-white data-[state=active]:bg-[#d4e157] data-[state=active]:text-slate-950 transition-all">
              <HeartHandshake className="mr-1.5 h-3.5 w-3.5" /> Kader Posyandu
            </TabsTrigger>
            <TabsTrigger value="linmas" className="rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 font-extrabold uppercase text-[10px] tracking-wider text-slate-400 hover:text-white data-[state=active]:bg-[#d4e157] data-[state=active]:text-slate-950 transition-all">
              <ShieldAlert className="mr-1.5 h-3.5 w-3.5" /> Satuan Linmas
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            {processedData[activeTab].length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDeleteAllInTab(activeTab)}
                className="rounded-xl font-bold h-10 px-3 text-xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Hapus Semua ({processedData[activeTab].length})
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setIsImportOpen(true)} className="rounded-xl font-bold h-10 px-3.5 sm:px-4 text-xs border-stone-200 flex-1 sm:flex-none">
              <FileUp className="mr-1.5 h-3.5 w-3.5" />
              Impor {getTabLabel(activeTab)}
            </Button>
            <Button size="sm" onClick={() => { setEditingOfficial(null); setIsFormOpen(true); }} className="bg-[#d4e157] hover:bg-[#c2cf38] text-slate-950 rounded-xl font-black h-10 px-3.5 sm:px-4 text-xs uppercase tracking-wider shadow-sm flex-1 sm:flex-none">
              <UserPlus className="mr-1.5 h-3.5 w-3.5" />
              Tambah {getTabLabel(activeTab)}
            </Button>
          </div>
        </div>

        <TabsContent value="perangkat" className="space-y-4 outline-none">
          <OfficialTable
            data={processedData.perangkat}
            isLoading={isLoading}
            onEdit={(o) => { setEditingOfficial(o); setIsFormOpen(true); }}
            onDelete={handleDelete}
          />
        </TabsContent>

        <TabsContent value="bpd" className="space-y-4 outline-none">
          <OfficialTable
            data={processedData.bpd}
            isLoading={isLoading}
            onEdit={(o) => { setEditingOfficial(o); setIsFormOpen(true); }}
            onDelete={handleDelete}
          />
        </TabsContent>

        <TabsContent value="rtrw" className="space-y-4 outline-none">
          <div className="p-3 sm:p-4 bg-amber-50 border border-amber-100 rounded-xl sm:rounded-2xl text-[10px] font-bold text-amber-800 uppercase tracking-widest mb-4 sm:mb-6">
            Sistem mengurutkan berdasarkan nomor RW lalu nomor RT di dalamnya.
          </div>
          <OfficialTable
            data={processedData.rtrw}
            isLoading={isLoading}
            onEdit={(o) => { setEditingOfficial(o); setIsFormOpen(true); }}
            onDelete={handleDelete}
            isRtrw
          />
        </TabsContent>

        <TabsContent value="posyandu" className="space-y-4 outline-none">
          <div className="p-3 sm:p-4 bg-rose-50 border border-rose-100 rounded-xl sm:rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 sm:mb-6">
            <span className="text-[10px] font-bold text-rose-800 uppercase tracking-widest">
              Sistem mengelompokkan &amp; mengurutkan otomatis per Posyandu (contoh: Puspasari 1, Puspasari 2, dst.) beserta urutan jabatan di dalamnya.
            </span>
            {processedData.posyanduGroups.length > 0 && (
              <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white text-rose-700 border border-rose-200 w-fit shrink-0">
                {processedData.posyanduGroups.length} Posyandu • {processedData.posyandu.length} Kader
              </span>
            )}
          </div>
          <OfficialTable
            data={processedData.posyandu}
            isLoading={isLoading}
            onEdit={(o) => { setEditingOfficial(o); setIsFormOpen(true); }}
            onDelete={handleDelete}
            isPosyandu
            getPosyanduGroup={processedData.getPosyanduGroup}
          />
        </TabsContent>

        <TabsContent value="linmas" className="space-y-4 outline-none">
          <div className="p-3 sm:p-4 bg-amber-50 border border-amber-100 rounded-xl sm:rounded-2xl text-[10px] font-bold text-amber-800 uppercase tracking-widest mb-4 sm:mb-6">
            Satuan Perlindungan Masyarakat (Satlinmas) Desa Gandrungmangu untuk menjaga ketertiban, keamanan, dan perlindungan warga.
          </div>
          <OfficialTable
            data={processedData.linmas}
            isLoading={isLoading}
            onEdit={(o) => { setEditingOfficial(o); setIsFormOpen(true); }}
            onDelete={handleDelete}
          />
        </TabsContent>
      </Tabs>

      <OfficialForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        official={editingOfficial}
        defaultCategory={activeTab}
        onSuccess={(savedCat) => {
          if (savedCat) setActiveTab(savedCat);
          refresh();
        }}
      />
      <ImportOfficialDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        defaultCategory={activeTab}
        onSuccess={(importedCat) => {
          setActiveTab(importedCat);
          refresh();
        }}
      />
    </>
  );
}

function OfficialTable({
  data,
  isLoading,
  onEdit,
  onDelete,
  isRtrw = false,
  isPosyandu = false,
  getPosyanduGroup,
}: {
  data: Official[],
  isLoading: boolean,
  onEdit: (o: Official) => void,
  onDelete: (id: string) => void,
  isRtrw?: boolean,
  isPosyandu?: boolean,
  getPosyanduGroup?: (pos?: string) => string,
}) {
  return (
    <div className="rounded-2xl sm:rounded-[2rem] border bg-white overflow-hidden shadow-sm">
      {/* Mobile Card List View (block sm:hidden) - Full screen width, zero horizontal scrolling */}
      <div className="block sm:hidden divide-y divide-slate-100">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="p-3.5 space-y-2">
              <div className="flex items-center gap-3">
                <Skeleton className="h-11 w-11 rounded-xl" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-8 w-full rounded-lg" />
            </div>
          ))
        ) : data.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs italic">
            Data belum tersedia. Klik tombol Tambah untuk menambahkan data baru.
          </div>
        ) : (
          data.map((official, idx) => {
            let showDivider = false;
            let dividerLabel = '';
            if (isRtrw && idx > 0) {
              const prevRw = data[idx - 1].position.match(/RW\s?(\d+)/i)?.[1];
              const currRw = official.position.match(/RW\s?(\d+)/i)?.[1];
              if (prevRw !== currRw) {
                showDivider = true;
                dividerLabel = `Pemisah Wilayah RW ${currRw ? `0${currRw}`.slice(-2) : ''}`;
              }
            } else if (isPosyandu && getPosyanduGroup) {
              const currGroup = getPosyanduGroup(official.position);
              const prevGroup = idx > 0 ? getPosyanduGroup(data[idx - 1].position) : null;
              if (idx === 0 || prevGroup !== currGroup) {
                showDivider = true;
                dividerLabel = currGroup === 'LAINNYA' ? 'Posyandu Lainnya' : `Posyandu ${currGroup}`;
              }
            }

            return (
              <React.Fragment key={official.id}>
                {showDivider && (
                  <div className={isPosyandu ? "p-2.5 bg-rose-50/90 border-y border-rose-100 text-center" : "p-2 bg-slate-50 border-y text-center"}>
                    <span className={isPosyandu ? "text-[10px] font-black text-rose-700 uppercase tracking-wider" : "text-[9px] font-black text-slate-400 uppercase tracking-wider"}>
                      {dividerLabel}
                    </span>
                  </div>
                )}
                <div className="p-3.5 space-y-2.5 bg-white">
                  <div className="flex items-start gap-3">
                    <div className="h-11 w-11 rounded-xl overflow-hidden border bg-muted shrink-0">
                      {official.imageUrl ? (
                        <img src={official.imageUrl} alt={official.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center">
                          <UserCircle2 className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="font-black text-xs uppercase text-slate-800 leading-snug break-words">
                        {official.name}
                      </p>
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight ${official.position.toLowerCase().includes('ketua') || official.position.toLowerCase().includes('danton') || official.position.toLowerCase().includes('kepala')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                        }`}>
                        {official.position}
                      </span>
                    </div>
                  </div>

                  {/* Baris Tombol Aksi Sentuh */}
                  <div className="flex items-center gap-2 pt-1.5 border-t border-slate-100">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(official)}
                      className="h-8 text-[11px] font-bold rounded-lg flex-1 text-emerald-700 hover:text-emerald-800 border-emerald-200 hover:bg-emerald-50 gap-1.5"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit Data</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => official.id && onDelete(official.id)}
                      className="h-8 px-2.5 text-[11px] font-bold rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </Button>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Desktop Table View (hidden sm:block) */}
      <div className="hidden sm:block overflow-x-auto w-full">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow>
              <TableHead className="pl-8 h-14 font-black uppercase text-[10px] tracking-widest text-slate-400">Foto</TableHead>
              <TableHead className="h-14 font-black uppercase text-[10px] tracking-widest text-slate-400">Nama Lengkap</TableHead>
              <TableHead className="h-14 font-black uppercase text-[10px] tracking-widest text-slate-400">Jabatan / Peran</TableHead>
              <TableHead className="text-right pr-8 h-14 font-black uppercase text-[10px] tracking-widest text-slate-400">Kelola</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}><TableCell colSpan={4} className="px-8 py-4"><Skeleton className="h-10 w-full" /></TableCell></TableRow>
              ))
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-slate-400 font-medium italic">Data belum tersedia. Klik tombol Tambah untuk menambahkan data baru.</TableCell>
              </TableRow>
            ) : (
              data.map((official, idx) => {
                let showDivider = false;
                let dividerLabel = 'Pemisah Wilayah RW';
                if (isRtrw && idx > 0) {
                  const prevRw = data[idx - 1].position.match(/RW\s?(\d+)/i)?.[1];
                  const currRw = official.position.match(/RW\s?(\d+)/i)?.[1];
                  if (prevRw !== currRw) {
                    showDivider = true;
                    dividerLabel = `Pemisah Wilayah RW ${currRw ? `0${currRw}`.slice(-2) : ''}`;
                  }
                } else if (isPosyandu && getPosyanduGroup) {
                  const currGroup = getPosyanduGroup(official.position);
                  const prevGroup = idx > 0 ? getPosyanduGroup(data[idx - 1].position) : null;
                  if (idx === 0 || prevGroup !== currGroup) {
                    showDivider = true;
                    dividerLabel = currGroup === 'LAINNYA' ? 'Posyandu Lainnya' : `Posyandu ${currGroup}`;
                  }
                }

                return (
                  <React.Fragment key={official.id}>
                    {showDivider && (
                      <TableRow className={isPosyandu ? "bg-rose-50/70 hover:bg-rose-50/70" : "bg-slate-50 hover:bg-slate-50"}>
                        <TableCell colSpan={4} className="h-10 py-0 text-center">
                          <div className="flex items-center gap-2 px-4">
                            <div className={isPosyandu ? "h-px flex-1 bg-rose-200" : "h-px flex-1 bg-slate-200"} />
                            <span className={isPosyandu ? "text-[10px] font-black text-rose-700 uppercase tracking-widest" : "text-[9px] font-black text-slate-300 uppercase tracking-widest"}>
                              {dividerLabel}
                            </span>
                            <div className={isPosyandu ? "h-px flex-1 bg-rose-200" : "h-px flex-1 bg-slate-200"} />
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                    <TableRow className="hover:bg-slate-50/80 transition-colors group">
                      <TableCell className="pl-8">
                        <div className="h-10 w-10 rounded-xl overflow-hidden border bg-muted">
                          {official.imageUrl ? (
                            <img src={official.imageUrl} alt={official.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center">
                              <UserCircle2 className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-black text-sm uppercase py-5 text-slate-700">
                        {official.name}
                      </TableCell>
                      <TableCell>
                        <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-tighter ${official.position.toLowerCase().includes('ketua') || official.position.toLowerCase().includes('danton') || official.position.toLowerCase().includes('kepala')
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                          }`}>
                          {official.position}
                        </span>
                      </TableCell>
                      <TableCell className="text-right pr-8">
                        <div className="flex justify-end gap-3 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-slate-200 hover:text-emerald-700 hover:border-emerald-300" onClick={() => onEdit(official)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-400 hover:text-red-600" onClick={() => official.id && onDelete(official.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

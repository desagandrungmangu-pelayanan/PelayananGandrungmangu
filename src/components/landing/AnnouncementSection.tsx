'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { ArrowUpRight, Calendar, Megaphone, User, Image as ImageIcon } from 'lucide-react';
import { Announcement } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { formatDisplayDate } from './landing-utils';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import {
  KineticHeading,
  VillageMotionCard,
  VillageContourOrnament,
} from '@/components/motion/VillageMotion';

export type AnnouncementDisplay = {
  id: string;
  title: string;
  content: string;
  authorName: string;
  publishDate: any;
  imageUrl?: string;
  imageUrls?: string[];
  tag?: string;
};

const DEFAULT_ANNOUNCEMENTS: AnnouncementDisplay[] = [
  {
    id: 'musrenbang',
    title: 'Musyawarah Perencanaan Desa (Musrenbangdes RKPDes)',
    content:
      'Pemerintah Desa Gandrungmangu mengundang seluruh unsur BPD, RT/RW, dan tokoh masyarakat untuk menetapkan prioritas pembangunan tahun anggaran berjalan bertempat di Pendopo Balai Desa.',
    authorName: 'Sekretariat Desa Gandrungmangu',
    publishDate: '20 Nov 2026',
    tag: 'MAKLUMAT',
  },
  {
    id: 'blt-dana-desa',
    title: 'Penyaluran Bantuan Langsung Tunai (BLT-DD) Tahap I',
    content:
      'Pemberitahuan kepada keluarga penerima manfaat (KPM) mengenai jadwal pencairan bantuan tunai bertempat di Pendopo Balai Desa Gandrungmangu dengan membawa KTP & KK asli.',
    authorName: 'Kaur Keuangan Desa',
    publishDate: '18 Nov 2026',
    tag: 'BANSOS',
  },
  {
    id: 'sppt-pbb',
    title: 'Sosialisasi Jatuh Tempo & Pelunasan Pajak PBB-P2',
    content:
      'Pemberitahuan batas akhir pelunasan PBB-P2 desa. Layanan jemput bola pembayaran dibuka setiap akhir pekan melalui kolektor resmi di tiap dusun.',
    authorName: 'Kasi Pemerintahan',
    publishDate: '15 Nov 2026',
    tag: 'PBB-P2',
  },
  {
    id: 'posyandu-balita',
    title: 'Layanan Terpadu Posyandu Balita & Skrining Lansia',
    content:
      'Agenda rutin penimbangan, imunisasi lengkap, pemberian makanan tambahan (PMT), serta skrining kesehatan gratis bagi balita dan lansia di seluruh 8 RW Desa Gandrungmangu.',
    authorName: 'Kader Kesehatan Desa',
    publishDate: '12 Nov 2026',
    tag: 'KESEHATAN',
  },
];

function getAnnouncementImage(item: AnnouncementDisplay): string | null {
  const candidate = item.imageUrl || item.imageUrls?.[0] || '';
  const trimmed = typeof candidate === 'string' ? candidate.trim() : '';
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return null;
}

function stripMarkdownForPreview(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/#{1,6}\s*/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#141514]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part.replace(/\*(.*?)\*/g, '$1')}</React.Fragment>;
  });
}

function renderFormattedAnnouncement(raw: string): React.ReactNode {
  if (!raw) return null;
  const blocks = raw
    .replace(/\s*###\s*/g, '\n### ')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3 text-sm text-[#4A4B47] leading-relaxed">
      {blocks.map((line, i) => {
        if (line.startsWith('### ')) {
          return (
            <h4
              key={i}
              className="pt-2 text-sm sm:text-base font-bold text-[#141514] border-b border-stone-200/80 pb-1.5"
            >
              {renderInlineBold(line.replace(/^###\s*/, ''))}
            </h4>
          );
        }
        return <p key={i}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export function AnnouncementSection() {
  const firestore = useFirestore();
  const [selectedItem, setSelectedItem] = useState<AnnouncementDisplay | null>(null);

  const announcementsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'announcements'), orderBy('publishDate', 'desc'), limit(4));
  }, [firestore]);

  const { data: remoteAnnouncements } = useCollection<Announcement>(announcementsQuery, {
    suppressGlobalError: true,
  });

  const items: AnnouncementDisplay[] = useMemo(() => {
    const tags = ['MAKLUMAT', 'BANSOS', 'PBB-P2', 'KESEHATAN'];
    if (remoteAnnouncements && remoteAnnouncements.length > 0) {
      return remoteAnnouncements.map((item, idx) => ({
        ...item,
        imageUrls: (item as any).imageUrls,
        tag: (item as any).tag || tags[idx % tags.length],
        authorName: item.authorName || 'Pemerintah Desa Gandrungmangu',
      }));
    }
    return DEFAULT_ANNOUNCEMENTS;
  }, [remoteAnnouncements]);

  const isSingle = items.length === 1;

  return (
    <section
      id="pengumuman-desa"
      aria-label="Pengumuman Resmi dan Maklumat Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-6 sm:pt-10 pb-14 sm:pb-20 scroll-mt-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* KIRI (4 cols): Judul & Kartu Arsip */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-28">
          <KineticHeading
            eyebrow="PENGUMUMAN & MAKLUMAT"
            titleTop="INFORMASI"
            titleBottom="resmi pemerintah desa"
            subtitle="Pemberitahuan penting, jadwal penyaluran bantuan, serta maklumat resmi Pemerintah Desa Gandrungmangu."
            tone="light"
          />

          <VillageMotionCard
            delay={0.1}
            ornament="light"
            ornamentPattern="contour"
            className="rounded-[24px] bg-white border border-black/[0.06] p-5 sm:p-6 shadow-[0_8px_24px_-12px_rgba(20,21,20,0.08)]"
          >
            <div className="space-y-4">
              <p className="text-xs sm:text-[13px] text-[#5C5D58] leading-relaxed">
                Ingin melihat arsip lengkap seluruh pengumuman, poster informasi, dan surat edaran resmi desa?
              </p>
              <Link
                href="/pengumuman/"
                className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-[#111211] hover:bg-[#B09582] text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <span>Buka Semua Pengumuman</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </VillageMotionCard>
        </div>

        {/* KANAN (8 cols): Grid Kartu Pengumuman dengan Gambar Poster (bila ada) */}
        <div
          className={
            isSingle
              ? 'lg:col-span-8 grid grid-cols-1 gap-5'
              : 'lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5'
          }
        >
          {items.map((item, idx) => {
            const coverImage = getAnnouncementImage(item);
            const displayDate =
              typeof item.publishDate === 'string'
                ? item.publishDate
                : formatDisplayDate(item.publishDate);
            const cleanExcerpt = stripMarkdownForPreview(item.content);

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_LUXE }}
                onClick={() => setSelectedItem(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
                className={`group rounded-[24px] bg-white border border-black/[0.06] shadow-[0_8px_26px_-14px_rgba(20,21,20,0.09)] hover:shadow-[0_18px_36px_-16px_rgba(20,21,20,0.16)] hover:-translate-y-1 transition-all duration-300 overflow-hidden cursor-pointer flex flex-col ${
                  isSingle && coverImage ? 'md:flex-row' : ''
                }`}
              >
                {/* Media Visual: Gambar Pengumuman (bila ada) atau Header Editorial Halus */}
                {coverImage ? (
                  <div
                    className={`relative overflow-hidden bg-[#111211] shrink-0 ${
                      isSingle
                        ? 'aspect-[16/10] md:aspect-auto md:w-[44%] md:min-h-[260px]'
                        : 'aspect-[16/10] w-full'
                    }`}
                  >
                    <img
                      src={coverImage}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#111211]/85 backdrop-blur-md text-[#E5CFC0] text-[10px] font-mono font-bold uppercase tracking-wider border border-white/15">
                        {item.tag || 'MAKLUMAT'}
                      </span>
                    </div>
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[#141514] text-[10px] font-semibold inline-flex items-center gap-1 shadow-xs">
                      <ImageIcon className="h-3 w-3 text-[#8C6D56]" />
                      <span>Lihat Poster</span>
                    </div>
                  </div>
                ) : (
                  <div className="relative px-5 pt-5 pb-3.5 bg-gradient-to-br from-[#FAF9F6] via-[#F2F2EE] to-[#ECEAE2] border-b border-black/[0.05] overflow-hidden">
                    <VillageContourOrnament variant="sand" className="opacity-25" />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111211] text-[#E5CFC0] text-[10px] font-mono font-bold uppercase tracking-wider">
                        <Megaphone className="h-3 w-3 text-[#B09582]" />
                        {item.tag || 'MAKLUMAT'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#6B6C66]">
                        <Calendar className="h-3 w-3 text-[#8C6D56]" />
                        {displayDate}
                      </span>
                    </div>
                  </div>
                )}

                {/* Konten Kartu */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    {coverImage && (
                      <div className="flex items-center gap-2 text-[10.5px] font-mono text-[#787974]">
                        <Calendar className="h-3 w-3 text-[#8C6D56]" />
                        <span>{displayDate}</span>
                      </div>
                    )}

                    <h3 className="text-base sm:text-[17px] font-bold text-[#141514] leading-snug line-clamp-2 group-hover:text-[#3F624D] transition-colors">
                      {item.title}
                    </h3>

                    <p
                      className={`text-xs sm:text-[13px] text-[#5C5D58] leading-relaxed ${
                        isSingle ? 'line-clamp-5' : 'line-clamp-3'
                      }`}
                    >
                      {cleanExcerpt}
                    </p>
                  </div>

                  {/* Footer Kartu */}
                  <div className="pt-3.5 border-t border-black/[0.06] flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#787974] truncate">
                      <User className="h-3 w-3 text-[#B09582] shrink-0" />
                      <span className="truncate">{item.authorName}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#141514] group-hover:text-[#B09582] transition-colors shrink-0">
                      <span>Baca Detail</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Modal Detail Pengumuman Lengkap + Poster Full */}
      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        {selectedItem && (
          <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto rounded-[28px] bg-[#FAF9F6] border border-stone-200/90 p-0 [&>button]:top-3.5 [&>button]:right-3.5 [&>button]:h-9 [&>button]:w-9 [&>button]:rounded-full [&>button]:bg-white/95 [&>button]:text-[#141514] [&>button]:shadow-md [&>button]:flex [&>button]:items-center [&>button]:justify-center [&>button]:opacity-100 [&>button:hover]:bg-[#B09582] [&>button:hover]:text-white">
            {getAnnouncementImage(selectedItem) && (
              <div className="relative w-full bg-[#111211] flex items-center justify-center max-h-[380px] overflow-hidden">
                <img
                  src={getAnnouncementImage(selectedItem)!}
                  alt={selectedItem.title}
                  className="w-full max-h-[380px] object-contain"
                />
              </div>
            )}

            <div className="p-6 sm:p-7 space-y-5">
              <DialogHeader className="space-y-2 text-left">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#6B6C66]">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#111211] text-[#E5CFC0] font-bold uppercase tracking-wider text-[10px]">
                    {selectedItem.tag || 'MAKLUMAT'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#8C6D56]" />
                    {typeof selectedItem.publishDate === 'string'
                      ? selectedItem.publishDate
                      : formatDisplayDate(selectedItem.publishDate)}
                  </span>
                </div>
                <DialogTitle className="text-xl sm:text-2xl font-display font-medium text-[#141514] leading-snug">
                  {selectedItem.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#6B6C66] flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-[#B09582]" />
                  <span>Diterbitkan oleh {selectedItem.authorName}</span>
                </DialogDescription>
              </DialogHeader>

              <div className="pt-2 border-t border-stone-200/80">
                {renderFormattedAnnouncement(selectedItem.content)}
              </div>

              <div className="pt-3 border-t border-stone-200/80 flex items-center justify-between gap-3">
                <Link
                  href="/pengumuman/"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141514] hover:text-[#B09582] transition-colors"
                >
                  <span>Lihat Semua Pengumuman</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="h-9 px-4 rounded-xl bg-[#111211] hover:bg-[#B09582] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

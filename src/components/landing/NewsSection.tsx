'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useMemoFirebase, useCollection, useFirestore, useDoc } from '@/firebase';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import { ArrowUpRight, Video, Newspaper } from 'lucide-react';
import { News } from '@/lib/types';
import { formatDisplayDate } from './landing-utils';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import { KineticHeading } from '@/components/motion/VillageMotion';

const DEFAULT_NEWS_ITEMS = [
  {
    id: 'hero-jalan-poros',
    title: 'Pembangunan Jalan Poros Penghubung Antar Dusun Selesai Direalisasikan',
    category: 'INFRASTRUKTUR',
    date: new Date(),
    imageUrl:
      'https://images.unsplash.com/photo-1541872703-74c5e44368f9?q=75&w=720&auto=format&fit=crop',
  },
  {
    id: 'panen-organik',
    title: 'Panen Raya Padi Organik Meningkat Signifikan Musim Tanam Ini',
    category: 'PERTANIAN',
    date: new Date(Date.now() - 86400000 * 2),
    imageUrl:
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'pelatihan-umkm',
    title: 'Pelatihan Literasi Digital & Etalase Online Bagi Usaha Mikro Warga',
    category: 'EKONOMI KREATIF',
    date: new Date(Date.now() - 86400000 * 4),
    imageUrl:
      'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'adminduk-keliling',
    title: 'Layanan Jemput Bola Administrasi Kependudukan Keliling Dusun',
    category: 'PELAYANAN',
    date: new Date(Date.now() - 86400000 * 5),
    imageUrl:
      'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'bank-sampah',
    title: 'Pemberdayaan Bank Sampah Mandiri Tingkat Rukun Warga',
    category: 'LINGKUNGAN',
    date: new Date(Date.now() - 86400000 * 7),
    imageUrl:
      'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'posyandu-cegah-stunting',
    title: 'Sosialisasi Pencegahan Stunting & Gizi Seimbang Balita',
    category: 'KESEHATAN',
    date: new Date(Date.now() - 86400000 * 9),
    imageUrl:
      'https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?q=80&w=600&auto=format&fit=crop',
  },
];

export function NewsSection() {
  const [activeTab, setActiveTab] = useState<'news' | 'video'>('news');
  const firestore = useFirestore();

  const newsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'news'), orderBy('updatedAt', 'desc'), limit(6));
  }, [firestore]);

  const { data: remoteNews } = useCollection<News>(newsQuery);

  const profileRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'default');
  }, [firestore]);

  const { data: profileData } = useDoc<{ youtubeVideoUrl?: string }>(profileRef);

  const youtubeEmbedUrl = useMemo(() => {
    const url = profileData?.youtubeVideoUrl;
    if (!url) return null;
    const match = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([\w-]{11})/
    );
    const videoId = match ? match[1] : url;
    return `https://www.youtube.com/embed/${videoId}`;
  }, [profileData?.youtubeVideoUrl]);

  const newsItems = useMemo(() => {
    if (remoteNews && remoteNews.length > 0) {
      return remoteNews.slice(0, 6).map((item: any) => ({
        id: item.id,
        title: item.title || 'Kabar Desa Gandrungmangu',
        category: item.category || 'WARTA DESA',
        date: item.date || item.updatedAt || item.createdAt,
        imageUrl:
          item.imageUrl ||
          'https://images.unsplash.com/photo-1541872703-74c5e44368f9?q=75&w=720&auto=format&fit=crop',
      }));
    }
    return DEFAULT_NEWS_ITEMS;
  }, [remoteNews]);

  return (
    <section
      id="berita-desa"
      aria-label="Warta Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-8 sm:pt-12 pb-6 scroll-mt-24"
    >
      {/* Section Header dengan KineticHeading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <KineticHeading
          eyebrow="WARTA DESA"
          titleTop="KABAR TERKINI"
          titleBottom="dari Desa Gandrungmangu"
          tone="dark"
        />

        {/* Toggle Berita / Video Profil */}
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.06] border border-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('news')}
            className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'news'
                ? 'bg-[#B09582] text-white'
                : 'text-[#9C9D97] hover:text-white'
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" />
            <span>Berita</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'video'
                ? 'bg-[#B09582] text-white'
                : 'text-[#9C9D97] hover:text-white'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>Video Desa</span>
          </button>
        </div>
      </div>

      {/* Konten: Grid Foto 3x2 (persis Video frame_008) atau Video Embed */}
      {activeTab === 'video' ? (
        <div className="rounded-[26px] overflow-hidden border border-white/10 bg-[#1B1C1B] aspect-video max-h-[540px] w-full flex items-center justify-center">
          {youtubeEmbedUrl ? (
            <iframe
              src={youtubeEmbedUrl}
              title="Video Profil Desa Gandrungmangu"
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="text-center p-8 space-y-2">
              <Video className="h-10 w-10 text-[#B09582] mx-auto" />
              <p className="text-sm font-semibold text-white">Video Profil Belum Ditautkan</p>
              <p className="text-xs text-[#9C9D97]">
                Admin dapat menambahkan tautan YouTube melalui menu /admin/profil-desa.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {newsItems.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.55, delay: idx * 0.05, ease: EASE_LUXE }}
            >
              <Link
                href={`/BeritaDesa/detail/?id=${item.id}`}
                className="group relative block aspect-[4/3] rounded-[24px] overflow-hidden bg-[#1B1C1B] border border-white/10"
              >
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111211]/92 via-[#111211]/30 to-transparent" />

                {/* Top-Right Dark Pill Badge (persis 72 m² pill di frame_008) */}
                <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-[#111211]/75 backdrop-blur-md border border-white/15 text-[10px] font-mono uppercase tracking-wider text-white/90">
                  {item.category}
                </span>

                {/* Bottom Title + White Circle Arrow ↗ */}
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono text-white/65 mb-1">
                      {formatDisplayDate(item.date)}
                    </p>
                    <h3 className="text-sm sm:text-[15px] font-semibold text-white leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                  </div>
                  <span className="h-9 w-9 rounded-full bg-white text-[#111211] flex items-center justify-center shrink-0 transition-all duration-300 group-hover:bg-[#B09582] group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {/* Banner Pill Taupe #B09582 di Bawah Grid (persis "ВСЕ ПРОЕКТЫ" di frame_008) */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.6, ease: EASE_LUXE }}
        className="mt-8 sm:mt-10 rounded-[28px] sm:rounded-[34px] bg-[#B09582] text-[#141514] px-6 sm:px-9 py-5 sm:py-6 flex flex-col md:flex-row items-center justify-between gap-5"
      >
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="hidden sm:flex items-center -space-x-3 shrink-0">
            {newsItems.slice(0, 3).map((thumb) => (
              <div
                key={thumb.id}
                className="relative h-12 w-12 rounded-full overflow-hidden border-2 border-[#B09582] bg-[#1C1D1C]"
              >
                <Image
                  src={thumb.imageUrl}
                  alt={thumb.title}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
          <div className="text-center md:text-left">
            <p className="font-sans font-black uppercase text-xl sm:text-2xl tracking-[-0.01em] text-[#141514]">
              SEMUA WARTA DESA
            </p>
            <p className="text-xs sm:text-sm text-[#141514]/75">
              Ikuti dokumentasi pembangunan, kegiatan warga, dan informasi resmi lainnya.
            </p>
          </div>
        </div>

        <Link
          href="/BeritaDesa/"
          className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#111211] hover:bg-[#242524] text-white text-xs sm:text-sm font-semibold tracking-wide transition-colors shrink-0"
        >
          <span>Lihat Semua Berita</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </motion.div>
    </section>
  );
}

'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useMemoFirebase, useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useVillageIdentity } from '@/lib/village-identity';
import { ArrowUpRight, Play, Users, MapPin } from 'lucide-react';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import {
  KineticHeading,
  VillageMotionCard,
  VillageContourOrnament,
  AnimatedStatNumber,
} from '@/components/motion/VillageMotion';

export function SambutanSection() {
  const firestore = useFirestore();
  const { identity } = useVillageIdentity();

  const profileRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'default');
  }, [firestore]);

  const statsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'statistics');
  }, [firestore]);

  const { data: profileData } = useDoc<any>(profileRef, { suppressGlobalError: true });
  const { data: statsDoc } = useDoc<any>(statsRef, { suppressGlobalError: true });

  // Prioritaskan data resmi yang diedit di /admin/profil-desa (villageProfile/default)
  // agar selalu 100% sinkron dengan halaman /profil-desa
  const totalPendudukNum = Number(
    profileData?.jumlahPenduduk ?? profileData?.totalPenduduk ?? statsDoc?.total ?? 11287
  );
  const maleNum = Number(
    profileData?.jumlahLakiLaki ?? profileData?.pendudukLakiLaki ?? statsDoc?.maleCount ?? 5800
  );
  const femaleNum = Number(
    profileData?.jumlahPerempuan ?? profileData?.pendudukPerempuan ?? statsDoc?.femaleCount ?? 5487
  );
  const maleFormatted = maleNum.toLocaleString('id-ID');
  const femaleFormatted = femaleNum.toLocaleString('id-ID');

  const rwCount = profileData?.jumlahRW ?? profileData?.jumlahRw ?? 8;
  const rtCount = profileData?.jumlahRT ?? profileData?.jumlahRt ?? 56;
  const rawLuas = profileData?.luasWilayahKm2 ?? profileData?.luasWilayah ?? 7.55;
  const luasFormatted =
    typeof rawLuas === 'number'
      ? rawLuas.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : String(rawLuas);

  const kadesName = profileData?.kadesName || identity.namaKepalaDesa;
  const kadesTitle =
    profileData?.kadesTitle || `Kepala ${identity.sebutanDesa} ${identity.namaDesa}`;

  const rawKadesPhoto =
    profileData?.kadesPhotoUrl ||
    'https://res.cloudinary.com/tmonlpbl/image/upload/f_auto,q_auto,w_640/v1793929224/pemerintahan-desa/inrjz83hif3krkcrbelj.jpg';
  const kadesPhoto =
    rawKadesPhoto.includes('res.cloudinary.com') && !rawKadesPhoto.includes('/f_auto')
      ? rawKadesPhoto.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_640/')
      : rawKadesPhoto;

  return (
    <section
      id="sambutan-desa"
      aria-label="Profil dan Sambutan Pemerintah Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-10 sm:pt-14 pb-12 sm:pb-16 scroll-mt-24"
    >
      {/* Pola Bento 3-Kolom persis Video frame_005 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {/* KOLOM 1 (4 cols): Kinetic Heading + Narasi + Kartu Aksen Warm Sand berornamen kontur desa */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-6">
          <KineticHeading
            eyebrow="PROFIL & SAMBUTAN"
            titleTop="TATA KELOLA"
            titleBottom="dan pelayanan desa"
            subtitle={
              profileData?.description
                ? profileData.description.slice(0, 170) + (profileData.description.length > 170 ? '…' : '')
                : `Pemerintah ${identity.sebutanDesa} ${identity.namaDesa} mengutamakan pelayanan publik yang bersih, ramah warga, transparan, dan terdigitalisasi.`
            }
            tone="dark"
          />

          {/* Kartu Aksen Warm Sand dengan ornamen cincin organik + tombol bulat hitam panah ↗ */}
          <VillageMotionCard
            delay={0.08}
            ornament="sand"
            ornamentPattern="rings"
            className="luxe-sand-card rounded-[24px] min-h-[195px]"
          >
            <Link
              href="/profil-desa/"
              className="flex flex-col justify-end h-full min-h-[195px] p-6 sm:p-7"
            >
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/80 mb-1.5">
                    {identity.sebutanDesa} {identity.namaDesa}
                  </p>
                  <p className="text-lg sm:text-xl font-semibold text-white leading-snug max-w-[16ch]">
                    Kenali profil lengkap desa
                  </p>
                </div>
                <span className="h-12 w-12 rounded-full bg-[#111211] text-white flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                  <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          </VillageMotionCard>
        </div>

        {/* KOLOM 2 (4 cols): 2 Kartu Terang Warm Stone (#DFDFD9) Bertumpuk dengan Motion & Ornamen Kontur */}
        <div className="lg:col-span-4 flex flex-col gap-5 lg:gap-6">
          {/* Kartu Atas: Avatar Stack + Statistik Penduduk Count-Up */}
          <VillageMotionCard
            delay={0.12}
            ornament="light"
            ornamentPattern="contour"
            className="flex-1 rounded-[24px] bg-[#DFDFD9] text-[#141514] min-h-[210px] border border-black/[0.06]"
          >
            <Link
              href="/statistik/"
              className="flex flex-col justify-between h-full p-6 sm:p-7"
            >
              <div className="flex items-center -space-x-2.5">
                {['KP', 'SD', 'KD'].map((initials, idx) => (
                  <div
                    key={initials}
                    className="h-11 w-11 rounded-full bg-[#1C1D1C] text-white border-2 border-[#DFDFD9] flex items-center justify-center text-xs font-bold tracking-wider"
                    style={{ zIndex: 10 - idx }}
                  >
                    {initials}
                  </div>
                ))}
                <div className="h-11 w-11 rounded-full bg-[#3F624D] text-white border-2 border-[#DFDFD9] flex items-center justify-center text-base font-bold">
                  +
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#141514] tabular-nums">
                    <AnimatedStatNumber value={totalPendudukNum} suffix=" jiwa" />
                  </p>
                  <Users className="h-4 w-4 text-[#3F624D] group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="mt-1.5 text-xs sm:text-sm text-[#5C5D58] leading-relaxed">
                  Data kependudukan resmi {identity.sebutanDesa} {identity.namaDesa} ({maleFormatted} L &amp; {femaleFormatted} P).
                </p>
              </div>
            </Link>
          </VillageMotionCard>

          {/* Kartu Bawah: Wilayah Administrasi + Ornamen Terasering */}
          <VillageMotionCard
            delay={0.18}
            ornament="light"
            ornamentPattern="terrace"
            className="flex-1 rounded-[24px] bg-[#DFDFD9] text-[#141514] min-h-[210px] border border-black/[0.06]"
          >
            <Link
              href="/profil-desa/?tab=wilayah"
              className="flex flex-col justify-between h-full p-6 sm:p-7"
            >
              <svg
                viewBox="0 0 180 76"
                fill="none"
                aria-hidden="true"
                className="w-36 h-16 self-end text-[#3F624D]/35"
              >
                <rect x="4" y="8" width="52" height="28" rx="4" stroke="currentColor" strokeWidth="1" />
                <rect x="64" y="8" width="44" height="28" rx="4" stroke="currentColor" strokeWidth="1" />
                <rect x="116" y="8" width="58" height="28" rx="4" stroke="currentColor" strokeWidth="1" />
                <line x1="4" y1="48" x2="174" y2="48" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
                <rect x="24" y="54" width="130" height="16" rx="4" stroke="currentColor" strokeWidth="1" />
              </svg>

              <div className="mt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#141514]">
                    {rwCount} RW &amp; {rtCount} RT
                  </p>
                  <MapPin className="h-4 w-4 text-[#3F624D] group-hover:scale-110 transition-transform" />
                </div>
                <p className="mt-1.5 text-xs sm:text-sm text-[#5C5D58] leading-relaxed">
                  Wilayah seluas {luasFormatted} km² didukung 19 ruas Jalan Desa dan 3 ruas Jalan Kabupaten.
                </p>
              </div>
            </Link>
          </VillageMotionCard>
        </div>

        {/* KOLOM 3 (4 cols): Kartu Foto Portrait Kepala Desa / Video Profil Full-Bleed */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.7, delay: 0.14, ease: EASE_LUXE }}
          className="lg:col-span-4"
        >
          <Link
            href="/profil-desa/"
            className="group relative block h-full min-h-[380px] lg:min-h-[445px] rounded-[24px] overflow-hidden bg-[#1C1D1C] border border-white/10"
          >
            <Image
              src={kadesPhoto}
              alt={`${kadesTitle} ${kadesName}`}
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111211] via-[#111211]/25 to-transparent" />

            {/* Play Badge Glass di tengah (mengikuti kartu video di frame_005) */}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="h-14 w-14 rounded-full bg-[#111211]/55 backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#B09582]">
                <Play className="h-5 w-5 fill-white ml-0.5" />
              </span>
            </div>

            {/* Info Kepala Desa di bagian bawah */}
            <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B09582]">
                  {kadesTitle}
                </p>
                <p className="font-display text-xl sm:text-2xl font-medium text-white mt-0.5">
                  {kadesName}
                </p>
                <p className="text-[11px] text-[#9C9D97] mt-1">
                  Jam Layanan: {identity.jamLayanan}
                </p>
              </div>
              <span className="h-9 w-9 rounded-full bg-white text-[#111211] flex items-center justify-center shrink-0 transition-all duration-300 group-hover:bg-[#B09582] group-hover:text-white">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

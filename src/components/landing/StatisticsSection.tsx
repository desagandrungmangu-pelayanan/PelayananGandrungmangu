'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useMemoFirebase, useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { ArrowUpRight, BarChart3, PieChart, Compass, Users, Layers } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import {
  KineticHeading,
  VillageMotionCard,
  AnimatedStatNumber,
} from '@/components/motion/VillageMotion';

const StatisticsCharts = dynamic(
  () => import('./StatisticsCharts').then((mod) => mod.StatisticsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 w-full items-center justify-center rounded-2xl bg-[#1A1B1A] border border-white/10 p-6 text-[#9C9D97] text-xs sm:text-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-4 h-4 border-2 border-[#B09582] border-t-transparent rounded-full animate-spin" />
          <span>Memuat Grafik Demografi...</span>
        </div>
      </div>
    ),
  }
);

export function StatisticsSection() {
  const [viewMode, setViewMode] = useState<'summary' | 'charts'>('summary');
  const firestore = useFirestore();

  const profileRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'default');
  }, [firestore]);

  const statsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'statistics');
  }, [firestore]);

  const { data: profileDoc } = useDoc<any>(profileRef, { suppressGlobalError: true });
  const { data: statsDoc } = useDoc<any>(statsRef, { suppressGlobalError: true });

  // Prioritaskan data resmi Profil Desa (villageProfile/default) agar sinkron dengan /profil-desa
  const totalPendudukNum = Number(
    profileDoc?.jumlahPenduduk ?? profileDoc?.totalPenduduk ?? statsDoc?.total ?? 11287
  );
  const totalKK = statsDoc?.totalKK ? Number(statsDoc.totalKK).toLocaleString('id-ID') : '3.703';
  const male = Number(
    profileDoc?.jumlahLakiLaki ?? profileDoc?.pendudukLakiLaki ?? statsDoc?.maleCount ?? 5800
  );
  const female = Number(
    profileDoc?.jumlahPerempuan ?? profileDoc?.pendudukPerempuan ?? statsDoc?.femaleCount ?? 5487
  );
  const totalNum = male + female || 1;
  const malePct = ((male / totalNum) * 100).toFixed(2).replace('.', ',');
  const femalePct = ((female / totalNum) * 100).toFixed(2).replace('.', ',');
  const maleFormatted = male.toLocaleString('id-ID');
  const femaleFormatted = female.toLocaleString('id-ID');

  const luasNum = Number(profileDoc?.luasWilayahKm2 ?? profileDoc?.luasWilayah ?? 7.55) || 7.55;
  const luasFormatted = luasNum.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const luasKecPct = ((luasNum / 119.08) * 100).toFixed(2).replace('.', ',');
  const kepadatanNum = Number(profileDoc?.kepadatanPenduduk) || Math.round(totalPendudukNum / luasNum);
  const rasioGenderStr = ((male / (female || 1)) * 100).toFixed(2).replace('.', ',');
  const rwCount = Number(profileDoc?.jumlahRW ?? profileDoc?.jumlahRw ?? 8) || 8;
  const rtCount = Number(profileDoc?.jumlahRT ?? profileDoc?.jumlahRt ?? 56) || 56;
  const jarakKec = profileDoc?.jarakKecamatanKm ?? profileDoc?.jarakKecamatan ?? 5;

  // Komposisi usia dinamis dari statsDoc.ageData (selaras dengan totalPendudukNum)
  const rawAgeData: Array<{ name: string; value: number }> =
    Array.isArray(statsDoc?.ageData) && statsDoc.ageData.length >= 3
      ? statsDoc.ageData
      : [
          { name: 'Usia Anak (0–14 th)', value: Math.round(totalPendudukNum * 0.2286) },
          { name: 'Usia Produktif (15–64 th)', value: Math.round(totalPendudukNum * 0.6894) },
          {
            name: 'Usia Lansia (65+ th)',
            value:
              totalPendudukNum -
              Math.round(totalPendudukNum * 0.2286) -
              Math.round(totalPendudukNum * 0.6894),
          },
        ];
  const ageTotalSum = rawAgeData.reduce((acc, row) => acc + (Number(row.value) || 0), 0) || totalPendudukNum;
  const ageScale = Math.abs(ageTotalSum - totalPendudukNum) > 5 ? totalPendudukNum / ageTotalSum : 1;
  const ageRows = rawAgeData.slice(0, 3).map((row) => {
    const valNum = Math.round((Number(row.value) || 0) * ageScale);
    const pct = totalPendudukNum > 0 ? Number(((valNum / totalPendudukNum) * 100).toFixed(2)) : 0;
    return {
      label: row.name,
      valNum,
      val: `${valNum.toLocaleString('id-ID')} jiwa`,
      pct,
    };
  });
  const productiveRow = ageRows[1] || { val: `${Math.round(totalPendudukNum * 0.6894).toLocaleString('id-ID')} jiwa`, pct: 68.94 };

  return (
    <section
      id="statistik-desa"
      aria-label="Statistik Kependudukan dan Wilayah Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-8 sm:pt-12 pb-14 sm:pb-20 scroll-mt-24"
    >
      {/* Header + Toggle Ringkasan Bento / Grafik Interaktif */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <KineticHeading
          eyebrow="STATISTIK BPS 2025"
          titleTop="TRANSPARANSI DATA"
          titleBottom="Desa Gandrungmangu"
          tone="dark"
        />

        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.06] border border-white/10 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('summary')}
            className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'summary'
                ? 'bg-[#B09582] text-white'
                : 'text-[#9C9D97] hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Ringkasan Data</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('charts')}
            className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'charts'
                ? 'bg-[#B09582] text-white'
                : 'text-[#9C9D97] hover:text-white'
            }`}
          >
            <PieChart className="h-3.5 w-3.5" />
            <span>Grafik Interaktif</span>
          </button>
        </div>
      </div>

      {viewMode === 'charts' ? (
        <div className="rounded-[26px] bg-[#F2F2EE] text-[#141514] p-4 sm:p-6">
          <StatisticsCharts statsDoc={statsDoc} profileDoc={profileDoc} />
        </div>
      ) : (
        /* 3-Tone Asymmetric Bento persis Video frame_014 */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* KOLOM KIRI (7 cols): 2 Kartu Atas (Mid Gray #84847F & Light Stone #DFDFD9) + 1 Wide Split Card Bawah */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Kartu 1: Paddy Sage Organik Kedesaan (#3F624D) */}
              <VillageMotionCard
                delay={0.04}
                ornament="sage"
                ornamentPattern="contour"
                className="rounded-[24px] bg-[#3F624D] text-white p-6 min-h-[215px]"
              >
                <div className="flex flex-col justify-between h-full">
                  <span className="h-10 w-10 rounded-xl bg-white/15 text-white flex items-center justify-center">
                    <Compass className="h-5 w-5" />
                  </span>
                  <div className="mt-6">
                    <p className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums">
                      <AnimatedStatNumber value={kepadatanNum} suffix=" /km²" />
                    </p>
                    <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed">
                      Kepadatan penduduk pada luas wilayah {luasFormatted} km² ({luasKecPct}% luas Kecamatan Gandrungmangu).
                    </p>
                  </div>
                </div>
              </VillageMotionCard>

              {/* Kartu 2: Light Stone (#DFDFD9) */}
              <VillageMotionCard
                delay={0.1}
                ornament="light"
                ornamentPattern="rings"
                className="rounded-[24px] bg-[#DFDFD9] text-[#141514] p-6 min-h-[215px]"
              >
                <div className="flex flex-col justify-between h-full">
                  <span className="h-10 w-10 rounded-xl bg-white text-[#3F624D] flex items-center justify-center shadow-2xs">
                    <Users className="h-5 w-5" />
                  </span>
                  <div className="mt-6">
                    <p className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141514] tabular-nums">
                      <AnimatedStatNumber value={totalPendudukNum} suffix=" jiwa" />
                    </p>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#5C5D58] leading-relaxed">
                      Terdiri dari {maleFormatted} laki-laki ({malePct}%) &amp; {femaleFormatted} perempuan ({femalePct}%).
                    </p>
                  </div>
                </div>
              </VillageMotionCard>
            </div>

            {/* Kartu 3: Wide Split Card (persis "удаленный расчет" di frame_014) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.6, delay: 0.1, ease: EASE_LUXE }}
              className="relative rounded-[24px] bg-[#8A8A84] text-[#141514] overflow-hidden min-h-[215px] grid grid-cols-1 sm:grid-cols-12"
            >
              <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between z-10">
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#141514]">
                    Infrastruktur &amp; Aksesibilitas
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#141514]/80 leading-relaxed">
                    Terhubung melalui 3 ruas Jalan Kabupaten (8,04 km) &amp; 19 ruas Jalan Desa (10,85 km) — hanya {jarakKec} km menuju pusat Kecamatan Gandrungmangu.
                  </p>
                </div>
                <div className="mt-5">
                  <Link
                    href="/statistik/"
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#B09582] hover:bg-[#141514] text-white text-xs font-semibold transition-colors"
                  >
                    <span>Buka Statistik Lengkap</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              <div className="relative sm:col-span-5 min-h-[160px] sm:min-h-full">
                <Image
                  src="/images/layanan/card_statistik_data.jpg"
                  alt="Infrastruktur dan Statistik Desa Gandrungmangu"
                  fill
                  sizes="(max-width: 640px) 100vw, 25vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#8A8A84] via-transparent to-transparent hidden sm:block" />
              </div>
            </motion.div>
          </div>

          {/* KOLOM KANAN (5 cols): Tall Soft Dark Card (#1B1C1B) dengan Pill Annotations (persis kanan frame_014) */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.65, delay: 0.12, ease: EASE_LUXE }}
            className="lg:col-span-5 rounded-[24px] bg-[#1B1C1B] border border-white/[0.08] p-6 sm:p-7 flex flex-col justify-between gap-6"
          >
            <div>
              <span className="h-10 w-10 rounded-xl bg-white/[0.06] border border-white/10 text-[#B09582] flex items-center justify-center mb-5">
                <Layers className="h-5 w-5" />
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white">
                Bonus Demografi &amp; {totalKK} KK
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#9C9D97] leading-relaxed">
                Sebanyak <strong className="text-white">{productiveRow.val} ({productiveRow.pct.toFixed(2).replace('.', ',')}%)</strong> penduduk Desa Gandrungmangu berada pada usia produktif 15–64 tahun dengan rasio jenis kelamin <strong className="text-white">{rasioGenderStr}</strong>.
              </p>
            </div>

            {/* Visual Komposisi Usia dengan Garis Putus-Putus & Floating Pill Labels */}
            <div className="relative rounded-2xl overflow-hidden bg-[#121312] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 text-[11px] font-mono text-white">
                  Data Resmi Desa
                </span>
                <span className="px-3 py-1 rounded-full bg-[#B09582]/20 border border-[#B09582]/40 text-[11px] font-mono text-[#E5CFC0]">
                  {rwCount} RW • {rtCount} RT
                </span>
              </div>

              <div className="space-y-3 pt-2 border-t border-dashed border-white/15">
                {ageRows.map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#9C9D97]">{row.label}</span>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {row.val}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B09582]"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </section>
  );
}

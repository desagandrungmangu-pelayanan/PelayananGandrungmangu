'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users,
  Home,
  MapPin,
  Layers,
  Sparkles,
  Activity,
  PieChart as PieIcon,
  BarChart2,
} from 'lucide-react';
import {
  VIEWPORT_ONCE,
  SPRING_TACTILE,
  staggerContainer,
  cardFadeUp,
} from './motion-variants';

// Palet harmonis sesuai tema Modern Kedesaan: Paddy Sage & Warm Sand
const GENDER_COLORS = ['#3F624D', '#B09582', '#64748B'];

interface StatisticsChartsProps {
  statsDoc?: any;
  profileDoc?: any;
  isLoading?: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const dataObj = payload[0].payload;
    return (
      <div className="neu-card-elevated rounded-2xl p-3 sm:p-3.5 text-slate-900 dark:text-white text-xs space-y-1 z-50 border border-stone-300/80 dark:border-white/10">
        <p className="font-sans font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 text-[10px]">
          {label || dataObj?.name || payload[0].name}
        </p>
        <p className="text-sm sm:text-base font-display font-medium text-slate-900 dark:text-white">
          {Number(payload[0].value).toLocaleString('id-ID')}{' '}
          <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">
            {dataObj?.unit || 'jiwa'}
          </span>
        </p>
        {dataObj?.pct && (
          <p className="text-[11px] font-sans font-semibold text-[#3F624D] dark:text-[#E5CFC0]">
            Proporsi: {dataObj.pct}
          </p>
        )}
      </div>
    );
  }
  return null;
};

export function StatisticsCharts({
  statsDoc: statsDocProp,
  profileDoc: profileDocProp,
  isLoading,
}: StatisticsChartsProps) {
  const [chartView, setChartView] = useState<'wilayah' | 'umur'>('wilayah');

  const firestore = useFirestore();
  const profileRef = useMemoFirebase(() => {
    if (!firestore || profileDocProp) return null;
    return doc(firestore, 'villageProfile', 'default');
  }, [firestore, profileDocProp]);
  const statsRef = useMemoFirebase(() => {
    if (!firestore || statsDocProp) return null;
    return doc(firestore, 'villageProfile', 'statistics');
  }, [firestore, statsDocProp]);

  const { data: fetchedProfile } = useDoc<Record<string, any>>(profileRef, {
    suppressGlobalError: true,
  });
  const { data: fetchedStats } = useDoc<Record<string, any>>(statsRef, {
    suppressGlobalError: true,
  });

  const profile = profileDocProp || fetchedProfile;
  const statsDoc = statsDocProp || fetchedStats;

  // 100% sinkron dengan villageProfile/default & villageProfile/statistics (Desa Gandrungmangu)
  const population = Number(
    profile?.jumlahPenduduk ?? profile?.totalPenduduk ?? statsDoc?.total ?? 11287
  );
  const male = Number(
    profile?.jumlahLakiLaki ?? profile?.pendudukLakiLaki ?? statsDoc?.maleCount ?? 5800
  );
  const female = Number(
    profile?.jumlahPerempuan ?? profile?.pendudukPerempuan ?? statsDoc?.femaleCount ?? 5487
  );
  const totalGender = male + female || 1;
  const malePctStr = ((male / totalGender) * 100).toFixed(1).replace('.', ',');
  const femalePctStr = ((female / totalGender) * 100).toFixed(1).replace('.', ',');

  const totalKK = Number(statsDoc?.totalKK ?? 3703);
  const luasNum = Number(profile?.luasWilayahKm2 ?? profile?.luasWilayah ?? 7.55) || 7.55;
  const areaKmStr = luasNum.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const kepadatan = Number(profile?.kepadatanPenduduk) || Math.round(population / luasNum);
  const sexRatioStr = ((male / (female || 1)) * 100).toFixed(2).replace('.', ',');
  const rwCount = Number(profile?.jumlahRW ?? profile?.jumlahRw ?? 8) || 8;
  const rtCount = Number(profile?.jumlahRT ?? profile?.jumlahRt ?? 56) || 56;

  const genderData = useMemo(() => {
    const other = Number(statsDoc?.otherCount ?? 0);
    return [
      {
        name: `Laki-laki (${male.toLocaleString('id-ID')} / ${malePctStr}%)`,
        value: male,
        pct: `${malePctStr}%`,
      },
      {
        name: `Perempuan (${female.toLocaleString('id-ID')} / ${femalePctStr}%)`,
        value: female,
        pct: `${femalePctStr}%`,
      },
      ...(other > 0 ? [{ name: 'Lainnya', value: other, pct: '0%' }] : []),
    ];
  }, [statsDoc?.otherCount, male, female, malePctStr, femalePctStr]);

  // Sebaran Wilayah (prioritaskan dusunBreakdown, lalu rwBreakdown dari sistem, lalu RW 01..N dinamis)
  const wilayahDistribution = useMemo(() => {
    if (
      Array.isArray(statsDoc?.dusunBreakdown) &&
      statsDoc.dusunBreakdown.length > 0
    ) {
      return statsDoc.dusunBreakdown.map((d: any) => ({
        name: d.name || d.dusun || 'Wilayah',
        count: Number(d.count ?? d.value ?? 0),
        pct: d.pct || `${((Number(d.count ?? d.value ?? 0) / (population || 1)) * 100).toFixed(1)}%`,
        unit: 'jiwa',
      }));
    }

    if (Array.isArray(statsDoc?.rwBreakdown) && statsDoc.rwBreakdown.length > 0) {
      const sliced = statsDoc.rwBreakdown.slice(0, rwCount);
      const totalRtSum = sliced.reduce((acc: number, r: any) => acc + (Number(r.rt) || 1), 0) || 1;
      return sliced.map((r: any, idx: number) => {
        const rtVal = Number(r.rt) || Math.max(1, Math.round(rtCount / rwCount));
        return {
          name: r.rw || `RW 0${idx + 1}`,
          count: rtVal,
          pct: `${((rtVal / totalRtSum) * 100).toFixed(1)}%`,
          unit: 'RT',
        };
      });
    }

    const baseRt = Math.floor(rtCount / rwCount);
    const rem = rtCount % rwCount;
    return Array.from({ length: rwCount }).map((_, idx) => {
      const rtVal = baseRt + (idx < rem ? 1 : 0);
      return {
        name: `RW ${String(idx + 1).padStart(2, '0')}`,
        count: rtVal,
        pct: `${((rtVal / (rtCount || 1)) * 100).toFixed(1)}%`,
        unit: 'RT',
      };
    });
  }, [statsDoc?.dusunBreakdown, statsDoc?.rwBreakdown, population, rwCount, rtCount]);

  // Kelompok Usia dinamis dari statsDoc.ageData (terskala selaras dengan population)
  const ageDistribution = useMemo(() => {
    const rawAge: Array<{ name: string; value: number }> =
      Array.isArray(statsDoc?.ageData) && statsDoc.ageData.length > 0
        ? statsDoc.ageData
        : [
            { name: 'Anak (0–14 Th)', value: Math.round(population * 0.2286) },
            { name: 'Produktif (15–64 Th)', value: Math.round(population * 0.6894) },
            {
              name: 'Lansia (65+ Th)',
              value:
                population -
                Math.round(population * 0.2286) -
                Math.round(population * 0.6894),
            },
          ];

    const rawSum = rawAge.reduce((acc, item) => acc + (Number(item.value) || 0), 0) || population;
    const scale = Math.abs(rawSum - population) > 5 ? population / rawSum : 1;

    return rawAge.map((item) => {
      const count = Math.round((Number(item.value) || 0) * scale);
      return {
        name: item.name,
        count,
        pct: `${((count / (population || 1)) * 100).toFixed(1).replace('.', ',')}%`,
        unit: 'jiwa',
      };
    });
  }, [statsDoc?.ageData, population]);

  const isDusunMode = Array.isArray(statsDoc?.dusunBreakdown) && statsDoc.dusunBreakdown.length > 0;

  if (isLoading) {
    return (
      <div className="mt-4 sm:mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        <Skeleton className="col-span-1 md:col-span-2 lg:col-span-1 h-[320px] sm:h-[360px] rounded-[28px]" />
        <Skeleton className="col-span-1 h-[300px] sm:h-[360px] rounded-[28px]" />
        <Skeleton className="col-span-1 h-[300px] sm:h-[360px] rounded-[28px]" />
      </div>
    );
  }

  return (
    <motion.div
      variants={staggerContainer(0.12, 0.05)}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      className="mt-2 sm:mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
    >
      {/* ═══════════ CARD 1: KILAS DATA WILAYAH & DEMOGRAFI ═══════════ */}
      <motion.div
        variants={cardFadeUp}
        whileHover={{ y: -5, transition: SPRING_TACTILE }}
        className="col-span-1 md:col-span-2 lg:col-span-1 relative overflow-hidden rounded-[28px] neu-card-elevated p-5 sm:p-6 transition-shadow duration-300 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="neu-convex flex h-11 w-11 items-center justify-center rounded-2xl text-[#3F624D] dark:text-[#E5CFC0] shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <span className="neu-pill px-2.5 py-0.5 rounded-full text-[10px] font-sans font-bold text-[#3F624D] dark:text-[#E5CFC0] uppercase tracking-wider inline-block">
                Demografi Resmi
              </span>
              <h4 className="text-sm font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-0.5">
                Kilas Data Wilayah &amp; Penduduk
              </h4>
            </div>
          </div>

          <div className="space-y-2.5">
            {/* Total Penduduk */}
            <div className="neu-inset flex items-center justify-between p-3 rounded-2xl">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-[#3F624D] dark:text-[#E5CFC0] shrink-0" />
                <span className="text-xs font-sans font-semibold text-slate-700 dark:text-slate-200">
                  Total Penduduk
                </span>
              </div>
              <div className="text-right">
                <span className="text-sm font-display font-medium text-slate-900 dark:text-white">
                  {population.toLocaleString('id-ID')}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-sans font-medium ml-1">
                  Jiwa
                </span>
              </div>
            </div>

            {/* Split Laki-laki & Perempuan */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="neu-inset p-2.5 rounded-2xl">
                <p className="text-[10px] font-sans font-bold uppercase tracking-wider text-[#3F624D] dark:text-[#A7D7B8]">
                  Laki-laki
                </p>
                <p className="text-sm font-display font-medium text-slate-900 dark:text-white mt-0.5">
                  {male.toLocaleString('id-ID')}{' '}
                  <span className="text-xs font-sans font-semibold text-[#3F624D] dark:text-[#A7D7B8]">
                    ({malePctStr}%)
                  </span>
                </p>
              </div>
              <div className="neu-inset p-2.5 rounded-2xl">
                <p className="text-[10px] font-sans font-bold uppercase tracking-wider text-[#8C6D56] dark:text-[#E5CFC0]">
                  Perempuan
                </p>
                <p className="text-sm font-display font-medium text-slate-900 dark:text-white mt-0.5">
                  {female.toLocaleString('id-ID')}{' '}
                  <span className="text-xs font-sans font-semibold text-[#8C6D56] dark:text-[#E5CFC0]">
                    ({femalePctStr}%)
                  </span>
                </p>
              </div>
            </div>

            {/* Kepala Keluarga */}
            <div className="neu-inset flex items-center justify-between p-3 rounded-2xl">
              <div className="flex items-center gap-2.5">
                <Home className="h-4 w-4 text-[#3F624D] dark:text-[#E5CFC0] shrink-0" />
                <span className="text-xs font-sans font-semibold text-slate-700 dark:text-slate-200">
                  Kepala Keluarga (KK)
                </span>
              </div>
              <div className="text-right">
                <span className="text-sm font-display font-medium text-slate-900 dark:text-white">
                  {totalKK.toLocaleString('id-ID')}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-sans font-medium ml-1">
                  KK
                </span>
              </div>
            </div>

            {/* Luas & Kepadatan */}
            <div className="neu-inset flex items-center justify-between p-3 rounded-2xl">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#3F624D] dark:text-[#E5CFC0] shrink-0" />
                <span className="text-xs font-sans font-semibold text-slate-700 dark:text-slate-200">
                  Luas &amp; Kepadatan
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-sans font-semibold text-slate-800 dark:text-slate-100">
                  {areaKmStr} km² · {kepadatan.toLocaleString('id-ID')} jiwa/km²
                </span>
              </div>
            </div>

            {/* Sex Ratio */}
            <div className="neu-inset flex items-center justify-between p-3 rounded-2xl">
              <div className="flex items-center gap-2.5">
                <Activity className="h-4 w-4 text-[#3F624D] dark:text-[#E5CFC0] shrink-0" />
                <span className="text-xs font-sans font-semibold text-slate-700 dark:text-slate-200">
                  Sex Ratio (Rasio Gender)
                </span>
              </div>
              <span className="text-sm font-sans font-extrabold text-[#3F624D] dark:text-[#E5CFC0]">
                {sexRatioStr}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 flex items-center justify-between text-xs border-t border-stone-300/60 dark:border-white/10">
          <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-sans font-semibold text-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#8C6D56] dark:text-[#E5CFC0]" />
            Data Resmi Desa Gandrungmangu
          </span>
          <span className="neu-pill px-2.5 py-0.5 rounded-full text-[10px] uppercase font-sans font-bold tracking-wider text-slate-600 dark:text-slate-300">
            {rwCount} RW • {rtCount} RT
          </span>
        </div>
      </motion.div>

      {/* ═══════════ CARD 2: KOMPOSISI JENIS KELAMIN ═══════════ */}
      <motion.div
        variants={cardFadeUp}
        whileHover={{ y: -5, transition: SPRING_TACTILE }}
        className="col-span-1 relative overflow-hidden rounded-[28px] neu-card-elevated p-5 sm:p-6 transition-shadow duration-300 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="neu-convex flex h-11 w-11 items-center justify-center rounded-2xl text-[#3F624D] dark:text-[#E5CFC0] shrink-0">
                <PieIcon className="h-5 w-5" />
              </div>
              <div>
                <span className="neu-pill px-2.5 py-0.5 rounded-full text-[10px] font-sans font-bold text-[#3F624D] dark:text-[#E5CFC0] uppercase tracking-wider inline-block">
                  Persentase
                </span>
                <h4 className="text-sm font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-0.5 leading-tight">
                  Jenis Kelamin
                </h4>
              </div>
            </div>
            <span className="neu-pill px-3 py-1 rounded-full text-[10px] font-sans font-bold text-slate-700 dark:text-slate-200 uppercase">
              {population.toLocaleString('id-ID')} Jiwa
            </span>
          </div>

          <div className="neu-inset p-3 rounded-2xl w-full h-[200px] my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <Pie
                  data={genderData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius="82%"
                  innerRadius="54%"
                  paddingAngle={4}
                  startAngle={90}
                  endAngle={-270}
                  stroke="transparent"
                  strokeWidth={0}
                >
                  {genderData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={GENDER_COLORS[index % GENDER_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={28}
                  wrapperStyle={{ fontSize: 11, fontWeight: 600, bottom: 0 }}
                  formatter={(value) => (
                    <span className="text-slate-700 dark:text-slate-300 font-sans font-semibold text-[11px] tracking-tight">
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-3 pt-3 grid grid-cols-2 gap-2.5 border-t border-stone-300/60 dark:border-white/10 text-center">
          <div className="neu-inset p-2.5 rounded-xl">
            <p className="text-[10px] font-sans font-bold text-[#3F624D] dark:text-[#A7D7B8] uppercase">
              Laki-Laki
            </p>
            <p className="text-sm font-display font-medium text-slate-900 dark:text-white mt-0.5">
              {male.toLocaleString('id-ID')}{' '}
              <span className="text-xs font-sans font-semibold text-[#3F624D] dark:text-[#A7D7B8]">
                ({malePctStr}%)
              </span>
            </p>
          </div>
          <div className="neu-inset p-2.5 rounded-xl">
            <p className="text-[10px] font-sans font-bold text-[#8C6D56] dark:text-[#E5CFC0] uppercase">
              Perempuan
            </p>
            <p className="text-sm font-display font-medium text-slate-900 dark:text-white mt-0.5">
              {female.toLocaleString('id-ID')}{' '}
              <span className="text-xs font-sans font-semibold text-[#8C6D56] dark:text-[#E5CFC0]">
                ({femalePctStr}%)
              </span>
            </p>
          </div>
        </div>
      </motion.div>

      {/* ═══════════ CARD 3: SEBARAN WILAYAH RW/DUSUN & USIA ═══════════ */}
      <motion.div
        variants={cardFadeUp}
        whileHover={{ y: -5, transition: SPRING_TACTILE }}
        className="col-span-1 relative overflow-hidden rounded-[28px] neu-card-elevated p-5 sm:p-6 transition-shadow duration-300 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="neu-convex flex h-11 w-11 items-center justify-center rounded-2xl text-[#3F624D] dark:text-[#E5CFC0] shrink-0">
                <BarChart2 className="h-5 w-5" />
              </div>
              <div>
                <span className="neu-pill px-2.5 py-0.5 rounded-full text-[10px] font-sans font-bold text-[#3F624D] dark:text-[#E5CFC0] uppercase tracking-wider inline-block">
                  Distribusi
                </span>
                <h4 className="text-sm font-sans font-bold uppercase tracking-tight text-slate-900 dark:text-white mt-0.5 leading-tight">
                  {chartView === 'wilayah'
                    ? isDusunMode
                      ? 'Sebaran Dusun'
                      : 'Sebaran RW / RT'
                    : 'Kelompok Usia'}
                </h4>
              </div>
            </div>

            {/* View Switch Buttons */}
            <div className="neu-pill p-1 rounded-full flex items-center gap-1">
              <button
                type="button"
                onClick={() => setChartView('wilayah')}
                className={`px-3 py-1 rounded-full text-[10px] font-sans uppercase tracking-wider transition-all cursor-pointer ${
                  chartView === 'wilayah'
                    ? 'neu-btn-dark font-bold text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold'
                }`}
              >
                {isDusunMode ? 'Dusun' : 'RW'}
              </button>
              <button
                type="button"
                onClick={() => setChartView('umur')}
                className={`px-3 py-1 rounded-full text-[10px] font-sans uppercase tracking-wider transition-all cursor-pointer ${
                  chartView === 'umur'
                    ? 'neu-btn-dark font-bold text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold'
                }`}
              >
                Usia
              </button>
            </div>
          </div>

          <div className="neu-inset p-3 rounded-2xl w-full h-[200px] my-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartView === 'wilayah' ? wilayahDistribution : ageDistribution}
                margin={{ top: 8, right: 4, left: -16, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="barGradientDesa" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3F624D" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#2D4A39" stopOpacity={0.78} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }}
                  tickFormatter={(val: string) => val.replace('Dsn. ', '').replace(' (0–14 Th)', '').replace(' (15–64 Th)', '').replace(' (65+ Th)', '')}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={34}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="url(#barGradientDesa)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-3 pt-3 flex items-center justify-between text-xs border-t border-stone-300/60 dark:border-white/10">
          <span className="neu-pill px-3 py-1 rounded-full font-sans font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px]">
            {chartView === 'wilayah'
              ? isDusunMode
                ? `${wilayahDistribution.length} Wilayah Dusun`
                : `${rwCount} RW • ${rtCount} RT`
              : `${ageDistribution.length} Kelompok Usia`}
          </span>
          <span className="font-sans font-bold text-[#3F624D] dark:text-[#E5CFC0] uppercase shrink-0 text-xs">
            {population.toLocaleString('id-ID')} Jiwa
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

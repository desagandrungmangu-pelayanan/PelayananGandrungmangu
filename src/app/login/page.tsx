'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Landmark,
  Clock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { useVillageIdentity } from '@/lib/village-identity';

export default function LoginGatewayPage() {
  const { identity } = useVillageIdentity();

  const portals = [
    {
      title: 'Admin Website',
      subtitle: 'Portal Publik, Berita, Layanan Surat & Manajemen Akun',
      href: '/admin/login',
      badge: 'Terpisah • Role Admin Web',
      icon: Globe,
      accent: 'from-[#0B0C0B] to-[#0E7490]',
      ring: 'hover:border-[#B09582]/50',
    },
    {
      title: 'Manajemen Desa',
      subtitle: 'PBB-P2, SPPD, Arsip Dokumen, Naskah Dinas & Pertanahan',
      href: '/manajemen/login',
      badge: 'Terpisah • Role Manajemen',
      icon: Landmark,
      accent: 'from-emerald-800 to-emerald-600',
      ring: 'hover:border-emerald-600/50',
    },
    {
      title: 'Presensi Perangkat',
      subtitle: 'Absensi Harian & Rekap Kehadiran Perangkat Desa',
      href: '/absensi/login',
      badge: 'Portal Absensi',
      icon: Clock,
      accent: 'from-amber-700 to-amber-500',
      ring: 'hover:border-amber-500/50',
    },
    {
      title: 'Admin Absensi',
      subtitle: 'Monitoring Presensi, Jadwal Kerja & Laporan Perangkat',
      href: '/absensi-admin/login',
      badge: 'Admin Presensi',
      icon: ShieldCheck,
      accent: 'from-slate-800 to-slate-600',
      ring: 'hover:border-slate-500/50',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F2F2EE] dark:bg-[#0B0C0B] flex flex-col justify-between p-6 sm:p-10">
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#B09582] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Beranda</span>
        </Link>
        <Link
          href="/portal"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B09582] hover:underline"
        >
          <UserCheck className="h-4 w-4" />
          <span>Portal Layanan Warga</span>
        </Link>
      </div>

      <main className="max-w-4xl w-full mx-auto my-10 space-y-8">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <Logo />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#B09582]">
            Pemerintah Desa {identity.namaDesa}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141514] dark:text-white">
            Pilih Portal Masuk Sistem
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
            Setiap portal memiliki gerbang login dan hak akses yang berdiri sendiri. Pilih ruang kerja sesuai peran akun Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <Link
                key={portal.href}
                href={portal.href}
                className={`group relative rounded-2xl bg-white dark:bg-[#161716] border border-slate-200 dark:border-white/10 p-6 shadow-xs transition-all hover:shadow-md ${portal.ring}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${portal.accent} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {portal.badge}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5">
                  <h2 className="text-base font-extrabold text-[#141514] dark:text-white group-hover:text-[#B09582] transition-colors">
                    {portal.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {portal.subtitle}
                  </p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#B09582]">
                  <span>Buka Halaman Login</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </main>

      <footer className="max-w-4xl w-full mx-auto text-center text-[11px] text-slate-400">
        © {new Date().getFullYear()} Pemerintah Desa {identity.namaDesa} • Sistem Autentikasi Terisolasi
      </footer>
    </div>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { MessageSquareWarning, ArrowUpRight, ShieldCheck, Clock, PhoneCall, Lock } from 'lucide-react';
import { doc } from 'firebase/firestore';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { ImportantNumbersData } from '@/lib/types';
import { useVillageIdentity } from '@/lib/village-identity';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import { VillageMotionCard } from '@/components/motion/VillageMotion';

export function CitizenHubSection() {
  const firestore = useFirestore();
  const { identity } = useVillageIdentity();
  const numbersRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'villageProfile', 'importantNumbers') : null),
    [firestore]
  );
  const { data: numbersData } = useDoc<ImportantNumbersData>(numbersRef, {
    suppressGlobalError: true,
  });

  const servicePhone = numbersData?.servicePhoneNumber?.trim() || identity.teleponDesa;
  const servicePhoneHref = `tel:${servicePhone.replace(/[^0-9+]/g, '')}`;

  const findContact = (keyword: string) =>
    numbersData?.contacts?.find((c) => c.label.toLowerCase().includes(keyword.toLowerCase()));

  const bidanContact = findContact('bidan');
  const kadesContact = findContact('kepala desa');

  const emergencyContacts = [
    {
      label: `Pelayanan Utama ${identity.sebutanDesa} ${identity.namaDesa}`,
      phone: servicePhone,
      href: servicePhoneHref,
      code: '01',
    },
    {
      label: bidanContact?.label || 'Bidan Desa (Kesehatan Ibu & Anak)',
      phone: bidanContact?.number || servicePhone,
      href: `tel:${(bidanContact?.number || servicePhone).replace(/[^0-9+]/g, '')}`,
      code: '02',
    },
    {
      label: kadesContact?.label || `Kantor Balai ${identity.sebutanDesa} ${identity.namaDesa}`,
      phone: kadesContact?.number || servicePhone,
      href: `tel:${(kadesContact?.number || servicePhone).replace(/[^0-9+]/g, '')}`,
      code: '03',
    },
  ];

  return (
    <section
      id="hub-warga"
      aria-label="Pusat Aspirasi dan Kontak Siaga Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-2 pb-4 scroll-mt-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* KIRI (7 cols): Panel Gelap Pengaduan Rahasia dengan Ornamen Kontur */}
        <VillageMotionCard
          delay={0.04}
          ornament="sage"
          ornamentPattern="contour"
          className="lg:col-span-7 rounded-[28px] bg-[#111211] text-white p-7 sm:p-9"
        >
          <div className="flex flex-col justify-between gap-6 h-full">
          <div className="space-y-3">
            <span className="inline-block font-mono text-[11px] uppercase tracking-[0.18em] text-[#B09582]">
              [ASPIRASI &amp; PENGADUAN]
            </span>
            <h2 className="font-sans font-black uppercase text-2xl sm:text-3xl leading-[1.06] tracking-[-0.02em] text-white">
              SAMPAIKAN LAPORAN &amp; ASPIRASI WARGA
            </h2>
            <p className="text-xs sm:text-sm text-[#9C9D97] leading-relaxed max-w-xl">
              Laporkan kendala infrastruktur, layanan publik, atau sampaikan usulan pembangunan. Identitas pelapor dilindungi penuh dan ditindaklanjuti secara akuntabel.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { icon: Lock, text: 'Identitas Pelapor Rahasia' },
              { icon: Clock, text: 'Respon Maksimal 2x24 Jam' },
              { icon: ShieldCheck, text: 'Tindak Lanjut Transparan' },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white/85"
              >
                <item.icon className="h-4 w-4 text-[#B09582] shrink-0" />
                <span className="font-medium">{item.text}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/pengaduan/"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#B09582] hover:bg-[#C1A693] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <MessageSquareWarning className="h-4 w-4" />
              <span>Buat Laporan Pengaduan</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/desa-anti-korupsi/"
              className="inline-flex items-center gap-1.5 h-11 px-5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-medium text-white/85 transition-colors"
            >
              <span>Desa Anti Korupsi</span>
            </Link>
          </div>
          </div>
        </VillageMotionCard>

        {/* KANAN (5 cols): Kartu Putih Kontak Siaga 24 Jam dengan Ornamen Ring */}
        <VillageMotionCard
          delay={0.1}
          ornament="light"
          ornamentPattern="rings"
          className="lg:col-span-5 rounded-[28px] bg-white border border-black/[0.07] text-[#141514] p-7 sm:p-9"
        >
          <div className="flex flex-col justify-between gap-5 h-full">
          <div>
            <span className="inline-block font-mono text-[11px] uppercase tracking-[0.18em] text-[#5C5D58] mb-2">
              [KONTAK SIAGA 24 JAM]
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#141514]">
              Nomor Penting Desa
            </h3>
          </div>

          <div className="space-y-2.5">
            {emergencyContacts.map((contact) => (
              <a
                key={contact.code}
                href={contact.href}
                className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F2F2EE] hover:bg-[#141514] hover:text-white transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold text-[#B09582] shrink-0">
                    {contact.code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{contact.label}</p>
                    <p className="font-mono text-xs text-[#5C5D58] group-hover:text-white/75 mt-0.5">
                      {contact.phone}
                    </p>
                  </div>
                </div>
                <span className="h-8 w-8 rounded-full bg-white text-[#141514] group-hover:bg-[#B09582] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                  <PhoneCall className="h-3.5 w-3.5" />
                </span>
              </a>
            ))}
          </div>

          <Link
            href="/nomor-penting/"
            className="inline-flex items-center justify-between text-xs font-semibold text-[#141514] hover:text-[#B09582] pt-2 border-t border-black/[0.06] transition-colors"
          >
            <span>Lihat Seluruh Daftar Nomor Darurat</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          </div>
        </VillageMotionCard>
      </div>
    </section>
  );
}

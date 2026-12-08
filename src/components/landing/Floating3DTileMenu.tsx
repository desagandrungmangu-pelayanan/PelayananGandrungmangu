'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Briefcase,
  Map,
  BarChart3,
  Landmark,
  Newspaper,
  Megaphone,
  CalendarDays,
  FileText,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  Vote,
  Compass,
  Store,
  type LucideIcon,
} from 'lucide-react';

interface TileMenuItem {
  href: string;
  title: string;
  icon: LucideIcon;
  accent: string;
}

const TILE_MENU_ITEMS: TileMenuItem[] = [
  // Baris 1: Utama
  { href: '/', title: 'Beranda', icon: Home, accent: '#B09582' },
  { href: '/pelayanan-desa/', title: 'Pelayanan', icon: Briefcase, accent: '#3F624D' },
  { href: '/profil-desa/', title: 'Profil Desa', icon: Map, accent: '#8C6D56' },
  { href: '/statistik/', title: 'Statistik', icon: BarChart3, accent: '#3F624D' },
  { href: '/tata-kelola-desa/', title: 'Tata Kelola', icon: Landmark, accent: '#B09582' },
  // Baris 2: Informasi & Layanan
  { href: '/BeritaDesa/', title: 'Warta Desa', icon: Newspaper, accent: '#8C6D56' },
  { href: '/pengumuman/', title: 'Pengumuman', icon: Megaphone, accent: '#B09582' },
  { href: '/pelayanan-desa?tab=agenda-desa', title: 'Agenda Desa', icon: CalendarDays, accent: '#3F624D' },
  { href: '/layanan-surat/', title: 'Surat Online', icon: FileText, accent: '#B09582' },
  { href: '/pengaduan/', title: 'Pengaduan', icon: MessageSquare, accent: '#8C6D56' },
  // Baris 3: Siaga, Transparansi & Ekonomi
  { href: '/nomor-penting/', title: 'No. Penting', icon: PhoneCall, accent: '#B09582' },
  { href: '/desa-anti-korupsi/', title: 'Anti Korupsi', icon: ShieldCheck, accent: '#3F624D' },
  { href: '/pemilu-pilkada/', title: 'Pemilu', icon: Vote, accent: '#8C6D56' },
  { href: '/potensi-desa/', title: 'Potensi Desa', icon: Compass, accent: '#3F624D' },
  { href: '/umkm-dan-industri-kreatif/', title: 'UMKM Desa', icon: Store, accent: '#B09582' },
];

const EASE_MAC_3D = [0.16, 1, 0.3, 1] as const;

interface Floating3DTileMenuProps {
  open: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

function Tile3DCard({
  item,
  index,
  onSelect,
}: {
  item: TileMenuItem;
  index: number;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  const row = Math.floor(index / 5);
  const col = index % 5;
  const waveDelay = (row + col) * 0.032;
  const cardRef = useRef<HTMLAnchorElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(700px) rotateX(${(-y * 15).toFixed(1)}deg) rotateY(${(x * 15).toFixed(1)}deg) translateY(-4px) scale(1.04)`;
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = '';
  };

  return (
    <motion.div
      initial={{
        opacity: 0,
        x: -24,
        y: -18,
        scale: 0.4,
        rotateX: -32,
        rotateY: 16,
      }}
      animate={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotateX: 0,
        rotateY: 0,
      }}
      exit={{
        opacity: 0,
        x: -18,
        y: -14,
        scale: 0.45,
        rotateX: -24,
        rotateY: 12,
        transition: {
          duration: 0.2,
          delay: (TILE_MENU_ITEMS.length - 1 - index) * 0.01,
          ease: 'easeIn',
        },
      }}
      transition={{
        duration: 0.44,
        delay: waveDelay,
        ease: EASE_MAC_3D,
      }}
      style={{
        transformOrigin: 'top left',
        transformStyle: 'preserve-3d',
      }}
    >
      <Link
        ref={cardRef}
        href={item.href}
        onClick={onSelect}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="group aspect-square rounded-xl sm:rounded-2xl p-1.5 sm:p-2 flex flex-col items-center justify-center gap-1 sm:gap-1.5 text-center border border-white/15 hover:border-[#E5CFC0]/55 transition-[transform,border-color,box-shadow] duration-200 select-none"
        style={{
          background:
            'linear-gradient(155deg, rgba(30, 31, 29, 0.88) 0%, rgba(15, 16, 15, 0.92) 100%)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          boxShadow:
            '0 14px 28px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
        }}
      >
        <span
          className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg sm:rounded-xl flex items-center justify-center border border-white/12 transition-transform duration-200 group-hover:scale-110"
          style={{
            background: `linear-gradient(135deg, ${item.accent}3D, rgba(255, 255, 255, 0.05))`,
            color: '#E5CFC0',
          }}
        >
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.85} />
        </span>
        <span className="text-[9.5px] sm:text-[10.5px] font-semibold text-white/92 group-hover:text-[#E5CFC0] leading-tight line-clamp-1 tracking-tight transition-colors">
          {item.title}
        </span>
      </Link>
    </motion.div>
  );
}

export function Floating3DTileMenu({
  open,
  onClose,
  triggerRef,
}: Floating3DTileMenuProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        triggerRef?.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open, onClose, triggerRef]);

  return (
    <AnimatePresence>
      {open && (
        <div
          ref={containerRef}
          role="dialog"
          aria-label="Menu Cepat Desa Gandrungmangu"
          className="fixed top-[72px] sm:top-[84px] left-0 right-0 z-50 px-3 sm:px-6 lg:px-10 pointer-events-none"
        >
          <div className="mx-auto max-w-[1320px]">
            {/* Mobile: 4 kartu per baris ringkas | Desktop: 5x3 (15 kartu kotak 3D) */}
            <div
              className="pointer-events-auto w-full max-w-[332px] sm:max-w-[500px] grid grid-cols-4 sm:grid-cols-5 gap-1.5 sm:gap-2"
              style={{ perspective: '1000px' }}
            >
              {TILE_MENU_ITEMS.map((item, idx) => (
                <Tile3DCard
                  key={item.href}
                  item={item}
                  index={idx}
                  onSelect={onClose}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

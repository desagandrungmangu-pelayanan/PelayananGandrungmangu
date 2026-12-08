'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { ArrowUpRight, MessageCircle, Layers, Sprout, UtensilsCrossed, Palette, Leaf } from 'lucide-react';
import { ProductUmkm } from '@/lib/types';
import { normalizePhoneToWa } from '@/lib/village-identity';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import { KineticHeading } from '@/components/motion/VillageMotion';

export const UMKM_CATEGORIES = [
  { id: 'all', label: 'Semua Komoditas', shortLabel: 'Semua', icon: Layers },
  { id: 'pertanian', label: 'Pertanian & Pangan', shortLabel: 'Pertanian', icon: Sprout },
  { id: 'kuliner', label: 'Kuliner & Olahan', shortLabel: 'Kuliner', icon: UtensilsCrossed },
  { id: 'kriya', label: 'Kerajinan & Kriya', shortLabel: 'Kriya', icon: Palette },
  { id: 'herbal', label: 'Sehat & Herbal', shortLabel: 'Herbal', icon: Leaf },
];

const DEFAULT_UMKM_PRODUCTS: ProductUmkm[] = [
  {
    id: 'beras-organik',
    name: 'Beras Organik Pandan Wangi',
    businessName: 'Gapoktan Sri Makmur',
    category: 'Pertanian & Pangan',
    owner: 'Bpk. Supardi',
    price: 78000,
    priceUnit: '5 kg',
    badge: 'Pertanian & Pangan',
    phone: '081234567890',
    description:
      'Beras pandan wangi pulen alami tanpa pestisida kimia dari sawah irigasi Desa Gandrungmangu.',
    imageUrl:
      'https://images.unsplash.com/photo-1586201375761-83865001e31c?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'kopi-robusta',
    name: 'Kopi Robusta Sangrai Gandrungmangu',
    businessName: 'Kopi Lereng Gandrungmangu',
    category: 'Kuliner & Olahan',
    owner: 'Ibu Rahayu',
    price: 45000,
    priceUnit: '250 gr',
    badge: 'Kuliner & Olahan',
    phone: '081234567891',
    description:
      'Biji kopi pilihan dipetik merah dan disangrai medium-dark khas pelaku UMKM Desa Gandrungmangu.',
    imageUrl:
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'bawang-merah',
    name: 'Bawang Merah & Hasil Bumi Segar',
    businessName: 'Poktan Sumber Rejeki',
    category: 'Pertanian & Pangan',
    owner: 'Bpk. Kasmadi',
    price: 32000,
    priceUnit: 'kg',
    badge: 'Panen Segar',
    phone: '081234567895',
    description:
      'Komoditas unggulan hasil panen langsung petani Desa Gandrungmangu dengan kualitas pilihan.',
    imageUrl:
      'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?q=80&w=800&auto=format&fit=crop',
  },
];

function formatPrice(price?: number) {
  if (!price) return 'Hubungi Penjual';
  return `Rp ${Number(price).toLocaleString('id-ID')}`;
}

export function UmkmSection() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const firestore = useFirestore();

  const umkmQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'umkm'), orderBy('createdAt', 'desc'), limit(9));
  }, [firestore]);

  const { data: remoteProducts } = useCollection<ProductUmkm>(umkmQuery, {
    suppressGlobalError: true,
  });

  const products = useMemo(() => {
    const source =
      remoteProducts && remoteProducts.length > 0 ? remoteProducts : DEFAULT_UMKM_PRODUCTS;
    if (selectedCategory === 'all') return source;
    const filtered = source.filter((p) =>
      (p.category || '').toLowerCase().includes(selectedCategory)
    );
    return filtered.length > 0 ? filtered : source;
  }, [remoteProducts, selectedCategory]);

  const featured = products[0] || DEFAULT_UMKM_PRODUCTS[0];
  const secondary = products.slice(1, 3);

  const buildWaUrl = (item: ProductUmkm) => {
    const wa = normalizePhoneToWa(item.phone || '081234567890').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(
      `Halo ${item.businessName || item.owner || 'Pelaku UMKM Gandrungmangu'}, saya tertarik dengan produk "${item.name}" dari Portal Desa Gandrungmangu.`
    );
    return `https://wa.me/${wa}?text=${msg}`;
  };

  return (
    <section
      id="umkm-desa"
      aria-label="Etalase Produk UMKM Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-4 sm:pt-8 pb-14 sm:pb-20 scroll-mt-24"
    >
      {/* Header dengan KineticHeading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 sm:mb-9">
        <KineticHeading
          eyebrow="ETALASE EKONOMI WARGA"
          titleTop="PRODUK UNGGULAN"
          titleBottom="UMKM Desa Gandrungmangu"
          tone="light"
        />

        {/* Filter Pill Minimalis */}
        <div className="flex flex-wrap items-center gap-1.5">
          {UMKM_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 h-9 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#141514] text-white'
                    : 'bg-white text-[#5C5D58] hover:text-[#141514] border border-black/[0.08]'
                }`}
              >
                {cat.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pola Asymmetric 1+2 Full-Bleed Photo Grid persis Video frame_024 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* KIRI (6 cols): 1 Kartu Tinggi Penuh */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.65, ease: EASE_LUXE }}
          className="lg:col-span-6"
        >
          <div className="group relative h-full min-h-[380px] lg:min-h-[500px] rounded-[26px] overflow-hidden bg-[#1B1C1B]">
            <Image
              src={featured.imageUrl || DEFAULT_UMKM_PRODUCTS[0].imageUrl!}
              alt={featured.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111211]/92 via-[#111211]/25 to-black/20" />

            {/* Frosted Pill Badge di Kiri Atas (persis frame_024) */}
            <span className="absolute top-5 left-5 px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/25 text-xs font-medium text-white">
              {featured.category || featured.badge || 'UMKM Desa'}
            </span>

            {/* Konten Bawah + Underlined Action Link */}
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 space-y-2.5">
              <p className="font-mono text-xs text-[#E5CFC0]">
                {formatPrice(featured.price)}
                {featured.priceUnit ? ` / ${featured.priceUnit}` : ''} • {featured.businessName || featured.owner}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug max-w-md">
                {featured.name}
              </h3>
              <div className="pt-1 flex flex-wrap items-center gap-5">
                <a
                  href={buildWaUrl(featured)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white underline underline-offset-4 hover:text-[#B09582] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Pesan via WhatsApp</span>
                </a>
                <Link
                  href="/umkm-dan-industri-kreatif/"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-white/80 hover:text-white transition-colors"
                >
                  <span>Selengkapnya</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* KANAN (6 cols): 2 Kartu Bertumpuk */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          {(secondary.length > 0 ? secondary : DEFAULT_UMKM_PRODUCTS.slice(1, 3)).map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.6, delay: (idx + 1) * 0.08, ease: EASE_LUXE }}
              className="group relative flex-1 min-h-[235px] rounded-[26px] overflow-hidden bg-[#1B1C1B]"
            >
              <Image
                src={item.imageUrl || DEFAULT_UMKM_PRODUCTS[idx + 1]?.imageUrl || DEFAULT_UMKM_PRODUCTS[0].imageUrl!}
                alt={item.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111211]/92 via-[#111211]/35 to-black/15" />

              <span className="absolute top-5 left-5 px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/25 text-xs font-medium text-white">
                {item.category || item.badge || 'Produk Warga'}
              </span>

              <div className="absolute inset-x-0 bottom-0 p-6 space-y-2">
                <p className="font-mono text-xs text-[#E5CFC0]">
                  {formatPrice(item.price)}
                  {item.priceUnit ? ` / ${item.priceUnit}` : ''}
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                  {item.name}
                </h3>
                <a
                  href={buildWaUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white underline underline-offset-4 hover:text-[#B09582] transition-colors pt-0.5"
                >
                  <span>Selengkapnya &amp; Pesan</span>
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Footer CTA Etalase */}
      <div className="mt-7 flex justify-center sm:justify-end">
        <Link
          href="/umkm-dan-industri-kreatif/"
          className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#141514] hover:bg-[#B09582] text-white text-xs sm:text-sm font-semibold transition-colors"
        >
          <span>Jelajahi Seluruh Katalog UMKM</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

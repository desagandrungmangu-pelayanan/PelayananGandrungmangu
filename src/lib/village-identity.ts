'use client';

import { useEffect, useMemo, useState } from 'react';
import { doc } from 'firebase/firestore';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';

export interface VillageIdentityInfo {
  // 1. Identitas Desa
  namaDesa: string;
  sebutanDesa: string;
  kodeDesa: string;
  kodeSuratDesa: string;
  kodePos: string;
  alamatDesa: string;
  alamatSingkatDesa: string;
  alamatKantor?: string;
  teleponDesa: string;
  whatsappSiaga: string;
  emailDesa: string;
  websiteDesa: string;
  jamLayanan: string;

  // 2. Pejabat Pemerintah Desa
  namaKepalaDesa: string;
  nipKepalaDesa: string;
  pangkatKepalaDesa: string;
  periodeKepalaDesa: string;
  namaSekretarisDesa: string;
  nipSekretarisDesa: string;
  pangkatSekretarisDesa: string;

  // 3. Kecamatan & Forkopimcam (Camat, Danramil, Kapolsek, KUA)
  namaKecamatan: string;
  sebutanKecamatan: string;
  kodeKecamatan: string;
  namaCamat: string;
  nipCamat: string;
  pangkatCamat: string;
  namaDanramil: string;
  nrpDanramil: string;
  jabatanDanramil: string;
  namaKapolsek: string;
  nrpKapolsek: string;
  jabatanKapolsek: string;
  namaKua: string;
  namaKepalaKua: string;

  // 4. Kabupaten / Kota & Provinsi
  namaKabupaten: string;
  sebutanKabupaten: string;
  kodeKabupaten: string;
  namaKadisDukcapil: string;
  nipKadisDukcapil: string;
  namaProvinsi: string;
  sebutanProvinsi: string;
  kodeProvinsi: string;

  updatedAt?: any;
}

export const VILLAGE_IDENTITY_STORAGE_KEY = 'gandrungmangu_village_identity_v2';

/**
 * Menormalkan nilai string nama desa warisan dari dokumen Firestore lama atau cache browser
 * menjadi "Gandrungmangu" secara case-preserving di seluruh objek identitas desa.
 */
export function normalizeLegacyVillageName(text: string): string {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/BULUSARI/g, 'GANDRUNGMANGU')
    .replace(/Bulusari/g, 'Gandrungmangu')
    .replace(/bulusari/g, 'gandrungmangu')
    .replace(/LAYANSARI/g, 'GANDRUNGMANGU')
    .replace(/Layansari/g, 'Gandrungmangu')
    .replace(/layansari/g, 'gandrungmangu')
    .replace(/CINANGSI/g, 'GANDRUNGMANGU')
    .replace(/Cinangsi/g, 'Gandrungmangu')
    .replace(/cinangsi/g, 'gandrungmangu');
}

function sanitizeVillageIdentity<T extends Partial<VillageIdentityInfo>>(raw: T): T {
  if (!raw || typeof raw !== 'object') return raw;
  const out: Record<string, unknown> = { ...raw };
  for (const [k, v] of Object.entries(out)) {
    if (typeof v === 'string') {
      out[k] = normalizeLegacyVillageName(v);
    }
  }
  return out as T;
}

export const DEFAULT_VILLAGE_IDENTITY: VillageIdentityInfo = {
  // 1. Identitas Desa
  namaDesa: 'Gandrungmangu',
  sebutanDesa: 'Desa',
  kodeDesa: '33.01.10.2007',
  kodeSuratDesa: '07',
  kodePos: '53254',
  alamatDesa:
    'Jalan Raya No.101, Desa Gandrungmangu, Kecamatan Gandrungmangu, Kabupaten Cilacap, Jawa Tengah 53254',
  alamatSingkatDesa: 'Jalan Raya No. 101, Gandrungmangu',
  teleponDesa: '0822-2548-3566',
  whatsappSiaga: '6282225483566',
  emailDesa: 'desagandrungmangu@gmail.com',
  websiteDesa: 'https://gandrungmangu.desa.id',
  jamLayanan: 'Senin - Jumat, 08.00 - 16.00 WIB',

  // 2. Pejabat Pemerintah Desa
  namaKepalaDesa: 'NURYANI',
  nipKepalaDesa: '-',
  pangkatKepalaDesa: '-',
  periodeKepalaDesa: 'Periode 2019-2027',
  namaSekretarisDesa: 'MOH. HARYADI, S.Si.',
  nipSekretarisDesa: '-',
  pangkatSekretarisDesa: '-',

  // 3. Kecamatan & Forkopimcam
  namaKecamatan: 'Gandrungmangu',
  sebutanKecamatan: 'Kecamatan',
  kodeKecamatan: '33.01.10',
  namaCamat: 'FATHURROHMAN, S.STP., M.Si.',
  nipCamat: '19780410 199803 1 004',
  pangkatCamat: 'Pembina Tingkat I',
  namaDanramil: '',
  nrpDanramil: '-',
  jabatanDanramil: 'DANRAMIL 10 / GANDRUNGMANGU',
  namaKapolsek: '',
  nrpKapolsek: '-',
  jabatanKapolsek: 'KAPOLSEK GANDRUNGMANGU',
  namaKua: 'KUA Kecamatan Gandrungmangu',
  namaKepalaKua: '-',

  // 4. Kabupaten & Provinsi
  namaKabupaten: 'Cilacap',
  sebutanKabupaten: 'Kabupaten',
  kodeKabupaten: '33.01',
  namaKadisDukcapil: '',
  nipKadisDukcapil: '',
  namaProvinsi: 'Jawa Tengah',
  sebutanProvinsi: 'Provinsi',
  kodeProvinsi: '33',
};

let inMemoryIdentityCache: VillageIdentityInfo = { ...DEFAULT_VILLAGE_IDENTITY };

export function getCachedVillageIdentity(): VillageIdentityInfo {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('village_identity_cache_v1');
      localStorage.removeItem('cinangsi_village_identity_v2');
      const raw = localStorage.getItem(VILLAGE_IDENTITY_STORAGE_KEY);
      if (raw) {
        const parsed = sanitizeVillageIdentity(JSON.parse(raw));
        inMemoryIdentityCache = { ...DEFAULT_VILLAGE_IDENTITY, ...parsed };
        return inMemoryIdentityCache;
      }
    } catch {
      // ignore storage errors
    }
  }
  return inMemoryIdentityCache;
}

export function setCachedVillageIdentity(data: Partial<VillageIdentityInfo>): VillageIdentityInfo {
  const sanitized = sanitizeVillageIdentity(data || {});
  const merged: VillageIdentityInfo = {
    ...DEFAULT_VILLAGE_IDENTITY,
    ...Object.fromEntries(
      Object.entries(sanitized).filter(([_, v]) => v !== undefined && v !== null),
    ),
  };
  inMemoryIdentityCache = merged;
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('village_identity_cache_v1');
      localStorage.setItem(VILLAGE_IDENTITY_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore storage errors
    }
  }
  return merged;
}

export function normalizePhoneToWa(phone: string): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export function useVillageIdentity() {
  const firestore = useFirestore();
  const docRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'villageProfile', 'identitas') : null),
    [firestore],
  );
  const importantNumbersRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'villageProfile', 'importantNumbers') : null),
    [firestore],
  );

  const { data, isLoading } = useDoc<Partial<VillageIdentityInfo>>(docRef, {
    suppressGlobalError: true,
  });
  const { data: importantNumbersData } = useDoc<{ servicePhoneNumber?: string }>(importantNumbersRef, {
    suppressGlobalError: true,
  });

  const [isClientMounted, setIsClientMounted] = useState(false);

  useEffect(() => {
    setIsClientMounted(true);
  }, []);

  const identity = useMemo<VillageIdentityInfo>(() => {
    const base: VillageIdentityInfo = data
      ? (() => {
          const cleanData = sanitizeVillageIdentity(data);
          const merged: VillageIdentityInfo = {
            ...DEFAULT_VILLAGE_IDENTITY,
            ...Object.fromEntries(
              Object.entries(cleanData).filter(([_, v]) => v !== undefined && v !== null),
            ),
          };
          // Ensure required core fields never collapse to empty string
          if (!merged.namaDesa) merged.namaDesa = DEFAULT_VILLAGE_IDENTITY.namaDesa;
          if (!merged.alamatDesa) merged.alamatDesa = DEFAULT_VILLAGE_IDENTITY.alamatDesa;
          if (!merged.namaKepalaDesa) merged.namaKepalaDesa = DEFAULT_VILLAGE_IDENTITY.namaKepalaDesa;
          if (!merged.namaSekretarisDesa) merged.namaSekretarisDesa = DEFAULT_VILLAGE_IDENTITY.namaSekretarisDesa;
          if (!merged.namaKecamatan) merged.namaKecamatan = DEFAULT_VILLAGE_IDENTITY.namaKecamatan;
          if (!merged.namaKabupaten) merged.namaKabupaten = DEFAULT_VILLAGE_IDENTITY.namaKabupaten;
          if (!merged.namaProvinsi) merged.namaProvinsi = DEFAULT_VILLAGE_IDENTITY.namaProvinsi;
          return merged;
        })()
      : isClientMounted
        ? getCachedVillageIdentity()
        : DEFAULT_VILLAGE_IDENTITY;

    const servicePhone = importantNumbersData?.servicePhoneNumber?.trim();
    if (servicePhone) {
      return {
        ...base,
        teleponDesa: servicePhone,
        whatsappSiaga: normalizePhoneToWa(servicePhone) || base.whatsappSiaga,
      };
    }

    return base;
  }, [data, importantNumbersData, isClientMounted]);

  useEffect(() => {
    if (data || importantNumbersData?.servicePhoneNumber) {
      setCachedVillageIdentity(identity);
    }
  }, [data, importantNumbersData, identity]);

  return {
    identity,
    isLoading,
    docRef,
  };
}

/**
 * Mengganti teks statis bawaan (Gandrungmangu, Gandrungmangu, Cilacap, Jawa Tengah, Nuryani, dll.)
 * pada elemen DOM cetak apabila Admin mengubah Identitas Desa di `/admin/settings`.
 */
export function syncPrintElementWithVillageIdentity(
  rootEl: HTMLElement | null,
  identity: VillageIdentityInfo,
) {
  if (!rootEl) return;

  const replacements: Array<[RegExp, string]> = [];

  if (identity.namaKepalaDesa && identity.namaKepalaDesa.toUpperCase() !== 'NURYANI') {
    replacements.push([/NURYANI/g, identity.namaKepalaDesa.toUpperCase()]);
    replacements.push([/Nuryani/gi, identity.namaKepalaDesa]);
  }
  if (identity.namaSekretarisDesa && identity.namaSekretarisDesa !== 'MOH. HARYADI, S.Si.') {
    replacements.push([/MOH\.\s*HARYADI,\s*S\.Si\./g, identity.namaSekretarisDesa.toUpperCase()]);
    replacements.push([/Moh\.\s*Haryadi,\s*S\.Si\./gi, identity.namaSekretarisDesa]);
  }
  if (identity.namaDesa && identity.namaDesa.toLowerCase() !== 'gandrungmangu') {
    replacements.push([/GANDRUNGMANGU/g, identity.namaDesa.toUpperCase()]);
    replacements.push([/Gandrungmangu/g, identity.namaDesa]);
  }
  if (identity.namaKecamatan && identity.namaKecamatan.toLowerCase() !== 'gandrungmangu') {
    replacements.push([/GANDRUNGMANGU/g, identity.namaKecamatan.toUpperCase()]);
    replacements.push([/Gandrungmangu/g, identity.namaKecamatan]);
  }
  if (identity.namaKabupaten && identity.namaKabupaten.toLowerCase() !== 'cilacap') {
    replacements.push([/CILACAP/g, identity.namaKabupaten.toUpperCase()]);
    replacements.push([/Cilacap/g, identity.namaKabupaten]);
  }
  if (identity.namaProvinsi && identity.namaProvinsi.toLowerCase() !== 'jawa tengah') {
    replacements.push([/JAWA TENGAH/g, identity.namaProvinsi.toUpperCase()]);
    replacements.push([/Jawa Tengah/g, identity.namaProvinsi]);
  }

  if (replacements.length === 0) return;

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
  let node: Node | null = walker.nextNode();
  while (node) {
    if (node.nodeValue && node.nodeValue.trim().length > 0) {
      let nextVal = node.nodeValue;
      for (const [regex, target] of replacements) {
        nextVal = nextVal.replace(regex, target);
      }
      if (nextVal !== node.nodeValue) {
        node.nodeValue = nextVal;
      }
    }
    node = walker.nextNode();
  }
}


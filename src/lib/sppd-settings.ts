"use client"

import { useEffect, useMemo } from "react"
import { doc } from "firebase/firestore"
import { useFirestore, useDoc, useMemoFirebase } from "@/firebase"

export interface SppdSettingsConfig {
  // 1. Tahun Anggaran & Penomoran Otomatis
  tahunAnggaran: string
  prefixNoSt: string
  prefixNoSppd: string

  // 2. Pengaturan Cetak SURAT TUGAS (ST)
  dasarItems: string[]
  untukPenutupItems: string[]

  // 3. Pengaturan Cetak SURAT PERJALANAN DINAS (SPD)
  pembebananAnggaran: string
  pembebananInstansi: string
  pembebananAkun: string
  pejabatPemberiPerintah: string
  tingkatBiaya: string
  alatAngkut: string
  tempatBerangkat: string
  keteranganLain: string
  defaultLembarKe: string
  defaultKodeNo: string

  // 4. Penandatangan & Opsi Lanjutan
  tempatDikeluarkan: string
  jabatanPenandatangan: string
  namaPenandatanganOverride: string
  teksVerifikasiHal2: string
  teksPerhatianHal2: string

  updatedAt?: string
  updatedBy?: string
}

export const DEFAULT_SPPD_SETTINGS: SppdSettingsConfig = {
  tahunAnggaran: String(new Date().getFullYear()),
  prefixNoSt: "800.1.11.1",
  prefixNoSppd: "000.1.2.3",

  dasarItems: [
    "Peraturan Bupati Cilacap Nomor 2 Tahun 2024 tentang Perjalanan Dinas.",
    "Peraturan Desa Gandrungmangu Nomor 16 tahun 2025 tentang Anggaran Pendapatan dan Belanja Desa (APBDes) Tahun Anggaran 2026.",
  ],
  untukPenutupItems: [
    "Melaksanakan tugas dengan penuh rasa tanggungjawab sesuai dengan peraturan perundang-undangan yang berlaku;",
    "Melaporkan hasilnya setelah melaksanakan tugas;",
    "Surat ini digunakan untuk melengkapi administrasi pertanggungjawaban keuangan perjalanan dinas.",
  ],

  pembebananAnggaran: "APBDes Desa Gandrungmangu 2026",
  pembebananInstansi: "Pemerintah Desa Gandrungmangu",
  pembebananAkun: "Belanja Perjalanan Dinas",
  pejabatPemberiPerintah: "Kepala Desa Gandrungmangu",
  tingkatBiaya: "-",
  alatAngkut: "Kendaraan Pribadi / Umum",
  tempatBerangkat: "Desa Gandrungmangu",
  keteranganLain: "-",
  defaultLembarKe: "",
  defaultKodeNo: "",

  tempatDikeluarkan: "Gandrungmangu",
  jabatanPenandatangan: "Kepala Desa Gandrungmangu,",
  namaPenandatanganOverride: "",
  teksVerifikasiHal2:
    "Telah diperiksa dengan keterangan bahwa perjalanan tersebut di atas benar-benar dilakukan atas perintahnya dan semata-mata untuk kepentingan jabatan dalam waktu yang sesingkat-singkatnya.",
  teksPerhatianHal2:
    "Pejabat yang berwenang menerbitkan SPPD, pegawai yang melakukan perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba, serta bendaharawan pengeluaran bertanggung jawab berdasarkan peraturan-peraturan Keuangan Negara apabila Negara menderita rugi akibat kesalahan, kelalaian dan kealpaannya.",
}

const SPPD_SETTINGS_STORAGE_KEY = "gandrungmangu_sppd_settings_v1"

let inMemorySppdSettings: SppdSettingsConfig = { ...DEFAULT_SPPD_SETTINGS }

export function mergeSppdSettings(raw?: Partial<SppdSettingsConfig> | null): SppdSettingsConfig {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SPPD_SETTINGS }
  return {
    ...DEFAULT_SPPD_SETTINGS,
    ...raw,
    dasarItems:
      Array.isArray(raw.dasarItems) && raw.dasarItems.length > 0
        ? raw.dasarItems
        : DEFAULT_SPPD_SETTINGS.dasarItems,
    untukPenutupItems:
      Array.isArray(raw.untukPenutupItems) && raw.untukPenutupItems.length > 0
        ? raw.untukPenutupItems
        : DEFAULT_SPPD_SETTINGS.untukPenutupItems,
  }
}

export function getCachedSppdSettings(): SppdSettingsConfig {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(SPPD_SETTINGS_STORAGE_KEY)
      if (raw) {
        inMemorySppdSettings = mergeSppdSettings(JSON.parse(raw))
        return inMemorySppdSettings
      }
    } catch {
      // ignore storage errors
    }
  }
  return inMemorySppdSettings
}

export function setCachedSppdSettings(data: Partial<SppdSettingsConfig>): SppdSettingsConfig {
  const merged = mergeSppdSettings(data)
  inMemorySppdSettings = merged
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SPPD_SETTINGS_STORAGE_KEY, JSON.stringify(merged))
    } catch {
      // ignore storage errors
    }
  }
  return merged
}

export function useSppdSettings() {
  const db = useFirestore()
  const settingsRef = useMemoFirebase(() => {
    if (!db) return null
    return doc(db, "settings", "sppd")
  }, [db])

  const { data, isLoading } = useDoc<Partial<SppdSettingsConfig>>(settingsRef, {
    realtime: true,
    suppressGlobalError: true,
  })

  const settings = useMemo<SppdSettingsConfig>(() => {
    if (data) return mergeSppdSettings(data)
    return getCachedSppdSettings()
  }, [data])

  useEffect(() => {
    if (data) {
      setCachedSppdSettings(data)
    }
  }, [data])

  return {
    settings,
    rawData: data,
    isLoading,
  }
}

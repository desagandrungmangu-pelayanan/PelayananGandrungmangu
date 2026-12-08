"use client"

import { useEffect, useRef, useState } from "react"
import { doc, setDoc } from "firebase/firestore"
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Wallet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useFirestore, useUser } from "@/firebase"
import { updateDocCache } from "@/firebase/firestore/use-doc"
import { useToast } from "@/hooks/use-toast"
import {
  DEFAULT_SPPD_SETTINGS,
  SppdSettingsConfig,
  mergeSppdSettings,
  setCachedSppdSettings,
  useSppdSettings,
} from "@/lib/sppd-settings"
import { useVillageIdentity } from "@/lib/village-identity"

export function SppdSettingsForm() {
  const db = useFirestore()
  const { user } = useUser()
  const { toast } = useToast()
  const { settings, rawData, isLoading } = useSppdSettings()
  const { identity } = useVillageIdentity()

  const [form, setForm] = useState<SppdSettingsConfig>(DEFAULT_SPPD_SETTINGS)
  const [isSaving, setIsSaving] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const hydratedFromDbRef = useRef(false)

  useEffect(() => {
    if (rawData && !hydratedFromDbRef.current) {
      setForm(mergeSppdSettings(rawData))
      hydratedFromDbRef.current = true
    } else if (!rawData && !isLoading && !hydratedFromDbRef.current) {
      setForm(settings)
    }
  }, [rawData, isLoading, settings])

  const updateField = <K extends keyof SppdSettingsConfig>(key: K, value: SppdSettingsConfig[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleDasarChange = (index: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.dasarItems]
      next[index] = value
      return { ...prev, dasarItems: next }
    })
  }

  const handleAddDasar = () => {
    setForm((prev) => ({
      ...prev,
      dasarItems: [...prev.dasarItems, ""],
    }))
  }

  const handleRemoveDasar = (index: number) => {
    setForm((prev) => {
      if (prev.dasarItems.length <= 1) return prev
      return {
        ...prev,
        dasarItems: prev.dasarItems.filter((_, i) => i !== index),
      }
    })
  }

  const handleUntukChange = (index: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.untukPenutupItems]
      next[index] = value
      return { ...prev, untukPenutupItems: next }
    })
  }

  const handleAddUntuk = () => {
    setForm((prev) => ({
      ...prev,
      untukPenutupItems: [...prev.untukPenutupItems, ""],
    }))
  }

  const handleRemoveUntuk = (index: number) => {
    setForm((prev) => {
      if (prev.untukPenutupItems.length <= 1) return prev
      return {
        ...prev,
        untukPenutupItems: prev.untukPenutupItems.filter((_, i) => i !== index),
      }
    })
  }

  const handleSyncYearToText = () => {
    const yr = form.tahunAnggaran.trim()
    if (!/^\d{4}$/.test(yr)) {
      toast({
        variant: "destructive",
        title: "Tahun Tidak Valid",
        description: "Masukkan 4 digit tahun anggaran (misal 2027).",
      })
      return
    }
    setForm((prev) => ({
      ...prev,
      pembebananAnggaran: prev.pembebananAnggaran.replace(/20\d{2}/g, yr),
      dasarItems: prev.dasarItems.map((item) =>
        /apbdes|anggaran/i.test(item)
          ? item.replace(/Tahun Anggaran 20\d{2}/gi, `Tahun Anggaran ${yr}`)
          : item
      ),
    }))
    toast({
      title: "Tahun Anggaran Disinkronkan",
      description: `Teks Pembebanan Anggaran & Dasar APBDes telah diperbarui ke tahun ${yr}. Jangan lupa klik Simpan.`,
    })
  }

  const handleResetDefault = () => {
    setForm({ ...DEFAULT_SPPD_SETTINGS })
    toast({
      title: "Direset ke Bawaan",
      description: "Formulir dikembalikan ke teks bawaan. Klik Simpan untuk menerapkan ke database.",
    })
  }

  const handleSave = async () => {
    if (!db || !user) {
      toast({ variant: "destructive", title: "Akses Ditolak", description: "Silakan login terlebih dahulu." })
      return
    }

    const cleanedDasar = form.dasarItems.map((s) => s.trim()).filter(Boolean)
    const cleanedUntuk = form.untukPenutupItems.map((s) => s.trim()).filter(Boolean)

    if (cleanedDasar.length === 0) {
      toast({
        variant: "destructive",
        title: "Dasar Surat Tugas Kosong",
        description: "Minimal isi 1 poin Dasar untuk Surat Tugas.",
      })
      return
    }

    setIsSaving(true)
    try {
      const payload: SppdSettingsConfig = {
        ...form,
        tahunAnggaran: form.tahunAnggaran.trim() || String(new Date().getFullYear()),
        prefixNoSt: form.prefixNoSt.trim() || DEFAULT_SPPD_SETTINGS.prefixNoSt,
        prefixNoSppd: form.prefixNoSppd.trim() || DEFAULT_SPPD_SETTINGS.prefixNoSppd,
        dasarItems: cleanedDasar,
        untukPenutupItems: cleanedUntuk.length > 0 ? cleanedUntuk : DEFAULT_SPPD_SETTINGS.untukPenutupItems,
        pembebananAnggaran: form.pembebananAnggaran.trim() || DEFAULT_SPPD_SETTINGS.pembebananAnggaran,
        pembebananInstansi: form.pembebananInstansi.trim() || DEFAULT_SPPD_SETTINGS.pembebananInstansi,
        pembebananAkun: form.pembebananAkun.trim() || DEFAULT_SPPD_SETTINGS.pembebananAkun,
        pejabatPemberiPerintah: form.pejabatPemberiPerintah.trim() || DEFAULT_SPPD_SETTINGS.pejabatPemberiPerintah,
        tingkatBiaya: form.tingkatBiaya.trim() || "-",
        alatAngkut: form.alatAngkut.trim() || DEFAULT_SPPD_SETTINGS.alatAngkut,
        tempatBerangkat: form.tempatBerangkat.trim() || DEFAULT_SPPD_SETTINGS.tempatBerangkat,
        keteranganLain: form.keteranganLain.trim() || "-",
        defaultLembarKe: form.defaultLembarKe.trim(),
        defaultKodeNo: form.defaultKodeNo.trim(),
        tempatDikeluarkan: form.tempatDikeluarkan.trim() || DEFAULT_SPPD_SETTINGS.tempatDikeluarkan,
        jabatanPenandatangan: form.jabatanPenandatangan.trim() || DEFAULT_SPPD_SETTINGS.jabatanPenandatangan,
        namaPenandatanganOverride: form.namaPenandatanganOverride.trim(),
        teksVerifikasiHal2: form.teksVerifikasiHal2.trim() || DEFAULT_SPPD_SETTINGS.teksVerifikasiHal2,
        teksPerhatianHal2: form.teksPerhatianHal2.trim() || DEFAULT_SPPD_SETTINGS.teksPerhatianHal2,
        updatedAt: new Date().toISOString(),
        updatedBy: user.uid,
      }

      await setDoc(doc(db, "settings", "sppd"), payload, { merge: true })
      updateDocCache("settings/sppd", payload)
      setCachedSppdSettings(payload)
      setForm(payload)
      hydratedFromDbRef.current = true

      toast({
        title: "Pengaturan SPPD Tersimpan",
        description: "Seluruh perubahan langsung berlaku untuk cetak Surat Tugas & SPD.",
      })
    } catch (err: any) {
      console.error("Gagal simpan Setting SPPD:", err)
      toast({
        variant: "destructive",
        title: "Gagal Menyimpan",
        description: err?.message || "Terjadi kesalahan saat menyimpan ke Firestore.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const kodeUrutDesa = identity.kodeSuratDesa?.trim() || "11"

  if (isLoading && !hydratedFromDbRef.current) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
        <p className="text-[10px] font-black uppercase tracking-widest text-stone-500">
          Memuat Pengaturan SPPD...
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 font-sans">
      {/* BAGIAN 1: TAHUN ANGGARAN & PENOMORAN OTOMATIS */}
      <section className="p-5 sm:p-6 rounded-3xl bg-[#F7F9F8] shadow-[6px_6px_14px_#c8c4be,-6px_-6px_14px_#ffffff] border border-white/70 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-stone-300/40">
          <div className="w-10 h-10 rounded-2xl bg-[#F7F9F8] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 flex items-center justify-center text-emerald-700 shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-black uppercase text-slate-900 tracking-wider font-condensed">
              1. Tahun Anggaran & Prefix Penomoran
            </h4>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Sesuaikan cepat saat pergantian tahun anggaran atau perubahan kode klasifikasi.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Tahun Anggaran Aktif
            </Label>
            <div className="flex gap-2">
              <Input
                value={form.tahunAnggaran}
                onChange={(e) => updateField("tahunAnggaran", e.target.value)}
                placeholder="2026"
                className="h-11 rounded-xl bg-white border-stone-200 font-mono text-sm font-bold tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleSyncYearToText}
                title="Perbarui angka tahun pada Pembebanan Anggaran & Dasar APBDes"
                className="h-11 px-3 rounded-xl border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase shrink-0 gap-1"
              >
                <Sparkles className="h-3.5 w-3.5" /> Terapkan
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Prefix No. Surat Tugas (ST)
            </Label>
            <Input
              value={form.prefixNoSt}
              onChange={(e) => updateField("prefixNoSt", e.target.value)}
              placeholder="800.1.11.1"
              className="h-11 rounded-xl bg-white border-stone-200 font-mono text-xs font-bold"
            />
            <p className="text-[10px] text-stone-500 font-mono">
              Preview: {form.prefixNoSt || "800.1.11.1"}/001/{kodeUrutDesa}/{form.tahunAnggaran || "2026"}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Prefix No. SPPD
            </Label>
            <Input
              value={form.prefixNoSppd}
              onChange={(e) => updateField("prefixNoSppd", e.target.value)}
              placeholder="000.1.2.3"
              className="h-11 rounded-xl bg-white border-stone-200 font-mono text-xs font-bold"
            />
            <p className="text-[10px] text-stone-500 font-mono">
              Preview: {form.prefixNoSppd || "000.1.2.3"}/001/{kodeUrutDesa}/{form.tahunAnggaran || "2026"}
            </p>
          </div>
        </div>
      </section>

      {/* BAGIAN 2: PENGATURAN CETAK SURAT TUGAS (ST) */}
      <section className="p-5 sm:p-6 rounded-3xl bg-[#F7F9F8] shadow-[6px_6px_14px_#c8c4be,-6px_-6px_14px_#ffffff] border border-white/70 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-300/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F7F9F8] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 flex items-center justify-center text-sky-700 shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-black uppercase text-slate-900 tracking-wider font-condensed">
                2. Pengaturan Cetak SURAT TUGAS (ST)
              </h4>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Atur daftar isian &quot;Dasar&quot; (Perbup, Perdes APBDes, APBDes Perubahan) &amp; poin &quot;Untuk&quot;.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddDasar}
            className="h-9 rounded-xl border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-[11px] font-bold gap-1 shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Dasar
          </Button>
        </div>

        <div className="space-y-3">
          <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
            Daftar Isian &quot;Dasar&quot; Surat Tugas
          </Label>
          {form.dasarItems.map((item, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <div className="h-9 w-8 rounded-lg bg-emerald-950 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}.
              </div>
              <Textarea
                value={item}
                onChange={(e) => handleDasarChange(idx, e.target.value)}
                rows={2}
                placeholder={`Isian dasar poin ${idx + 1}...`}
                className="flex-1 rounded-xl bg-white border-stone-200 text-xs font-medium leading-relaxed"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleRemoveDasar(idx)}
                disabled={form.dasarItems.length <= 1}
                title="Hapus poin dasar"
                className="h-9 w-9 rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 shrink-0 mt-0.5 disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

        <div className="space-y-3 pt-2 border-t border-stone-200/70">
          <div className="flex items-center justify-between">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Poin Penutup &quot;Untuk&quot; (Poin 2 dst. setelah maksud tugas)
            </Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleAddUntuk}
              className="h-8 rounded-lg text-[10px] font-bold text-emerald-700 hover:bg-emerald-50 gap-1"
            >
              <Plus className="h-3 w-3" /> Tambah Poin
            </Button>
          </div>
          {form.untukPenutupItems.map((item, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <div className="h-9 w-8 rounded-lg bg-stone-200 text-slate-700 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 2}.
              </div>
              <Input
                value={item}
                onChange={(e) => handleUntukChange(idx, e.target.value)}
                placeholder={`Redaksi poin ${idx + 2}...`}
                className="flex-1 h-9 rounded-xl bg-white border-stone-200 text-xs font-medium"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleRemoveUntuk(idx)}
                disabled={form.untukPenutupItems.length <= 1}
                className="h-9 w-9 rounded-xl text-rose-600 hover:bg-rose-50 shrink-0 disabled:opacity-30"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* BAGIAN 3: PENGATURAN CETAK SURAT PERJALANAN DINAS (SPD) */}
      <section className="p-5 sm:p-6 rounded-3xl bg-[#F7F9F8] shadow-[6px_6px_14px_#c8c4be,-6px_-6px_14px_#ffffff] border border-white/70 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-stone-300/40">
          <div className="w-10 h-10 rounded-2xl bg-[#F7F9F8] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 flex items-center justify-center text-amber-700 shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-black uppercase text-slate-900 tracking-wider font-condensed">
              3. Pengaturan Cetak SURAT PERJALANAN DINAS (SPD)
            </h4>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Atur Pembebanan Anggaran (Poin 9) serta isian standar lembar SPD.
            </p>
          </div>
        </div>

        {/* Highlight Box: Poin 9 Pembebanan Anggaran */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-3">
          <div className="flex items-center gap-2 text-emerald-900">
            <Printer className="h-4 w-4 text-emerald-700" />
            <span className="text-[11px] font-black uppercase tracking-wider">
              Poin 9 — Pembebanan Anggaran
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-[10px] font-bold uppercase text-emerald-900/80">
                9. Pembebanan Anggaran
              </Label>
              <Input
                value={form.pembebananAnggaran}
                onChange={(e) => updateField("pembebananAnggaran", e.target.value)}
                placeholder="APBDes Desa Gandrungmangu 2026"
                className="h-10 rounded-xl bg-white border-emerald-200 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-bold uppercase text-emerald-900/80">
                9a. Instansi
              </Label>
              <Input
                value={form.pembebananInstansi}
                onChange={(e) => updateField("pembebananInstansi", e.target.value)}
                placeholder="Pemerintah Desa Gandrungmangu"
                className="h-10 rounded-xl bg-white border-emerald-200 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-bold uppercase text-emerald-900/80">
                9b. Akun / Mata Anggaran
              </Label>
              <Input
                value={form.pembebananAkun}
                onChange={(e) => updateField("pembebananAkun", e.target.value)}
                placeholder="Belanja Perjalanan Dinas"
                className="h-10 rounded-xl bg-white border-emerald-200 text-xs font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Rincian Standar SPD Lainnya */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Poin 1 — Pejabat Berwenang Pemberi Perintah
            </Label>
            <Input
              value={form.pejabatPemberiPerintah}
              onChange={(e) => updateField("pejabatPemberiPerintah", e.target.value)}
              placeholder="Kepala Desa Gandrungmangu"
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Poin 3c — Tingkat Biaya Perjalanan Dinas
            </Label>
            <Input
              value={form.tingkatBiaya}
              onChange={(e) => updateField("tingkatBiaya", e.target.value)}
              placeholder="-"
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Poin 5 — Alat Angkut Default
            </Label>
            <Input
              value={form.alatAngkut}
              onChange={(e) => updateField("alatAngkut", e.target.value)}
              placeholder="Kendaraan Pribadi / Umum"
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Poin 6a — Tempat Berangkat / Kedudukan (Hal. 1 &amp; 2)
            </Label>
            <Input
              value={form.tempatBerangkat}
              onChange={(e) => updateField("tempatBerangkat", e.target.value)}
              placeholder="Desa Gandrungmangu"
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Poin 10 — Keterangan Lain-lain Default
            </Label>
            <Input
              value={form.keteranganLain}
              onChange={(e) => updateField("keteranganLain", e.target.value)}
              placeholder="-"
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
                Default Lembar ke
              </Label>
              <Input
                value={form.defaultLembarKe}
                onChange={(e) => updateField("defaultLembarKe", e.target.value)}
                placeholder="Kosong / 1"
                className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
                Default Kode No
              </Label>
              <Input
                value={form.defaultKodeNo}
                onChange={(e) => updateField("defaultKodeNo", e.target.value)}
                placeholder="Kosong / Kode"
                className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
              />
            </div>
          </div>
        </div>
      </section>

      {/* BAGIAN 4: PENANDATANGAN & OPSI LANJUTAN */}
      <section className="p-5 sm:p-6 rounded-3xl bg-[#F7F9F8] shadow-[6px_6px_14px_#c8c4be,-6px_-6px_14px_#ffffff] border border-white/70 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-stone-300/40">
          <div className="w-10 h-10 rounded-2xl bg-[#F7F9F8] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 flex items-center justify-center text-indigo-700 shrink-0">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-black uppercase text-slate-900 tracking-wider font-condensed">
              4. Penandatangan &amp; Kondisi Khusus (Plt. / Pj. / a.n.)
            </h4>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Sesuaikan jika penandatangan sedang dijabat Plt./Pj. Kepala Desa atau a.n. Sekretaris Desa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Tempat Dikeluarkan Surat
            </Label>
            <Input
              value={form.tempatDikeluarkan}
              onChange={(e) => updateField("tempatDikeluarkan", e.target.value)}
              placeholder="Gandrungmangu"
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Label Jabatan Penandatangan
            </Label>
            <Input
              value={form.jabatanPenandatangan}
              onChange={(e) => updateField("jabatanPenandatangan", e.target.value)}
              placeholder="Kepala Desa Gandrungmangu,"
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
              Nama Penandatangan (Opsional)
            </Label>
            <Input
              value={form.namaPenandatanganOverride}
              onChange={(e) => updateField("namaPenandatanganOverride", e.target.value)}
              placeholder={`Otomatis: ${identity.namaKepalaDesa}`}
              className="h-10 rounded-xl bg-white border-stone-200 text-xs font-semibold"
            />
            <p className="text-[10px] text-stone-500">
              Kosongkan untuk otomatis memakai Nama Kepala Desa di /manajemen/settings.
            </p>
          </div>
        </div>

        {/* Collapsible Advanced Section */}
        <div className="pt-2 border-t border-stone-200/70">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex items-center justify-between w-full py-2 text-left text-xs font-bold text-slate-700 hover:text-emerald-800 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Opsi Lanjutan: Teks Verifikasi &amp; Perhatian Halaman 2 SPD
            </span>
            {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-1 gap-4 pt-3">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
                  Kotak IV Kanan — Teks Verifikasi Perjalanan
                </Label>
                <Textarea
                  value={form.teksVerifikasiHal2}
                  onChange={(e) => updateField("teksVerifikasiHal2", e.target.value)}
                  rows={3}
                  className="rounded-xl bg-white border-stone-200 text-xs leading-relaxed"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-stone-600 tracking-wider">
                  Kotak VI — Teks Perhatian
                </Label>
                <Textarea
                  value={form.teksPerhatianHal2}
                  onChange={(e) => updateField("teksPerhatianHal2", e.target.value)}
                  rows={3}
                  className="rounded-xl bg-white border-stone-200 text-xs leading-relaxed"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ACTION BAR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleResetDefault}
          disabled={isSaving}
          className="h-12 px-5 rounded-2xl border-stone-300 bg-white hover:bg-stone-100 text-slate-700 font-condensed font-extrabold uppercase text-xs tracking-wider gap-2"
        >
          <RotateCcw className="h-4 w-4" /> Reset ke Bawaan
        </Button>

        <Button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="h-12 px-8 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-condensed font-black uppercase text-xs sm:text-sm tracking-wider shadow-md gap-2 cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" /> Simpan Pengaturan SPPD
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

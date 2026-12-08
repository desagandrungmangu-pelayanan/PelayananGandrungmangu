"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useUser, useDoc, useFirestore, useMemoFirebase, useAuth, updateDocCache } from "@/firebase"
import { doc, setDoc, serverTimestamp } from "firebase/firestore"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  DEFAULT_VILLAGE_IDENTITY,
  setCachedVillageIdentity,
  useVillageIdentity,
  type VillageIdentityInfo,
} from "@/lib/village-identity"
import {
  ImagePlus,
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
  ArrowLeft,
  AlertCircle,
  LogOut,
  FolderOpen,
  ExternalLink,
  Zap,
  Building2,
  Mail,
  Phone,
  MapPin,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function SettingsPage() {
  const { user, isUserLoading: isAuthLoading } = useUser()
  const auth = useAuth()
  const router = useRouter()
  const db = useFirestore()
  const { toast } = useToast()

  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const [localPreview, setLocalPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form states: Identitas & Kontak Resmi Pemerintah Desa (Sinkron dengan /admin/settings)
  const { identity: villageIdentity, isLoading: isIdentityLoading, docRef: identityDocRef } = useVillageIdentity()
  const [identityForm, setIdentityForm] = useState<VillageIdentityInfo>(DEFAULT_VILLAGE_IDENTITY)

  const handleIdentityChange = (field: keyof VillageIdentityInfo, value: string) => {
    setIdentityForm((prev) => ({ ...prev, [field]: value }))
  }

  useEffect(() => {
    if (villageIdentity) {
      setIdentityForm(villageIdentity)
    }
  }, [villageIdentity])

  // Form states: Folder Google Drive (Global — 4 modul aktif Manajemen)
  const [kegiatanId, setKegiatanId] = useState("")
  const [spjId, setSpjId] = useState("")
  const [phId, setPhId] = useState("")
  const [agendaFolderId, setAgendaFolderId] = useState("")

  // GLOBAL SETTINGS: Read shared village settings document from Firestore (real-time)
  const villageSettingsRef = useMemoFirebase(() => {
    if (!db) return null
    return doc(db, "settings", "village")
  }, [db])

  const { data: villageData, isLoading: isDataLoading } = useDoc(villageSettingsRef, { realtime: true })

  // Populate data when loaded from Firestore
  useEffect(() => {
    if (villageData) {
      setLocalPreview(villageData.logoBase64 ?? null)
      setKegiatanId(villageData.kegiatanFolderId || "")
      setSpjId(villageData.spjFolderId || "")
      setPhId(villageData.produkHukumFolderId || "")
      setAgendaFolderId(villageData.agendaFolderId || "")
    }
  }, [villageData])

  // Helper: Extraksi ID Folder dari URL utuh jika pengguna memasukkan link Drive
  const extractFolderId = (input: string): string => {
    if (!input) return ""
    const trimmed = input.trim()
    const match = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/)
    if (match) return match[1]
    const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/)
    if (idParamMatch) return idParamMatch[1]
    return trimmed.split("?")[0].split("#")[0]
  }

  // Handle Logo Upload
  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 800 * 1024) {
      toast({
        variant: "destructive",
        title: "File Terlalu Besar",
        description: "Maksimal ukuran logo adalah 800 KB."
      })
      return
    }

    setIsUploadingLogo(true)
    const reader = new FileReader()
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string
        setLocalPreview(base64)

        if (db) {
          const logoPayload = {
            logoBase64: base64,
            updatedAt: new Date().toISOString(),
            updatedBy: user?.uid || "admin"
          }
          await setDoc(doc(db, "settings", "village"), logoPayload, { merge: true })
          updateDocCache("settings/village", { ...(villageData || {}), ...logoPayload })
        }

        toast({
          title: "Logo Berhasil Disimpan",
          description: "Logo Pemerintah Desa telah diperbarui pada seluruh dokumen dan kop surat."
        })
      } catch (err: any) {
        console.error("Save logo error:", err)
        toast({
          variant: "destructive",
          title: "Gagal Menyimpan Logo",
          description: "Terjadi kesalahan saat menyimpan logo ke database."
        })
      } finally {
        setIsUploadingLogo(false)
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
    }
    reader.readAsDataURL(file)
  }

  // Handle Remove Logo
  const removeLogo = async () => {
    if (!db) return
    try {
      setLocalPreview(null)
      const clearPayload = {
        logoBase64: null,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || "admin"
      }
      await setDoc(doc(db, "settings", "village"), clearPayload, { merge: true })
      updateDocCache("settings/village", { ...(villageData || {}), ...clearPayload })

      toast({
        title: "Logo Dihapus",
        description: "Sistem akan kembali menggunakan logo standar."
      })
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Gagal Menghapus Logo",
        description: e.message
      })
    }
  }

  // Handle Save All Settings (Tombol Simpan Utama)
  const handleSaveAllSettings = async () => {
    if (!db) {
      toast({
        variant: "destructive",
        title: "Koneksi Belum Siap",
        description: "Layanan database belum terhubung. Silakan muat ulang halaman."
      })
      return
    }

    if (!user) {
      toast({
        variant: "destructive",
        title: "Akses Ditolak",
        description: "Sesi login belum terverifikasi. Silakan login kembali dengan akun pengelola desa."
      })
      return
    }

    setIsSaving(true)

    try {
      const finalKegiatan = extractFolderId(kegiatanId)
      const finalSpj = extractFolderId(spjId)
      const finalPh = extractFolderId(phId)
      const finalAgenda = extractFolderId(agendaFolderId)

      const nextIdentity: VillageIdentityInfo = {
        ...identityForm,
        namaDesa: identityForm.namaDesa.trim() || DEFAULT_VILLAGE_IDENTITY.namaDesa,
        sebutanDesa: identityForm.sebutanDesa.trim() || DEFAULT_VILLAGE_IDENTITY.sebutanDesa,
        kodeDesa: identityForm.kodeDesa.trim(),
        kodeSuratDesa: identityForm.kodeSuratDesa.trim(),
        kodePos: identityForm.kodePos.trim() || DEFAULT_VILLAGE_IDENTITY.kodePos,
        teleponDesa: identityForm.teleponDesa.trim(),
        whatsappSiaga: identityForm.whatsappSiaga.trim(),
        emailDesa: identityForm.emailDesa.trim(),
        alamatSingkatDesa: identityForm.alamatSingkatDesa.trim(),
        websiteDesa: identityForm.websiteDesa.trim(),
        jamLayanan: identityForm.jamLayanan.trim(),
        alamatDesa: identityForm.alamatDesa.trim() || DEFAULT_VILLAGE_IDENTITY.alamatDesa,
      }

      const payload = {
        logoBase64: localPreview,
        namaDesa: `${nextIdentity.sebutanDesa} ${nextIdentity.namaDesa}`.trim(),
        namaKecamatan: nextIdentity.namaKecamatan ? `Kecamatan ${nextIdentity.namaKecamatan}` : "Kecamatan Gandrungmangu",
        namaKabupaten: nextIdentity.namaKabupaten ? `Kabupaten ${nextIdentity.namaKabupaten}` : "Kabupaten Cilacap",
        alamatKantor: nextIdentity.alamatDesa,
        kodePos: nextIdentity.kodePos,
        emailDesa: nextIdentity.emailDesa,
        teleponDesa: nextIdentity.teleponDesa,

        kegiatanFolderId: finalKegiatan,
        spjFolderId: finalSpj,
        produkHukumFolderId: finalPh,
        agendaFolderId: finalAgenda,

        updatedBy: user.uid,
        updatedAt: new Date().toISOString()
      }

      await setDoc(doc(db, "settings", "village"), payload, { merge: true })
      updateDocCache("settings/village", { ...(villageData || {}), ...payload })

      if (identityDocRef) {
        await setDoc(identityDocRef, { ...nextIdentity, updatedAt: serverTimestamp() }, { merge: true })
        setCachedVillageIdentity(nextIdentity)
        updateDocCache("villageProfile/identitas", { ...nextIdentity, updatedAt: new Date().toISOString() })
      }
      setIdentityForm(nextIdentity)

      // Sinkronkan kembali state lokal dengan format ID bersih
      setKegiatanId(finalKegiatan)
      setSpjId(finalSpj)
      setPhId(finalPh)
      setAgendaFolderId(finalAgenda)

      toast({
        title: "Pengaturan Berhasil Disimpan!",
        description: "Identitas desa, logo, dan seluruh Folder Google Drive Manajemen telah tersimpan."
      })
    } catch (error: any) {
      console.error("Save settings error:", error)
      let errMsg = "Terjadi kesalahan saat menyimpan pengaturan."
      if (error?.code === "permission-denied" || error?.message?.includes("permission")) {
        errMsg = "Izin ditolak: Pastikan akun Anda memiliki akses admin manajemen desa."
      }
      toast({
        variant: "destructive",
        title: "Gagal Menyimpan Pengaturan",
        description: errMsg
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle Logout
  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("isAdmin")
        sessionStorage.removeItem("adminEmail")
        sessionStorage.removeItem("adminRole")
        localStorage.removeItem("isAdmin")
        localStorage.removeItem("adminEmail")
      }
      if (auth) {
        await auth.signOut()
      }
      router.replace("/manajemen/login")
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      setIsLoggingOut(false)
    }
  }

  if (isAuthLoading || isDataLoading || isIdentityLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#ECE8E1]">
        <div className="text-center space-y-4 p-8 rounded-3xl bg-[#ECE8E1] shadow-[8px_8px_20px_#c8c4be,-8px_-8px_20px_#ffffff] border border-white/80">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-800 mx-auto" />
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-700">Memuat Pengaturan Sistem...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8 p-4 md:p-8 max-w-5xl mx-auto pb-32 font-sans bg-[#ECE8E1] min-h-screen">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-[2.5rem] bg-[#ECE8E1] shadow-[6px_6px_16px_#c8c4be,-6px_-6px_16px_#ffffff] border border-white/70">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="rounded-2xl h-11 w-11 bg-[#ECE8E1] text-slate-800 shadow-[3px_3px_7px_#c8c4be,-3px_-3px_7px_#ffffff] border border-white/70 hover:bg-[#e4e0d9] active:scale-95 transition-all"
          >
            <Link href="/manajemen/dashboard">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 uppercase tracking-tight">
              Pengaturan Sistem Desa
            </h1>
            <p className="text-xs text-slate-600 font-medium">
              Konfigurasi identitas desa, logo kop surat, dan folder penyimpanan Google Drive manajemen
            </p>
          </div>
        </div>

        {/* Action Button Simpan di Atas */}
        <Button
          onClick={handleSaveAllSettings}
          disabled={isSaving}
          className="h-11 px-6 gap-2 font-bold uppercase tracking-wider bg-emerald-800 hover:bg-emerald-900 text-white rounded-2xl shadow-[4px_4px_10px_#c8c4be,-4px_-4px_10px_#ffffff] border border-white/40 active:scale-95 transition-all"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isSaving ? "Menyimpan..." : "Simpan Pengaturan"}
        </Button>
      </header>

      <div className="grid gap-8">
        {/* 1. Logo & Identitas Kop Surat */}
        <Card className="rounded-[2.5rem] bg-[#ECE8E1] shadow-[8px_8px_20px_#c8c4be,-8px_-8px_20px_#ffffff] border border-white/80 overflow-hidden">
          <CardHeader className="bg-[#111211] text-white p-6 sm:p-7 border-b border-white/10">
            <CardTitle className="text-lg font-extrabold uppercase tracking-tight text-amber-300 flex items-center gap-2.5">
              <Building2 className="h-5 w-5 text-amber-300" />
              Identitas & Logo Pemerintah Desa
            </CardTitle>
            <CardDescription className="text-xs text-slate-300">
              Logo dan nama instansi ini otomatis terintegrasi pada Kop Surat seluruh naskah dinas, dokumen penunjang, dan laporan PDF desa.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 sm:p-8 space-y-7">
            {/* Logo Section */}
            <div className="flex flex-col sm:flex-row items-center gap-6 p-6 rounded-3xl bg-[#ECE8E1] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40">
              <div
                className="relative h-28 w-28 rounded-2xl flex items-center justify-center bg-[#ECE8E1] shadow-[3px_3px_8px_#c8c4be,-3px_-3px_8px_#ffffff] border border-white/80 hover:bg-[#e4e0d9] cursor-pointer overflow-hidden transition-all shrink-0"
                onClick={() => fileInputRef.current?.click()}
                title="Klik untuk memilih logo"
              >
                {localPreview ? (
                  <Image src={localPreview} alt="Logo Desa" fill className="object-contain p-2" unoptimized />
                ) : (
                  <div className="text-center p-2">
                    <ImagePlus className="h-6 w-6 text-slate-400 mx-auto mb-1" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Unggah Logo</span>
                  </div>
                )}
                {isUploadingLogo && (
                  <div className="absolute inset-0 bg-[#ECE8E1]/85 backdrop-blur-xs flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-emerald-800" />
                  </div>
                )}
              </div>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleLogoChange} />

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2.5">
                  <h4 className="text-sm font-extrabold uppercase text-slate-900">Logo Resmi Desa (Format PNG / JPG)</h4>
                  {localPreview ? (
                    <Badge variant="outline" className="text-[10px] bg-[#ECE8E1] text-emerald-800 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" /> Terpasang
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] bg-[#ECE8E1] text-amber-700 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      <AlertCircle className="h-3 w-3 mr-1 text-amber-500" /> Default
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Disarankan format transparan PNG berresolusi tajam dengan ukuran maksimal 800 KB. Logo akan langsung tampil di sidebar dan header dokumen PDF.
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingLogo}
                    className="h-9 px-4 rounded-xl text-xs font-bold uppercase bg-[#ECE8E1] shadow-[2px_2px_6px_#c8c4be,-2px_-2px_6px_#ffffff] border border-white/80 hover:bg-[#e4e0d9] text-slate-800 active:scale-95 transition-all"
                  >
                    <ImagePlus className="h-3.5 w-3.5 mr-1.5" /> Ganti Logo
                  </Button>
                  {localPreview && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeLogo}
                      className="h-9 px-4 rounded-xl text-xs font-bold uppercase bg-[#ECE8E1] shadow-[2px_2px_6px_#c8c4be,-2px_-2px_6px_#ffffff] border border-white/80 text-rose-600 hover:text-rose-700 hover:bg-rose-50/50 active:scale-95 transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Hapus Logo
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Identitas & Kontak Resmi Pemerintah Desa (Sama dengan /admin/settings Bagian 1) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-stone-300/60 pb-2.5">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-800">
                    1. Identitas &amp; Kontak Resmi Pemerintah Desa
                  </h3>
                </div>
                <Badge variant="outline" className="text-[10px] bg-white/80 text-emerald-800 border-emerald-200 font-bold">
                  Sinkron dengan /admin/settings
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Nama Desa *</Label>
                  <Input
                    value={identityForm.namaDesa}
                    onChange={(e) => handleIdentityChange("namaDesa", e.target.value)}
                    placeholder="Gandrungmangu"
                    required
                    className="bg-white font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Sebutan Wilayah Desa</Label>
                  <Input
                    value={identityForm.sebutanDesa}
                    onChange={(e) => handleIdentityChange("sebutanDesa", e.target.value)}
                    placeholder="Desa / Kelurahan"
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Kode Wilayah Desa (Kemendagri)</Label>
                  <Input
                    value={identityForm.kodeDesa}
                    onChange={(e) => handleIdentityChange("kodeDesa", e.target.value)}
                    placeholder="33.01.10.2005"
                    className="bg-white font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Kode Urut Desa (Format Nomor Surat)</Label>
                  <Input
                    value={identityForm.kodeSuratDesa}
                    onChange={(e) => handleIdentityChange("kodeSuratDesa", e.target.value)}
                    placeholder="05"
                    className="bg-white font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Kode Pos</Label>
                  <Input
                    value={identityForm.kodePos}
                    onChange={(e) => handleIdentityChange("kodePos", e.target.value)}
                    placeholder="53254"
                    className="bg-white font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Telepon Kantor Desa</Label>
                  <Input
                    value={identityForm.teleponDesa}
                    onChange={(e) => handleIdentityChange("teleponDesa", e.target.value)}
                    placeholder="0822-2548-3566"
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">No. WhatsApp Siaga Desa (Format 628...)</Label>
                  <Input
                    value={identityForm.whatsappSiaga}
                    onChange={(e) => handleIdentityChange("whatsappSiaga", e.target.value)}
                    placeholder="6282225483566"
                    className="bg-white font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Email Resmi Desa</Label>
                  <Input
                    value={identityForm.emailDesa}
                    onChange={(e) => handleIdentityChange("emailDesa", e.target.value)}
                    placeholder="gandrungmangu.gandrungmangu@gmail.com"
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-bold text-slate-700">Alamat Singkat Balai Desa (Tampil di Beranda)</Label>
                  <Input
                    value={identityForm.alamatSingkatDesa}
                    onChange={(e) => handleIdentityChange("alamatSingkatDesa", e.target.value)}
                    placeholder="Jalan H. Ibrahim Nomor 01 Gandrungmangu"
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Website Resmi Desa</Label>
                  <Input
                    value={identityForm.websiteDesa}
                    onChange={(e) => handleIdentityChange("websiteDesa", e.target.value)}
                    placeholder="https://gandrungmangu.desa.id"
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Jam Pelayanan Kantor</Label>
                  <Input
                    value={identityForm.jamLayanan}
                    onChange={(e) => handleIdentityChange("jamLayanan", e.target.value)}
                    placeholder="Senin - Jumat, 08.00 - 16.00 WIB"
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                  <Label className="text-xs font-bold text-slate-700">Alamat Lengkap Kantor Desa (Digunakan pada Kop, Surat &amp; Footer Website) *</Label>
                  <Textarea
                    rows={2}
                    value={identityForm.alamatDesa}
                    onChange={(e) => handleIdentityChange("alamatDesa", e.target.value)}
                    placeholder="Jalan H. Ibrahim Nomor 01 Gandrungmangu, Kec. Gandrungmangu, Kabupaten Cilacap, Jawa Tengah 53254"
                    required
                    className="bg-white"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Folder Google Drive (Pusat Arsip Digital) */}
        <Card className="rounded-[2.5rem] bg-[#ECE8E1] shadow-[8px_8px_20px_#c8c4be,-8px_-8px_20px_#ffffff] border border-white/80 overflow-hidden">
          <CardHeader className="bg-[#111211] text-white p-6 sm:p-7 border-b border-white/10">
            <CardTitle className="text-lg font-extrabold uppercase tracking-tight text-amber-300 flex items-center gap-2.5">
              <FolderOpen className="h-5 w-5 text-amber-300" />
              Folder Google Drive (Pusat Arsip Manajemen)
            </CardTitle>
            <CardDescription className="text-xs text-slate-300">
              Masukkan ID Folder atau tempel link URL Google Drive lengkap. Sistem otomatis mengenali dan menghubungkannya ke modul masing-masing.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 sm:p-8 space-y-6">
            {/* Grid Folder */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Folder Kegiatan */}
              <div className="p-5 rounded-3xl bg-[#ECE8E1] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-extrabold uppercase text-slate-800">
                    Folder Dokumentasi Kegiatan
                  </Label>
                  {kegiatanId.trim() ? (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-emerald-800 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" /> Terintegrasi
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-slate-500 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      Belum Diatur
                    </Badge>
                  )}
                </div>
                <Input
                  placeholder="ID / Link Google Drive..."
                  value={kegiatanId}
                  onChange={(e) => setKegiatanId(e.target.value)}
                  className="h-11 rounded-2xl bg-[#ECE8E1] shadow-[inset_1px_1px_3px_#c8c4be,inset_-1px_-1px_3px_#ffffff] border border-stone-300/60 text-xs font-mono font-bold text-slate-900"
                />
                <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-600 font-medium">
                  <span>Modul: Kegiatan Desa (Foto & Berkas)</span>
                  {kegiatanId.trim() && (
                    <a
                      href={`https://drive.google.com/drive/folders/${extractFolderId(kegiatanId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 font-extrabold"
                    >
                      <ExternalLink className="h-3 w-3" /> Buka Drive
                    </a>
                  )}
                </div>
              </div>

              {/* Folder SPJ Desa */}
              <div className="p-5 rounded-3xl bg-[#ECE8E1] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-extrabold uppercase text-slate-800">
                    Folder Arsip SPJ Desa
                  </Label>
                  {spjId.trim() ? (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-emerald-800 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" /> Terintegrasi
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-slate-500 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      Belum Diatur
                    </Badge>
                  )}
                </div>
                <Input
                  placeholder="ID / Link Google Drive..."
                  value={spjId}
                  onChange={(e) => setSpjId(e.target.value)}
                  className="h-11 rounded-2xl bg-[#ECE8E1] shadow-[inset_1px_1px_3px_#c8c4be,inset_-1px_-1px_3px_#ffffff] border border-stone-300/60 text-xs font-mono font-bold text-slate-900"
                />
                <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-600 font-medium">
                  <span>Modul: Arsip Dokumen SPJ APBDes</span>
                  {spjId.trim() && (
                    <a
                      href={`https://drive.google.com/drive/folders/${extractFolderId(spjId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 font-extrabold"
                    >
                      <ExternalLink className="h-3 w-3" /> Buka Drive
                    </a>
                  )}
                </div>
              </div>

              {/* Folder Produk Hukum */}
              <div className="p-5 rounded-3xl bg-[#ECE8E1] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-extrabold uppercase text-slate-800">
                    Folder Produk Hukum (Perdes/Perkades)
                  </Label>
                  {phId.trim() ? (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-emerald-800 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" /> Terintegrasi
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-slate-500 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      Belum Diatur
                    </Badge>
                  )}
                </div>
                <Input
                  placeholder="ID / Link Google Drive..."
                  value={phId}
                  onChange={(e) => setPhId(e.target.value)}
                  className="h-11 rounded-2xl bg-[#ECE8E1] shadow-[inset_1px_1px_3px_#c8c4be,inset_-1px_-1px_3px_#ffffff] border border-stone-300/60 text-xs font-mono font-bold text-slate-900"
                />
                <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-600 font-medium">
                  <span>Modul: Arsip Perdes & Perkades</span>
                  {phId.trim() && (
                    <a
                      href={`https://drive.google.com/drive/folders/${extractFolderId(phId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 font-extrabold"
                    >
                      <ExternalLink className="h-3 w-3" /> Buka Drive
                    </a>
                  )}
                </div>
              </div>

              {/* Folder Undangan & Agenda */}
              <div className="p-5 rounded-3xl bg-[#ECE8E1] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-extrabold uppercase text-slate-800">
                    Folder Berkas Undangan & Agenda Desa
                  </Label>
                  {agendaFolderId.trim() ? (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-emerald-800 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" /> Terintegrasi
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[9px] bg-[#ECE8E1] text-slate-500 border-white/80 shadow-[2px_2px_5px_#c8c4be,-2px_-2px_5px_#ffffff]">
                      Belum Diatur
                    </Badge>
                  )}
                </div>
                <Input
                  placeholder="ID / Link Google Drive..."
                  value={agendaFolderId}
                  onChange={(e) => setAgendaFolderId(e.target.value)}
                  className="h-11 rounded-2xl bg-[#ECE8E1] shadow-[inset_1px_1px_3px_#c8c4be,inset_-1px_-1px_3px_#ffffff] border border-stone-300/60 text-xs font-mono font-bold text-slate-900"
                />
                <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-600 font-medium">
                  <span>Modul: Input Agenda Surat Masuk / Undangan Masuk</span>
                  {agendaFolderId.trim() && (
                    <a
                      href={`https://drive.google.com/drive/folders/${extractFolderId(agendaFolderId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 font-extrabold"
                    >
                      <ExternalLink className="h-3 w-3" /> Buka Drive
                    </a>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tombol Simpan Utama Bagian Bawah */}
        <div className="flex justify-end">
          <Button
            onClick={handleSaveAllSettings}
            disabled={isSaving}
            className="w-full sm:w-auto h-12 px-8 font-extrabold uppercase tracking-wider rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white shadow-[6px_6px_14px_#c8c4be,-6px_-6px_14px_#ffffff] border border-white/70 active:scale-95 text-xs transition-all"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
            {isSaving ? "Menyimpan Konfigurasi..." : "Simpan Semua Pengaturan Sistem"}
          </Button>
        </div>

        {/* 4. Informasi Akun Aparatur & Logout */}
        <Card className="rounded-[2.5rem] bg-[#ECE8E1] shadow-[8px_8px_20px_#c8c4be,-8px_-8px_20px_#ffffff] border border-white/80 overflow-hidden">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Akun Login Pengelola Saat Ini:</p>
                <p className="text-sm font-black text-slate-900 font-mono">{user?.email || "Admin Lokal Terotorisasi"}</p>
                <p className="text-xs text-slate-600 mt-0.5">Sesi aktif pada Sistem Manajemen Operasional Desa Gandrungmangu</p>
              </div>
              <Button
                variant="destructive"
                className="h-11 px-6 gap-2 font-bold uppercase rounded-2xl shrink-0 bg-rose-600 hover:bg-rose-700 text-white shadow-[4px_4px_10px_#c8c4be,-4px_-4px_10px_#ffffff] active:scale-95 transition-all"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                Keluar Sistem
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

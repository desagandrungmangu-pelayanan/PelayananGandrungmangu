'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useCollection, useDoc, useMemoFirebase, updateDocCache, invalidateCollectionCache } from '@/firebase';
import {
  collection,
  query,
  orderBy,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { uploadToCloudinary } from '@/lib/upload-cloudinary';
import {
  PetaKebencanaanConfig,
  RisikoBencanaItem,
  TempatEvakuasiItem,
  KontakDaruratItem,
  SopBencanaItem
} from '@/lib/types';
import {
  AlertTriangle,
  Map,
  ShieldAlert,
  PhoneCall,
  BookOpen,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Save,
  Loader2,
  Sparkles,
  CheckCircle2,
  Image as ImageIcon,
  Search,
  X,
  MapPin,
  Users,
  Eye,
  Layers,
  LifeBuoy
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

// ─── DEFAULT SEED DATA DESA GANDRUNGMANGU ───
export const SEED_PETA_KEBENCANAAN: PetaKebencanaanConfig = {
  judulPeta: 'Peta Tematik Kerawanan Bencana & Jalur Evakuasi Warga Desa Gandrungmangu',
  gambarPetaUrl: '/images/peta-kebencanaan-gandrungmangu.jpg',
  deskripsiNarasi: `Peta mitigasi kebencanaan ini disusun secara partisipatif bersama Pemerintah Desa Gandrungmangu, BPD, dan Tim Siaga Bencana Desa (TSBD) Kecamatan Gandrungmangu.

Peta ini memetakan secara detail zona kerawanan banjir genangan limpasan sungai di kawasan dataran rendah Dusun Tambangan, ancaman angin puting beliung di koridor persawahan terbuka Dusun Bojong, serta titik aman jalur evakuasi menuju 3 Tempat Evakuasi Sementara (TES) resmi desa. Setiap warga diimbau mengenali rute evakuasi terdekat dari tempat tinggal masing-masing.`,
  tanggalUpdate: 'Oktober 2026',
  legenda: [
    { label: 'Zona Merah', warna: '#ef4444', deskripsi: 'Daerah Rawan Banjir Limpasan Saluran & Genangan Air Sawah' },
    { label: 'Zona Kuning', warna: '#eab308', deskripsi: 'Daerah Waspada Hembusan Angin Kencang / Puting Beliung' },
    { label: 'Jalur Hijau', warna: '#10b981', deskripsi: 'Rute Utama Jalur Evakuasi Cepat (Bebas Hambatan & Terang)' },
    { label: 'Titik Kumpul (TES)', warna: '#3b82f6', deskripsi: 'Tempat Evakuasi Sementara & Posko Logistik Kesehatan' }
  ]
};

export const SEED_RISIKO_BENCANA: RisikoBencanaItem[] = [
  {
    jenisBencana: 'Banjir Luapan / Genangan Saluran',
    lokasiRawan: 'Dusun Tambangan (RT 01, 02, 03 / RW 01)',
    musimPemicu: 'Puncak Musim Hujan (Desember - Februari) curah hujan > 100mm/hari',
    dampakPotensial: 'Tergenangnya 35 Ha sawah padi siap panen, 24 rumah dataran rendah kemasukan air 30-50 cm, akses jalan terhambat.',
    rekomendasiMitigasi: 'Normalisasi sedimentasi saluran pembuang, siaga mesin pompa alkon desa, peninggian tanggul karung pasir, posko pantau debit air sungai.',
    tingkatRisiko: 'Tinggi'
  },
  {
    jenisBencana: 'Angin Puting Beliung / Badai Kencang',
    lokasiRawan: 'Dusun Bojong (RT 01 - 04 / RW 03 & RW 04)',
    musimPemicu: 'Masa Pancaroba & Awal Musim Hujan (Oktober - November)',
    dampakPotensial: 'Kerusakan atap rumah warga, dahan pohon besar tumbang memutus jaringan listrik dan menghalangi jalan poros desa.',
    rekomendasiMitigasi: 'Pemangkasan rutin dahan pohon lapuk/rimbun di pinggir jalan, perkuatan struktur rangka atap bangunan, kesiagaan gergaji mesin (chainsaw) Linmas.',
    tingkatRisiko: 'Sedang'
  },
  {
    jenisBencana: 'Kekeringan & Defisit Air Bersih Warga',
    lokasiRawan: 'Dusun Gandrungmangu (RT 03 & 04 / RW 02)',
    musimPemicu: 'Puncak Kemarau Panjang (Juli - September) saat tidak hujan > 45 hari',
    dampakPotensial: 'Surutnya air sumur gali warga untuk konsumsi dan MCK, ancaman puso bagi tanaman palawija lahan tadah hujan.',
    rekomendasiMitigasi: 'Optimalisasi sumur bor artesis PAMSIMAS desa, mobilisasi dropping tangki air bersih BPBD Kab. Cilacap, edukasi hemat air.',
    tingkatRisiko: 'Sedang'
  },
  {
    jenisBencana: 'Erosi & Amblesan Tanggul Irigasi',
    lokasiRawan: 'Batas Dusun Tambangan & Bojong (Saluran Sekunder)',
    musimPemicu: 'Arus deras saat debit banjir puncak bersamaan air pasang',
    dampakPotensial: 'Amblesnya bahu jalan usaha tani dan jebolnya dinding penahan saluran irigasi ke persawahan.',
    rekomendasiMitigasi: 'Pemasangan turap bambu cerucuk darurat, usulan pembangunan talud beton permanen melalui alokasi Dana Desa (DD).',
    tingkatRisiko: 'Rendah'
  }
];

export const SEED_TEMPAT_EVAKUASI: TempatEvakuasiItem[] = [
  {
    kodeNama: 'TES-01: Kompleks Kantor & Balai Desa Gandrungmangu',
    alamatDusun: 'Jl. Raya Gandrungmangu No. 01, Dusun Gandrungmangu',
    kapasitas: '250 Jiwa (±65 Kepala Keluarga)',
    fasilitas: 'Pendopo Terbuka, Aula Pelayanan, Dapur Umum Siaga, 4 Toilet/Sanitasi, Genset Darurat 5 KVA, Posko Medis Bidan Desa',
    penanggungJawab: 'Kepala Desa & Sekdes Gandrungmangu (08xx-xxxx-xxxx)',
    statusKesiapan: 'Siap Digunakan',
    fotoUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?q=80&w=1200&auto=format&fit=crop'
  },
  {
    kodeNama: 'TES-02: Gedung Serbaguna & Lapangan Tambangan',
    alamatDusun: 'Dusun Tambangan RT 01 / RW 01',
    kapasitas: '180 Jiwa (±45 Kepala Keluarga)',
    fasilitas: 'Ruang Indoor Luas, Lapangan Terbuka untuk Helipad/Tenda Pleton, Tandon Air Bersih, 2 Toilet, Akses Ambulans Lancar',
    penanggungJawab: 'Kadus Tambangan & Ketua RW 01 (0856-1122-3344)',
    statusKesiapan: 'Siap Digunakan',
    fotoUrl: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?q=80&w=1200&auto=format&fit=crop'
  },
  {
    kodeNama: 'TES-03: Balai Pertemuan & Masjid Dusun Bojong',
    alamatDusun: 'Dusun Bojong RT 02 / RW 03',
    kapasitas: '150 Jiwa (±40 Kepala Keluarga)',
    fasilitas: 'Ruang Pertemuan Tertutup, Pengeras Suara Informasi (Toa), Dapur Logistik, Tempat Wudhu & Sanitasi Higienis',
    penanggungJawab: 'Kadus Bojong & Tokoh Masyarakat (0878-5566-7788)',
    statusKesiapan: 'Siap Digunakan',
    fotoUrl: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?q=80&w=1200&auto=format&fit=crop'
  }
];

export const SEED_KONTAK_DARURAT: KontakDaruratItem[] = [
  { namaInstansi: 'Posko Siaga Bencana Desa Gandrungmangu (24 Jam)', nomorTelepon: '08xx-xxxx-xxxx', peran: 'Komando Tanggap Darurat & Informasi Desa', layananJam: '24 Jam Nonstop', isHotlineUtama: true },
  { namaInstansi: 'Mobil Ambulans Siaga Desa Gandrungmangu', nomorTelepon: '0857-1234-5678', peran: 'Evakuasi Medis Warga & Ibu Hamil', layananJam: '24 Jam Standby', isHotlineUtama: true },
  { namaInstansi: 'Bhabinkamtibmas Desa Gandrungmangu', nomorTelepon: '0813-2233-4455', peran: 'Keamanan, Ketertiban & Evakuasi Warga', layananJam: '24 Jam' },
  { namaInstansi: 'Babinsa Koramil Gandrungmangu', nomorTelepon: '0821-3344-5566', peran: 'Bantuan Taktis, Tenda Darurat & Evakuasi', layananJam: '24 Jam' },
  { namaInstansi: 'BPBD Kabupaten Cilacap', nomorTelepon: '(0282) 534110 / 0811-260-1113', peran: 'Bantuan Logistik, Perahu Karet & Dropping Air', layananJam: '24 Jam Posko Induk' },
  { namaInstansi: 'Puskesmas Gandrungmangu I', nomorTelepon: '(0280) 5260119', peran: 'Penanganan Medis Darurat & Rujukan Pasien', layananJam: 'UGD 24 Jam' },
  { namaInstansi: 'Pemadam Kebakaran (Damkar) Kroya / Sidareja', nomorTelepon: '113 / (0282) 611113', peran: 'Penanganan Kebakaran & Evakuasi Pohon Tumbang', layananJam: '24 Jam' },
  { namaInstansi: 'PLN Pengaduan Gangguan', nomorTelepon: '123', peran: 'Pemutusan Darurat Kabel Putus / Tiang Roboh', layananJam: '24 Jam' }
];

export const SEED_SOP_BENCANA: SopBencanaItem[] = [
  {
    fase: 'pra',
    judul: 'Tahap 1: Pra-Bencana (Kesiapsiagaan & Peringatan Dini)',
    deskripsi: 'Langkah pencegahan dan pembiasaan keluarga sebelum bencana terjadi.',
    langkah: [
      'Simpan dokumen penting (KK, KTP, Ijazah, Sertifikat, Akta) dalam map plastik tahan air di tempat yang mudah dijangkau.',
      'Siapkan Tas Siaga Bencana (TSB) berisi pakaian ganti, senter, baterai cadangan, obat-obatan pribadi, air minum, dan biskuit.',
      'Pantau informasi resmi cuaca ekstrem dari BMKG dan pengumuman pengeras suara masjid / kentongan siaga desa.',
      'Kenali tanda bunyi kentongan bahaya: Kentongan bertalu-talu cepat (titir) menandakan bahaya darurat dan warga segera berkumpul.'
    ]
  },
  {
    fase: 'saat',
    judul: 'Tahap 2: Saat Bencana (Evakuasi Terarah & Cepat)',
    deskripsi: 'Tindakan yang harus dilakukan saat sirine atau tanda bahaya dibunyikan.',
    langkah: [
      'Segera matikan meteran listrik utama rumah (MCB) dan lepas regulator tabung gas elpiji.',
      'Dahulukan penyelamatan kelompok rentan: bayi/balita, ibu hamil, lansia, dan warga disabilitas.',
      'Berjalan tenang namun sigap mengikuti rute Jalur Evakuasi Hijau menuju Tempat Evakuasi Sementara (TES) terdekat.',
      'Hindari melintasi tiang listrik, pohon besar yang rapuh, atau jembatan dengan arus air deras yang meluap.',
      'Lapor segera ke petugas Posko TES untuk pencatatan anggota keluarga yang telah tiba.'
    ]
  },
  {
    fase: 'pasca',
    judul: 'Tahap 3: Pasca-Bencana (Pendataan, Logistik & Pemulihan)',
    deskripsi: 'Prosedur keselamatan setelah kondisi darurat dinyatakan mereda oleh aparat desa.',
    langkah: [
      'Tetap berada di Tempat Evakuasi Sementara sampai ada instruksi resmi dari Kepala Desa bahwa situasi telah aman.',
      'Pemeriksaan kesehatan oleh tim Bidan Desa dan Posko Kesehatan bagi warga yang mengalami luka atau trauma.',
      'Jangan langsung menyalakan instalasi listrik rumah sebelum kabel dan soket dipastikan kering dan aman.',
      'Gotong royong bersama relawan dan aparat untuk pembersihan sisa lumpur, sampah saluran, dan desinfeksi lingkungan.'
    ]
  }
];

export function AdminRawanBencanaTab() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tesFileInputRef = useRef<HTMLInputElement>(null);

  // Sub-tabs dalam manajemen bencana
  const [activeSubTab, setActiveSubTab] = useState<'peta' | 'risiko' | 'evakuasi' | 'sop'>('peta');
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isSavingKontak, setIsSavingKontak] = useState(false);
  const [isSavingSop, setIsSavingSop] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingTes, setIsUploadingTes] = useState(false);

  // 1. Data Config Peta & Redaksi
  const configDocRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'rawanBencanaConfig', 'default');
  }, [firestore]);
  const { data: configData, isLoading: isLoadingConfig } = useDoc<PetaKebencanaanConfig>(configDocRef);

  // Form State Peta, Hero & Legenda
  const [petaForm, setPetaForm] = useState<PetaKebencanaanConfig>({
    heroBadge: 'PETA RESMI KEBENCANAAN & EVAKUASI DESA GANDRUNGMANGU',
    heroTitle: 'Peta Rawan Bencana & Jalur Evakuasi',
    heroSubtitle: 'Pusat data mitigasi bencana, pemetaan zona risiko per dusun, direktori Tempat Evakuasi Sementara (TES), serta standar operasional tanggap darurat untuk keselamatan seluruh warga Desa Gandrungmangu.',
    judulPeta: '',
    gambarPetaUrl: '',
    deskripsiNarasi: '',
    tanggalUpdate: 'Oktober 2026',
    koordinatLat: -7.5136184,
    koordinatLng: 108.8401798,
    legenda: []
  });

  // Form State Kontak Darurat & SOP (Tab 4)
  const [kontakList, setKontakList] = useState<KontakDaruratItem[]>(SEED_KONTAK_DARURAT);
  const [sopList, setSopList] = useState<SopBencanaItem[]>(SEED_SOP_BENCANA);

  useEffect(() => {
    if (configData) {
      const rawUrl = configData.gambarPetaUrl;
      const isOldWorldMap = rawUrl && rawUrl.includes('1524661135-423995f22d0b');
      setPetaForm({
        heroBadge: configData.heroBadge || 'PETA RESMI KEBENCANAAN & EVAKUASI DESA GANDRUNGMANGU',
        heroTitle: configData.heroTitle || 'Peta Rawan Bencana & Jalur Evakuasi',
        heroSubtitle: configData.heroSubtitle || 'Pusat data mitigasi bencana, pemetaan zona risiko per dusun, direktori Tempat Evakuasi Sementara (TES), serta standar operasional tanggap darurat untuk keselamatan seluruh warga Desa Gandrungmangu.',
        judulPeta: configData.judulPeta || SEED_PETA_KEBENCANAAN.judulPeta,
        gambarPetaUrl: (rawUrl && !isOldWorldMap) ? rawUrl : '/images/peta-kebencanaan-gandrungmangu.jpg',
        deskripsiNarasi: configData.deskripsiNarasi || SEED_PETA_KEBENCANAAN.deskripsiNarasi,
        tanggalUpdate: configData.tanggalUpdate || SEED_PETA_KEBENCANAAN.tanggalUpdate,
        koordinatLat: typeof configData.koordinatLat === 'number' ? configData.koordinatLat : -7.5136184,
        koordinatLng: typeof configData.koordinatLng === 'number' ? configData.koordinatLng : 108.8401798,
        legenda: (configData.legenda && configData.legenda.length > 0) ? configData.legenda : SEED_PETA_KEBENCANAAN.legenda
      });
      if (configData.kontakDarurat && configData.kontakDarurat.length > 0) {
        setKontakList(configData.kontakDarurat);
      } else {
        setKontakList(SEED_KONTAK_DARURAT);
      }
      if (configData.sopBencana && configData.sopBencana.length > 0) {
        setSopList(configData.sopBencana);
      } else {
        setSopList(SEED_SOP_BENCANA);
      }
    } else {
      setPetaForm({
        ...SEED_PETA_KEBENCANAAN,
        heroBadge: 'PETA RESMI KEBENCANAAN & EVAKUASI DESA GANDRUNGMANGU',
        heroTitle: 'Peta Rawan Bencana & Jalur Evakuasi',
        heroSubtitle: 'Pusat data mitigasi bencana, pemetaan zona risiko per dusun, direktori Tempat Evakuasi Sementara (TES), serta standar operasional tanggap darurat untuk keselamatan seluruh warga Desa Gandrungmangu.',
        koordinatLat: -7.5136184,
        koordinatLng: 108.8401798,
      });
      setKontakList(SEED_KONTAK_DARURAT);
      setSopList(SEED_SOP_BENCANA);
    }
  }, [configData]);

  // 2. Data Risiko Bencana
  const risikoQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'risikoBencana'), orderBy('createdAt', 'desc'));
  }, [firestore]);
  const { data: rawRisikoList, isLoading: isLoadingRisiko, refresh: refreshRisiko } = useCollection<RisikoBencanaItem>(risikoQuery);

  // 3. Data Tempat Evakuasi (TES)
  const evakuasiQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'tempatEvakuasi'), orderBy('createdAt', 'desc'));
  }, [firestore]);
  const { data: rawEvakuasiList, isLoading: isLoadingEvakuasi, refresh: refreshEvakuasi } = useCollection<TempatEvakuasiItem>(evakuasiQuery);

  // Modals & States for CRUD Risiko
  const [isRisikoModalOpen, setIsRisikoModalOpen] = useState(false);
  const [editingRisikoId, setEditingRisikoId] = useState<string | null>(null);
  const [risikoForm, setRisikoForm] = useState<Partial<RisikoBencanaItem>>({
    jenisBencana: '',
    lokasiRawan: '',
    musimPemicu: '',
    dampakPotensial: '',
    rekomendasiMitigasi: '',
    tingkatRisiko: 'Tinggi'
  });

  // Modals & States for CRUD Tempat Evakuasi
  const [isEvakuasiModalOpen, setIsEvakuasiModalOpen] = useState(false);
  const [editingEvakuasiId, setEditingEvakuasiId] = useState<string | null>(null);
  const [evakuasiForm, setEvakuasiForm] = useState<Partial<TempatEvakuasiItem>>({
    kodeNama: '',
    alamatDusun: '',
    kapasitas: '',
    fasilitas: '',
    penanggungJawab: '',
    fotoUrl: '',
    statusKesiapan: 'Siap Digunakan'
  });

  // Upload Peta Image
  const handleUploadPeta = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const url = await uploadToCloudinary(file, 'peta_bencana');
      setPetaForm(prev => ({ ...prev, gambarPetaUrl: url }));
      toast({
        title: 'Gambar Peta Berhasil Diunggah',
        description: 'Tautan gambar peta bencana berhasil diperbarui.'
      });
    } catch (err: any) {
      toast({
        title: 'Gagal Unggah Gambar',
        description: err.message || 'Terjadi kesalahan.',
        variant: 'destructive'
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Upload Foto TES
  const handleUploadTesFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingTes(true);
      const url = await uploadToCloudinary(file, 'evakuasi_bencana');
      setEvakuasiForm(prev => ({ ...prev, fotoUrl: url }));
      toast({ title: 'Foto Lokasi TES Diunggah', description: 'Foto berhasil diunggah ke Cloudinary.' });
    } catch (err: any) {
      toast({ title: 'Gagal Unggah Foto', description: err.message || 'Terjadi kesalahan.', variant: 'destructive' });
    } finally {
      setIsUploadingTes(false);
      if (tesFileInputRef.current) tesFileInputRef.current.value = '';
    }
  };

  // Save Peta Config
  const handleSavePetaConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;

    try {
      setIsSavingConfig(true);
      const payload = {
        ...petaForm,
        koordinatLat: Number(petaForm.koordinatLat) || -7.5136184,
        koordinatLng: Number(petaForm.koordinatLng) || 108.8401798,
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(firestore, 'rawanBencanaConfig', 'default'), payload, { merge: true });
      updateDocCache('rawanBencanaConfig/default', {
        ...petaForm,
        koordinatLat: Number(petaForm.koordinatLat) || -7.5136184,
        koordinatLng: Number(petaForm.koordinatLng) || 108.8401798,
        updatedAt: new Date().toISOString()
      });

      toast({
        title: 'Peta, Legenda & Redaksi Disimpan',
        description: 'Konfigurasi peta kebencanaan, legenda, dan narasi langsung aktif di halaman publik.'
      });
    } catch (err: any) {
      toast({
        title: 'Gagal Menyimpan Peta',
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Save Kontak Darurat
  const handleSaveKontakDarurat = async () => {
    if (!firestore) return;
    try {
      setIsSavingKontak(true);
      const cleaned = kontakList.filter(k => k.namaInstansi.trim() && k.nomorTelepon.trim());
      await setDoc(doc(firestore, 'rawanBencanaConfig', 'default'), {
        kontakDarurat: cleaned,
        updatedAt: serverTimestamp()
      }, { merge: true });
      updateDocCache('rawanBencanaConfig/default', { kontakDarurat: cleaned, updatedAt: new Date().toISOString() });
      setKontakList(cleaned);
      toast({
        title: 'Kontak Cepat Darurat Disimpan',
        description: `${cleaned.length} kontak hotline darurat langsung diperbarui di halaman publik.`
      });
    } catch (err: any) {
      toast({ title: 'Gagal Menyimpan Kontak', description: err.message, variant: 'destructive' });
    } finally {
      setIsSavingKontak(false);
    }
  };

  // Save SOP Bencana
  const handleSaveSopBencana = async () => {
    if (!firestore) return;
    try {
      setIsSavingSop(true);
      const cleaned = sopList.map(s => ({
        ...s,
        langkah: (s.langkah || []).map(l => l.trim()).filter(Boolean)
      })).filter(s => s.judul.trim());
      await setDoc(doc(firestore, 'rawanBencanaConfig', 'default'), {
        sopBencana: cleaned,
        updatedAt: serverTimestamp()
      }, { merge: true });
      updateDocCache('rawanBencanaConfig/default', { sopBencana: cleaned, updatedAt: new Date().toISOString() });
      setSopList(cleaned);
      toast({
        title: 'Panduan SOP Tanggap Darurat Disimpan',
        description: `${cleaned.length} fase SOP keselamatan warga langsung aktif di halaman publik.`
      });
    } catch (err: any) {
      toast({ title: 'Gagal Menyimpan SOP', description: err.message, variant: 'destructive' });
    } finally {
      setIsSavingSop(false);
    }
  };

  // Save / Edit Risiko Bencana
  const handleSaveRisiko = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;

    try {
      if (editingRisikoId) {
        await updateDoc(doc(firestore, 'risikoBencana', editingRisikoId), {
          ...risikoForm,
          updatedAt: serverTimestamp()
        });
        toast({ title: 'Risiko Bencana Diperbarui' });
      } else {
        await addDoc(collection(firestore, 'risikoBencana'), {
          ...risikoForm,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        toast({ title: 'Risiko Bencana Ditambahkan' });
      }
      invalidateCollectionCache('risikoBencana');
      refreshRisiko();
      setIsRisikoModalOpen(false);
      setEditingRisikoId(null);
    } catch (err: any) {
      toast({ title: 'Gagal Menyimpan', description: err.message, variant: 'destructive' });
    }
  };

  // Delete Risiko
  const handleDeleteRisiko = async (id: string) => {
    if (!firestore || !confirm('Hapus baris pemetaan risiko bencana ini?')) return;
    try {
      await deleteDoc(doc(firestore, 'risikoBencana', id));
      invalidateCollectionCache('risikoBencana');
      refreshRisiko();
      toast({ title: 'Data Dihapus' });
    } catch (err: any) {
      toast({ title: 'Gagal Menghapus', description: err.message, variant: 'destructive' });
    }
  };

  // Save / Edit Tempat Evakuasi
  const handleSaveEvakuasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;

    try {
      if (editingEvakuasiId) {
        await updateDoc(doc(firestore, 'tempatEvakuasi', editingEvakuasiId), {
          ...evakuasiForm,
          updatedAt: serverTimestamp()
        });
        toast({ title: 'Tempat Evakuasi Diperbarui' });
      } else {
        await addDoc(collection(firestore, 'tempatEvakuasi'), {
          ...evakuasiForm,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        toast({ title: 'Tempat Evakuasi Ditambahkan' });
      }
      invalidateCollectionCache('tempatEvakuasi');
      refreshEvakuasi();
      setIsEvakuasiModalOpen(false);
      setEditingEvakuasiId(null);
    } catch (err: any) {
      toast({ title: 'Gagal Menyimpan', description: err.message, variant: 'destructive' });
    }
  };

  // Delete Evakuasi
  const handleDeleteEvakuasi = async (id: string) => {
    if (!firestore || !confirm('Hapus data tempat evakuasi sementara ini?')) return;
    try {
      await deleteDoc(doc(firestore, 'tempatEvakuasi', id));
      invalidateCollectionCache('tempatEvakuasi');
      refreshEvakuasi();
      toast({ title: 'Data Dihapus' });
    } catch (err: any) {
      toast({ title: 'Gagal Menghapus', description: err.message, variant: 'destructive' });
    }
  };

  // Inisialisasi Data Demo Bencana
  const handleSeedBencanaData = async () => {
    if (!firestore || !confirm('Inisialisasi data sampel Peta Rawan Bencana, Titik Kumpul, Risiko, Kontak Darurat, dan SOP ke database?')) return;

    try {
      setIsSeeding(true);
      const batch = writeBatch(firestore);

      // 1. Config Peta + Kontak + SOP
      const configRef = doc(firestore, 'rawanBencanaConfig', 'default');
      const fullSeedConfig = {
        ...SEED_PETA_KEBENCANAAN,
        kontakDarurat: SEED_KONTAK_DARURAT,
        sopBencana: SEED_SOP_BENCANA,
      };
      batch.set(configRef, {
        ...fullSeedConfig,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // 2. Risiko Bencana
      SEED_RISIKO_BENCANA.forEach(item => {
        const docRef = doc(collection(firestore, 'risikoBencana'));
        batch.set(docRef, { ...item, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      });

      // 3. Tempat Evakuasi
      SEED_TEMPAT_EVAKUASI.forEach(item => {
        const docRef = doc(collection(firestore, 'tempatEvakuasi'));
        batch.set(docRef, { ...item, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      });

      await batch.commit();
      updateDocCache('rawanBencanaConfig/default', { ...fullSeedConfig, updatedAt: new Date().toISOString() });
      invalidateCollectionCache('risikoBencana');
      invalidateCollectionCache('tempatEvakuasi');
      refreshRisiko();
      refreshEvakuasi();
      toast({
        title: 'Inisialisasi Data Sampel Berhasil',
        description: 'Data Peta, Risiko Bencana, Tempat Evakuasi, Kontak Darurat, dan SOP Gandrungmangu telah terisi.'
      });
    } catch (err: any) {
      toast({ title: 'Gagal Inisialisasi', description: err.message, variant: 'destructive' });
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 bg-[#070b10] rounded-[24px] border border-white/10 text-white">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-rose-500/20 text-rose-400 rounded-lg">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <span className="text-xs font-mono uppercase tracking-wider text-rose-400 font-bold">
              Kesiapsiagaan &amp; Mitigasi
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-condensed font-bold uppercase tracking-tight text-white">
            Peta Rawan Bencana &amp; Jalur Evakuasi
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
            Atur gambar peta kebencanaan, rincian risiko per dusun, direktori Tempat Evakuasi Sementara (TES), serta panduan SOP tanggap darurat warga.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSeedBencanaData}
            disabled={isSeeding}
            className="border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-bold text-xs rounded-xl gap-2 h-10 px-4"
          >
            {isSeeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>Inisialisasi Data Bencana</span>
          </Button>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION (4 TABS) */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#070b10] border border-white/10 rounded-2xl">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('peta')}
          className={`rounded-xl text-xs font-bold uppercase tracking-wide px-3.5 py-2 h-9 transition-all ${activeSubTab === 'peta'
            ? 'bg-[#d4e157] text-slate-950 hover:bg-[#d4e157]'
            : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
        >
          <Map className="h-3.5 w-3.5 mr-1.5" />
          Tab 1. Peta &amp; Narasi
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('risiko')}
          className={`rounded-xl text-xs font-bold uppercase tracking-wide px-3.5 py-2 h-9 transition-all ${activeSubTab === 'risiko'
            ? 'bg-[#d4e157] text-slate-950 hover:bg-[#d4e157]'
            : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
          Tab 2. Risiko per Wilayah ({rawRisikoList?.length || 0})
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('evakuasi')}
          className={`rounded-xl text-xs font-bold uppercase tracking-wide px-3.5 py-2 h-9 transition-all ${activeSubTab === 'evakuasi'
            ? 'bg-[#d4e157] text-slate-950 hover:bg-[#d4e157]'
            : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
        >
          <LifeBuoy className="h-3.5 w-3.5 mr-1.5" />
          Tab 3. Titik Kumpul &amp; TES ({rawEvakuasiList?.length || 0})
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveSubTab('sop')}
          className={`rounded-xl text-xs font-bold uppercase tracking-wide px-3.5 py-2 h-9 transition-all ${activeSubTab === 'sop'
            ? 'bg-[#d4e157] text-slate-950 hover:bg-[#d4e157]'
            : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
        >
          <PhoneCall className="h-3.5 w-3.5 mr-1.5" />
          Tab 4. Panduan SOP &amp; Kontak Cepat
        </Button>
      </div>

      {/* ─── TAB 1: PETA & NARASI EDITOR ─── */}
      {activeSubTab === 'peta' && (
        <form onSubmit={handleSavePetaConfig} className="space-y-6">
          <Card className="bg-[#070b10] border-white/10 rounded-2xl text-white">
            <CardHeader className="p-5 sm:p-6 pb-2">
              <CardTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Map className="h-4 w-4 text-[#d4e157]" />
                <span>Konfigurasi Gambar Peta &amp; Isian Redaksi</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 space-y-5">
              {/* HERO BANNER REDAKSI */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#d4e157]">
                  Redaksi Banner Atas (Hero Rawan Bencana)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-200">Lencana / Badge Atas</Label>
                    <Input
                      value={petaForm.heroBadge || ''}
                      onChange={e => setPetaForm({ ...petaForm, heroBadge: e.target.value })}
                      placeholder="PETA RESMI KEBENCANAAN & EVAKUASI DESA GANDRUNGMANGU"
                      className="bg-slate-950 border-white/10 text-white rounded-xl text-xs h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-200">Judul Utama Hero</Label>
                    <Input
                      value={petaForm.heroTitle || ''}
                      onChange={e => setPetaForm({ ...petaForm, heroTitle: e.target.value })}
                      placeholder="Peta Rawan Bencana & Jalur Evakuasi"
                      className="bg-slate-950 border-white/10 text-white rounded-xl text-xs h-9"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-200">Deskripsi Singkat Hero</Label>
                  <Textarea
                    rows={2}
                    value={petaForm.heroSubtitle || ''}
                    onChange={e => setPetaForm({ ...petaForm, heroSubtitle: e.target.value })}
                    className="bg-slate-950 border-white/10 text-white rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Judul Peta Kebencanaan</Label>
                <Input
                  required
                  value={petaForm.judulPeta || ''}
                  onChange={e => setPetaForm({ ...petaForm, judulPeta: e.target.value })}
                  placeholder="Contoh: Peta Tematik Kerawanan Bencana & Jalur Evakuasi Desa Gandrungmangu"
                  className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-200">Gambar Peta Kebencanaan</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={petaForm.gambarPetaUrl || ''}
                      onChange={e => setPetaForm({ ...petaForm, gambarPetaUrl: e.target.value })}
                      placeholder="URL Gambar Peta (https://...)"
                      className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10 flex-1"
                    />
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleUploadPeta}
                      accept="image/*"
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="border-white/10 bg-slate-900 text-white hover:bg-slate-800 rounded-xl h-10 px-3 shrink-0 gap-1.5 text-xs font-bold"
                    >
                      {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      <span>Unggah Gambar</span>
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-200">Bulan / Tahun Pemutakhiran</Label>
                  <Input
                    value={petaForm.tanggalUpdate || ''}
                    onChange={e => setPetaForm({ ...petaForm, tanggalUpdate: e.target.value })}
                    placeholder="Contoh: Oktober 2026"
                    className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
                  />
                </div>
              </div>

              {/* KOORDINAT GIS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-200">Koordinat Latitude Peta GIS</Label>
                  <Input
                    type="number"
                    step="any"
                    value={petaForm.koordinatLat ?? -7.5136184}
                    onChange={e => setPetaForm({ ...petaForm, koordinatLat: parseFloat(e.target.value) })}
                    className="bg-slate-900 border-white/10 text-white rounded-xl text-xs font-mono h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-200">Koordinat Longitude Peta GIS</Label>
                  <Input
                    type="number"
                    step="any"
                    value={petaForm.koordinatLng ?? 108.8401798}
                    onChange={e => setPetaForm({ ...petaForm, koordinatLng: parseFloat(e.target.value) })}
                    className="bg-slate-900 border-white/10 text-white rounded-xl text-xs font-mono h-10"
                  />
                </div>
              </div>

              {/* PREVIEW GAMBAR PETA */}
              {petaForm.gambarPetaUrl && (
                <div className="space-y-1.5 pt-2">
                  <Label className="text-xs font-bold text-slate-400">Preview Visual Peta:</Label>
                  <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-white/10 bg-slate-900">
                    <img
                      src={petaForm.gambarPetaUrl}
                      alt="Preview Peta"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}

              {/* EDITOR LEGENDA PETA */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-[#d4e157] flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Legenda Kategori &amp; Simbol Peta ({(petaForm.legenda || []).length})</span>
                  </Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setPetaForm(prev => ({
                        ...prev,
                        legenda: [...(prev.legenda || []), { label: 'Zona Baru', warna: '#3b82f6', deskripsi: '' }]
                      }))
                    }
                    className="border-white/15 bg-slate-950 text-[#d4e157] hover:bg-slate-800 h-8 text-xs rounded-xl gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Legenda</span>
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {(petaForm.legenda || []).map((leg, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-950 border border-white/10">
                      <div className="sm:col-span-1 flex items-center justify-center">
                        <input
                          type="color"
                          value={leg.warna || '#ef4444'}
                          onChange={e => {
                            const next = [...(petaForm.legenda || [])];
                            next[idx] = { ...next[idx], warna: e.target.value };
                            setPetaForm({ ...petaForm, legenda: next });
                          }}
                          className="h-8 w-10 rounded cursor-pointer bg-transparent border-0"
                          title="Pilih Warna Simbol"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          value={leg.label}
                          onChange={e => {
                            const next = [...(petaForm.legenda || [])];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setPetaForm({ ...petaForm, legenda: next });
                          }}
                          placeholder="Label (mis: Zona Merah)"
                          className="bg-slate-900 border-white/10 text-white rounded-lg text-xs h-8 font-bold"
                        />
                      </div>
                      <div className="sm:col-span-7">
                        <Input
                          value={leg.deskripsi}
                          onChange={e => {
                            const next = [...(petaForm.legenda || [])];
                            next[idx] = { ...next[idx], deskripsi: e.target.value };
                            setPetaForm({ ...petaForm, legenda: next });
                          }}
                          placeholder="Keterangan zona / simbol..."
                          className="bg-slate-900 border-white/10 text-white rounded-lg text-xs h-8"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            const next = (petaForm.legenda || []).filter((_, i) => i !== idx);
                            setPetaForm({ ...petaForm, legenda: next });
                          }}
                          className="h-8 w-8 text-rose-400 hover:text-rose-200 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Deskripsi &amp; Narasi Kesiapsiagaan Warga</Label>
                <Textarea
                  rows={5}
                  value={petaForm.deskripsiNarasi || ''}
                  onChange={e => setPetaForm({ ...petaForm, deskripsiNarasi: e.target.value })}
                  placeholder="Jelaskan karakteristik kerawanan wilayah, petunjuk arah evakuasi, dan himbauan tanggap darurat..."
                  className="bg-slate-900 border-white/10 text-white rounded-xl text-xs leading-relaxed"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  type="submit"
                  disabled={isSavingConfig}
                  className="bg-[#d4e157] hover:bg-[#c2cf42] text-slate-950 font-bold uppercase text-xs tracking-wider rounded-xl h-10 px-6 gap-2"
                >
                  {isSavingConfig ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  <span>Simpan Peta, Legenda &amp; Narasi</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* ─── TAB 2: TABEL PEMETAAN RISIKO BENCANA ─── */}
      {activeSubTab === 'risiko' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Daftar Risiko Bencana per Wilayah ({rawRisikoList?.length || 0})
            </h3>
            <Button
              size="sm"
              onClick={() => {
                setEditingRisikoId(null);
                setRisikoForm({
                  jenisBencana: '',
                  lokasiRawan: '',
                  musimPemicu: '',
                  dampakPotensial: '',
                  rekomendasiMitigasi: '',
                  tingkatRisiko: 'Tinggi'
                });
                setIsRisikoModalOpen(true);
              }}
              className="bg-[#d4e157] text-slate-950 font-bold text-xs rounded-xl gap-1.5 h-9"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Risiko Bencana</span>
            </Button>
          </div>

          {isLoadingRisiko ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 rounded-xl bg-slate-900" />)}
            </div>
          ) : (!rawRisikoList || rawRisikoList.length === 0) ? (
            <div className="p-8 text-center bg-[#070b10] border border-white/10 rounded-2xl text-slate-400">
              Belum ada data risiko bencana. Klik &quot;Tambah Risiko Bencana&quot; atau &quot;Inisialisasi Data Bencana&quot;.
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#070b10] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0f172a] text-slate-300 font-bold uppercase tracking-wider text-[10px] border-b border-white/10">
                    <tr>
                      <th className="py-3 px-4 w-12 text-center">No</th>
                      <th className="py-3 px-4">Jenis Ancaman Bencana</th>
                      <th className="py-3 px-4">Lokasi Rawan (Dusun/RT/RW)</th>
                      <th className="py-3 px-4">Musim / Pemicu Utama</th>
                      <th className="py-3 px-4">Dampak Potensial</th>
                      <th className="py-3 px-4">Rekomendasi Tindakan &amp; Mitigasi</th>
                      <th className="py-3 px-4 text-center w-24">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-200">
                    {rawRisikoList.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-white">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${item.tingkatRisiko === 'Tinggi' ? 'bg-rose-500' : item.tingkatRisiko === 'Sedang' ? 'bg-amber-500' : 'bg-emerald-500'
                              }`} />
                            <span>{item.jenisBencana}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-300">{item.lokasiRawan}</td>
                        <td className="py-3 px-4 text-slate-300">{item.musimPemicu}</td>
                        <td className="py-3 px-4 text-slate-300">{item.dampakPotensial}</td>
                        <td className="py-3 px-4 text-slate-300">{item.rekomendasiMitigasi}</td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingRisikoId(item.id || null);
                                setRisikoForm(item);
                                setIsRisikoModalOpen(true);
                              }}
                              className="h-8 w-8 text-slate-300 hover:text-white"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => item.id && handleDeleteRisiko(item.id)}
                              className="h-8 w-8 text-rose-400 hover:text-rose-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 3: TITIK KUMPUL & TEMPAT EVAKUASI (TES) ─── */}
      {activeSubTab === 'evakuasi' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Direktori Titik Kumpul &amp; Tempat Evakuasi Sementara ({rawEvakuasiList?.length || 0})
            </h3>
            <Button
              size="sm"
              onClick={() => {
                setEditingEvakuasiId(null);
                setEvakuasiForm({
                  kodeNama: '',
                  alamatDusun: '',
                  kapasitas: '',
                  fasilitas: '',
                  penanggungJawab: '',
                  fotoUrl: '',
                  statusKesiapan: 'Siap Digunakan'
                });
                setIsEvakuasiModalOpen(true);
              }}
              className="bg-[#d4e157] text-slate-950 font-bold text-xs rounded-xl gap-1.5 h-9"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Lokasi TES</span>
            </Button>
          </div>

          {isLoadingEvakuasi ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 rounded-xl bg-slate-900" />)}
            </div>
          ) : (!rawEvakuasiList || rawEvakuasiList.length === 0) ? (
            <div className="p-8 text-center bg-[#070b10] border border-white/10 rounded-2xl text-slate-400">
              Belum ada lokasi evakuasi sementara. Klik &quot;Tambah Lokasi TES&quot;.
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#070b10] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0f172a] text-slate-300 font-bold uppercase tracking-wider text-[10px] border-b border-white/10">
                    <tr>
                      <th className="py-3 px-4 w-12 text-center">No</th>
                      <th className="py-3 px-4">Kode &amp; Nama Lokasi</th>
                      <th className="py-3 px-4">Alamat / Dusun</th>
                      <th className="py-3 px-4">Kapasitas Tampung</th>
                      <th className="py-3 px-4">Fasilitas Tersedia</th>
                      <th className="py-3 px-4">Penanggung Jawab (PIC)</th>
                      <th className="py-3 px-4 text-center w-24">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-200">
                    {rawEvakuasiList.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-white">
                          <div>{item.kodeNama}</div>
                          {item.statusKesiapan && (
                            <span className="text-[10px] text-emerald-400 font-mono">{item.statusKesiapan}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-300">{item.alamatDusun}</td>
                        <td className="py-3 px-4 font-mono font-bold text-[#d4e157]">{item.kapasitas}</td>
                        <td className="py-3 px-4 text-slate-300 max-w-xs">{item.fasilitas}</td>
                        <td className="py-3 px-4 text-slate-300">{item.penanggungJawab}</td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingEvakuasiId(item.id || null);
                                setEvakuasiForm(item);
                                setIsEvakuasiModalOpen(true);
                              }}
                              className="h-8 w-8 text-slate-300 hover:text-white"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => item.id && handleDeleteEvakuasi(item.id)}
                              className="h-8 w-8 text-rose-400 hover:text-rose-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 4: PANDUAN SOP & KONTAK CEPAT (FULL CRUD EDITOR) ─── */}
      {activeSubTab === 'sop' && (
        <div className="space-y-6">
          {/* EDITOR KONTAK CEPAT TANGGAP DARURAT */}
          <Card className="bg-[#070b10] border-white/10 rounded-2xl text-white">
            <CardHeader className="p-5 sm:p-6 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <PhoneCall className="h-4 w-4 text-emerald-400" />
                  <span>Direktori Kontak Cepat Tanggap Darurat ({kontakList.length})</span>
                </CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  Tambah, ubah, atau hapus nomor darurat bencana yang tampil di /profil-desa.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setKontakList(prev => [
                      ...prev,
                      { namaInstansi: 'Posko / Instansi Baru', nomorTelepon: '08...', peran: 'Layanan Tanggap Darurat', layananJam: '24 Jam', isHotlineUtama: false }
                    ])
                  }
                  className="border-white/15 bg-slate-900 text-white hover:bg-slate-800 rounded-xl h-9 text-xs gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Kontak</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSavingKontak}
                  onClick={handleSaveKontakDarurat}
                  className="bg-[#d4e157] hover:bg-[#c2cf42] text-slate-950 font-bold rounded-xl h-9 text-xs px-4 gap-1.5"
                >
                  {isSavingKontak ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  <span>Simpan Kontak</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {kontakList.map((kontak, i) => (
                  <div key={i} className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-[11px] font-bold text-[#d4e157] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!kontak.isHotlineUtama}
                          onChange={e => {
                            const next = [...kontakList];
                            next[i] = { ...next[i], isHotlineUtama: e.target.checked };
                            setKontakList(next);
                          }}
                          className="rounded border-white/20"
                        />
                        <span>Tandai Hotline Utama</span>
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setKontakList(prev => prev.filter((_, idx) => idx !== i))}
                        className="h-7 w-7 text-rose-400 hover:text-rose-200 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[10px] text-slate-400">Nama Instansi / Posko</Label>
                        <Input
                          value={kontak.namaInstansi}
                          onChange={e => {
                            const next = [...kontakList];
                            next[i] = { ...next[i], namaInstansi: e.target.value };
                            setKontakList(next);
                          }}
                          className="bg-slate-950 border-white/10 text-white rounded-lg text-xs h-8 font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] text-slate-400">Nomor Telepon / WA</Label>
                        <Input
                          value={kontak.nomorTelepon}
                          onChange={e => {
                            const next = [...kontakList];
                            next[i] = { ...next[i], nomorTelepon: e.target.value };
                            setKontakList(next);
                          }}
                          className="bg-slate-950 border-white/10 text-[#d4e157] font-mono rounded-lg text-xs h-8 font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[10px] text-slate-400">Peran / Layanan</Label>
                        <Input
                          value={kontak.peran}
                          onChange={e => {
                            const next = [...kontakList];
                            next[i] = { ...next[i], peran: e.target.value };
                            setKontakList(next);
                          }}
                          className="bg-slate-950 border-white/10 text-white rounded-lg text-xs h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] text-slate-400">Jam Layanan</Label>
                        <Input
                          value={kontak.layananJam || ''}
                          onChange={e => {
                            const next = [...kontakList];
                            next[i] = { ...next[i], layananJam: e.target.value };
                            setKontakList(next);
                          }}
                          placeholder="24 Jam Nonstop"
                          className="bg-slate-950 border-white/10 text-white rounded-lg text-xs h-8"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* EDITOR PANDUAN SOP TANGGAP DARURAT */}
          <Card className="bg-[#070b10] border-white/10 rounded-2xl text-white">
            <CardHeader className="p-5 sm:p-6 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#d4e157]" />
                  <span>Panduan SOP Tanggap Darurat ({sopList.length} Tahapan)</span>
                </CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  Ubah judul, deskripsi, dan daftar langkah keselamatan (1 baris = 1 langkah).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSopList(prev => [
                      ...prev,
                      { fase: 'pra', judul: 'Tahap Baru', deskripsi: '', langkah: ['Langkah pertama...'] }
                    ])
                  }
                  className="border-white/15 bg-slate-900 text-white hover:bg-slate-800 rounded-xl h-9 text-xs gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Fase SOP</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSavingSop}
                  onClick={handleSaveSopBencana}
                  className="bg-[#d4e157] hover:bg-[#c2cf42] text-slate-950 font-bold rounded-xl h-9 text-xs px-4 gap-1.5"
                >
                  {isSavingSop ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  <span>Simpan Panduan SOP</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 pt-2 space-y-4">
              {sopList.map((sop, i) => (
                <div key={i} className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <Select
                        value={sop.fase}
                        onValueChange={(v: 'pra' | 'saat' | 'pasca') => {
                          const next = [...sopList];
                          next[i] = { ...next[i], fase: v };
                          setSopList(next);
                        }}
                      >
                        <SelectTrigger className="w-36 bg-slate-950 border-white/10 text-[#d4e157] font-bold uppercase text-xs h-8 rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-white/10 text-white">
                          <SelectItem value="pra">PRA-BENCANA</SelectItem>
                          <SelectItem value="saat">SAAT BENCANA</SelectItem>
                          <SelectItem value="pasca">PASCA-BENCANA</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        value={sop.judul}
                        onChange={e => {
                          const next = [...sopList];
                          next[i] = { ...next[i], judul: e.target.value };
                          setSopList(next);
                        }}
                        placeholder="Judul Fase SOP"
                        className="bg-slate-950 border-white/10 text-white rounded-lg text-xs h-8 font-bold flex-1"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setSopList(prev => prev.filter((_, idx) => idx !== i))}
                      className="h-8 w-8 text-rose-400 hover:text-rose-200 hover:bg-rose-500/10 self-end sm:self-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[10px] text-slate-400">Deskripsi Singkat Fase</Label>
                    <Input
                      value={sop.deskripsi}
                      onChange={e => {
                        const next = [...sopList];
                        next[i] = { ...next[i], deskripsi: e.target.value };
                        setSopList(next);
                      }}
                      className="bg-slate-950 border-white/10 text-white rounded-lg text-xs h-8"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[10px] text-slate-400">Daftar Langkah Keselamatan (Pisahkan tiap langkah dengan baris baru / Enter)</Label>
                    <Textarea
                      rows={4}
                      value={(sop.langkah || []).join('\n')}
                      onChange={e => {
                        const next = [...sopList];
                        next[i] = { ...next[i], langkah: e.target.value.split('\n') };
                        setSopList(next);
                      }}
                      className="bg-slate-950 border-white/10 text-slate-200 rounded-lg text-xs leading-relaxed"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ─── MODAL FORM RISIKO BENCANA ─── */}
      <Dialog open={isRisikoModalOpen} onOpenChange={setIsRisikoModalOpen}>
        <DialogContent className="max-w-xl bg-[#070b10] border-white/10 text-white p-5 sm:p-7">
          <DialogHeader>
            <DialogTitle className="text-lg font-condensed font-bold uppercase text-white">
              {editingRisikoId ? 'Edit Risiko Bencana' : 'Tambah Pemetaan Risiko Bencana'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Isi parameter identifikasi potensi ancaman bahaya per dusun/wilayah.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveRisiko} className="space-y-3.5 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-200">Jenis Ancaman Bencana</Label>
              <Input
                required
                placeholder="Contoh: Banjir Luapan / Genangan Sungai"
                value={risikoForm.jenisBencana || ''}
                onChange={e => setRisikoForm({ ...risikoForm, jenisBencana: e.target.value })}
                className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-200">Lokasi Rawan (Dusun / RT / RW)</Label>
              <Input
                required
                placeholder="Contoh: Dusun Tambangan (RT 01, 02 / RW 01)"
                value={risikoForm.lokasiRawan || ''}
                onChange={e => setRisikoForm({ ...risikoForm, lokasiRawan: e.target.value })}
                className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Musim / Pemicu Utama</Label>
                <Input
                  required
                  placeholder="Contoh: Puncak Hujan (Desember - Februari)"
                  value={risikoForm.musimPemicu || ''}
                  onChange={e => setRisikoForm({ ...risikoForm, musimPemicu: e.target.value })}
                  className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Tingkat Risiko</Label>
                <Select
                  value={risikoForm.tingkatRisiko || 'Tinggi'}
                  onValueChange={v => setRisikoForm({ ...risikoForm, tingkatRisiko: v })}
                >
                  <SelectTrigger className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="Tinggi">Tinggi (Zona Merah)</SelectItem>
                    <SelectItem value="Sedang">Sedang (Zona Kuning)</SelectItem>
                    <SelectItem value="Rendah">Rendah (Zona Waspada)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-200">Dampak Potensial</Label>
              <Textarea
                rows={2}
                required
                placeholder="Contoh: Tergenangnya sawah, jalan terhambat, air masuk ke rumah warga..."
                value={risikoForm.dampakPotensial || ''}
                onChange={e => setRisikoForm({ ...risikoForm, dampakPotensial: e.target.value })}
                className="bg-slate-900 border-white/10 text-white rounded-xl text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-200">Rekomendasi Tindakan &amp; Mitigasi</Label>
              <Textarea
                rows={2}
                required
                placeholder="Contoh: Normalisasi saluran, siaga pompa alkon, peninggian tanggul karung pasir..."
                value={risikoForm.rekomendasiMitigasi || ''}
                onChange={e => setRisikoForm({ ...risikoForm, rekomendasiMitigasi: e.target.value })}
                className="bg-slate-900 border-white/10 text-white rounded-xl text-xs"
              />
            </div>
            <DialogFooter className="pt-3">
              <Button type="button" variant="ghost" onClick={() => setIsRisikoModalOpen(false)}>Batal</Button>
              <Button type="submit" className="bg-[#d4e157] text-slate-950 font-bold">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL FORM TEMPAT EVAKUASI (TES) ─── */}
      <Dialog open={isEvakuasiModalOpen} onOpenChange={setIsEvakuasiModalOpen}>
        <DialogContent className="max-w-xl bg-[#070b10] border-white/10 text-white p-5 sm:p-7">
          <DialogHeader>
            <DialogTitle className="text-lg font-condensed font-bold uppercase text-white">
              {editingEvakuasiId ? 'Edit Lokasi Evakuasi' : 'Tambah Tempat Evakuasi Sementara (TES)'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Isi data fasilitas penampungan dan titik kumpul darurat warga.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEvakuasi} className="space-y-3.5 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-200">Kode &amp; Nama Lokasi</Label>
              <Input
                required
                placeholder="Contoh: TES-01: Kompleks Kantor & Balai Desa Gandrungmangu"
                value={evakuasiForm.kodeNama || ''}
                onChange={e => setEvakuasiForm({ ...evakuasiForm, kodeNama: e.target.value })}
                className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Alamat / Dusun</Label>
                <Input
                  required
                  placeholder="Contoh: Jl. Raya Gandrungmangu No. 01, Dusun Gandrungmangu"
                  value={evakuasiForm.alamatDusun || ''}
                  onChange={e => setEvakuasiForm({ ...evakuasiForm, alamatDusun: e.target.value })}
                  className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Kapasitas Tampung</Label>
                <Input
                  required
                  placeholder="Contoh: 250 Jiwa (±65 KK)"
                  value={evakuasiForm.kapasitas || ''}
                  onChange={e => setEvakuasiForm({ ...evakuasiForm, kapasitas: e.target.value })}
                  className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-200">Fasilitas Tersedia</Label>
              <Textarea
                rows={2}
                required
                placeholder="Contoh: Pendopo, Aula, Dapur Umum, 4 Toilet, Genset 5 KVA, Posko Medis..."
                value={evakuasiForm.fasilitas || ''}
                onChange={e => setEvakuasiForm({ ...evakuasiForm, fasilitas: e.target.value })}
                className="bg-slate-900 border-white/10 text-white rounded-xl text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Penanggung Jawab Lokasi (PIC)</Label>
                <Input
                  required
                  placeholder="Contoh: Bpk. Kades & Sekdes (08xx-xxxx-xxxx)"
                  value={evakuasiForm.penanggungJawab || ''}
                  onChange={e => setEvakuasiForm({ ...evakuasiForm, penanggungJawab: e.target.value })}
                  className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-200">Status Kesiapan</Label>
                <Select
                  value={evakuasiForm.statusKesiapan || 'Siap Digunakan'}
                  onValueChange={v => setEvakuasiForm({ ...evakuasiForm, statusKesiapan: v })}
                >
                  <SelectTrigger className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="Siap Digunakan">Siap Digunakan</SelectItem>
                    <SelectItem value="Siaga Darurat">Siaga Darurat</SelectItem>
                    <SelectItem value="Dalam Perbaikan">Dalam Perbaikan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-200">Foto Lokasi (Opsional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="URL Foto (https://...)"
                  value={evakuasiForm.fotoUrl || ''}
                  onChange={e => setEvakuasiForm({ ...evakuasiForm, fotoUrl: e.target.value })}
                  className="bg-slate-900 border-white/10 text-white rounded-xl text-xs h-10 flex-1"
                />
                <input
                  type="file"
                  ref={tesFileInputRef}
                  onChange={handleUploadTesFoto}
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isUploadingTes}
                  onClick={() => tesFileInputRef.current?.click()}
                  className="border-white/10 bg-slate-900 text-white hover:bg-slate-800 rounded-xl h-10 px-3 shrink-0 gap-1.5 text-xs font-bold"
                >
                  {isUploadingTes ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  <span>Unggah</span>
                </Button>
              </div>
            </div>
            <DialogFooter className="pt-3">
              <Button type="button" variant="ghost" onClick={() => setIsEvakuasiModalOpen(false)}>Batal</Button>
              <Button type="submit" className="bg-[#d4e157] text-slate-950 font-bold">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

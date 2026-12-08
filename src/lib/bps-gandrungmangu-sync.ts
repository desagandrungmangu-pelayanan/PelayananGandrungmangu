import { Firestore, doc, getDoc, setDoc, collection, getDocs, addDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { DEFAULT_VILLAGE_STATISTICS } from './statistik-default-data';
import { SEED_STATISTIK_SOSIAL } from './statistik-sosial-data';
import { DEFAULT_PELAYANAN_CONTENT, PELAYANAN_CONTENT_DOC } from './pelayanan-content';
import { SOLID_JALAN_KABUPATEN_GANDRUNGMANGU, SOLID_JALAN_DESA_GANDRUNGMANGU } from './solid-jalan-gandrungmangu';

/**
 * Data resmi Desa Gandrungmangu hasil ekstraksi dari:
 * BPS Kabupaten Cilacap — Kecamatan Gandrungmangu Dalam Angka 2025 (Volume 36, 2025, Data Tahun 2024)
 * File referensi tersimpan di: /public/data/kecamatan-gandrungmangu-dalam-angka-2025.md
 */
export const BPS_GANDRUNGMANGU_2025_PROFILE_PAYLOAD = {
  luasWilayah: 7.55,
  luasWilayahKm2: 7.55,
  persentaseLuasKecamatan: '6,34%',
  totalPenduduk: 11287,
  jumlahPenduduk: 11287,
  persentasePendudukKecamatan: '9,63%',
  jumlahLakiLaki: 5800,
  jumlahPerempuan: 5487,
  pendudukLakiLaki: '5.800',
  pendudukPerempuan: '5.487',
  kepadatanPenduduk: '1.495 jiwa/km²',
  rasioJenisKelamin: '105,70',
  jumlahRW: 8,
  jumlahRw: '8',
  jumlahRT: 56,
  jumlahRt: '56',
  jarakKecamatan: 5,
  jarakKecamatanKm: 5,
  jarakKabupaten: 46,
  jarakKabupatenKm: 46,
  ketinggianMdpl: '±15 mdpl',
  kodeWilayahKemendagri: '33.01.10.2004',
  kodePos: '53254',
  batasUtara: 'Desa Gandrungmanis / Desa Gandrungmangu',
  batasTimur: 'Desa Sidaurip / Desa Cisumur',
  batasSelatan: 'Desa Gintungreja / Kecamatan Patimuan',
  batasBarat: 'Desa Gandrungmanis / Kecamatan Sidareja',
  koordinatLat: '-7.5425',
  koordinatLng: '108.8475',
  deskripsiPeta:
    'Desa Gandrungmangu terletak di bagian selatan-tengah Kecamatan Gandrungmangu dengan luas wilayah 7,55 km² (6,34% luas kecamatan), berjarak 5 km dari ibu kota Kecamatan Gandrungmangu dan 46 km dari ibu kota Kabupaten Cilacap. Wilayahnya bercorak agraris padat penduduk (11.287 jiwa — terbesar di Kecamatan Gandrungmangu) dengan lahan persawahan produktif serta permukiman warga yang tersebar di 8 RW dan 56 RT.',
  catatanWilayahDusun:
    'Berdasarkan data administrasi dan BPS Master File Desa (MFD) 2024, Desa Gandrungmangu (Kode Wilayah Kemendagri 33.01.10.2004, Kode Pos 53254) terbagi ke dalam 8 Rukun Warga (RW) dan 56 Rukun Tetangga (RT) dengan 3.703 Kepala Keluarga (SOLID 2025).',
  catatanSumberBps:
    'Badan Pusat Statistik Kabupaten Cilacap. Kecamatan Gandrungmangu Dalam Angka 2025, Volume 36, 2025 (Katalog 1102001.3301100, Data Tahun 2024).',
  sejarahTimeline: [
    {
      period: 'Babad Alas & Pembentukan Permukiman',
      title: 'Cikal Bakal Permukiman Agraris Desa Gandrungmangu',
      desc: 'Para sesepuh perintis membuka lahan persawahan dan permukiman subur di kawasan selatan Gandrungmangu yang berkembang menjadi pusat kehidupan agraris dan sosial kemasyarakatan Desa Gandrungmangu.',
    },
    {
      period: 'Penataan Wilayah Administratif',
      title: 'Penataan Dusun, 8 RW & 56 RT',
      desc: 'Desa Gandrungmangu (Kode Wilayah Kemendagri 33.01.10.2004, Kode Pos 53254) menata wilayah seluas 7,55 km² ke dalam 8 Rukun Warga (RW) dan 56 Rukun Tetangga (RT) berdasarkan Pemutakhiran Master File Desa (MFD) BPS 2024.',
    },
    {
      period: 'Penguatan Infrastruktur & Ekonomi Desa',
      title: 'Konektivitas 19 Ruas Jalan Desa & Sentra Pertanian',
      desc: 'Pengembangan aksesibilitas melalui 3 ruas Jalan Kabupaten (8,04 km) serta 19 ruas Jalan Desa (10,85 km, SOLID Gandrungmangu) menopang aktivitas pertanian pangan, perdagangan, dan UMKM warga.',
    },
    {
      period: 'Era Transformasi Digital (2024–2025)',
      title: 'Pelayanan Publik Digital & Keterbukaan Data',
      desc: 'Dengan penduduk 11.287 jiwa (terbanyak di Kecamatan Gandrungmangu, 68,94% usia produktif menurut BPS 2025), Pemerintah Desa Gandrungmangu menghadirkan layanan surat online, transparansi APBDes, dan keterbukaan statistik desa berbasis digital.',
    },
  ],
  kenaliHighlights: [
    'Luas 7,55 km² (6,34% luas Kecamatan Gandrungmangu)',
    'Penduduk 11.287 Jiwa (5.800 Laki-laki & 5.487 Perempuan, 2024)',
    '8 RW & 56 RT • 3.703 KK • Kode Wilayah 33.01.10.2004 • Kode Pos 53254',
    '5 km ke Pusat Kecamatan Gandrungmangu',
    '46 km ke Ibu Kota Kabupaten Cilacap',
    'Kepadatan 1.495 jiwa/km² • Rasio Jenis Kelamin 105,70',
  ],
  sejarahTitle: 'Sejarah Desa Gandrungmangu',
  sejarahAsalUsul: `KEDUDUKAN & PERKEMBANGAN WILAYAH DESA GANDRUNGMANGU
Desa Gandrungmangu merupakan salah satu dari 14 desa administratif di wilayah Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah (Kode Wilayah Kemendagri 33.01.10.2004, Kode Pos 53254). Wilayah Desa Gandrungmangu memiliki luas 7,55 km² (6,34% luas Kecamatan Gandrungmangu), berjarak 5 km dari ibu kota Kecamatan Gandrungmangu dan 46 km dari ibu kota Kabupaten Cilacap.

PENATAAN ADMINISTRASI & KEPENDUDUKAN
Berdasarkan publikasi resmi BPS Kabupaten Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025, data tahun 2024), Desa Gandrungmangu merupakan desa dengan jumlah penduduk terbesar di Kecamatan Gandrungmangu, yakni 11.287 jiwa (9,63% penduduk kecamatan), terdiri atas 5.800 laki-laki dan 5.487 perempuan dengan kepadatan 1.495 jiwa/km² serta rasio jenis kelamin 105,70. Secara administratif, desa ini terbagi dalam 8 Rukun Warga (RW) dan 56 Rukun Tetangga (RT) (BPS MFD 2024).

DINAMIKA EKONOMI, INFRASTRUKTUR & SOSIAL
Sebanyak 7.781 jiwa (68,94%) warga Desa Gandrungmangu berada pada kelompok usia produktif 15–64 tahun yang menggerakkan sektor pertanian pangan, perdagangan rakyat, UMKM, dan jasa. Konektivitas wilayah didukung oleh 3 ruas Jalan Kabupaten (8.037 m) serta 19 ruas Jalan Desa (10.845 m) yang tercatat pada portal SOLID Kecamatan Gandrungmangu.`,
  sejarahContent: `KEDUDUKAN & PERKEMBANGAN WILAYAH DESA GANDRUNGMANGU
Desa Gandrungmangu merupakan salah satu dari 14 desa administratif di wilayah Kecamatan Gandrungmangu, Kabupaten Cilacap, Provinsi Jawa Tengah (Kode Wilayah Kemendagri 33.01.10.2004, Kode Pos 53254). Wilayah Desa Gandrungmangu memiliki luas 7,55 km² (6,34% luas Kecamatan Gandrungmangu), berjarak 5 km dari ibu kota Kecamatan Gandrungmangu dan 46 km dari ibu kota Kabupaten Cilacap.

PENATAAN ADMINISTRASI & KEPENDUDUKAN
Berdasarkan publikasi resmi BPS Kabupaten Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025, data tahun 2024), Desa Gandrungmangu merupakan desa dengan jumlah penduduk terbesar di Kecamatan Gandrungmangu, yakni 11.287 jiwa (9,63% penduduk kecamatan), terdiri atas 5.800 laki-laki dan 5.487 perempuan dengan kepadatan 1.495 jiwa/km² serta rasio jenis kelamin 105,70. Secara administratif, desa ini terbagi dalam 8 Rukun Warga (RW) dan 56 Rukun Tetangga (RT) (BPS MFD 2024).

DINAMIKA EKONOMI, INFRASTRUKTUR & SOSIAL
Sebanyak 7.781 jiwa (68,94%) warga Desa Gandrungmangu berada pada kelompok usia produktif 15–64 tahun yang menggerakkan sektor pertanian pangan, perdagangan rakyat, UMKM, dan jasa. Konektivitas wilayah didukung oleh 3 ruas Jalan Kabupaten (8.037 m) serta 19 ruas Jalan Desa (10.845 m) yang tercatat pada portal SOLID Kecamatan Gandrungmangu.`,
  amanatNilaiLuhur:
    'Membangun Desa Gandrungmangu berpijak pada semangat gotong royong, menjaga kerukunan lintas dusun dan generasi, serta menghadirkan tata kelola pemerintahan yang transparan dan melayani demi kemakmuran seluruh warga.',
  catatanVerifikasiSejarah:
    'Data wilayah (7,55 km²), administrasi (8 RW / 56 RT, Kode Kemendagri 33.01.10.2004), kependudukan (11.287 jiwa), dan infrastruktur jalan (3 ruas Jalan Kabupaten & 19 ruas Jalan Desa) telah diverifikasi terhadap BPS Kabupaten Cilacap (Kecamatan Gandrungmangu Dalam Angka 2025, Vol. 36) serta portal SOLID Kecamatan Gandrungmangu. Rincian silsilah tokoh pendiri dan daftar Kepala Desa terdahulu dapat dilengkapi langsung sesuai arsip resmi Pemerintah Desa Gandrungmangu.',
  potensiPertanian:
    'Dengan luas wilayah 7,55 km² (755 Ha), sektor pertanian pangan (padi sawah, palawija, hortikultura, dan tanaman pekarangan) menjadi penopang utama ekonomi warga Desa Gandrungmangu.',
  potensiUmkm:
    'Usaha mikro, perdagangan lokal, dan jasa rumah tangga yang tersebar di 8 RW / 56 RT menjadi penggerak perputaran ekonomi warga Desa Gandrungmangu, diperkuat sinergi BUMDes & BUMDesma Mandiri Gandrungmangu.',
  sektorPeternakan:
    'Pengembangan peternakan rakyat (unggas, kambing, sapi) dan budidaya perikanan air tawar untuk diversifikasi pendapatan dan pemenuhan protein warga Desa Gandrungmangu.',
};

export interface SyncBpsResult {
  profilUpdated: boolean;
  statistikUpdated: boolean;
  sosialUpdated: boolean;
  pelayananContentUpdated: boolean;
  pelayananDocAdded: boolean;
  jalanKabupatenSynced: number;
  jalanDesaSynced: number;
}

/**
 * Menyelaraskan 3 ruas Jalan Kabupaten & 19 ruas Jalan Desa khusus Desa Gandrungmangu
 * dari portal resmi SOLID Kecamatan Gandrungmangu (solid.gandrungmangu.id) ke Firestore.
 * Membersihkan dokumen solid-* lama (desa lain) agar tidak tersisa duplikat.
 */
export async function syncSolidRoadsToFirestore(firestore: Firestore): Promise<{
  jalanKabupatenSynced: number;
  jalanDesaSynced: number;
}> {
  const validKabIds = new Set(SOLID_JALAN_KABUPATEN_GANDRUNGMANGU.map((item) => item.id || `solid-kab-${item.noRuas}`));
  const validDesaIds = new Set(SOLID_JALAN_DESA_GANDRUNGMANGU.map((item) => item.id || `solid-desa-${item.noUrut}`));

  const [existingKabSnap, existingDesaSnap] = await Promise.all([
    getDocs(collection(firestore, 'jalanKabupaten')),
    getDocs(collection(firestore, 'jalanDesa')),
  ]);

  const batch = writeBatch(firestore);

  // Hapus dokumen solid-kab-* lama yang bukan milik Desa Gandrungmangu
  existingKabSnap.docs.forEach((d) => {
    if (d.id.startsWith('solid-kab-') && !validKabIds.has(d.id)) {
      batch.delete(d.ref);
    }
  });

  // Hapus dokumen solid-desa-* lama yang tidak ada di daftar terbaru
  existingDesaSnap.docs.forEach((d) => {
    if (d.id.startsWith('solid-desa-') && !validDesaIds.has(d.id)) {
      batch.delete(d.ref);
    }
  });

  for (const item of SOLID_JALAN_KABUPATEN_GANDRUNGMANGU) {
    const docId = item.id || `solid-kab-${item.noRuas}`;
    batch.set(
      doc(firestore, 'jalanKabupaten', docId),
      {
        ...item,
        id: docId,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  for (const item of SOLID_JALAN_DESA_GANDRUNGMANGU) {
    const docId = item.id || `solid-desa-${item.noUrut}`;
    batch.set(
      doc(firestore, 'jalanDesa', docId),
      {
        ...item,
        id: docId,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  return {
    jalanKabupatenSynced: SOLID_JALAN_KABUPATEN_GANDRUNGMANGU.length,
    jalanDesaSynced: SOLID_JALAN_DESA_GANDRUNGMANGU.length,
  };
}

/**
 * Menyelaraskan seluruh data Desa Gandrungmangu dari BPS 2025 ke Firestore secara aman (non-destructive merge):
 * - villageProfile/default (mempertahankan foto/konten yang sudah diisi admin)
 * - villageProfile/statistics (Statistik Kependudukan, Pendidikan, Kesehatan, Ekonomi, Pembangunan, SDGs, Indeks)
 * - statisticsSocial/default (Statistik Sosial / DTSEN jika belum ada)
 * - settings/pelayananDesa (Konten 9 tab Pelayanan Desa jika belum ada)
 * - pelayananDocs (menambahkan publikasi BPS 2025 di Pojok Baca jika belum ada)
 */
export async function syncAllBpsGandrungmangu2025ToFirestore(
  firestore: Firestore,
  options?: { scope?: 'all' | 'profil' | 'statistik' | 'pelayanan' | 'jalan' }
): Promise<SyncBpsResult> {
  const scope = options?.scope || 'all';
  const result: SyncBpsResult = {
    profilUpdated: false,
    statistikUpdated: false,
    sosialUpdated: false,
    pelayananContentUpdated: false,
    pelayananDocAdded: false,
    jalanKabupatenSynced: 0,
    jalanDesaSynced: 0,
  };

  // 1. Profil Desa (villageProfile/default)
  if (scope === 'all' || scope === 'profil') {
    const profileRef = doc(firestore, 'villageProfile', 'default');
    const snap = await getDoc(profileRef);
    const existing = snap.exists() ? snap.data() : {};

    // Jangan timpa teks sejarah jika admin sudah mengisinya secara manual (non-kosong)
    const payload: Record<string, any> = {
      ...BPS_GANDRUNGMANGU_2025_PROFILE_PAYLOAD,
      updatedAt: serverTimestamp(),
    };
    if (existing.sejarahAsalUsul && String(existing.sejarahAsalUsul).trim().length > 20) {
      payload.sejarahAsalUsul = existing.sejarahAsalUsul;
    }
    if (existing.sejarahContent && String(existing.sejarahContent).trim().length > 20) {
      payload.sejarahContent = existing.sejarahContent;
    }
    if (existing.amanatNilaiLuhur && String(existing.amanatNilaiLuhur).trim().length > 20) {
      payload.amanatNilaiLuhur = existing.amanatNilaiLuhur;
    }

    await setDoc(profileRef, payload, { merge: true });
    result.profilUpdated = true;
  }

  // 2. Statistik Desa (villageProfile/statistics & statisticsSocial/default)
  if (scope === 'all' || scope === 'statistik') {
    const statsRef = doc(firestore, 'villageProfile', 'statistics');
    await setDoc(
      statsRef,
      {
        ...DEFAULT_VILLAGE_STATISTICS,
        dataSource: 'BPS Kabupaten Cilacap — Kecamatan Gandrungmangu Dalam Angka 2025 (Vol. 36, Data 2024)',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    result.statistikUpdated = true;

    const socialRef = doc(firestore, 'statisticsSocial', 'default');
    const socialSnap = await getDoc(socialRef);
    if (!socialSnap.exists()) {
      await setDoc(
        socialRef,
        {
          ...SEED_STATISTIK_SOSIAL,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      result.sosialUpdated = true;
    }
  }

  // 3. Pelayanan Desa (settings/pelayananDesa & pelayananDocs)
  if (scope === 'all' || scope === 'pelayanan') {
    const pelRef = doc(firestore, PELAYANAN_CONTENT_DOC.collection, PELAYANAN_CONTENT_DOC.id);
    const pelSnap = await getDoc(pelRef);
    if (!pelSnap.exists()) {
      await setDoc(
        pelRef,
        {
          ...DEFAULT_PELAYANAN_CONTENT,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      result.pelayananContentUpdated = true;
    }

    // Tambahkan dokumen referensi BPS 2025 di Pojok Baca jika belum ada
    const docsSnap = await getDocs(collection(firestore, 'pelayananDocs'));
    const alreadyExists = docsSnap.docs.some((d) => {
      const data = d.data();
      return (
        String(data.link || '').includes('kecamatan-gandrungmangu-dalam-angka-2025') ||
        String(data.title || '').toLowerCase().includes('gandrungmangu dalam angka 2025')
      );
    });

    if (!alreadyExists) {
      await addDoc(collection(firestore, 'pelayananDocs'), {
        title: 'Kecamatan Gandrungmangu Dalam Angka 2025 (Data Resmi BPS Desa Gandrungmangu)',
        category: 'pojok-baca',
        link: '/data/kecamatan-gandrungmangu-dalam-angka-2025.md',
        createdAt: serverTimestamp(),
      });
      result.pelayananDocAdded = true;
    }
  }

  // 4. Jalan Kabupaten (3 ruas) & Jalan Desa (22 ruas) dari SOLID Gandrungmangu
  if (scope === 'all' || scope === 'jalan') {
    const roadRes = await syncSolidRoadsToFirestore(firestore);
    result.jalanKabupatenSynced = roadRes.jalanKabupatenSynced;
    result.jalanDesaSynced = roadRes.jalanDesaSynced;
  }

  return result;
}

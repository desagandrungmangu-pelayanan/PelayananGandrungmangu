# DESIGN.md — Portal Pemerintah Desa Gandrungmangu

## 1. Arah Visual: Civic Editorial Modern
Portal resmi Desa Gandrungmangu dirancang agar terasa **berwibawa, hangat, editorial, dan cepat diakses warga** (terutama dari ponsel). Bukan template SaaS generik, bukan neumorphism ramai, dan bukan deck slide berulang.

## 2. Sistem Warna (Single Source of Truth)
| Token | Light Mode | Dark Mode | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Canvas** | `#F8FAFB` | `#070D14` | Latar belakang utama halaman |
| **Surface** | `#FFFFFF` | `#0D1722` | Kartu, panel, tabel, dan formulir |
| **Surface Tint** | `#EEF5F8` | `#122130` | Panel sekunder, highlight lembut, input inset |
| **Ink Primary** | `#061E2B` | `#F1F5F9` | Judul & teks utama (kontras > 14:1) |
| **Ink Secondary** | `#475569` | `#94A3B8` | Deskripsi, metadata, label (kontras > 7:1) |
| **Brand Primary** | `#0E7490` | `#38BDF8` | Aksi utama, tautan aktif, identitas Ocean Teal |
| **Accent Gold** | `#C89B2B` / `#F4C430` | `#F4C430` | Sorotan strategis & CTA sekunder (dipakai hemat) |
| **Hairline Border** | `rgba(6, 30, 43, 0.08)` | `rgba(255, 255, 255, 0.09)` | Pemisah halus tanpa ghost-card |

## 3. Tipografi (2 Keluarga + 1 Mono)
- **Display / Editorial (`font-display`):** `Fraunces` — judul Hero & judul utama section dalam **Title Case / Sentence Case** (tracking `-0.02em` s.d. `-0.03em`).
- **UI & Body (`font-sans`):** `Plus Jakarta Sans` — navigasi, kartu, formulir, tabel, paragraf (`max-w-[68ch]`, `leading-relaxed`).
- **Data & Kode (`font-mono`):** `JetBrains Mono` dengan `tabular-nums` — khusus angka statistik, NOP PBB, NIK, nomor surat, dan koordinat GIS.

## 4. Prinsip Tata Letak & Craft
- **Tanpa Eyebrow/Kicker Berlebihan:** Biarkan judul utama berbicara sendiri tanpa pill ALL-CAPS di atas setiap heading.
- **Tanpa Nomor Urut Palsu:** Nomor (`01`, `02`, `03`) hanya digunakan jika konten benar-benar berupa urutan langkah/proses.
- **Elevasi Tunggal:** Pilih border halus ATAU bayangan lembut, bukan keduanya berlebihan.
- **Aksesibilitas & Browser Surfaces:** Kontras teks minimal 4.5:1 (AA), fokus keyboard terlihat jelas (`:focus-visible`), `prefers-reduced-motion` dihormati, seleksi teks & scrollbar mengikuti palet Ocean Teal.

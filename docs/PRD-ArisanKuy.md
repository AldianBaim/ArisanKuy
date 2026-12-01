# Product Requirements & Process Document (PRD) — ArisanKuy

> **Versi Dokumen:** 1.0  
> **Status:** Draft untuk Review  
> **Kategori Produk:** Web App Pencatatan & Manajemen Arisan (Non-Transaksional)

---

## 1. Ringkasan Eksekutif & Visi Produk

### 1.1 Latar Belakang
Pengelolaan arisan (RT/RW, kantor, keluarga, maupun pertemanan) umumnya masih dilakukan secara manual menggunakan buku tulis, spreadsheet yang rumit, atau pesan berantai di grup WhatsApp. Hal ini sering menimbulkan beberapa kendala:
- Riwayat pembayaran sulit dilacak dan rawan terlewat/salah catat.
- Bandar/Admin kewalahan menagih anggota satu per satu dan merekap bukti transfer dari chat.
- Anggota kurang mendapatkan transparansi secara *real-time* mengenai siapa yang sudah bayar, siapa yang sudah menang, dan jadwal periode berikutnya.

### 1.2 Solusi: ArisanKuy
**ArisanKuy** adalah aplikasi web pencatatan arisan yang **praktis, transparan, dan interaktif**. Bandar/Admin dapat mengelola banyak grup arisan dari satu dashboard, mencatat iuran & bukti transfer, mengocok pemenang secara interaktif, mengirim pengingat WhatsApp dalam sekali klik, serta membagikan **link publik read-only** agar seluruh anggota bisa memantau status arisan tanpa perlu repot membuat akun.

### 1.3 Batasan Ruang Lingkup (Strict Non-Goals)
> [!IMPORTANT]
> **ArisanKuy murni aplikasi pencatatan (record-keeping), BUKAN aplikasi pembayaran.**
> - **Tidak ada** integrasi *payment gateway*, *virtual account*, *e-wallet*, atau penampungan dana (*escrow*).
> - **Tidak ada** pemrosesan transfer uang di dalam aplikasi. Seluruh transaksi uang dilakukan secara mandiri di luar sistem (tunai, transfer bank, atau e-wallet pribadi antar anggota dan Bandar).
> - Aplikasi hanya mencatat status pembayaran, menyimpan arsip foto bukti transfer, menghitung rekapitulasi, dan menyajikan transparansi.

---

## 2. Target Pengguna & Skema Akses

| Peran | Skema Akses | Deskripsi & Hak Akses |
| :--- | :--- | :--- |
| **Admin / Bandar** | Login (Email/Password atau Google) | Pengelola arisan. Dapat membuat dan mengelola banyak grup arisan, menambah/mengedit anggota, mengatur periode & denda, mencatat & memverifikasi bukti pembayaran, menjalankan fitur Kocok Undian (Spin Wheel), mengirim pengingat WhatsApp, dan mengekspor laporan. |
| **Anggota Arisan** | Tanpa Login (via Link Publik Unik + Opsional PIN) | Peserta arisan. Cukup membuka link yang dibagikan Admin (contoh: `arisankuy.app/g/arisan-rt05-x9k2`) untuk melihat status pembayaran tiap periode, daftar pemenang, info rekening tujuan transfer Bandar, serta mengunggah bukti transfer manual untuk diverifikasi Admin. |

> [!TIP]
> **Privasi di Halaman Publik:** Untuk menjaga privasi anggota, nomor WhatsApp anggota **tidak ditampilkan** di halaman publik—hanya digunakan di sisi Admin untuk fitur pengingat WhatsApp.

---

## 3. Alur Proses Bisnis (Process Flows)

### 3.1 Siklus Hidup Grup & Periode Arisan
Diagram berikut menggambarkan alur end-to-end dari pembuatan grup hingga seluruh anggota mendapatkan giliran menang.

```mermaid
flowchart TD
    A["Admin Login & Buat Grup Arisan"] --> B["Atur Nominal, Jadwal, Denda & Mode Undian"]
    B --> C["Tambah Daftar Anggota / Slot"]
    C --> D["Bagikan Link Publik ke Grup WA Anggota"]
    D --> E["Mulai Periode Berjalan (Periode ke-N)"]
    E --> F{"Anggota Bayar di Luar Aplikasi"}
    F -->|"Upload via Link Publik"| G["Status: Menunggu Verifikasi"]
    F -->|"Bayar Tunai / Kirim WA ke Admin"| H["Admin Catat Lunas Langsung"]
    G --> I{"Admin Verifikasi Bukti"}
    I -->|"Valid"| J["Status: Lunas (atau Lunas + Denda)"]
    I -->|"Tidak Valid"| K["Tolak + Catatan -> Kembali Belum Bayar"]
    E -->|"Mendekati / Lewat Jatuh Tempo"| L["Admin Klik Pengingat WA (Template Otomatis)"]
    L --> F
    J --> M{"Siap Tentukan Pemenang?"}
    H --> M
    M -->|"Mode Kocok Acak"| N["Jalankan Spin Wheel Interaktif"]
    M -->|"Mode Giliran Tetap"| O["Pilih Pemenang Sesuai Urutan"]
    N --> P["Konfirmasi Pemenang Periode ke-N"]
    O --> P
    P --> Q["Bandar Serahkan Dana Manual & Upload Bukti Serah Terima"]
    Q --> R["Share Rekap WA / Export PDF & Excel"]
    R --> S{"Masih Ada Anggota Belum Menang?"}
    S -->|"Ya"| E
    S -->|"Tidak"| T["Grup Arisan Selesai (Arsip)"]
```

### 3.2 Alur Pencatatan & Verifikasi Bukti Transfer
```mermaid
sequenceDiagram
    actor Anggota
    participant Pub as Halaman Publik ArisanKuy
    participant DB as Database & Storage
    actor Admin as Admin / Bandar

    Anggota->>Pub: Buka Link Publik Grup (masukkan PIN jika aktif)
    Pub->>Anggota: Tampilkan info rekening Bandar & status periode
    Note over Anggota: Anggota transfer uang di luar aplikasi (m-Banking/E-Wallet)
    Anggota->>Pub: Klik "Kirim Bukti Transfer", pilih nama slot & upload foto struk
    Pub->>DB: Simpan gambar & ubah status ke "Menunggu Verifikasi"
    Admin->>DB: Buka Dashboard Periode -> Lihat daftar "Menunggu Verifikasi"
    Admin->>Admin: Cek mutasi rekening pribadi & foto struk
    alt Bukti Valid
        Admin->>DB: Klik "Approve" (otomatis hitung denda jika lewat jatuh tempo)
        DB->>Pub: Status berubah menjadi "Lunas" (terlihat real-time di Link Publik)
    else Bukti Tidak Valid / Salah Nominal
        Admin->>DB: Klik "Tolak" & isi alasan
        DB->>Pub: Status kembali "Belum Bayar" dengan catatan penolakan
    end
```

### 3.3 Alur Pengocokan Pemenang (Spin Wheel)
```mermaid
flowchart LR
    A["Buka Halaman Spin Wheel"] --> B["Filter Peserta Eligible (Status: Belum Menang)"]
    B --> C{"Aturan Wajib Lunas Aktif?"}
    C -->|"Ya"| D["Hanya Masukkan Slot yang Sudah Lunas Periode Ini"]
    C -->|"Tidak"| E["Masukkan Semua Slot yang Belum Menang"]
    D --> F["Tampilkan Roda Undian (Bisa Mode Fullscreen)"]
    E --> F
    F --> G["Admin Klik 'Putar Undian'"]
    G --> H["Animasi Spin + Konfeti + Tampil Nama Pemenang"]
    H --> I{"Admin Konfirmasi Hasil?"}
    I -->|"Simpan Pemenang"| J["Catat sebagai Pemenang Resmi Periode ke-N"]
    I -->|"Putar Ulang (Batal)"| F
```

---

## 4. Spesifikasi Fitur (MVP & Prioritas)

Prioritas: **P0** = Wajib ada pada rilis pertama (MVP), **P1** = Pengembangan lanjutan setelah MVP stabil.

### Modul 1: Autentikasi & Dashboard Multi-Grup
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-01 | Autentikasi Admin | Registrasi, login, logout, dan reset password untuk Admin/Bandar (Email/Password atau Google OAuth). | P0 |
| F-02 | Dashboard Multi-Grup | 1 akun Admin dapat membuat & mengelola banyak grup arisan (misal: Arisan RT, Arisan Kantor, Arisan Keluarga). Menampilkan kartu ringkasan: nama grup, periode berjalan, jumlah anggota lunas/belum, dan badge notifikasi bukti transfer yang menunggu verifikasi. | P0 |
| F-03 | Status Grup | Mendukung status grup: `Draft`, `Aktif`, `Selesai`, dan `Diarsipkan`. | P0 |

### Modul 2: Pengaturan Grup & Aturan Fleksibel
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-04 | Konfigurasi Jadwal & Nominal | Atur nama grup, deskripsi, nominal iuran per slot, frekuensi periode (`Mingguan`, `2 Mingguan`, `Bulanan`, atau `Custom` per N hari), serta tanggal mulai & jatuh tempo. | P0 |
| F-05 | Mode Penentuan Pemenang | Pilih sistem **Kocok Acak (Spin Wheel)** atau **Giliran Tetap (Fixed Order)** dengan urutan yang dapat diatur Admin. | P0 |
| F-06 | Aturan Denda Keterlambatan | Opsi mengaktifkan denda keterlambatan: nominal tetap per keterlambatan atau per hari keterlambatan, beserta masa tenggang (*grace period*). Denda dihitung otomatis sebagai catatan tambahan saat lewat jatuh tempo (Admin tetap bisa membebaskan/edit denda secara manual). | P0 |
| F-07 | Informasi Rekening Bandar | Kolom teks/daftar rekening tujuan (Nama Bank/E-Wallet, No. Rekening, Atas Nama) untuk ditampilkan di Halaman Publik sebagai panduan transfer anggota. | P0 |
| F-08 | Pengaturan Privasi Link Publik | Generate slug unik, tombol aktif/nonaktifkan akses publik, opsi pasang PIN 4–6 digit, dan toggle izinkan/nonaktifkan upload bukti transfer dari halaman publik. | P0 |

### Modul 3: Manajemen Anggota & Slot
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-09 | CRUD Anggota & Multi-Slot | Tambah, edit, dan hapus anggota (Nama, Nomor WA, Catatan). Mendukung **Multi-Slot** (satu orang dapat memiliki lebih dari 1 slot/nama arisan, misalnya "Budi #1" dan "Budi #2"). | P0 |
| F-10 | Status Keikutsertaan & Riwayat | Menandai slot yang `Belum Menang` atau `Sudah Menang` (beserta info menang di periode ke berapa). | P0 |
| F-11 | Import Anggota Cepat | Tambah banyak anggota sekaligus dengan copy-paste daftar nama (1 baris = 1 anggota). | P1 |

### Modul 4: Pencatatan Iuran & Verifikasi Bukti Transfer
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-12 | Matriks Pembayaran per Periode | Tampilan daftar seluruh slot pada periode berjalan dengan status: `Belum Bayar`, `Menunggu Verifikasi`, `Lunas`, dan `Lunas + Denda`. Dilengkapi filter status dan pencarian nama. | P0 |
| F-13 | Pencatatan Manual oleh Admin | Admin dapat langsung menandai anggota sebagai `Lunas` (misal bayar tunai atau kirim bukti lewat WA pribadi), memilih metode (`Tunai` / `Transfer`), tanggal bayar, nominal denda (jika ada), catatan, dan opsional mengunggah foto bukti. | P0 |
| F-14 | Verifikasi Bukti Transfer | Panel khusus untuk meninjau foto bukti transfer yang diunggah anggota lewat Link Publik. Admin dapat klik **Approve** (menjadi Lunas) atau **Tolak** (kembali Belum Bayar + alasan penolakan). | P0 |
| F-15 | Catatan Penyerahan Dana ke Pemenang | Pada setiap periode yang sudah ada pemenangnya, Admin dapat menandai status penyerahan dana (`Belum Diserahkan` / `Sudah Diserahkan`), tanggal serah terima, dan mengunggah foto bukti transfer/penyerahan ke pemenang agar transparan bagi seluruh anggota. | P0 |

### Modul 5: Kocok Undian Interaktif (Spin Wheel)
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-16 | Spin Wheel Interaktif | Roda undian visual berbasis animasi halus dengan efek suara & konfeti. Otomatis hanya memuat daftar slot yang **Belum Menang**. | P0 |
| F-17 | Filter Kelayakan & Mode Presentasi | Opsi toggle "Hanya ikutkan anggota yang sudah lunas periode ini" serta tombol **Fullscreen** agar nyaman ditampilkan saat kumpul langsung atau *share screen* Zoom/Google Meet. | P0 |
| F-18 | Konfirmasi & Riwayat Undian | Setelah roda berhenti, Admin dapat mengonfirmasi pemenang (tersimpan resmi ke database beserta timestamp) atau membatalkan/putar ulang jika ada kesepakatan khusus. | P0 |

### Modul 6: Pengingat WhatsApp (WA Deep Link)
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-19 | Tombol Pengingat Individual | Di samping setiap anggota yang `Belum Bayar`, tersedia tombol **"Ingatkan via WA"** yang langsung membuka WhatsApp (`wa.me/628...`) dengan pesan pengingat yang sudah terisi otomatis. | P0 |
| F-20 | Kustomisasi Template Pesan | Admin dapat mengubah template pesan pengingat dengan variabel dinamis: `{nama}`, `{grup}`, `{periode}`, `{nominal}`, `{denda}`, `{jatuh_tempo}`, dan `{link_publik}`. | P0 |
| F-21 | Salin Rekap ke Grup WA | Tombol 1-klik **"Salin Rekap WA"** yang menghasilkan teks rapi ber-emoji (daftar yang sudah lunas, belum bayar, total terkumpul, dan pemenang) siap ditempel ke grup WhatsApp. | P0 |

### Modul 7: Halaman Publik Anggota (Read-Only + Upload Bukti)
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-22 | Dashboard Transparansi Publik | Tampilan mobile-first berisi: info grup, progres periode (misal: Periode 4 dari 12), total dana tercatat periode ini, pemenang terakhir, daftar status iuran seluruh anggota, dan riwayat pemenang dari periode 1 hingga sekarang. | P0 |
| F-23 | Form Kirim Bukti Transfer | Jika diaktifkan oleh Admin, anggota dapat memilih nama slot miliknya yang masih `Belum Bayar`, mengunggah foto struk transfer (JPG/PNG/WebP), dan menambahkan catatan singkat tanpa perlu login. | P0 |

### Modul 8: Export & Share Laporan
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :---: |
| F-24 | Export Laporan PDF | Unduh laporan rapi per periode maupun rekap keseluruhan grup (daftar anggota, status lunas/denda, ringkasan kas tercatat, dan daftar pemenang). | P0 |
| F-25 | Export Excel / CSV | Unduh tabel matriks pembayaran seluruh periode dalam format `.xlsx` atau `.csv` untuk kebutuhan arsip spreadsheet. | P0 |

---

## 5. Struktur Data & Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ ARISAN_GROUPS : "mengelola"
    ARISAN_GROUPS ||--o{ MEMBERS : "memiliki"
    ARISAN_GROUPS ||--o{ PERIODS : "terdiri dari"
    PERIODS ||--o{ PAYMENTS : "mencatat"
    MEMBERS ||--o{ PAYMENTS : "melakukan"
    PERIODS ||--o| MEMBERS : "pemenang"

    USERS {
        uuid id PK
        string email UK
        string name
        string avatar_url
        timestamp created_at
    }

    ARISAN_GROUPS {
        uuid id PK
        uuid admin_id FK
        string name
        text description
        string public_slug UK
        string public_pin "nullable"
        boolean allow_public_upload
        integer contribution_amount
        string frequency "weekly | biweekly | monthly | custom"
        integer custom_interval_days "nullable"
        string draw_mode "spin_wheel | fixed_order"
        boolean late_fee_enabled
        integer late_fee_amount
        string late_fee_type "flat | per_day"
        text bank_info_text
        text wa_reminder_template
        string status "draft | active | completed | archived"
        timestamp created_at
    }

    MEMBERS {
        uuid id PK
        uuid group_id FK
        string name
        string phone_wa "hanya tampil di sisi admin"
        integer fixed_order_no "nullable"
        boolean has_won
        string status "active | inactive"
        text notes
        timestamp created_at
    }

    PERIODS {
        uuid id PK
        uuid group_id FK
        integer period_number
        date start_date
        date due_date
        uuid winner_member_id FK "nullable"
        timestamp drawn_at "nullable"
        boolean payout_delivered
        timestamp payout_delivered_at "nullable"
        string payout_proof_url "nullable"
        string status "open | completed"
    }

    PAYMENTS {
        uuid id PK
        uuid period_id FK
        uuid member_id FK
        integer amount_paid
        integer late_fee_applied
        string payment_method "cash | transfer"
        string status "unpaid | pending_verification | paid | rejected"
        string proof_image_url "nullable"
        text notes "nullable"
        text rejection_reason "nullable"
        timestamp paid_at "nullable"
        timestamp verified_at "nullable"
    }
```

---

## 6. Arsitektur Halaman (Sitemap)

### Sisi Admin (Perlu Login)
1. `/login` & `/register` — Halaman masuk & pendaftaran Admin.
2. `/dashboard` — Daftar semua grup arisan yang dikelola, ringkasan metrik, dan tombol **"Buat Grup Baru"**.
3. `/groups/new` — Wizard pembuatan grup arisan baru (Info Dasar → Aturan & Denda → Tambah Anggota).
4. `/groups/[id]` — Halaman detail grup (Tab navigasi utama):
   - **Ringkasan & Periode Berjalan**: Daftar status bayar anggota, tombol verifikasi bukti, tombol Ingatkan WA, dan tombol Salin Rekap WA.
   - **Anggota**: Kelola daftar slot, nomor WA, dan urutan giliran (jika mode *fixed order*).
   - **Kocok Undian (`/groups/[id]/spin`)**: Halaman Spin Wheel interaktif dengan mode *Fullscreen*.
   - **Riwayat & Laporan (`/groups/[id]/reports`)**: Matriks seluruh periode, detail pemenang & bukti serah terima dana, tombol Export PDF & Excel/CSV.
   - **Pengaturan (`/groups/[id]/settings`)**: Edit aturan, denda, template WA, info rekening, dan pengaturan Link Publik / PIN.

### Sisi Publik (Tanpa Login)
1. `/g/[slug]` — Halaman publik grup arisan (dengan gerbang input PIN jika Admin mengaktifkan PIN). Menampilkan ringkasan grup, status bayar periode aktif, tombol **Kirim Bukti Transfer**, info rekening tujuan Bandar, dan riwayat pemenang.

---

## 7. Rekomendasi Tech Stack & Kebutuhan Non-Fungsional

### 7.1 Rekomendasi Tech Stack
| Lapisan | Teknologi Rekomendasi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework Fullstack** | **Next.js (App Router) + TypeScript** | Mendukung halaman admin interaktif sekaligus halaman publik (`/g/[slug]`) yang cepat dan ramah SEO/preview link WA (*Open Graph metadata*). |
| **UI & Styling** | **Tailwind CSS + shadcn/ui + Lucide Icons** | Desain modern, bersih, konsisten, dan *mobile-first* (mayoritas pengguna arisan mengakses dari HP). |
| **Database, Auth & Storage** | **Supabase** (PostgreSQL + Auth + Storage) | Satu platform untuk autentikasi Admin, database relasional PostgreSQL, dan penyimpanan foto bukti transfer (*bucket storage*) dengan biaya awal gratis (*generous free tier*). |
| **Spin Wheel & Animasi** | HTML5 Canvas / SVG + `canvas-confetti` | Ringan, mulus di HP maupun desktop, tanpa ketergantungan library berat. |
| **Export Laporan** | `jspdf` + `jspdf-autotable` (PDF), `xlsx` (Excel/CSV) | Dapat dijalankan langsung dari browser maupun server dengan format tabel rapi. |
| **Deployment** | **Vercel** | Integrasi instan dengan Next.js dan HTTPS otomatis. |

### 7.2 Kebutuhan Non-Fungsional (NFR)
- **Mobile-First UX:** Minimal 80% pengguna (terutama anggota lewat link WA) akan membuka ArisanKuy dari smartphone, sehingga seluruh tabel harus adaptif (card view di mobile).
- **Optimasi Gambar:** Foto bukti transfer otomatis dikompresi di sisi klien (maksimal ~500 KB, format WebP/JPEG) sebelum diunggah untuk menghemat storage dan kuota pengguna.
- **Keamanan & Privasi:**
  - Data sensitif seperti nomor WA anggota tidak pernah dikirim ke payload API halaman publik.
  - Validasi tipe file (hanya gambar) dan pembatasan ukuran file (*rate-limit* sederhana pada upload publik).
  - Slug publik menggunakan kombinasi nama + karakter acak agar tidak mudah ditebak.

---

## 8. Roadmap Implementasi

| Fase | Fokus Pekerjaan | Output Utama |
| :--- | :--- | :--- |
| **Fase 1: Pondasi & Core MVP** | Setup proyek Next.js + Supabase, skema database, autentikasi Admin, Dashboard Multi-Grup, CRUD Grup & Anggota, Pencatatan Iuran manual per periode. | Admin sudah bisa membuat grup, mengelola anggota, dan mencatat iuran bulanan/mingguan. |
| **Fase 2: Transparansi & Fitur Interaktif** | Halaman Publik (`/g/[slug]`) + opsional PIN, Upload & Verifikasi Bukti Transfer, fitur **Spin Wheel**, dan Pengingat WA (template + salin rekap WA). | Anggota bisa memantau secara transparan, mengirim bukti bayar, dan grup bisa mengocok pemenang di aplikasi. |
| **Fase 3: Laporan & Penyempurnaan** | Perhitungan denda otomatis, Bukti Serah Terima Dana ke Pemenang, Export PDF & Excel/CSV, optimasi tampilan mobile, dan testing end-to-end. | Aplikasi siap digunakan secara penuh untuk berbagai skenario arisan. |

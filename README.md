# ArisanKuy 🪙

**ArisanKuy** adalah aplikasi web pencatatan dan manajemen arisan digital yang **praktis, transparan, dan interaktif**. Dirancang khusus untuk pencatatan (tanpa fitur transaksi uang/payment gateway), sehingga Bandar dapat mencatat iuran dengan rapi sementara anggota cukup memantau lewat **Link Publik** tanpa perlu membuat akun.

> **Catatan Penting:** ArisanKuy murni aplikasi pencatatan (*record-keeping*). Seluruh transfer dana dilakukan di luar aplikasi (tunai, transfer bank, atau e-wallet pribadi antar anggota dan Bandar).

---

## ✨ Fitur Utama

- **Dashboard Multi-Grup** — Satu akun Admin/Bandar dapat mengelola banyak grup arisan sekaligus (Arisan RT, kantor, keluarga, dll.).
- **Aturan Fleksibel & Multi-Slot** — Mendukung frekuensi mingguan, 2 mingguan, bulanan, maupun custom; denda keterlambatan (tetap/per hari + toleransi); serta 1 anggota dengan banyak slot.
- **Pencatatan Iuran & Verifikasi Bukti Transfer** — Catat lunas (tunai/transfer + denda otomatis), tinjau & *Approve/Reject* bukti transfer yang dikirim anggota, serta catat bukti serah terima dana ke pemenang.
- **Kocok Undian Interaktif (Spin Wheel Adil & Transparan)**:
  - **Acak Urutan (Shuffle)** dengan algoritma **Fisher-Yates + Crypto CSPRNG** (`crypto.getRandomValues()`).
  - **Tahan & Lepas (*Hold to Spin*)** — lama menahan tombol menentukan kekuatan putaran roda secara fisik, tanpa kalkulasi pemenang di awal.
  - **Popup Selebrasi Pemenang** dengan konfeti 3 arah, efek suara, filter wajib lunas, dan **Mode Fullscreen** (cocok untuk *live* / *share screen*).
  - Mendukung juga mode **Urutan Giliran Tetap** (*Fixed Order*).
- **Pengingat & Rekap WhatsApp** — Tombol *Ingatkan WA* per anggota dengan template variabel yang dapat dikustomisasi + tombol 1-klik **Salin Rekap Grup WA**.
- **Halaman Publik Anggota (`/g/[slug]`)** — Tampilan *mobile-first* tanpa login, opsional proteksi **PIN**, privasi nomor WA terjaga (tidak tampil ke publik), info rekening tujuan Bandar, dan form **Kirim Bukti Transfer**.
- **Export Laporan** — Unduh rekap iuran & riwayat pemenang ke **PDF**, **Excel (`.xlsx`)**, dan **CSV**.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling & Font:** Tailwind CSS + Lucide Icons + Google Font **Montserrat**
- **Database & ORM:** SQLite lokal + Prisma ORM *(mudah dimigrasi ke PostgreSQL/Supabase)*
- **Autentikasi:** Email & Password (`bcryptjs` + JWT HTTP-only cookie via `jose`)
- **Animasi & Export:** HTML5 Canvas, `canvas-confetti`, `jspdf`, `jspdf-autotable`, `xlsx`

---

## 🚀 Cara Menjalankan di Lokal

### 1. Prasyarat
- Node.js `v20+` dan `npm`

### 2. Instalasi Dependensi
```bash
cd arisankuy
npm install
```

### 3. Konfigurasi Environment (`.env`)
Pastikan file `.env` sudah ada di root folder `arisankuy/`:
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="ganti-dengan-secret-acak-yang-aman"
```

### 4. Setup Database & Seed Data Demo
```bash
npm run db:push
npm run db:seed
```

### 5. Jalankan Server Development
```bash
npm run dev
```

Buka browser dan akses **http://localhost:3000**.

---

## 🧪 Akun & Link Demo (Hasil Seed)

| Jenis Akses | URL / Kredensial | Keterangan |
| :--- | :--- | :--- |
| **Login Admin** | `/login` — `admin@arisankuy.id` / `arisan123` | Akun Bandar pengelola 2 grup demo |
| **Link Publik 1** | `/g/rt05-cempaka` | Arisan RT 05 Cempaka (Bulanan, Spin Wheel, tanpa PIN) |
| **Link Publik 2** | `/g/divisi-tech` (PIN: `1234`) | Arisan Divisi Tech (Mingguan, Giliran Tetap, dengan PIN) |

---

## 📜 Daftar Script NPM

| Command | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Next.js |
| `npm run build` | Build aplikasi untuk produksi |
| `npm run start` | Menjalankan server produksi hasil build |
| `npm run db:push` | Sinkronisasi skema Prisma ke database SQLite |
| `npm run db:seed` | Mengisi data demo awal (Admin & 2 grup arisan) |
| `npm run db:studio` | Membuka Prisma Studio untuk inspeksi database |

---

## 📁 Struktur Proyek

```text
arisankuy/
├── docs/
│   └── PRD-ArisanKuy.md        # Dokumen PRD & Alur Proses Bisnis
├── prisma/
│   ├── schema.prisma           # Skema Database (User, ArisanGroup, Member, Period, Payment)
│   └── seed.ts                 # Seeder data demo
├── public/
│   └── uploads/                # Penyimpanan lokal foto bukti transfer & serah terima
└── src/
    ├── app/
    │   ├── api/                # REST API Routes (auth, groups, members, periods, payments, public, upload)
    │   ├── dashboard/          # Dashboard Multi-Grup Admin
    │   ├── g/[slug]/           # Halaman Publik Anggota (tanpa login + PIN + upload bukti)
    │   ├── groups/             # Buat grup baru & halaman kelola grup
    │   ├── login/ & register/  # Halaman autentikasi Admin
    │   └── page.tsx            # Landing page
    ├── components/
    │   ├── Navbar.tsx
    │   └── group/              # PeriodPaymentsTab, SpinWheelTab, MembersTab, ReportsTab, SettingsTab
    ├── lib/                    # prisma, auth, format (WA/denda/rupiah), upload
    └── types/                  # Shared TypeScript DTOs
```

---

## 📄 Dokumentasi Produk

Dokumentasi spesifikasi fitur lengkap, diagram alur proses (Mermaid), dan ERD tersedia di [docs/PRD-ArisanKuy.md](docs/PRD-ArisanKuy.md).

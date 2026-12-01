import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Disc3,
  FileSpreadsheet,
  MessageCircle,
  ShieldCheck,
  Users,
} from "lucide-react";

export default function HomePage() {
  const features = [
    {
      icon: Users,
      title: "Multi-Grup & Multi-Slot",
      desc: "Kelola arisan RT, kantor, hingga keluarga dalam satu akun. Mendukung 1 orang punya banyak slot.",
    },
    {
      icon: Disc3,
      title: "Spin Wheel Interaktif",
      desc: "Kocok pemenang langsung di layar dengan animasi roda undian, suara, konfeti, dan mode Fullscreen.",
    },
    {
      icon: ShieldCheck,
      title: "Link Publik Tanpa Login",
      desc: "Anggota cukup buka link grup untuk cek status bayar, daftar pemenang, dan kirim bukti transfer.",
    },
    {
      icon: MessageCircle,
      title: "Pengingat & Rekap WA",
      desc: "Tagih anggota yang belum bayar dalam 1 klik via template WhatsApp atau salin rekap grup otomatis.",
    },
    {
      icon: FileSpreadsheet,
      title: "Export PDF & Excel",
      desc: "Unduh laporan kas arisan rapi per periode atau rekap keseluruhan kapan saja untuk arsip.",
    },
    {
      icon: CheckCircle2,
      title: "100% Pencatatan, Bebas Ribet",
      desc: "Tanpa payment gateway atau biaya admin. Dana tetap mengalir langsung antar anggota & bandar.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/70 via-white to-slate-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5 font-bold text-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Coins className="h-5 w-5" />
          </div>
          <span className="text-xl tracking-tight">
            Arisan<span className="text-emerald-600">Kuy</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Masuk Admin
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            Daftar Gratis
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
            ✨ Khusus Pencatatan & Transparansi — Tanpa Transaksi Uang
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Catat Arisan Lebih Rapi,{" "}
            <span className="text-emerald-600">Transparan</span>, & Seru!
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Tinggalkan buku catatan dan rekap chat yang tercecer. Dengan{" "}
            <strong>ArisanKuy</strong>, Bandar cukup catat di satu tempat—anggota
            tinggal pantau lewat link publik tanpa perlu bikin akun.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 sm:w-auto"
            >
              Mulai Kelola Arisan
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/g/rt05-cempaka"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:w-auto"
            >
              Lihat Contoh Link Publik (RT 05)
            </Link>
          </div>
        </div>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                {f.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {f.desc}
              </p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";

interface DraftMember {
  name: string;
  phoneWa: string;
  notes: string;
}

export default function NewGroupPage() {
  const router = useRouter();
  const [adminName, setAdminName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Basic Info
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contributionAmount, setContributionAmount] = useState("100000");
  const [frequency, setFrequency] = useState<"weekly" | "biweekly" | "monthly" | "custom">("monthly");
  const [customIntervalDays, setCustomIntervalDays] = useState("30");
  const [firstDueDate, setFirstDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split("T")[0];
  });

  // Rules
  const [drawMode, setDrawMode] = useState<"spin_wheel" | "fixed_order">("spin_wheel");
  const [requirePaidToDraw, setRequirePaidToDraw] = useState(true);
  const [lateFeeEnabled, setLateFeeEnabled] = useState(false);
  const [lateFeeAmount, setLateFeeAmount] = useState("5000");
  const [lateFeeType, setLateFeeType] = useState<"flat" | "per_day">("flat");
  const [gracePeriodDays, setGracePeriodDays] = useState("2");

  // Public & Bank Info
  const [bankInfoText, setBankInfoText] = useState("");
  const [publicPin, setPublicPin] = useState("");
  const [allowPublicUpload, setAllowPublicUpload] = useState(true);

  // Initial Members
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [members, setMembers] = useState<DraftMember[]>([
    { name: "", phoneWa: "", notes: "" },
    { name: "", phoneWa: "", notes: "" },
  ]);

  useEffect(() => {
    fetch("/api/auth/me").then(async (res) => {
      if (!res.ok) {
        router.push("/login");
        return;
      }
      const d = await res.json();
      setAdminName(d.user.name);
    });
  }, [router]);

  function addMemberRow() {
    setMembers((prev) => [...prev, { name: "", phoneWa: "", notes: "" }]);
  }

  function removeMemberRow(idx: number) {
    setMembers((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateMemberRow(idx: number, field: keyof DraftMember, value: string) {
    setMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    let parsedMembers: DraftMember[] = [];
    if (bulkMode) {
      parsedMembers = bulkText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const [rawName, rawPhone] = line.split(",").map((s) => s.trim());
          return { name: rawName || "", phoneWa: rawPhone || "", notes: "" };
        })
        .filter((m) => m.name.length > 0);
    } else {
      parsedMembers = members.filter((m) => m.name.trim().length > 0);
    }

    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          contributionAmount: Number(contributionAmount),
          frequency,
          customIntervalDays:
            frequency === "custom" ? Number(customIntervalDays) : null,
          firstDueDate,
          drawMode,
          requirePaidToDraw,
          lateFeeEnabled,
          lateFeeAmount: lateFeeEnabled ? Number(lateFeeAmount) : 0,
          lateFeeType,
          gracePeriodDays: lateFeeEnabled ? Number(gracePeriodDays) : 0,
          bankInfoText,
          publicPin: publicPin.trim() || null,
          allowPublicUpload,
          members: parsedMembers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat grup.");
        setSubmitting(false);
        return;
      }
      router.push(`/groups/${data.group.id}`);
    } catch {
      setError("Koneksi bermasalah.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar adminName={adminName || "Admin"} />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Buat Grup Arisan Baru
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atur nominal iuran, jadwal, aturan kocok/denda, dan daftar anggota awal.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Section 1: Info Dasar */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              1. Informasi Dasar & Jadwal
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Nama Grup Arisan *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Arisan Keluarga Besar Pak Harto"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Deskripsi / Catatan Grup (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Kocok tiap tanggal 10 malam di rumah pemenang sebelumnya."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Nominal Iuran per Slot (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={1000}
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Frekuensi Periode
                </label>
                <select
                  value={frequency}
                  onChange={(e) =>
                    setFrequency(
                      e.target.value as "weekly" | "biweekly" | "monthly" | "custom"
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                >
                  <option value="weekly">Mingguan</option>
                  <option value="biweekly">2 Mingguan</option>
                  <option value="monthly">Bulanan</option>
                  <option value="custom">Custom (per N hari)</option>
                </select>
              </div>

              {frequency === "custom" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Interval Hari
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={customIntervalDays}
                    onChange={(e) => setCustomIntervalDays(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Jatuh Tempo Periode 1
                </label>
                <input
                  type="date"
                  required
                  value={firstDueDate}
                  onChange={(e) => setFirstDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Aturan Undian, Denda & Privasi */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              2. Aturan Undian, Denda & Link Publik
            </h2>

            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Sistem Penentuan Pemenang
                  </label>
                  <select
                    value={drawMode}
                    onChange={(e) =>
                      setDrawMode(e.target.value as "spin_wheel" | "fixed_order")
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="spin_wheel">Kocok Acak (Spin Wheel)</option>
                    <option value="fixed_order">Urutan Giliran Tetap</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    PIN Link Publik (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={publicPin}
                    onChange={(e) => setPublicPin(e.target.value)}
                    placeholder="Kosongkan jika bebas diakses"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={requirePaidToDraw}
                    onChange={(e) => setRequirePaidToDraw(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Hanya anggota yang sudah lunas periode berjalan yang ikut
                  dikocok
                </label>

                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={allowPublicUpload}
                    onChange={(e) => setAllowPublicUpload(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Izinkan anggota mengunggah bukti transfer melalui Link Publik
                </label>

                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={lateFeeEnabled}
                    onChange={(e) => setLateFeeEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Aktifkan pencatatan denda keterlambatan
                </label>
              </div>

              {lateFeeEnabled && (
                <div className="grid gap-4 rounded-xl bg-amber-50/70 p-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Nominal Denda (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={lateFeeAmount}
                      onChange={(e) => setLateFeeAmount(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Tipe Denda
                    </label>
                    <select
                      value={lateFeeType}
                      onChange={(e) =>
                        setLateFeeType(e.target.value as "flat" | "per_day")
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="flat">Tetap per Periode</option>
                      <option value="per_day">Per Hari Keterlambatan</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Toleransi (Hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={gracePeriodDays}
                      onChange={(e) => setGracePeriodDays(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Info Rekening / E-Wallet Tujuan Bandar (Tampil di Link Publik)
                </label>
                <textarea
                  rows={3}
                  value={bankInfoText}
                  onChange={(e) => setBankInfoText(e.target.value)}
                  placeholder={"Contoh:\nBCA 1234567890 a.n. Nama Bandar\nDANA / GoPay: 0812-3456-7890"}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Anggota Awal */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  3. Daftar Anggota / Slot Awal
                </h2>
                <p className="text-xs text-slate-500">
                  Bisa ditambah atau diedit lagi nanti. 1 orang bisa ikut lebih
                  dari 1 slot.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkMode(!bulkMode)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {bulkMode ? "Mode Form Satuan" : "Mode Tempel Cepat (Bulk)"}
              </button>
            </div>

            {bulkMode ? (
              <div className="mt-4">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  1 baris = 1 slot (format: <code>Nama</code> atau{" "}
                  <code>Nama, 0812xxx</code>)
                </label>
                <textarea
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={"Ibu Siti (Slot 1), 08123456789\nIbu Siti (Slot 2), 08123456789\nPak Budi, 08134567890"}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-emerald-500"
                />
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {members.map((m, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      placeholder={`Nama Slot #${idx + 1}`}
                      value={m.name}
                      onChange={(e) =>
                        updateMemberRow(idx, "name", e.target.value)
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-5"
                    />
                    <input
                      type="text"
                      placeholder="No. WhatsApp (opsional)"
                      value={m.phoneWa}
                      onChange={(e) =>
                        updateMemberRow(idx, "phoneWa", e.target.value)
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-4"
                    />
                    <div className="flex items-center gap-2 sm:col-span-3">
                      <input
                        type="text"
                        placeholder="Catatan"
                        value={m.notes}
                        onChange={(e) =>
                          updateMemberRow(idx, "notes", e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMemberRow(idx)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addMemberRow}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-emerald-400 hover:text-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Baris Anggota
                </button>
              </div>
            )}
          </section>

          <div className="flex items-center justify-end gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan & Mulai Grup
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

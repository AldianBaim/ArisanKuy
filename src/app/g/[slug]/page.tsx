"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Image as ImageIcon,
  Landmark,
  Loader2,
  Lock,
  Trophy,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { GroupDetailDTO } from "@/types/arisan";
import { formatDateId, formatRupiah, getFrequencyLabel } from "@/lib/format";

export default function PublicGroupPage() {
  const params = useParams<{ slug: string }>();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pinRequired, setPinRequired] = useState(false);
  const [pinGroupName, setPinGroupName] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [activePin, setActivePin] = useState("");
  const [pinError, setPinError] = useState("");

  const [group, setGroup] = useState<GroupDetailDTO | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState("");
  const [copiedBank, setCopiedBank] = useState(false);
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  // Proof Upload Modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadMemberId, setUploadMemberId] = useState("");
  const [uploadNotes, setUploadNotes] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [uploadError, setUploadError] = useState("");

  const fetchPublicGroup = useCallback(
    async (pinToUse = "") => {
      setLoading(true);
      setError("");
      setPinError("");
      try {
        const res = await fetch(`/api/public/${params.slug}`, {
          headers: pinToUse ? { "x-group-pin": pinToUse } : {},
        });
        const data = await res.json();

        if (res.status === 403 && data.pinRequired) {
          setPinRequired(true);
          setPinGroupName(data.groupName || "Grup Arisan");
          if (data.error) setPinError(data.error);
          setLoading(false);
          return;
        }

        if (!res.ok) {
          setError(data.error || "Halaman arisan tidak ditemukan.");
          setLoading(false);
          return;
        }

        setPinRequired(false);
        setActivePin(pinToUse);
        setGroup(data.group);
        setSelectedPeriodId((prev) => {
          if (
            prev &&
            data.group.periods.some((p: { id: string }) => p.id === prev)
          ) {
            return prev;
          }
          return data.group.periods[0]?.id || "";
        });
      } catch {
        setError("Gagal memuat data arisan.");
      } finally {
        setLoading(false);
      }
    },
    [params.slug]
  );

  useEffect(() => {
    fetchPublicGroup("");
  }, [fetchPublicGroup]);

  function handleUnlockPin(e: React.FormEvent) {
    e.preventDefault();
    fetchPublicGroup(pinInput.trim());
  }

  function copyBankInfo() {
    if (!group?.bankInfoText) return;
    navigator.clipboard.writeText(group.bankInfoText);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2000);
  }

  async function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPeriod || !uploadMemberId || !uploadFile) return;
    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("periodId", selectedPeriod.id);
      fd.append("memberId", uploadMemberId);
      fd.append("notes", uploadNotes);
      fd.append("file", uploadFile);
      if (activePin) fd.append("pin", activePin);

      const res = await fetch(`/api/public/${params.slug}/proof`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Gagal mengirim bukti transfer.");
        setUploading(false);
        return;
      }

      setUploadOpen(false);
      setUploadMemberId("");
      setUploadNotes("");
      setUploadFile(null);
      setUploadSuccess(
        "Bukti transfer berhasil dikirim! Status Anda sekarang 'Menunggu Verifikasi' oleh Bandar."
      );
      await fetchPublicGroup(activePin);
    } catch {
      setUploadError("Koneksi bermasalah saat mengunggah bukti.");
    } finally {
      setUploading(false);
    }
  }

  const selectedPeriod =
    group?.periods.find((p) => p.id === selectedPeriodId) ||
    group?.periods[0] ||
    null;

  const uploadableSlots =
    selectedPeriod?.payments.filter(
      (p) => p.status === "unpaid" || p.status === "rejected"
    ) || [];

  if (loading && !group) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="mt-3 text-sm">Memuat papan transparansi arisan...</p>
      </div>
    );
  }

  if (pinRequired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-slate-100 px-4">
        <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            {pinGroupName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Halaman arisan ini dilindungi PIN. Masukkan PIN dari Bandar untuk
            melihat status.
          </p>

          {pinError && (
            <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {pinError}
            </div>
          )}

          <form onSubmit={handleUnlockPin} className="mt-5 space-y-3">
            <input
              type="password"
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan PIN Grup"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-base font-bold tracking-widest outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Buka Halaman Arisan
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link
          href="/"
          className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Ke Beranda ArisanKuy
        </Link>
      </div>
    );
  }

  const paidCount = selectedPeriod
    ? selectedPeriod.payments.filter((p) => p.status === "paid").length
    : 0;
  const totalSlots = selectedPeriod?.payments.length || 0;
  const progressPct =
    totalSlots > 0 ? Math.round((paidCount / totalSlots) * 100) : 0;
  const totalCollected = selectedPeriod
    ? selectedPeriod.payments
        .filter((p) => p.status === "paid")
        .reduce((acc, p) => acc + p.amountPaid, 0)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Banner */}
      <div className="bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 px-4 pb-16 pt-6 text-white">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-100 hover:text-white"
            >
              <Coins className="h-4 w-4" />
              ArisanKuy • Papan Transparansi
            </Link>
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
              Bandar: {group.adminName || "Admin"}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {group.name}
          </h1>
          {group.description && (
            <p className="mt-1.5 text-sm text-emerald-50/90">
              {group.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-xl bg-white/15 px-3 py-1.5 backdrop-blur-sm">
              💰 {formatRupiah(group.contributionAmount)} / slot
            </span>
            <span className="rounded-xl bg-white/15 px-3 py-1.5 backdrop-blur-sm">
              📅 {getFrequencyLabel(group.frequency, group.customIntervalDays)}
            </span>
            <span className="rounded-xl bg-white/15 px-3 py-1.5 backdrop-blur-sm">
              👥 {group.members.length} Slot Aktif
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto -mt-10 max-w-3xl space-y-5 px-4">
        {uploadSuccess && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 shadow-sm">
            <span>✅ {uploadSuccess}</span>
            <button
              type="button"
              onClick={() => setUploadSuccess("")}
              className="text-emerald-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Active Period Card */}
        {selectedPeriod && (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-md shadow-slate-200/50">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Pilih Periode
                </label>
                <select
                  value={selectedPeriod.id}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-bold text-slate-900 outline-none focus:border-emerald-500"
                >
                  {group.periods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {group.allowPublicUpload && uploadableSlots.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadError("");
                    setUploadMemberId(uploadableSlots[0]?.memberId || "");
                    setUploadOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <Upload className="h-4 w-4" />
                  Kirim Bukti Transfer
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  Dana Tercatat
                </p>
                <p className="mt-0.5 text-lg font-extrabold text-emerald-600">
                  {formatRupiah(totalCollected)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {paidCount}/{totalSlots} slot lunas ({progressPct}%)
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  Jatuh Tempo
                </p>
                <p className="mt-0.5 text-base font-bold text-slate-800">
                  {formatDateId(selectedPeriod.dueDate)}
                </p>
                {group.lateFeeEnabled && (
                  <p className="text-[11px] text-amber-600">
                    Denda telat: {formatRupiah(group.lateFeeAmount)}
                    {group.lateFeeType === "per_day" ? "/hari" : ""}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {selectedPeriod.winner && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-[11px] font-semibold text-amber-700">
                      Pemenang {selectedPeriod.label}
                    </p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {selectedPeriod.winner.name}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  {selectedPeriod.payoutDelivered ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Dana Diserahkan
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                      Proses Penyerahan
                    </span>
                  )}
                  {selectedPeriod.payoutProofUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImg(selectedPeriod.payoutProofUrl)
                      }
                      className="mt-1 block text-[11px] font-semibold text-blue-600 underline"
                    >
                      Lihat Bukti Serah Terima
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Bank Transfer Info */}
        {group.bankInfoText && (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Landmark className="h-4 w-4 text-emerald-600" />
                Rekening Tujuan Transfer Bandar
              </h2>
              <button
                type="button"
                onClick={copyBankInfo}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                {copiedBank ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Salin
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2.5 whitespace-pre-wrap rounded-xl bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-700">
              {group.bankInfoText}
            </pre>
            <p className="mt-2 text-[11px] text-slate-400">
              * ArisanKuy hanya mencatat status pembayaran. Lakukan transfer
              secara manual lalu unggah bukti transfer Anda di atas.
            </p>
          </section>
        )}

        {/* Member Payment Status List */}
        {selectedPeriod && (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">
                Status Iuran Anggota — {selectedPeriod.label}
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {selectedPeriod.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {p.member.name}
                      {p.member.hasWon && (
                        <span
                          title="Sudah pernah menang"
                          className="ml-1.5 text-xs text-amber-500"
                        >
                          🏆
                        </span>
                      )}
                    </p>
                    {p.status === "paid" && p.paidAt && (
                      <p className="text-[11px] text-slate-400">
                        Lunas • {formatDateId(p.paidAt)}
                        {p.lateFeeApplied > 0 &&
                          ` (+Denda ${formatRupiah(p.lateFeeApplied)})`}
                      </p>
                    )}
                    {p.status === "rejected" && p.rejectionReason && (
                      <p className="text-[11px] text-rose-600">
                        Ditolak: {p.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {p.proofImageUrl && p.status !== "unpaid" && (
                      <button
                        type="button"
                        onClick={() => setPreviewImg(p.proofImageUrl)}
                        title="Lihat bukti"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600"
                      >
                        <ImageIcon className="h-4 w-4" />
                      </button>
                    )}

                    {p.status === "paid" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                      </span>
                    )}
                    {p.status === "pending_verification" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                        <Clock className="h-3.5 w-3.5" /> Dicek
                      </span>
                    )}
                    {p.status === "unpaid" && (
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                        Belum
                      </span>
                    )}
                    {p.status === "rejected" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                        <XCircle className="h-3.5 w-3.5" /> Ditolak
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Winner History */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Trophy className="h-4 w-4 text-amber-500" />
            Riwayat Pemenang Arisan
          </h2>
          <div className="mt-3 space-y-2">
            {group.periods
              .filter((p) => p.winner)
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-800">
                      🏆 {p.winner?.name}
                    </p>
                    <p className="text-slate-500">{p.label}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      p.payoutDelivered
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {p.payoutDelivered ? "Dana Diserahkan" : "Menunggu Dana"}
                  </span>
                </div>
              ))}
            {group.periods.every((p) => !p.winner) && (
              <p className="py-3 text-center text-xs text-slate-400">
                Belum ada pemenang yang tercatat.
              </p>
            )}
          </div>
        </section>
      </main>

      {/* Upload Proof Modal */}
      {uploadOpen && selectedPeriod && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Kirim Bukti Transfer
              </h3>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {selectedPeriod.label} • Nominal{" "}
              <strong>{formatRupiah(group.contributionAmount)}</strong>
            </p>

            {uploadError && (
              <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleSubmitProof} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pilih Nama Anda *
                </label>
                <select
                  required
                  value={uploadMemberId}
                  onChange={(e) => setUploadMemberId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="">-- Pilih Nama Slot --</option>
                  {uploadableSlots.map((p) => (
                    <option key={p.memberId} value={p.memberId}>
                      {p.member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Foto Struk / Screenshot Transfer *
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-600 hover:border-emerald-400">
                  <Upload className="h-5 w-5 text-emerald-600" />
                  <span className="font-medium">
                    {uploadFile
                      ? uploadFile.name
                      : "Klik untuk pilih gambar (JPG/PNG/WebP, maks 5MB)"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    required
                    className="hidden"
                    onChange={(e) =>
                      setUploadFile(e.target.files?.[0] || null)
                    }
                  />
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  placeholder="Contoh: Transfer via m-BCA a.n. Dewi"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading || !uploadFile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Kirim untuk Verifikasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              className="absolute right-3 top-3 rounded-full bg-slate-900/70 p-1.5 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={previewImg}
              alt="Bukti"
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

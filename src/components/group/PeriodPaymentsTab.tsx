"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Trophy,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { GroupDetailDTO, PaymentDTO, PeriodDTO } from "@/types/arisan";
import {
  buildGroupWaRecap,
  buildWaReminderUrl,
  calculateLateFee,
  formatDateId,
  formatRupiah,
} from "@/lib/format";

export function PeriodPaymentsTab({
  group,
  selectedPeriod,
  onSelectPeriod,
  onUpdated,
  onGoToSpin,
}: {
  group: GroupDetailDTO;
  selectedPeriod: PeriodDTO | null;
  onSelectPeriod: (periodId: string) => void;
  onUpdated: () => Promise<void>;
  onGoToSpin: () => void;
}) {
  const [filter, setFilter] = useState<
    "all" | "pending_verification" | "unpaid" | "paid"
  >("all");
  const [search, setSearch] = useState("");
  const [copiedRecap, setCopiedRecap] = useState(false);
  const [creatingPeriod, setCreatingPeriod] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Payment Modal State (for manual record / edit with proof & late fee)
  const [payModal, setPayModal] = useState<PaymentDTO | null>(null);
  const [payMethod, setPayMethod] = useState<"transfer" | "cash">("transfer");
  const [payLateFee, setPayLateFee] = useState("0");
  const [payNotes, setPayNotes] = useState("");
  const [payFile, setPayFile] = useState<File | null>(null);
  const [paySaving, setPaySaving] = useState(false);

  // Reject Modal State
  const [rejectModal, setRejectModal] = useState<PaymentDTO | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Image Preview Modal
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  // Payout Delivery Modal
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [payoutNotes, setPayoutNotes] = useState("");
  const [payoutFile, setPayoutFile] = useState<File | null>(null);
  const [payoutSaving, setPayoutSaving] = useState(false);

  const filteredPayments = useMemo(() => {
    if (!selectedPeriod) return [];
    return selectedPeriod.payments.filter((p) => {
      if (filter === "paid" && p.status !== "paid") return false;
      if (
        filter === "pending_verification" &&
        p.status !== "pending_verification"
      )
        return false;
      if (filter === "unpaid" && p.status !== "unpaid" && p.status !== "rejected")
        return false;
      if (
        search.trim() &&
        !p.member.name.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [selectedPeriod, filter, search]);

  async function handleCreateNextPeriod() {
    setCreatingPeriod(true);
    try {
      const res = await fetch(`/api/groups/${group.id}/periods`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const d = await res.json();
        await onUpdated();
        if (d.period?.id) onSelectPeriod(d.period.id);
      }
    } finally {
      setCreatingPeriod(false);
    }
  }

  function openPayModal(payment: PaymentDTO) {
    setPayModal(payment);
    setPayMethod(payment.paymentMethod === "cash" ? "cash" : "transfer");
    const suggestedFee = selectedPeriod
      ? calculateLateFee(group, selectedPeriod.dueDate)
      : 0;
    setPayLateFee(
      String(payment.lateFeeApplied > 0 ? payment.lateFeeApplied : suggestedFee)
    );
    setPayNotes(payment.notes || "");
    setPayFile(null);
  }

  async function submitMarkPaid(e: React.FormEvent) {
    e.preventDefault();
    if (!payModal) return;
    setPaySaving(true);
    try {
      let proofImageUrl = payModal.proofImageUrl;
      if (payFile) {
        const fd = new FormData();
        fd.append("file", payFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        if (upRes.ok) {
          const upData = await upRes.json();
          proofImageUrl = upData.url;
        }
      }

      await fetch(`/api/groups/${group.id}/payments/${payModal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "paid",
          amountPaid: group.contributionAmount,
          lateFeeApplied: Number(payLateFee) || 0,
          paymentMethod: payMethod,
          notes: payNotes.trim() || null,
          proofImageUrl,
        }),
      });
      setPayModal(null);
      await onUpdated();
    } finally {
      setPaySaving(false);
    }
  }

  async function quickApprove(payment: PaymentDTO) {
    setBusyId(payment.id);
    try {
      const suggestedFee = selectedPeriod
        ? calculateLateFee(group, selectedPeriod.dueDate)
        : 0;
      await fetch(`/api/groups/${group.id}/payments/${payment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "paid",
          amountPaid: group.contributionAmount,
          lateFeeApplied: suggestedFee,
          paymentMethod: payment.paymentMethod || "transfer",
        }),
      });
      await onUpdated();
    } finally {
      setBusyId(null);
    }
  }

  async function quickUnpaid(payment: PaymentDTO) {
    if (!confirm(`Batalkan status lunas untuk ${payment.member.name}?`)) return;
    setBusyId(payment.id);
    try {
      await fetch(`/api/groups/${group.id}/payments/${payment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "unpaid" }),
      });
      await onUpdated();
    } finally {
      setBusyId(null);
    }
  }

  async function submitReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectModal) return;
    setBusyId(rejectModal.id);
    try {
      await fetch(`/api/groups/${group.id}/payments/${rejectModal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "rejected",
          rejectionReason: rejectReason.trim() || "Bukti transfer tidak sesuai",
        }),
      });
      setRejectModal(null);
      setRejectReason("");
      await onUpdated();
    } finally {
      setBusyId(null);
    }
  }

  async function submitPayoutDelivery(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPeriod) return;
    setPayoutSaving(true);
    try {
      let payoutProofUrl = selectedPeriod.payoutProofUrl;
      if (payoutFile) {
        const fd = new FormData();
        fd.append("file", payoutFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        if (upRes.ok) {
          const upData = await upRes.json();
          payoutProofUrl = upData.url;
        }
      }

      await fetch(
        `/api/groups/${group.id}/periods/${selectedPeriod.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payoutDelivered: true,
            payoutNotes: payoutNotes.trim() || null,
            payoutProofUrl,
            status: "completed",
          }),
        }
      );
      setPayoutModalOpen(false);
      await onUpdated();
    } finally {
      setPayoutSaving(false);
    }
  }

  function handleCopyWaRecap() {
    if (!selectedPeriod) return;
    const text = buildGroupWaRecap({
      groupName: group.name,
      periodLabel: selectedPeriod.label,
      dueDate: formatDateId(selectedPeriod.dueDate),
      contributionAmount: group.contributionAmount,
      winnerName: selectedPeriod.winner?.name,
      payoutDelivered: selectedPeriod.payoutDelivered,
      publicUrl: `${window.location.origin}/g/${group.publicSlug}`,
      payments: selectedPeriod.payments.map((p) => ({
        memberName: p.member.name,
        status: p.status,
        lateFeeApplied: p.lateFeeApplied,
      })),
    });
    navigator.clipboard.writeText(text);
    setCopiedRecap(true);
    setTimeout(() => setCopiedRecap(false), 2000);
  }

  if (!selectedPeriod) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-sm text-slate-600">Belum ada periode arisan.</p>
        <button
          type="button"
          onClick={handleCreateNextPeriod}
          disabled={creatingPeriod}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Mulai Periode 1
        </button>
      </div>
    );
  }

  const paidCount = selectedPeriod.payments.filter(
    (p) => p.status === "paid"
  ).length;
  const pendingCount = selectedPeriod.payments.filter(
    (p) => p.status === "pending_verification"
  ).length;
  const unpaidCount = selectedPeriod.payments.filter(
    (p) => p.status === "unpaid" || p.status === "rejected"
  ).length;
  const totalCollected = selectedPeriod.payments
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + p.amountPaid, 0);
  const totalExpected =
    selectedPeriod.payments.length * group.contributionAmount;
  const currentLateFee = calculateLateFee(group, selectedPeriod.dueDate);

  return (
    <div className="space-y-5">
      {/* Period Selector & Actions */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedPeriod.id}
            onChange={(e) => onSelectPeriod(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-500"
          >
            {group.periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} {p.winner ? `— 🏆 ${p.winner.name}` : "(Berjalan)"}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500">
            Jatuh tempo:{" "}
            <strong className="text-slate-700">
              {formatDateId(selectedPeriod.dueDate)}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyWaRecap}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            {copiedRecap ? (
              <>
                <Check className="h-3.5 w-3.5" /> Rekap WA Tersalin!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Salin Rekap Grup WA
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCreateNextPeriod}
            disabled={creatingPeriod}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {creatingPeriod ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Periode Baru
          </button>
        </div>
      </div>

      {/* Period Summary & Winner Banner */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Dana Tercatat Periode Ini
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-600">
            {formatRupiah(totalCollected)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Target {formatRupiah(totalExpected)} ({paidCount}/
            {selectedPeriod.payments.length} slot lunas)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:col-span-2">
          {selectedPeriod.winner ? (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-600">
                  <Trophy className="h-3.5 w-3.5" />
                  Pemenang {selectedPeriod.label}
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {selectedPeriod.winner.name}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                  {selectedPeriod.payoutDelivered ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Dana Sudah Diserahkan
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                      <Clock className="h-3.5 w-3.5" />
                      Belum Dicatat Serah Terima Dana
                    </span>
                  )}
                  {selectedPeriod.payoutProofUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImg(selectedPeriod.payoutProofUrl)
                      }
                      className="font-semibold text-blue-600 underline"
                    >
                      Lihat Bukti Serah Terima
                    </button>
                  )}
                </div>
                {selectedPeriod.payoutNotes && (
                  <p className="mt-1 text-xs text-slate-500">
                    Catatan: {selectedPeriod.payoutNotes}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setPayoutNotes(selectedPeriod.payoutNotes || "");
                  setPayoutFile(null);
                  setPayoutModalOpen(true);
                }}
                className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {selectedPeriod.payoutDelivered
                  ? "Edit Bukti Serah Terima"
                  : "Catat Serah Terima Dana"}
              </button>
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Status Undian Periode Ini
                </p>
                <p className="mt-1 text-base font-bold text-slate-800">
                  Pemenang belum ditentukan
                </p>
                <p className="text-xs text-slate-500">
                  Gunakan Spin Wheel interaktif atau pilih sesuai urutan giliran.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToSpin}
                className="shrink-0 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-600"
              >
                🎯 Tentukan Pemenang
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: `Semua (${selectedPeriod.payments.length})` },
            {
              id: "pending_verification",
              label: `Cek Bukti (${pendingCount})`,
            },
            { id: "unpaid", label: `Belum Bayar (${unpaidCount})` },
            { id: "paid", label: `Lunas (${paidCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() =>
                setFilter(
                  f.id as "all" | "pending_verification" | "unpaid" | "paid"
                )
              }
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filter === f.id
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama anggota..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Payments List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="divide-y divide-slate-100">
          {filteredPayments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Tidak ada data pembayaran sesuai filter.
            </div>
          ) : (
            filteredPayments.map((payment) => {
              const waUrl = buildWaReminderUrl(
                payment.member.phoneWa,
                group.waReminderTemplate ||
                  "Halo {nama}, pengingat iuran {grup} {periode} sebesar {nominal}. Link: {link_publik}",
                {
                  nama: payment.member.name,
                  grup: group.name,
                  periode: selectedPeriod.label,
                  nominal: group.contributionAmount,
                  denda: currentLateFee,
                  jatuh_tempo: formatDateId(selectedPeriod.dueDate),
                  link_publik:
                    typeof window !== "undefined"
                      ? `${window.location.origin}/g/${group.publicSlug}`
                      : "",
                }
              );

              return (
                <div
                  key={payment.id}
                  className="flex flex-col justify-between gap-3 p-4 transition hover:bg-slate-50/60 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {payment.member.name}
                      </span>

                      {payment.status === "paid" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Lunas
                          {payment.lateFeeApplied > 0 &&
                            ` (+Denda ${formatRupiah(payment.lateFeeApplied)})`}
                        </span>
                      )}

                      {payment.status === "pending_verification" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          <Clock className="h-3 w-3" />
                          Menunggu Verifikasi
                        </span>
                      )}

                      {payment.status === "unpaid" && (
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Belum Bayar
                        </span>
                      )}

                      {payment.status === "rejected" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                          <XCircle className="h-3 w-3" />
                          Ditolak
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      {payment.status === "paid" && (
                        <span>
                          {payment.paymentMethod === "cash"
                            ? "Tunai"
                            : "Transfer"}{" "}
                          • {formatDateId(payment.paidAt)}
                        </span>
                      )}
                      {payment.notes && <span>📝 {payment.notes}</span>}
                      {payment.rejectionReason && (
                        <span className="text-rose-600">
                          Alasan tolak: {payment.rejectionReason}
                        </span>
                      )}
                      {payment.proofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewImg(payment.proofImageUrl)}
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          Lihat Bukti
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {payment.status === "pending_verification" && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === payment.id}
                          onClick={() => quickApprove(payment)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === payment.id}
                          onClick={() => {
                            setRejectModal(payment);
                            setRejectReason("");
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <X className="h-3.5 w-3.5" />
                          Tolak
                        </button>
                      </>
                    )}

                    {(payment.status === "unpaid" ||
                      payment.status === "rejected") && (
                      <>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Ingatkan WA
                        </a>
                        <button
                          type="button"
                          onClick={() => openPayModal(payment)}
                          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Catat Lunas
                        </button>
                      </>
                    )}

                    {payment.status === "paid" && (
                      <>
                        <button
                          type="button"
                          onClick={() => openPayModal(payment)}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyId === payment.id}
                          onClick={() => quickUnpaid(payment)}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:border-rose-200 hover:text-rose-600"
                        >
                          Batal
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal Catat Lunas */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Catat Pembayaran — {payModal.member.name}
              </h3>
              <button
                type="button"
                onClick={() => setPayModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Iuran pokok: <strong>{formatRupiah(group.contributionAmount)}</strong>
            </p>

            <form onSubmit={submitMarkPaid} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Metode Pembayaran (di luar aplikasi)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["transfer", "cash"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`rounded-xl border py-2 text-xs font-semibold ${
                        payMethod === m
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      {m === "transfer" ? "Transfer Bank / E-Wallet" : "Tunai"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Denda Keterlambatan (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={payLateFee}
                  onChange={(e) => setPayLateFee(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Upload Foto Bukti (Opsional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPayFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="Contoh: Transfer via BCA"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={paySaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {paySaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Simpan Lunas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tolak Bukti */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              Tolak Bukti Transfer — {rejectModal.member.name}
            </h3>
            <form onSubmit={submitReject} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Alasan Penolakan
                </label>
                <input
                  type="text"
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Contoh: Nominal kurang atau gambar buram"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Tolak Bukti
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Serah Terima Dana ke Pemenang */}
      {payoutModalOpen && selectedPeriod.winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Catat Serah Terima Dana Pemenang
              </h3>
              <button
                type="button"
                onClick={() => setPayoutModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Pemenang: <strong>{selectedPeriod.winner.name}</strong> (
              {selectedPeriod.label})
            </p>
            <form onSubmit={submitPayoutDelivery} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Upload Foto Bukti Transfer / Serah Terima (Opsional)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600 hover:border-emerald-400">
                  <Upload className="h-4 w-4 text-emerald-600" />
                  <span>
                    {payoutFile ? payoutFile.name : "Pilih file gambar bukti"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      setPayoutFile(e.target.files?.[0] || null)
                    }
                  />
                </label>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan Serah Terima
                </label>
                <textarea
                  rows={2}
                  value={payoutNotes}
                  onChange={(e) => setPayoutNotes(e.target.value)}
                  placeholder="Contoh: Transfer BCA Rp 800.000 sudah diterima pemenang"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={payoutSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {payoutSaving && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Tandai Sudah Diserahkan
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
              className="absolute right-3 top-3 rounded-full bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={previewImg}
              alt="Bukti Transfer"
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

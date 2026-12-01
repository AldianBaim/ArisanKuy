"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Trophy,
} from "lucide-react";
import { GroupDetailDTO } from "@/types/arisan";
import {
  buildGroupWaRecap,
  formatDateId,
  formatRupiah,
} from "@/lib/format";

export function ReportsTab({ group }: { group: GroupDetailDTO }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const periodsAsc = [...group.periods].sort(
    (a, b) => a.periodNumber - b.periodNumber
  );

  const totalCollectedAll = group.periods.reduce(
    (sum, p) =>
      sum +
      p.payments
        .filter((pay) => pay.status === "paid")
        .reduce((s, pay) => s + pay.amountPaid, 0),
    0
  );

  const totalLateFeesAll = group.periods.reduce(
    (sum, p) =>
      sum +
      p.payments
        .filter((pay) => pay.status === "paid")
        .reduce((s, pay) => s + pay.lateFeeApplied, 0),
    0
  );

  async function handleExportPDF() {
    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");

    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.text(`Laporan ArisanKuy — ${group.name}`, 14, 16);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(
      `Iuran: ${formatRupiah(group.contributionAmount)}/slot | Total Anggota: ${group.members.length} | Total Terkumpul: ${formatRupiah(totalCollectedAll)} | Total Denda: ${formatRupiah(totalLateFeesAll)}`,
      14,
      23
    );

    const head = [
      "No",
      "Nama Anggota",
      "Status Menang",
      ...periodsAsc.map((p) => `P${p.periodNumber}`),
    ];

    const body = group.members.map((m, idx) => {
      const cells = periodsAsc.map((p) => {
        const pay = p.payments.find((x) => x.memberId === m.id);
        if (!pay) return "-";
        if (pay.status === "paid") {
          return pay.lateFeeApplied > 0 ? "Lunas+Denda" : "Lunas";
        }
        if (pay.status === "pending_verification") return "Pending";
        return "Belum";
      });
      return [
        String(idx + 1),
        m.name,
        m.hasWon ? "Sudah Menang" : "Belum",
        ...cells,
      ];
    });

    autoTable(doc, {
      head: [head],
      body,
      startY: 29,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [5, 150, 105] },
    });

    // Winners table
    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY || 80;
    doc.setFontSize(12);
    doc.setTextColor(20);
    doc.text("Riwayat Pemenang & Penyerahan Dana", 14, finalY + 12);

    autoTable(doc, {
      head: [
        [
          "Periode",
          "Jatuh Tempo",
          "Pemenang",
          "Status Dana",
          "Catatan Serah Terima",
        ],
      ],
      body: periodsAsc.map((p) => [
        p.label,
        formatDateId(p.dueDate),
        p.winner?.name || "Belum dikocok",
        p.winner
          ? p.payoutDelivered
            ? "Sudah Diserahkan"
            : "Belum Diserahkan"
          : "-",
        p.payoutNotes || "-",
      ]),
      startY: finalY + 16,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [217, 119, 6] },
    });

    doc.save(`Laporan-${group.publicSlug}.pdf`);
  }

  async function handleExportExcel(format: "xlsx" | "csv") {
    const XLSX = await import("xlsx");

    const rows = group.members.map((m, idx) => {
      const row: Record<string, string | number> = {
        No: idx + 1,
        "Nama Anggota": m.name,
        "No WhatsApp": m.phoneWa || "-",
        "Status Menang": m.hasWon ? "Sudah Menang" : "Belum",
      };
      periodsAsc.forEach((p) => {
        const pay = p.payments.find((x) => x.memberId === m.id);
        row[p.label] =
          pay?.status === "paid"
            ? pay.lateFeeApplied > 0
              ? `Lunas (+Denda ${pay.lateFeeApplied})`
              : "Lunas"
            : pay?.status === "pending_verification"
            ? "Menunggu Verifikasi"
            : "Belum Bayar";
      });
      return row;
    });

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws1, "Rekap Iuran");

    if (format === "xlsx") {
      const winnerRows = periodsAsc.map((p) => ({
        Periode: p.label,
        "Jatuh Tempo": formatDateId(p.dueDate),
        Pemenang: p.winner?.name || "Belum dikocok",
        "Penyerahan Dana": p.payoutDelivered ? "Sudah" : "Belum",
        Catatan: p.payoutNotes || "-",
      }));
      const ws2 = XLSX.utils.json_to_sheet(winnerRows);
      XLSX.utils.book_append_sheet(wb, ws2, "Daftar Pemenang");
      XLSX.writeFile(wb, `Rekap-${group.publicSlug}.xlsx`);
    } else {
      XLSX.writeFile(wb, `Rekap-${group.publicSlug}.csv`, { bookType: "csv" });
    }
  }

  function handleCopyPeriodRecap(periodId: string) {
    const period = group.periods.find((p) => p.id === periodId);
    if (!period) return;
    const text = buildGroupWaRecap({
      groupName: group.name,
      periodLabel: period.label,
      dueDate: formatDateId(period.dueDate),
      contributionAmount: group.contributionAmount,
      winnerName: period.winner?.name,
      payoutDelivered: period.payoutDelivered,
      publicUrl: `${window.location.origin}/g/${group.publicSlug}`,
      payments: period.payments.map((p) => ({
        memberName: p.member.name,
        status: p.status,
        lateFeeApplied: p.lateFeeApplied,
      })),
    });
    navigator.clipboard.writeText(text);
    setCopiedId(periodId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Export Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Laporan & Export Data
          </h2>
          <p className="text-xs text-slate-500">
            Total kas tercatat: <strong>{formatRupiah(totalCollectedAll)}</strong>{" "}
            • Total denda tercatat:{" "}
            <strong>{formatRupiah(totalLateFeesAll)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => handleExportExcel("xlsx")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => handleExportExcel("csv")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            CSV
          </button>
        </div>
      </div>

      {/* Winners & Payout History */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Trophy className="h-4 w-4 text-amber-500" />
          Riwayat Pemenang & Rekap per Periode
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Periode</th>
                <th className="py-2.5 pr-4">Pemenang</th>
                <th className="py-2.5 pr-4">Lunas</th>
                <th className="py-2.5 pr-4">Penyerahan Dana</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {periodsAsc.map((p) => {
                const paid = p.payments.filter((x) => x.status === "paid").length;
                return (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      {p.label}
                      <div className="text-xs font-normal text-slate-400">
                        Jatuh tempo: {formatDateId(p.dueDate)}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      {p.winner ? (
                        <span className="font-semibold text-amber-700">
                          🏆 {p.winner.name}
                        </span>
                      ) : (
                        <span className="text-slate-400">Belum dikocok</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold text-emerald-700">
                      {paid}/{p.payments.length} slot
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {p.winner ? (
                        p.payoutDelivered ? (
                          <div>
                            <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                              Sudah Diserahkan
                            </span>
                            {p.payoutProofUrl && (
                              <a
                                href={p.payoutProofUrl}
                                target="_blank"
                                className="ml-2 text-blue-600 underline"
                              >
                                Lihat Bukti
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                            Belum Diserahkan
                          </span>
                        )
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopyPeriodRecap(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        {copiedId === p.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Salin Rekap WA
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">
          Matriks Pembayaran Seluruh Periode
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="sticky left-0 bg-white py-2.5 pr-4 font-semibold">
                  Anggota
                </th>
                {periodsAsc.map((p) => (
                  <th key={p.id} className="px-2 py-2.5 text-center font-semibold">
                    P{p.periodNumber}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {group.members.map((m) => (
                <tr key={m.id}>
                  <td className="sticky left-0 bg-white py-2.5 pr-4 font-medium text-slate-800">
                    {m.name}
                    {m.hasWon && (
                      <span className="ml-1.5 text-[10px] text-amber-600">
                        🏆
                      </span>
                    )}
                  </td>
                  {periodsAsc.map((p) => {
                    const pay = p.payments.find((x) => x.memberId === m.id);
                    return (
                      <td key={p.id} className="px-2 py-2.5 text-center">
                        {pay?.status === "paid" ? (
                          <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">
                            ✓
                          </span>
                        ) : pay?.status === "pending_verification" ? (
                          <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-700">
                            ?
                          </span>
                        ) : (
                          <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-slate-400">
                            -
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateId(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function normalizeWaPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  } else if (digits.startsWith("8")) {
    digits = "62" + digits;
  }
  return digits;
}

export function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 32);
  const rand = Math.random().toString(36).substring(2, 6);
  return `${base || "arisan"}-${rand}`;
}

export function calculateLateFee(
  group: {
    lateFeeEnabled: boolean;
    lateFeeAmount: number;
    lateFeeType: string;
    gracePeriodDays: number;
  },
  dueDate: Date | string,
  referenceDate: Date = new Date()
): number {
  if (!group.lateFeeEnabled || group.lateFeeAmount <= 0) return 0;
  const due = typeof dueDate === "string" ? new Date(dueDate) : dueDate;
  const graceEnd = new Date(due);
  graceEnd.setDate(graceEnd.getDate() + (group.gracePeriodDays || 0));
  graceEnd.setHours(23, 59, 59, 999);

  if (referenceDate <= graceEnd) return 0;

  if (group.lateFeeType === "per_day") {
    const diffMs = referenceDate.getTime() - graceEnd.getTime();
    const daysLate = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    return daysLate * group.lateFeeAmount;
  }
  return group.lateFeeAmount;
}

export function buildWaReminderUrl(
  phone: string | null | undefined,
  template: string,
  vars: {
    nama: string;
    grup: string;
    periode: string;
    nominal: number;
    denda?: number;
    jatuh_tempo: string;
    link_publik: string;
  }
): string {
  const normalized = normalizeWaPhone(phone);
  const dendaText =
    vars.denda && vars.denda > 0
      ? `\nDenda keterlambatan: *${formatRupiah(vars.denda)}*`
      : "";

  const message = template
    .replaceAll("{nama}", vars.nama)
    .replaceAll("{grup}", vars.grup)
    .replaceAll("{periode}", vars.periode)
    .replaceAll("{nominal}", formatRupiah(vars.nominal))
    .replaceAll("{denda}", dendaText)
    .replaceAll("{jatuh_tempo}", vars.jatuh_tempo)
    .replaceAll("{link_publik}", vars.link_publik);

  const encoded = encodeURIComponent(message);
  if (!normalized) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function buildGroupWaRecap(params: {
  groupName: string;
  periodLabel: string;
  dueDate: string;
  contributionAmount: number;
  winnerName?: string | null;
  payoutDelivered?: boolean;
  publicUrl: string;
  payments: Array<{
    memberName: string;
    status: string;
    lateFeeApplied: number;
  }>;
}): string {
  const paidList = params.payments.filter((p) => p.status === "paid");
  const pendingList = params.payments.filter(
    (p) => p.status === "pending_verification"
  );
  const unpaidList = params.payments.filter(
    (p) => p.status === "unpaid" || p.status === "rejected"
  );

  const totalCollected = paidList.length * params.contributionAmount;
  const totalExpected = params.payments.length * params.contributionAmount;

  const lines: string[] = [
    `📋 *REKAP ${params.groupName.toUpperCase()}*`,
    `📅 ${params.periodLabel}`,
    `⏰ Jatuh Tempo: ${params.dueDate}`,
    `💰 Iuran: ${formatRupiah(params.contributionAmount)} / slot`,
    `📊 Terkumpul: *${formatRupiah(totalCollected)}* / ${formatRupiah(totalExpected)} (${paidList.length}/${params.payments.length} lunas)`,
    "",
  ];

  if (params.winnerName) {
    lines.push(
      `🏆 Pemenang: *${params.winnerName}* (${params.payoutDelivered ? "Dana Sudah Diserahkan ✅" : "Menunggu Penyerahan Dana ⏳"})`,
      ""
    );
  }

  lines.push(`✅ *Sudah Lunas (${paidList.length}):*`);
  if (paidList.length === 0) {
    lines.push("- Belum ada");
  } else {
    paidList.forEach((p, idx) => {
      const denda =
        p.lateFeeApplied > 0 ? ` (+Denda ${formatRupiah(p.lateFeeApplied)})` : "";
      lines.push(`${idx + 1}. ${p.memberName}${denda}`);
    });
  }

  if (pendingList.length > 0) {
    lines.push("", `🕒 *Menunggu Verifikasi (${pendingList.length}):*`);
    pendingList.forEach((p, idx) => {
      lines.push(`${idx + 1}. ${p.memberName}`);
    });
  }

  lines.push("", `⏳ *Belum Bayar (${unpaidList.length}):*`);
  if (unpaidList.length === 0) {
    lines.push("- Semua sudah lunas! 🎉");
  } else {
    unpaidList.forEach((p, idx) => {
      lines.push(`${idx + 1}. ${p.memberName}`);
    });
  }

  lines.push(
    "",
    `🔗 Cek status lengkap & kirim bukti transfer:`,
    params.publicUrl
  );

  return lines.join("\n");
}

export function getFrequencyLabel(frequency: string, customDays?: number | null): string {
  switch (frequency) {
    case "weekly":
      return "Mingguan";
    case "biweekly":
      return "2 Mingguan";
    case "monthly":
      return "Bulanan";
    case "custom":
      return `Setiap ${customDays || 30} Hari`;
    default:
      return frequency;
  }
}

export function getNextDueDate(
  prevDate: Date,
  frequency: string,
  customDays?: number | null
): Date {
  const next = new Date(prevDate);
  if (frequency === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (frequency === "biweekly") {
    next.setDate(next.getDate() + 14);
  } else if (frequency === "custom") {
    next.setDate(next.getDate() + (customDays || 30));
  } else {
    next.setMonth(next.getMonth() + 1);
  }
  return next;
}

export interface MemberDTO {
  id: string;
  groupId?: string;
  name: string;
  phoneWa?: string | null;
  fixedOrderNo: number | null;
  hasWon: boolean;
  status?: string;
  notes?: string | null;
}

export interface PaymentDTO {
  id: string;
  periodId?: string;
  memberId: string;
  amountPaid: number;
  lateFeeApplied: number;
  paymentMethod: string;
  status: "unpaid" | "pending_verification" | "paid" | "rejected";
  proofImageUrl: string | null;
  notes: string | null;
  rejectionReason: string | null;
  paidAt: string | null;
  verifiedAt: string | null;
  member: MemberDTO;
}

export interface PeriodDTO {
  id: string;
  groupId?: string;
  periodNumber: number;
  label: string;
  startDate: string;
  dueDate: string;
  winnerMemberId: string | null;
  winner: { id: string; name: string } | null;
  drawnAt: string | null;
  payoutDelivered: boolean;
  payoutDeliveredAt: string | null;
  payoutProofUrl: string | null;
  payoutNotes: string | null;
  status: "open" | "completed";
  payments: PaymentDTO[];
}

export interface GroupDetailDTO {
  id: string;
  name: string;
  description: string | null;
  adminName?: string;
  publicSlug: string;
  publicEnabled?: boolean;
  publicPin?: string | null;
  allowPublicUpload: boolean;
  contributionAmount: number;
  frequency: string;
  customIntervalDays: number | null;
  drawMode: "spin_wheel" | "fixed_order";
  requirePaidToDraw?: boolean;
  lateFeeEnabled: boolean;
  lateFeeAmount: number;
  lateFeeType: "flat" | "per_day";
  gracePeriodDays: number;
  bankInfoText: string | null;
  waReminderTemplate?: string;
  status: string;
  members: MemberDTO[];
  periods: PeriodDTO[];
}

export interface GroupSummaryDTO {
  id: string;
  name: string;
  description: string | null;
  publicSlug: string;
  publicEnabled: boolean;
  hasPin: boolean;
  contributionAmount: number;
  frequency: string;
  customIntervalDays: number | null;
  drawMode: string;
  status: string;
  memberCount: number;
  wonCount: number;
  totalPeriods: number;
  latestPeriod: {
    id: string;
    periodNumber: number;
    label: string;
    dueDate: string;
    status: string;
    winnerName: string | null;
    paidCount: number;
    pendingCount: number;
    unpaidCount: number;
    totalSlots: number;
  } | null;
}

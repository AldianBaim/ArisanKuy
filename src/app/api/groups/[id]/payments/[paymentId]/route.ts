import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";

const updatePaymentSchema = z.object({
  status: z.enum(["unpaid", "pending_verification", "paid", "rejected"]),
  amountPaid: z.coerce.number().int().min(0).optional(),
  lateFeeApplied: z.coerce.number().int().min(0).optional(),
  paymentMethod: z.enum(["cash", "transfer"]).optional(),
  notes: z.string().nullable().optional(),
  rejectionReason: z.string().nullable().optional(),
  proofImageUrl: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; paymentId: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: groupId, paymentId } = await context.params;
  const group = await prisma.arisanGroup.findFirst({
    where: { id: groupId, adminId: admin.id },
  });
  if (!group) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  const existing = await prisma.payment.findFirst({
    where: { id: paymentId, period: { groupId } },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Data pembayaran tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updatePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const now = new Date();

    const updated = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: d.status,
        amountPaid:
          d.status === "paid"
            ? d.amountPaid ?? group.contributionAmount
            : d.status === "unpaid" || d.status === "rejected"
            ? 0
            : existing.amountPaid,
        lateFeeApplied:
          d.status === "paid"
            ? d.lateFeeApplied ?? existing.lateFeeApplied
            : d.status === "unpaid" || d.status === "rejected"
            ? 0
            : existing.lateFeeApplied,
        paymentMethod: d.paymentMethod ?? existing.paymentMethod,
        notes: d.notes !== undefined ? d.notes : existing.notes,
        rejectionReason:
          d.status === "rejected"
            ? d.rejectionReason || "Bukti tidak valid"
            : null,
        proofImageUrl:
          d.proofImageUrl !== undefined
            ? d.proofImageUrl
            : existing.proofImageUrl,
        paidAt:
          d.status === "paid"
            ? existing.paidAt || now
            : d.status === "unpaid" || d.status === "rejected"
            ? null
            : existing.paidAt,
        verifiedAt: d.status === "paid" ? now : null,
      },
      include: { member: true },
    });

    return NextResponse.json({ payment: updated });
  } catch (error) {
    console.error("Update payment error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status pembayaran." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";

const updatePeriodSchema = z.object({
  label: z.string().min(1).optional(),
  dueDate: z.string().optional(),
  status: z.enum(["open", "completed"]).optional(),
  winnerMemberId: z.string().nullable().optional(),
  payoutDelivered: z.boolean().optional(),
  payoutNotes: z.string().nullable().optional(),
  payoutProofUrl: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; periodId: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: groupId, periodId } = await context.params;
  const group = await prisma.arisanGroup.findFirst({
    where: { id: groupId, adminId: admin.id },
  });
  if (!group) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  const existingPeriod = await prisma.period.findFirst({
    where: { id: periodId, groupId },
  });
  if (!existingPeriod) {
    return NextResponse.json(
      { error: "Periode tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updatePeriodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const d = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      // Handle winner change -> sync Member.hasWon flags
      if (d.winnerMemberId !== undefined) {
        if (
          existingPeriod.winnerMemberId &&
          existingPeriod.winnerMemberId !== d.winnerMemberId
        ) {
          // Check if previous winner won any other period
          const otherWins = await tx.period.count({
            where: {
              groupId,
              winnerMemberId: existingPeriod.winnerMemberId,
              id: { not: periodId },
            },
          });
          if (otherWins === 0) {
            await tx.member.update({
              where: { id: existingPeriod.winnerMemberId },
              data: { hasWon: false },
            });
          }
        }

        if (d.winnerMemberId) {
          await tx.member.update({
            where: { id: d.winnerMemberId, groupId },
            data: { hasWon: true },
          });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (d.label !== undefined) updateData.label = d.label;
      if (d.dueDate !== undefined) updateData.dueDate = new Date(d.dueDate);
      if (d.status !== undefined) updateData.status = d.status;
      if (d.winnerMemberId !== undefined) {
        updateData.winnerMemberId = d.winnerMemberId;
        updateData.drawnAt = d.winnerMemberId ? new Date() : null;
      }
      if (d.payoutDelivered !== undefined) {
        updateData.payoutDelivered = d.payoutDelivered;
        updateData.payoutDeliveredAt = d.payoutDelivered ? new Date() : null;
      }
      if (d.payoutNotes !== undefined) updateData.payoutNotes = d.payoutNotes;
      if (d.payoutProofUrl !== undefined)
        updateData.payoutProofUrl = d.payoutProofUrl;

      return tx.period.update({
        where: { id: periodId },
        data: updateData,
        include: { winner: true },
      });
    });

    return NextResponse.json({ period: updated });
  } catch (error) {
    console.error("Update period error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui periode." },
      { status: 500 }
    );
  }
}

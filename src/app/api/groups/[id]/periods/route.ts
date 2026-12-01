import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { getNextDueDate } from "@/lib/format";

const createPeriodSchema = z.object({
  label: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: groupId } = await context.params;
  const group = await prisma.arisanGroup.findFirst({
    where: { id: groupId, adminId: admin.id },
    include: {
      members: { where: { status: "active" } },
      periods: { orderBy: { periodNumber: "desc" }, take: 1 },
    },
  });

  if (!group) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = createPeriodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const lastPeriod = group.periods[0];
    const nextNumber = lastPeriod ? lastPeriod.periodNumber + 1 : 1;

    const startDate = parsed.data.startDate
      ? new Date(parsed.data.startDate)
      : new Date();

    const dueDate = parsed.data.dueDate
      ? new Date(parsed.data.dueDate)
      : lastPeriod
      ? getNextDueDate(
          lastPeriod.dueDate,
          group.frequency,
          group.customIntervalDays
        )
      : new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);

    const label =
      parsed.data.label?.trim() ||
      `Periode ${nextNumber} — ${new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "numeric",
      }).format(dueDate)}`;

    const period = await prisma.$transaction(async (tx) => {
      // Automatically mark previous open period as completed if it already has a winner
      if (lastPeriod && lastPeriod.status === "open" && lastPeriod.winnerMemberId) {
        await tx.period.update({
          where: { id: lastPeriod.id },
          data: { status: "completed" },
        });
      }

      const created = await tx.period.create({
        data: {
          groupId,
          periodNumber: nextNumber,
          label,
          startDate,
          dueDate,
          status: "open",
        },
      });

      if (group.members.length > 0) {
        await tx.payment.createMany({
          data: group.members.map((m) => ({
            periodId: created.id,
            memberId: m.id,
            status: "unpaid",
          })),
        });
      }

      return created;
    });

    return NextResponse.json({ period }, { status: 201 });
  } catch (error) {
    console.error("Create period error:", error);
    return NextResponse.json(
      { error: "Gagal membuat periode baru." },
      { status: 500 }
    );
  }
}

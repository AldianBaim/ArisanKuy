import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { generateSlug, normalizeWaPhone } from "@/lib/format";

const createGroupSchema = z.object({
  name: z.string().min(2, "Nama grup minimal 2 karakter"),
  description: z.string().optional().nullable(),
  contributionAmount: z.coerce.number().int().min(1000, "Nominal minimal Rp 1.000"),
  frequency: z.enum(["weekly", "biweekly", "monthly", "custom"]).default("monthly"),
  customIntervalDays: z.coerce.number().int().min(1).optional().nullable(),
  drawMode: z.enum(["spin_wheel", "fixed_order"]).default("spin_wheel"),
  requirePaidToDraw: z.boolean().default(true),
  lateFeeEnabled: z.boolean().default(false),
  lateFeeAmount: z.coerce.number().int().min(0).default(0),
  lateFeeType: z.enum(["flat", "per_day"]).default("flat"),
  gracePeriodDays: z.coerce.number().int().min(0).default(0),
  bankInfoText: z.string().optional().nullable(),
  publicPin: z.string().max(12).optional().nullable(),
  allowPublicUpload: z.boolean().default(true),
  firstPeriodLabel: z.string().optional(),
  firstDueDate: z.string().optional(),
  members: z
    .array(
      z.object({
        name: z.string().min(1),
        phoneWa: z.string().optional().nullable(),
        notes: z.string().optional().nullable(),
      })
    )
    .optional()
    .default([]),
});

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const groups = await prisma.arisanGroup.findMany({
    where: { adminId: admin.id },
    orderBy: { createdAt: "desc" },
    include: {
      members: {
        where: { status: "active" },
        select: { id: true, hasWon: true },
      },
      periods: {
        orderBy: { periodNumber: "desc" },
        take: 1,
        include: {
          winner: { select: { id: true, name: true } },
          payments: { select: { status: true, amountPaid: true } },
        },
      },
      _count: {
        select: { periods: true, members: true },
      },
    },
  });

  const data = groups.map((g) => {
    const latestPeriod = g.periods[0] || null;
    const paidCount = latestPeriod
      ? latestPeriod.payments.filter((p) => p.status === "paid").length
      : 0;
    const pendingCount = latestPeriod
      ? latestPeriod.payments.filter((p) => p.status === "pending_verification")
          .length
      : 0;
    const unpaidCount = latestPeriod
      ? latestPeriod.payments.filter(
          (p) => p.status === "unpaid" || p.status === "rejected"
        ).length
      : 0;

    return {
      id: g.id,
      name: g.name,
      description: g.description,
      publicSlug: g.publicSlug,
      publicEnabled: g.publicEnabled,
      hasPin: Boolean(g.publicPin),
      contributionAmount: g.contributionAmount,
      frequency: g.frequency,
      customIntervalDays: g.customIntervalDays,
      drawMode: g.drawMode,
      status: g.status,
      memberCount: g.members.length,
      wonCount: g.members.filter((m) => m.hasWon).length,
      totalPeriods: g._count.periods,
      latestPeriod: latestPeriod
        ? {
            id: latestPeriod.id,
            periodNumber: latestPeriod.periodNumber,
            label: latestPeriod.label,
            dueDate: latestPeriod.dueDate,
            status: latestPeriod.status,
            winnerName: latestPeriod.winner?.name || null,
            paidCount,
            pendingCount,
            unpaidCount,
            totalSlots: latestPeriod.payments.length,
          }
        : null,
    };
  });

  return NextResponse.json({ groups: data });
}

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const publicSlug = generateSlug(d.name);
    const now = new Date();
    const dueDate = d.firstDueDate
      ? new Date(d.firstDueDate)
      : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const defaultLabel =
      d.firstPeriodLabel?.trim() ||
      `Periode 1 — ${new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "numeric",
      }).format(dueDate)}`;

    const group = await prisma.$transaction(async (tx) => {
      const createdGroup = await tx.arisanGroup.create({
        data: {
          adminId: admin.id,
          name: d.name.trim(),
          description: d.description?.trim() || null,
          publicSlug,
          publicPin: d.publicPin?.trim() || null,
          allowPublicUpload: d.allowPublicUpload,
          contributionAmount: d.contributionAmount,
          frequency: d.frequency,
          customIntervalDays:
            d.frequency === "custom" ? d.customIntervalDays || 30 : null,
          drawMode: d.drawMode,
          requirePaidToDraw: d.requirePaidToDraw,
          lateFeeEnabled: d.lateFeeEnabled,
          lateFeeAmount: d.lateFeeEnabled ? d.lateFeeAmount : 0,
          lateFeeType: d.lateFeeType,
          gracePeriodDays: d.lateFeeEnabled ? d.gracePeriodDays : 0,
          bankInfoText: d.bankInfoText?.trim() || null,
          status: "active",
        },
      });

      const createdMembers = [];
      for (let i = 0; i < d.members.length; i++) {
        const m = d.members[i];
        const created = await tx.member.create({
          data: {
            groupId: createdGroup.id,
            name: m.name.trim(),
            phoneWa: normalizeWaPhone(m.phoneWa) || null,
            notes: m.notes?.trim() || null,
            fixedOrderNo: i + 1,
          },
        });
        createdMembers.push(created);
      }

      const period = await tx.period.create({
        data: {
          groupId: createdGroup.id,
          periodNumber: 1,
          label: defaultLabel,
          startDate: now,
          dueDate,
          status: "open",
        },
      });

      if (createdMembers.length > 0) {
        await tx.payment.createMany({
          data: createdMembers.map((m) => ({
            periodId: period.id,
            memberId: m.id,
            status: "unpaid",
          })),
        });
      }

      return createdGroup;
    });

    return NextResponse.json({ group }, { status: 201 });
  } catch (error) {
    console.error("Create group error:", error);
    return NextResponse.json(
      { error: "Gagal membuat grup arisan." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";

const updateGroupSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().nullable().optional(),
  publicSlug: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung")
    .min(3)
    .optional(),
  publicEnabled: z.boolean().optional(),
  publicPin: z.string().max(12).nullable().optional(),
  allowPublicUpload: z.boolean().optional(),
  contributionAmount: z.coerce.number().int().min(1000).optional(),
  frequency: z.enum(["weekly", "biweekly", "monthly", "custom"]).optional(),
  customIntervalDays: z.coerce.number().int().min(1).nullable().optional(),
  drawMode: z.enum(["spin_wheel", "fixed_order"]).optional(),
  requirePaidToDraw: z.boolean().optional(),
  lateFeeEnabled: z.boolean().optional(),
  lateFeeAmount: z.coerce.number().int().min(0).optional(),
  lateFeeType: z.enum(["flat", "per_day"]).optional(),
  gracePeriodDays: z.coerce.number().int().min(0).optional(),
  bankInfoText: z.string().nullable().optional(),
  waReminderTemplate: z.string().min(5).optional(),
  status: z.enum(["draft", "active", "completed", "archived"]).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const group = await prisma.arisanGroup.findFirst({
    where: { id, adminId: admin.id },
    include: {
      members: {
        orderBy: [{ fixedOrderNo: "asc" }, { createdAt: "asc" }],
      },
      periods: {
        orderBy: { periodNumber: "desc" },
        include: {
          winner: true,
          payments: {
            include: {
              member: true,
            },
            orderBy: {
              member: { name: "asc" },
            },
          },
        },
      },
    },
  });

  if (!group) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ group });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.arisanGroup.findFirst({
    where: { id, adminId: admin.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = { ...parsed.data };
    if (data.publicPin !== undefined) {
      data.publicPin = data.publicPin?.trim() || null;
    }

    if (data.publicSlug && data.publicSlug !== existing.publicSlug) {
      const slugUsed = await prisma.arisanGroup.findUnique({
        where: { publicSlug: data.publicSlug },
      });
      if (slugUsed) {
        return NextResponse.json(
          { error: "Link publik (slug) tersebut sudah dipakai grup lain." },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.arisanGroup.update({
      where: { id },
      data,
    });

    return NextResponse.json({ group: updated });
  } catch (error) {
    console.error("Update group error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan grup." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.arisanGroup.findFirst({
    where: { id, adminId: admin.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  await prisma.arisanGroup.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

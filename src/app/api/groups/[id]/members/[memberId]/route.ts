import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { normalizeWaPhone } from "@/lib/format";

const updateMemberSchema = z.object({
  name: z.string().min(1).optional(),
  phoneWa: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  fixedOrderNo: z.coerce.number().int().min(1).nullable().optional(),
  hasWon: z.boolean().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: groupId, memberId } = await context.params;
  const group = await prisma.arisanGroup.findFirst({
    where: { id: groupId, adminId: admin.id },
  });
  if (!group) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = { ...parsed.data };
    if (data.phoneWa !== undefined) {
      data.phoneWa = normalizeWaPhone(data.phoneWa) || null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const member = await tx.member.update({
        where: { id: memberId, groupId },
        data,
      });

      // Jika status diubah menjadi "Belum Menang", bersihkan juga pemenang pada periode terkait
      if (data.hasWon === false) {
        await tx.period.updateMany({
          where: {
            groupId,
            winnerMemberId: memberId,
          },
          data: {
            winnerMemberId: null,
            drawnAt: null,
            payoutDelivered: false,
            payoutDeliveredAt: null,
            payoutProofUrl: null,
            payoutNotes: null,
            status: "open",
          },
        });
      }

      return member;
    });

    return NextResponse.json({ member: updated });
  } catch (error) {
    console.error("Update member error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui anggota." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: groupId, memberId } = await context.params;
  const group = await prisma.arisanGroup.findFirst({
    where: { id: groupId, adminId: admin.id },
  });
  if (!group) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  await prisma.member.delete({
    where: { id: memberId, groupId },
  });

  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { normalizeWaPhone } from "@/lib/format";

const singleMemberSchema = z.object({
  name: z.string().min(1, "Nama anggota wajib diisi"),
  phoneWa: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  fixedOrderNo: z.coerce.number().int().min(1).optional().nullable(),
});

const bulkMemberSchema = z.object({
  bulkNames: z.string().min(1),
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
      members: { select: { fixedOrderNo: true } },
      periods: { where: { status: "open" }, select: { id: true } },
    },
  });

  if (!group) {
    return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
  }

  try {
    const body = await request.json();
    let maxOrder = group.members.reduce(
      (max, m) => Math.max(max, m.fixedOrderNo || 0),
      0
    );

    if (typeof body.bulkNames === "string") {
      const parsed = bulkMemberSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Daftar nama tidak valid." },
          { status: 400 }
        );
      }

      const lines = parsed.data.bulkNames
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length === 0) {
        return NextResponse.json(
          { error: "Minimal masukkan 1 nama anggota." },
          { status: 400 }
        );
      }

      const createdMembers = await prisma.$transaction(async (tx) => {
        const list = [];
        for (const line of lines) {
          // Support "Nama, 0812xxx" or just "Nama"
          const [rawName, rawPhone] = line.split(",").map((s) => s.trim());
          if (!rawName) continue;
          maxOrder += 1;
          const m = await tx.member.create({
            data: {
              groupId,
              name: rawName,
              phoneWa: normalizeWaPhone(rawPhone) || null,
              fixedOrderNo: maxOrder,
            },
          });
          list.push(m);
        }

        for (const openPeriod of group.periods) {
          if (list.length > 0) {
            await tx.payment.createMany({
              data: list.map((m) => ({
                periodId: openPeriod.id,
                memberId: m.id,
                status: "unpaid",
              })),
            });
          }
        }
        return list;
      });

      return NextResponse.json({ members: createdMembers }, { status: 201 });
    }

    const parsed = singleMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const member = await prisma.$transaction(async (tx) => {
      const m = await tx.member.create({
        data: {
          groupId,
          name: parsed.data.name.trim(),
          phoneWa: normalizeWaPhone(parsed.data.phoneWa) || null,
          notes: parsed.data.notes?.trim() || null,
          fixedOrderNo: parsed.data.fixedOrderNo ?? maxOrder + 1,
        },
      });

      for (const openPeriod of group.periods) {
        await tx.payment.create({
          data: {
            periodId: openPeriod.id,
            memberId: m.id,
            status: "unpaid",
          },
        });
      }

      return m;
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    console.error("Create member error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan anggota." },
      { status: 500 }
    );
  }
}

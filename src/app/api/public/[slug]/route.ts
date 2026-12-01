import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const url = new URL(request.url);
  const pin =
    request.headers.get("x-group-pin") || url.searchParams.get("pin") || "";

  const group = await prisma.arisanGroup.findUnique({
    where: { publicSlug: slug },
    include: {
      admin: { select: { name: true } },
      members: {
        where: { status: "active" },
        orderBy: [{ fixedOrderNo: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          fixedOrderNo: true,
          hasWon: true,
          // NEVER expose phoneWa on public endpoint!
        },
      },
      periods: {
        orderBy: { periodNumber: "desc" },
        include: {
          winner: { select: { id: true, name: true } },
          payments: {
            select: {
              id: true,
              memberId: true,
              amountPaid: true,
              lateFeeApplied: true,
              paymentMethod: true,
              status: true,
              proofImageUrl: true,
              notes: true,
              rejectionReason: true,
              paidAt: true,
              verifiedAt: true,
              member: {
                select: { id: true, name: true, hasWon: true },
              },
            },
            orderBy: {
              member: { name: "asc" },
            },
          },
        },
      },
    },
  });

  if (!group || !group.publicEnabled) {
    return NextResponse.json(
      { error: "Halaman arisan tidak ditemukan atau sedang dinonaktifkan." },
      { status: 404 }
    );
  }

  if (group.publicPin && group.publicPin !== pin.trim()) {
    return NextResponse.json(
      {
        pinRequired: true,
        groupName: group.name,
        error: pin ? "PIN salah. Silakan coba lagi." : undefined,
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    pinRequired: false,
    group: {
      id: group.id,
      name: group.name,
      description: group.description,
      adminName: group.admin.name,
      publicSlug: group.publicSlug,
      allowPublicUpload: group.allowPublicUpload,
      contributionAmount: group.contributionAmount,
      frequency: group.frequency,
      customIntervalDays: group.customIntervalDays,
      drawMode: group.drawMode,
      lateFeeEnabled: group.lateFeeEnabled,
      lateFeeAmount: group.lateFeeAmount,
      lateFeeType: group.lateFeeType,
      gracePeriodDays: group.gracePeriodDays,
      bankInfoText: group.bankInfoText,
      status: group.status,
      members: group.members,
      periods: group.periods,
    },
  });
}

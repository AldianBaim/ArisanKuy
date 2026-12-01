import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { saveUploadedImage } from "@/lib/upload";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  const group = await prisma.arisanGroup.findUnique({
    where: { publicSlug: slug },
  });

  if (!group || !group.publicEnabled) {
    return NextResponse.json(
      { error: "Grup tidak ditemukan atau akses publik nonaktif." },
      { status: 404 }
    );
  }

  if (!group.allowPublicUpload) {
    return NextResponse.json(
      { error: "Upload bukti transfer oleh anggota sedang dinonaktifkan Admin." },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();
    const pin = String(formData.get("pin") || "").trim();
    if (group.publicPin && group.publicPin !== pin) {
      return NextResponse.json(
        { error: "PIN grup tidak valid." },
        { status: 403 }
      );
    }

    const periodId = String(formData.get("periodId") || "");
    const memberId = String(formData.get("memberId") || "");
    const notes = String(formData.get("notes") || "").trim();
    const file = formData.get("file");

    if (!periodId || !memberId) {
      return NextResponse.json(
        { error: "Pilih periode dan nama anggota terlebih dahulu." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Foto bukti transfer wajib diunggah." },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findFirst({
      where: {
        periodId,
        memberId,
        period: { groupId: group.id },
      },
    });

    if (!payment) {
      return NextResponse.json(
        { error: "Data tagihan anggota tidak ditemukan." },
        { status: 404 }
      );
    }

    if (payment.status === "paid") {
      return NextResponse.json(
        { error: "Iuran untuk nama ini sudah tercatat lunas." },
        { status: 400 }
      );
    }

    const proofImageUrl = await saveUploadedImage(file);

    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "pending_verification",
        paymentMethod: "transfer",
        proofImageUrl,
        notes: notes || "Dikirim anggota melalui Link Publik",
        rejectionReason: null,
        paidAt: new Date(),
      },
    });

    return NextResponse.json({ payment: updated }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengunggah bukti.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

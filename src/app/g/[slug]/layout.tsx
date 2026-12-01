import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const group = await prisma.arisanGroup.findUnique({
      where: { publicSlug: slug },
      select: {
        name: true,
        description: true,
        contributionAmount: true,
        publicEnabled: true,
      },
    });

    if (!group || !group.publicEnabled) {
      return {
        title: "Grup Arisan Tidak Ditemukan",
      };
    }

    const desc = group.description
      ? `${group.description} • Iuran ${formatRupiah(group.contributionAmount)}/slot.`
      : `Papan transparansi ${group.name} — Iuran ${formatRupiah(group.contributionAmount)}/slot. Cek status pembayaran, riwayat pemenang, & kirim bukti transfer di ArisanKuy.`;

    return {
      title: group.name,
      description: desc,
      openGraph: {
        title: `${group.name} | ArisanKuy`,
        description: desc,
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: `${group.name} | ArisanKuy`,
        description: desc,
      },
    };
  } catch {
    return {
      title: "Papan Transparansi Arisan",
    };
  }
}

export default function PublicGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

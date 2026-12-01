import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "admin@arisankuy.id" },
  });

  if (existingAdmin) {
    console.log("Seed data sudah ada, melewati seeding.");
    return;
  }

  const passwordHash = await bcrypt.hash("arisan123", 10);

  const admin = await prisma.user.create({
    data: {
      email: "admin@arisankuy.id",
      name: "Bu Ratna (Bandar)",
      passwordHash,
    },
  });

  // Grup 1: Arisan RT 05 Cempaka (Spin Wheel, Bulanan, ada Denda)
  const group1 = await prisma.arisanGroup.create({
    data: {
      adminId: admin.id,
      name: "Arisan RT 05 Cempaka",
      description: "Arisan bulanan warga RT 05 Blok Cempaka. Kocok tiap tanggal 10 malam.",
      publicSlug: "rt05-cempaka",
      publicEnabled: true,
      allowPublicUpload: true,
      contributionAmount: 100000,
      frequency: "monthly",
      drawMode: "spin_wheel",
      requirePaidToDraw: false,
      lateFeeEnabled: true,
      lateFeeAmount: 5000,
      lateFeeType: "flat",
      gracePeriodDays: 2,
      bankInfoText: "BCA 1234567890 a.n. Ratna Sari\nBRI 0987654321 a.n. Ratna Sari\nGoPay / DANA: 0812-3456-7890",
      status: "active",
    },
  });

  const g1MembersData = [
    { name: "Ibu Siti Aminah (Slot 1)", phoneWa: "6281234560001", hasWon: true, notes: "Blok C1" },
    { name: "Ibu Siti Aminah (Slot 2)", phoneWa: "6281234560001", hasWon: false, notes: "Blok C1 (Slot kedua)" },
    { name: "Pak Budi Santoso", phoneWa: "6281234560002", hasWon: true, notes: "Blok C2" },
    { name: "Ibu Dewi Lestari", phoneWa: "6281234560003", hasWon: false, notes: "Blok C3" },
    { name: "Pak Hendra Wijaya", phoneWa: "6281234560004", hasWon: false, notes: "Blok C4" },
    { name: "Ibu Rina Marlina", phoneWa: "6281234560005", hasWon: false, notes: "Blok C5" },
    { name: "Pak Agus Pratama", phoneWa: "6281234560006", hasWon: false, notes: "Blok C6" },
    { name: "Ibu Maya Putri", phoneWa: "6281234560007", hasWon: false, notes: "Blok C7" },
  ];

  const g1Members = [];
  for (let i = 0; i < g1MembersData.length; i++) {
    const m = await prisma.member.create({
      data: {
        groupId: group1.id,
        ...g1MembersData[i],
        fixedOrderNo: i + 1,
      },
    });
    g1Members.push(m);
  }

  // Periode 1 (Selesai - Pemenang Ibu Siti Slot 1)
  const p1 = await prisma.period.create({
    data: {
      groupId: group1.id,
      periodNumber: 1,
      label: "Periode 1 — Okt 2026",
      startDate: new Date("2026-10-01"),
      dueDate: new Date("2026-10-10"),
      winnerMemberId: g1Members[0].id,
      drawnAt: new Date("2026-10-10T20:00:00Z"),
      payoutDelivered: true,
      payoutDeliveredAt: new Date("2026-10-11T09:00:00Z"),
      payoutNotes: "Transfer BCA ke Ibu Siti lunas Rp 800.000",
      status: "completed",
    },
  });

  for (const m of g1Members) {
    await prisma.payment.create({
      data: {
        periodId: p1.id,
        memberId: m.id,
        amountPaid: 100000,
        lateFeeApplied: 0,
        paymentMethod: "transfer",
        status: "paid",
        paidAt: new Date("2026-10-08"),
        verifiedAt: new Date("2026-10-08"),
      },
    });
  }

  // Periode 2 (Selesai - Pemenang Pak Budi)
  const p2 = await prisma.period.create({
    data: {
      groupId: group1.id,
      periodNumber: 2,
      label: "Periode 2 — Nov 2026",
      startDate: new Date("2026-11-01"),
      dueDate: new Date("2026-11-10"),
      winnerMemberId: g1Members[2].id,
      drawnAt: new Date("2026-11-10T20:00:00Z"),
      payoutDelivered: true,
      payoutDeliveredAt: new Date("2026-11-11T10:30:00Z"),
      payoutNotes: "Diserahkan tunai di rumah Pak Budi",
      status: "completed",
    },
  });

  for (const m of g1Members) {
    await prisma.payment.create({
      data: {
        periodId: p2.id,
        memberId: m.id,
        amountPaid: 100000,
        lateFeeApplied: m.id === g1Members[5].id ? 5000 : 0,
        paymentMethod: m.id === g1Members[2].id ? "cash" : "transfer",
        status: "paid",
        paidAt: new Date("2026-11-09"),
        verifiedAt: new Date("2026-11-09"),
      },
    });
  }

  // Periode 3 (Berjalan - Belum dikocok)
  const p3 = await prisma.period.create({
    data: {
      groupId: group1.id,
      periodNumber: 3,
      label: "Periode 3 — Des 2026",
      startDate: new Date("2026-12-01"),
      dueDate: new Date("2026-12-10"),
      status: "open",
    },
  });

  for (let i = 0; i < g1Members.length; i++) {
    const m = g1Members[i];
    if (i < 4) {
      await prisma.payment.create({
        data: {
          periodId: p3.id,
          memberId: m.id,
          amountPaid: 100000,
          lateFeeApplied: 0,
          paymentMethod: i === 2 ? "cash" : "transfer",
          status: "paid",
          paidAt: new Date("2026-12-01"),
          verifiedAt: new Date("2026-12-01"),
        },
      });
    } else if (i === 4) {
      await prisma.payment.create({
        data: {
          periodId: p3.id,
          memberId: m.id,
          amountPaid: 100000,
          lateFeeApplied: 0,
          paymentMethod: "transfer",
          status: "pending_verification",
          notes: "Transfer via m-BCA pagi ini",
          paidAt: new Date("2026-12-01"),
        },
      });
    } else {
      await prisma.payment.create({
        data: {
          periodId: p3.id,
          memberId: m.id,
          amountPaid: 0,
          lateFeeApplied: 0,
          status: "unpaid",
        },
      });
    }
  }

  // Grup 2: Arisan Kantor Divisi Tech (Mingguan, Giliran Tetap, dengan PIN)
  const group2 = await prisma.arisanGroup.create({
    data: {
      adminId: admin.id,
      name: "Arisan Divisi Tech",
      description: "Arisan mingguan tim engineering setiap hari Jumat.",
      publicSlug: "divisi-tech",
      publicEnabled: true,
      publicPin: "1234",
      allowPublicUpload: true,
      contributionAmount: 50000,
      frequency: "weekly",
      drawMode: "fixed_order",
      requirePaidToDraw: false,
      lateFeeEnabled: false,
      bankInfoText: "Mandiri 1300098765432 a.n. Ratna Sari",
      status: "active",
    },
  });

  const g2Names = ["Aldi Pratama", "Nadia Kusuma", "Rizky Ramadhan", "Salsaabila", "Dimas Anggara"];
  const g2Members = [];
  for (let i = 0; i < g2Names.length; i++) {
    const m = await prisma.member.create({
      data: {
        groupId: group2.id,
        name: g2Names[i],
        phoneWa: `628199988000${i + 1}`,
        fixedOrderNo: i + 1,
        hasWon: i === 0,
      },
    });
    g2Members.push(m);
  }

  const g2p1 = await prisma.period.create({
    data: {
      groupId: group2.id,
      periodNumber: 1,
      label: "Minggu 1 — Des 2026",
      startDate: new Date("2026-12-01"),
      dueDate: new Date("2026-12-05"),
      winnerMemberId: g2Members[0].id,
      drawnAt: new Date("2026-12-01"),
      payoutDelivered: false,
      status: "open",
    },
  });

  for (let i = 0; i < g2Members.length; i++) {
    await prisma.payment.create({
      data: {
        periodId: g2p1.id,
        memberId: g2Members[i].id,
        amountPaid: i < 3 ? 50000 : 0,
        status: i < 3 ? "paid" : "unpaid",
        paidAt: i < 3 ? new Date("2026-12-01") : null,
        verifiedAt: i < 3 ? new Date("2026-12-01") : null,
      },
    });
  }

  console.log("Seed ArisanKuy berhasil dibuat! Admin: admin@arisankuy.id / arisan123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

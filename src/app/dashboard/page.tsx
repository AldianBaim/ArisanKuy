"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Disc3,
  ExternalLink,
  FolderKanban,
  Loader2,
  Lock,
  Plus,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { GroupSummaryDTO } from "@/types/arisan";
import { formatDateId, formatRupiah, getFrequencyLabel } from "@/lib/format";

export default function DashboardPage() {
  const router = useRouter();
  const [adminName, setAdminName] = useState("");
  const [groups, setGroups] = useState<GroupSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        router.push("/login");
        return;
      }
      const meData = await meRes.json();
      setAdminName(meData.user.name);

      const gRes = await fetch("/api/groups");
      if (gRes.ok) {
        const gData = await gRes.json();
        setGroups(gData.groups || []);
      }
      setLoading(false);
    }
    load();
  }, [router]);

  function copyPublicLink(slug: string) {
    const url = `${window.location.origin}/g/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  const totalMembers = groups.reduce((acc, g) => acc + g.memberCount, 0);
  const totalPending = groups.reduce(
    (acc, g) => acc + (g.latestPeriod?.pendingCount || 0),
    0
  );
  const activeGroups = groups.filter((g) => g.status === "active").length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar adminName={adminName || "Admin"} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Dashboard Arisan
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Pantau seluruh grup arisan, status iuran, dan verifikasi bukti
              transfer.
            </p>
          </div>
          <Link
            href="/groups/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Buat Grup Arisan Baru
          </Link>
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Grup Aktif
              </span>
              <FolderKanban className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {activeGroups}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Total Slot Anggota
              </span>
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {totalMembers}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Menunggu Verifikasi
              </span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-600">
              {totalPending}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Total Grup
              </span>
              <Calendar className="h-4 w-4 text-purple-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {groups.length}
            </p>
          </div>
        </div>

        {/* Group Cards */}
        {loading ? (
          <div className="mt-16 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            <p className="mt-3 text-sm">Memuat daftar grup arisan...</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <FolderKanban className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Belum ada grup arisan
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Buat grup arisan pertama Anda untuk mulai mencatat iuran dan
              mengocok pemenang.
            </p>
            <Link
              href="/groups/new"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Buat Grup Pertama
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {groups.map((group) => {
              const lp = group.latestPeriod;
              const progressPct =
                lp && lp.totalSlots > 0
                  ? Math.round((lp.paidCount / lp.totalSlots) * 100)
                  : 0;

              return (
                <div
                  key={group.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/groups/${group.id}`}
                            className="text-lg font-bold text-slate-900 hover:text-emerald-600"
                          >
                            {group.name}
                          </Link>
                          {group.hasPin && (
                            <span
                              title="Dilindungi PIN"
                              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                            >
                              <Lock className="h-3 w-3" /> PIN
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatRupiah(group.contributionAmount)} / slot •{" "}
                          {getFrequencyLabel(
                            group.frequency,
                            group.customIntervalDays
                          )}{" "}
                          •{" "}
                          {group.drawMode === "spin_wheel"
                            ? "Kocok Spin Wheel"
                            : "Giliran Tetap"}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          group.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : group.status === "completed"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {group.status === "active"
                          ? "Aktif"
                          : group.status === "completed"
                          ? "Selesai"
                          : group.status}
                      </span>
                    </div>

                    {group.description && (
                      <p className="mt-2.5 line-clamp-2 text-sm text-slate-600">
                        {group.description}
                      </p>
                    )}

                    {/* Latest Period Progress */}
                    {lp && (
                      <div className="mt-4 rounded-xl bg-slate-50 p-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">
                            {lp.label}
                          </span>
                          <span className="text-slate-500">
                            Jatuh tempo: {formatDateId(lp.dueDate)}
                          </span>
                        </div>
                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-emerald-700">
                            {lp.paidCount}/{lp.totalSlots} Lunas ({progressPct}%)
                          </span>
                          <div className="flex items-center gap-2">
                            {lp.pendingCount > 0 && (
                              <span className="rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                                {lp.pendingCount} Cek Bukti
                              </span>
                            )}
                            {lp.winnerName ? (
                              <span className="font-medium text-slate-600">
                                🏆 {lp.winnerName}
                              </span>
                            ) : (
                              <span className="text-slate-400">
                                Belum dikocok
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyPublicLink(group.publicSlug)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        {copiedSlug === group.publicSlug ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Tersalin!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Link Publik
                          </>
                        )}
                      </button>
                      <Link
                        href={`/g/${group.publicSlug}`}
                        target="_blank"
                        title="Buka halaman publik"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/groups/${group.id}?tab=spin`}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                      >
                        <Disc3 className="h-3.5 w-3.5" />
                        Kocok
                      </Link>
                      <Link
                        href={`/groups/${group.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Kelola
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

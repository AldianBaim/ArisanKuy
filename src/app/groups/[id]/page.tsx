"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Disc3,
  ExternalLink,
  FileBarChart2,
  Loader2,
  ReceiptText,
  Settings,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { GroupDetailDTO } from "@/types/arisan";
import { formatRupiah, getFrequencyLabel } from "@/lib/format";
import { PeriodPaymentsTab } from "@/components/group/PeriodPaymentsTab";
import { MembersTab } from "@/components/group/MembersTab";
import { SpinWheelTab } from "@/components/group/SpinWheelTab";
import { ReportsTab } from "@/components/group/ReportsTab";
import { SettingsTab } from "@/components/group/SettingsTab";

type TabId = "payments" | "spin" | "members" | "reports" | "settings";

function GroupDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialTab = (searchParams.get("tab") as TabId) || "payments";

  const [adminName, setAdminName] = useState("");
  const [group, setGroup] = useState<GroupDetailDTO | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadGroup = useCallback(async () => {
    const res = await fetch(`/api/groups/${params.id}`, { cache: "no-store" });
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    if (!res.ok) {
      router.push("/dashboard");
      return;
    }
    const data = await res.json();
    setGroup(data.group);
    setSelectedPeriodId((prev) => {
      if (prev && data.group.periods.some((p: { id: string }) => p.id === prev)) {
        return prev;
      }
      return data.group.periods[0]?.id || "";
    });
  }, [params.id, router]);

  useEffect(() => {
    async function init() {
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        router.push("/login");
        return;
      }
      const me = await meRes.json();
      setAdminName(me.user.name);
      await loadGroup();
      setLoading(false);
    }
    init();
  }, [loadGroup, router]);

  function copyPublicLink() {
    if (!group) return;
    navigator.clipboard.writeText(
      `${window.location.origin}/g/${group.publicSlug}`
    );
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  const selectedPeriod =
    group?.periods.find((p) => p.id === selectedPeriodId) ||
    group?.periods[0] ||
    null;

  const tabs: Array<{ id: TabId; label: string; icon: typeof ReceiptText }> = [
    { id: "payments", label: "Iuran & Periode", icon: ReceiptText },
    { id: "spin", label: "Kocok Undian", icon: Disc3 },
    { id: "members", label: "Anggota", icon: Users },
    { id: "reports", label: "Laporan & Export", icon: FileBarChart2 },
    { id: "settings", label: "Pengaturan", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar adminName={adminName || "Admin"} />

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Semua Grup Arisan
        </Link>

        {loading || !group ? (
          <div className="mt-16 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            <p className="mt-3 text-sm">Memuat data grup...</p>
          </div>
        ) : (
          <>
            {/* Group Header */}
            <div className="mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:flex-row md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                    {group.name}
                  </h1>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {formatRupiah(group.contributionAmount)} / slot
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {getFrequencyLabel(group.frequency, group.customIntervalDays)}
                  </span>
                </div>
                {group.description && (
                  <p className="mt-1.5 text-sm text-slate-500">
                    {group.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copyPublicLink}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Link Tersalin!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Salin Link Publik
                    </>
                  )}
                </button>
                <Link
                  href={`/g/${group.publicSlug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Lihat Halaman Anggota
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="mt-5 flex gap-1.5 overflow-x-auto pb-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Active Tab Content */}
            <div className="mt-5">
              {activeTab === "payments" && (
                <PeriodPaymentsTab
                  group={group}
                  selectedPeriod={selectedPeriod}
                  onSelectPeriod={setSelectedPeriodId}
                  onUpdated={loadGroup}
                  onGoToSpin={() => setActiveTab("spin")}
                />
              )}

              {activeTab === "spin" && (
                <SpinWheelTab
                  group={group}
                  selectedPeriod={selectedPeriod}
                  onUpdated={loadGroup}
                />
              )}

              {activeTab === "members" && (
                <MembersTab group={group} onUpdated={loadGroup} />
              )}

              {activeTab === "reports" && <ReportsTab group={group} />}

              {activeTab === "settings" && (
                <SettingsTab group={group} onUpdated={loadGroup} />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function GroupDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <GroupDetailContent />
    </Suspense>
  );
}

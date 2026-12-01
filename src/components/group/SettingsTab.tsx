"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Trash2 } from "lucide-react";
import { GroupDetailDTO } from "@/types/arisan";

export function SettingsTab({
  group,
  onUpdated,
}: {
  group: GroupDetailDTO;
  onUpdated: () => Promise<void>;
}) {
  const router = useRouter();
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description || "");
  const [contributionAmount, setContributionAmount] = useState(
    String(group.contributionAmount)
  );
  const [frequency, setFrequency] = useState(group.frequency);
  const [customIntervalDays, setCustomIntervalDays] = useState(
    String(group.customIntervalDays || 30)
  );
  const [drawMode, setDrawMode] = useState(group.drawMode);
  const [requirePaidToDraw, setRequirePaidToDraw] = useState(
    Boolean(group.requirePaidToDraw)
  );
  const [lateFeeEnabled, setLateFeeEnabled] = useState(group.lateFeeEnabled);
  const [lateFeeAmount, setLateFeeAmount] = useState(
    String(group.lateFeeAmount)
  );
  const [lateFeeType, setLateFeeType] = useState(group.lateFeeType);
  const [gracePeriodDays, setGracePeriodDays] = useState(
    String(group.gracePeriodDays)
  );
  const [bankInfoText, setBankInfoText] = useState(group.bankInfoText || "");
  const [waReminderTemplate, setWaReminderTemplate] = useState(
    group.waReminderTemplate || ""
  );
  const [publicSlug, setPublicSlug] = useState(group.publicSlug);
  const [publicEnabled, setPublicEnabled] = useState(
    group.publicEnabled !== false
  );
  const [publicPin, setPublicPin] = useState(group.publicPin || "");
  const [allowPublicUpload, setAllowPublicUpload] = useState(
    group.allowPublicUpload
  );
  const [status, setStatus] = useState(group.status);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch(`/api/groups/${group.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || null,
          contributionAmount: Number(contributionAmount),
          frequency,
          customIntervalDays:
            frequency === "custom" ? Number(customIntervalDays) : null,
          drawMode,
          requirePaidToDraw,
          lateFeeEnabled,
          lateFeeAmount: lateFeeEnabled ? Number(lateFeeAmount) : 0,
          lateFeeType,
          gracePeriodDays: lateFeeEnabled ? Number(gracePeriodDays) : 0,
          bankInfoText: bankInfoText || null,
          waReminderTemplate,
          publicSlug: publicSlug.toLowerCase().trim(),
          publicEnabled,
          publicPin: publicPin.trim() || null,
          allowPublicUpload,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan pengaturan.");
      } else {
        setMessage("Pengaturan grup berhasil disimpan!");
        await onUpdated();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteGroup() {
    if (
      !confirm(
        `Yakin ingin menghapus grup "${group.name}" beserta seluruh riwayat periode dan pembayaran? Tindakan ini tidak bisa dibatalkan.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/groups/${group.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Informasi & Aturan Grup
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama Grup
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Status Grup
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
            >
              <option value="active">Aktif</option>
              <option value="completed">Selesai</option>
              <option value="archived">Diarsipkan</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Deskripsi
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nominal Iuran (Rp)
            </label>
            <input
              type="number"
              min={1000}
              value={contributionAmount}
              onChange={(e) => setContributionAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Frekuensi Periode
            </label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
            >
              <option value="weekly">Mingguan</option>
              <option value="biweekly">2 Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          {frequency === "custom" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Interval Hari
              </label>
              <input
                type="number"
                min={1}
                value={customIntervalDays}
                onChange={(e) => setCustomIntervalDays(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mode Penentuan Pemenang
            </label>
            <select
              value={drawMode}
              onChange={(e) =>
                setDrawMode(e.target.value as "spin_wheel" | "fixed_order")
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
            >
              <option value="spin_wheel">Kocok Acak (Spin Wheel)</option>
              <option value="fixed_order">Urutan Giliran Tetap</option>
            </select>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={requirePaidToDraw}
              onChange={(e) => setRequirePaidToDraw(e.target.checked)}
              className="h-4 w-4 rounded text-emerald-600"
            />
            Default filter Spin Wheel: hanya peserta lunas
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={lateFeeEnabled}
              onChange={(e) => setLateFeeEnabled(e.target.checked)}
              className="h-4 w-4 rounded text-emerald-600"
            />
            Aktifkan pencatatan denda keterlambatan
          </label>
        </div>

        {lateFeeEnabled && (
          <div className="mt-3 grid gap-3 rounded-xl bg-amber-50 p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nominal Denda (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={lateFeeAmount}
                onChange={(e) => setLateFeeAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tipe Denda
              </label>
              <select
                value={lateFeeType}
                onChange={(e) =>
                  setLateFeeType(e.target.value as "flat" | "per_day")
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
              >
                <option value="flat">Tetap per Periode</option>
                <option value="per_day">Per Hari</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Toleransi (Hari)
              </label>
              <input
                type="number"
                min={0}
                value={gracePeriodDays}
                onChange={(e) => setGracePeriodDays(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
              />
            </div>
          </div>
        )}
      </div>

      {/* Public Link & Bank Info */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Link Publik, Privasi & Info Rekening
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Slug Link Publik (`/g/slug`)
            </label>
            <input
              type="text"
              required
              value={publicSlug}
              onChange={(e) => setPublicSlug(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              PIN Akses Publik (Kosongkan = Tanpa PIN)
            </label>
            <input
              type="text"
              maxLength={12}
              value={publicPin}
              onChange={(e) => setPublicPin(e.target.value)}
              placeholder="Contoh: 1234"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={publicEnabled}
              onChange={(e) => setPublicEnabled(e.target.checked)}
              className="h-4 w-4 rounded text-emerald-600"
            />
            Aktifkan Halaman Publik untuk Anggota
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={allowPublicUpload}
              onChange={(e) => setAllowPublicUpload(e.target.checked)}
              className="h-4 w-4 rounded text-emerald-600"
            />
            Izinkan anggota unggah foto bukti transfer dari Halaman Publik
          </label>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Informasi Rekening / E-Wallet Bandar
          </label>
          <textarea
            rows={3}
            value={bankInfoText}
            onChange={(e) => setBankInfoText(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Template Pesan Pengingat WhatsApp
          </label>
          <p className="mb-1.5 text-[11px] text-slate-500">
            Variabel tersedia: <code>{"{nama}"}</code>, <code>{"{grup}"}</code>,{" "}
            <code>{"{periode}"}</code>, <code>{"{nominal}"}</code>,{" "}
            <code>{"{denda}"}</code>, <code>{"{jatuh_tempo}"}</code>,{" "}
            <code>{"{link_publik}"}</code>
          </p>
          <textarea
            rows={5}
            value={waReminderTemplate}
            onChange={(e) => setWaReminderTemplate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleDeleteGroup}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-4 w-4" />
          Hapus Grup Permanen
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Simpan Pengaturan
        </button>
      </div>
    </form>
  );
}

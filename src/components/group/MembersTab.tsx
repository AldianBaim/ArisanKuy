"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, Trophy, Users } from "lucide-react";
import { GroupDetailDTO, MemberDTO } from "@/types/arisan";

export function MembersTab({
  group,
  onUpdated,
}: {
  group: GroupDetailDTO;
  onUpdated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [phoneWa, setPhoneWa] = useState("");
  const [notes, setNotes] = useState("");
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkNames, setBulkNames] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    name: "",
    phoneWa: "",
    notes: "",
    fixedOrderNo: "",
    hasWon: false,
  });

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = bulkMode ? { bulkNames } : { name, phoneWa, notes };
      const res = await fetch(`/api/groups/${group.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambah anggota.");
      } else {
        setName("");
        setPhoneWa("");
        setNotes("");
        setBulkNames("");
        await onUpdated();
      }
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(m: MemberDTO) {
    setEditingId(m.id);
    setEditDraft({
      name: m.name,
      phoneWa: m.phoneWa || "",
      notes: m.notes || "",
      fixedOrderNo: m.fixedOrderNo ? String(m.fixedOrderNo) : "",
      hasWon: Boolean(m.hasWon),
    });
  }

  async function saveEdit(memberId: string) {
    setSubmitting(true);
    try {
      await fetch(`/api/groups/${group.id}/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editDraft.name,
          phoneWa: editDraft.phoneWa || null,
          notes: editDraft.notes || null,
          fixedOrderNo: editDraft.fixedOrderNo
            ? Number(editDraft.fixedOrderNo)
            : null,
          hasWon: editDraft.hasWon,
        }),
      });
      setEditingId(null);
      await onUpdated();
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleHasWon(m: MemberDTO) {
    setSubmitting(true);
    try {
      await fetch(`/api/groups/${group.id}/members/${m.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hasWon: !m.hasWon }),
      });
      await onUpdated();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(memberId: string, memberName: string) {
    if (!confirm(`Hapus slot "${memberName}" dari grup ini?`)) return;
    await fetch(`/api/groups/${group.id}/members/${memberId}`, {
      method: "DELETE",
    });
    await onUpdated();
  }

  return (
    <div className="space-y-6">
      {/* Add Member Form */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Tambah Anggota / Slot Baru
            </h2>
            <p className="text-xs text-slate-500">
              Otomatis masuk ke tagihan periode yang sedang terbuka.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBulkMode(!bulkMode)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {bulkMode ? "Form Satuan" : "Tambah Banyak Sekaligus (Bulk)"}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleAddMember} className="mt-4">
          {bulkMode ? (
            <div className="space-y-3">
              <textarea
                rows={4}
                required
                value={bulkNames}
                onChange={(e) => setBulkNames(e.target.value)}
                placeholder={"1 baris = 1 slot (Nama atau Nama, 0812xxx)\nContoh:\nIbu Ani, 0812345678\nPak Doni, 0813456789"}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Tambahkan Semua
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-12">
              <input
                type="text"
                required
                placeholder="Nama Anggota / Slot *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm sm:col-span-4"
              />
              <input
                type="text"
                placeholder="No. WA (contoh: 0812xxx)"
                value={phoneWa}
                onChange={(e) => setPhoneWa(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm sm:col-span-3"
              />
              <input
                type="text"
                placeholder="Catatan (opsional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm sm:col-span-3"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 sm:col-span-2"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Tambah
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Member List */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Users className="h-4 w-4 text-emerald-600" />
          Daftar Slot Anggota ({group.members.length})
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-3">Urutan</th>
                <th className="py-2.5 pr-3">Nama Slot</th>
                <th className="py-2.5 pr-3">No. WhatsApp</th>
                <th className="py-2.5 pr-3">Status Undian</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {group.members.map((m) => (
                <tr key={m.id}>
                  {editingId === m.id ? (
                    <>
                      <td className="py-2.5 pr-2">
                        <input
                          type="number"
                          min={1}
                          value={editDraft.fixedOrderNo}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              fixedOrderNo: e.target.value,
                            })
                          }
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2.5 pr-2">
                        <input
                          type="text"
                          value={editDraft.name}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, name: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2.5 pr-2">
                        <input
                          type="text"
                          value={editDraft.phoneWa}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              phoneWa: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2.5 pr-2">
                        <div className="space-y-1.5">
                          <select
                            value={editDraft.hasWon ? "won" : "not_won"}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                hasWon: e.target.value === "won",
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium"
                          >
                            <option value="not_won">Belum Menang</option>
                            <option value="won">Sudah Menang</option>
                          </select>
                          <input
                            type="text"
                            placeholder="Catatan (opsional)"
                            value={editDraft.notes}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                notes: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(m.id)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600"
                          >
                            Batal
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-3 pr-3 font-mono text-xs text-slate-500">
                        #{m.fixedOrderNo ?? "-"}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-slate-800">{m.name}</p>
                        {m.notes && (
                          <p className="text-xs text-slate-400">{m.notes}</p>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-slate-600">
                        {m.phoneWa || "-"}
                      </td>
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => toggleHasWon(m)}
                          title="Klik untuk ubah status pemenang"
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                            m.hasWon
                              ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                              : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                          }`}
                        >
                          {m.hasWon ? (
                            <>
                              <Trophy className="h-3 w-3" /> Sudah Menang
                            </>
                          ) : (
                            "Belum Menang"
                          )}
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(m)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(m.id, m.name)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

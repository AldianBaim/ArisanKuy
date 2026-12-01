"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  Disc3,
  Gauge,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { GroupDetailDTO, MemberDTO, PeriodDTO } from "@/types/arisan";

const WHEEL_COLORS = [
  "#059669", // emerald-600
  "#0284c7", // sky-600
  "#d97706", // amber-600
  "#7c3aed", // violet-600
  "#e11d48", // rose-600
  "#0d9488", // teal-600
  "#ea580c", // orange-600
  "#2563eb", // blue-600
  "#db2777", // pink-600
  "#65a30d", // lime-600
];

/** Cryptographically secure uniform float in [0, 1) */
function cryptoRandomFloat(): number {
  const arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return arr[0] / 4294967296;
}

/** Unbiased cryptographically secure integer in [0, max) using rejection sampling */
function cryptoRandomInt(max: number): number {
  if (max <= 1) return 0;
  const maxValid = Math.floor(4294967296 / max) * max;
  const arr = new Uint32Array(1);
  let value = 0;
  do {
    window.crypto.getRandomValues(arr);
    value = arr[0];
  } while (value >= maxValid);
  return value % max;
}

/** Unbiased Fisher-Yates shuffle powered by CSPRNG */
function fisherYatesShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function playTickSound(muted: boolean) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(680, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.04);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
    setTimeout(() => ctx.close().catch(() => {}), 80);
  } catch {
    // ignore audio errors
  }
}

function playWinSound(muted: boolean) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + i * 0.1 + 0.35
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.1);
      osc.stop(ctx.currentTime + i * 0.1 + 0.36);
    });
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    // ignore
  }
}

export function SpinWheelTab({
  group,
  selectedPeriod,
  onUpdated,
}: {
  group: GroupDetailDTO;
  selectedPeriod: PeriodDTO | null;
  onUpdated: () => Promise<void>;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [onlyPaid, setOnlyPaid] = useState(Boolean(group.requirePaidToDraw));
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const rotationRef = useRef(0);

  // Shuffled order state
  const [wheelMembers, setWheelMembers] = useState<MemberDTO[]>([]);
  const [shuffleCount, setShuffleCount] = useState(0);
  const [justShuffled, setJustShuffled] = useState(false);

  // Hold-to-Spin power meter state
  const [isHolding, setIsHolding] = useState(false);
  const [power, setPower] = useState(0); // 0..100
  const powerRef = useRef(0);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const [candidateWinner, setCandidateWinner] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const eligibleMembers = useMemo(() => {
    const activeUnwon = group.members.filter(
      (m) => m.status !== "inactive" && !m.hasWon
    );
    if (!onlyPaid || !selectedPeriod) return activeUnwon;
    const paidIds = new Set(
      selectedPeriod.payments
        .filter((p) => p.status === "paid")
        .map((p) => p.memberId)
    );
    return activeUnwon.filter((m) => paidIds.has(m.id));
  }, [group.members, onlyPaid, selectedPeriod]);

  // Sync wheelMembers whenever eligibleMembers set changes
  const eligibleKey = useMemo(
    () => eligibleMembers.map((m) => m.id).join(","),
    [eligibleMembers]
  );

  useEffect(() => {
    setWheelMembers(eligibleMembers);
    setShuffleCount(0);
    setCandidateWinner(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligibleKey]);

  // Draw wheel on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 400;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 14;

    ctx.clearRect(0, 0, size, size);

    if (wheelMembers.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#f1f5f9";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#cbd5e1";
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = "600 14px Montserrat, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Tidak ada peserta yang memenuhi syarat", cx, cy);
      return;
    }

    const sliceAngle = (Math.PI * 2) / wheelMembers.length;

    wheelMembers.forEach((member, i) => {
      const startAngle = rotation + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${wheelMembers.length > 12 ? 11 : 13}px Montserrat, system-ui, sans-serif`;
      const shortName =
        member.name.length > 18
          ? member.name.slice(0, 17) + "…"
          : member.name;
      ctx.fillText(shortName, radius - 16, 4);
      ctx.restore();
    });

    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();

    ctx.fillStyle = "#059669";
    ctx.font = "800 11px Montserrat, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("KUY!", cx, cy + 4);
  }, [wheelMembers, rotation]);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  function toggleFullscreen() {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  /** Fisher-Yates CSPRNG Shuffle before spinning */
  function handleShuffle() {
    if (spinning || isHolding || wheelMembers.length < 2) return;
    const shuffled = fisherYatesShuffle(wheelMembers);
    setWheelMembers(shuffled);
    setShuffleCount((c) => c + 1);
    setCandidateWinner(null);
    setMessage("");
    // Also randomize starting wheel angle via CSPRNG
    const nextAngle = cryptoRandomFloat() * Math.PI * 2;
    rotationRef.current = nextAngle;
    setRotation(nextAngle);
    playTickSound(muted);
    setJustShuffled(true);
    setTimeout(() => setJustShuffled(false), 350);
  }

  /** Pure physics spin driven by human hold power + CSPRNG micro-jitter (ZERO pre-selected winner) */
  const launchSpinWithPower = useCallback(
    (releasePower: number) => {
      if (spinning || wheelMembers.length === 0) return;
      setSpinning(true);
      setCandidateWinner(null);
      setMessage("");

      const effectivePower = Math.max(25, Math.min(100, releasePower));
      const sliceAngle = (Math.PI * 2) / wheelMembers.length;

      // Initial angular velocity (rad per 60fps frame) based on human hold power + CSPRNG entropy
      let omega =
        0.24 + (effectivePower / 100) * 0.42 + cryptoRandomFloat() * 0.09;
      // Friction per 60fps frame (slight CSPRNG variation so stopping distance is never predictable)
      const friction = 0.985 + cryptoRandomFloat() * 0.0045;

      let currentAngle = rotationRef.current;
      let lastTime = performance.now();
      let lastSliceIdx = -1;

      function step(now: number) {
        const dtMs = Math.min(50, Math.max(4, now - lastTime));
        lastTime = now;
        const dtFactor = dtMs / 16.6667;

        currentAngle += omega * dtFactor;
        omega *= Math.pow(friction, dtFactor);

        rotationRef.current = currentAngle;
        setRotation(currentAngle);

        // Determine which slice is currently under the top pointer (-PI / 2)
        const normalized =
          ((-Math.PI / 2 - currentAngle) % (Math.PI * 2) + Math.PI * 2) %
          (Math.PI * 2);
        const currentSliceIdx =
          Math.floor(normalized / sliceAngle) % wheelMembers.length;

        if (currentSliceIdx !== lastSliceIdx) {
          lastSliceIdx = currentSliceIdx;
          playTickSound(muted);
        }

        if (omega > 0.0022) {
          requestAnimationFrame(step);
        } else {
          // Wheel has physically stopped: read winner directly from pointer position
          const finalNormalized =
            ((-Math.PI / 2 - currentAngle) % (Math.PI * 2) + Math.PI * 2) %
            (Math.PI * 2);
          const winnerIndex =
            Math.floor(finalNormalized / sliceAngle) % wheelMembers.length;
          const won = wheelMembers[winnerIndex];

          setSpinning(false);
          setPower(0);
          powerRef.current = 0;

          if (won) {
            setCandidateWinner({ id: won.id, name: won.name });
            playWinSound(muted);
            // Multi-burst festive confetti
            confetti({
              particleCount: 110,
              spread: 80,
              origin: { y: 0.55 },
            });
            setTimeout(() => {
              confetti({
                particleCount: 55,
                angle: 60,
                spread: 60,
                origin: { x: 0.05, y: 0.65 },
              });
              confetti({
                particleCount: 55,
                angle: 120,
                spread: 60,
                origin: { x: 0.95, y: 0.65 },
              });
            }, 220);
          }
        }
      }

      requestAnimationFrame(step);
    },
    [muted, spinning, wheelMembers]
  );

  function startHold() {
    if (spinning || wheelMembers.length === 0 || isHolding) return;
    setIsHolding(true);
    setCandidateWinner(null);
    setMessage("");
    holdStartRef.current = performance.now();

    function updatePower(now: number) {
      const elapsed = now - holdStartRef.current;
      // Oscillate smoothly 15% <-> 100% every 1.4s so holding longer creates a dynamic charge bar
      const cycle = (elapsed % 2800) / 1400;
      const wave = cycle <= 1 ? cycle : 2 - cycle;
      const pct = Math.round(15 + wave * 85);
      powerRef.current = pct;
      setPower(pct);
      holdRafRef.current = requestAnimationFrame(updatePower);
    }

    holdRafRef.current = requestAnimationFrame(updatePower);
  }

  function releaseHold() {
    if (!isHolding) return;
    setIsHolding(false);
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    const finalPower = powerRef.current || 35;
    launchSpinWithPower(finalPower);
  }

  useEffect(() => {
    return () => {
      if (holdRafRef.current) cancelAnimationFrame(holdRafRef.current);
    };
  }, []);

  async function confirmWinner(memberId: string) {
    if (!selectedPeriod) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch(
        `/api/groups/${group.id}/periods/${selectedPeriod.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ winnerMemberId: memberId }),
        }
      );
      if (res.ok) {
        setCandidateWinner(null);
        setMessage("Pemenang berhasil disimpan untuk periode ini!");
        await onUpdated();
      } else {
        const d = await res.json();
        setMessage(d.error || "Gagal menyimpan pemenang.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (!selectedPeriod) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Buat periode terlebih dahulu untuk mengocok pemenang.
      </div>
    );
  }

  const fairChancePct =
    wheelMembers.length > 0 ? (100 / wheelMembers.length).toFixed(1) : "0";

  return (
    <div
      ref={containerRef}
      className={`rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm ${
        isFullscreen
          ? "flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-10"
          : ""
      }`}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            {group.drawMode === "spin_wheel" ? (
              <Disc3 className="h-5 w-5 text-emerald-600" />
            ) : (
              <ListOrdered className="h-5 w-5 text-emerald-600" />
            )}
            Penentuan Pemenang — {selectedPeriod.label}
          </h2>
          <p className="text-xs text-slate-500">
            {wheelMembers.length} slot memenuhi syarat • Peluang merata{" "}
            <strong>{fairChancePct}%</strong> per slot
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            title={muted ? "Aktifkan suara" : "Bisukan suara"}
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" /> Keluar Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" /> Mode Fullscreen
              </>
            )}
          </button>
        </div>
      </div>

      {selectedPeriod.winner && (
        <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <div className="flex items-center gap-2 font-semibold text-amber-900">
            <Trophy className="h-5 w-5 text-amber-600" />
            Pemenang tercatat saat ini:{" "}
            <span className="underline">{selectedPeriod.winner.name}</span>
          </div>
          <span className="text-xs text-amber-700">
            Mengonfirmasi pemenang baru akan menggantikan pemenang periode ini.
          </span>
        </div>
      )}

      {message && (
        <div className="mt-4 w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      <div className="mt-6 grid w-full gap-8 lg:grid-cols-12">
        {/* Left: Spin Wheel Canvas + Hold-to-Spin + Shuffle */}
        <div className="flex flex-col items-center justify-center lg:col-span-7">
          <div
            className={`relative flex items-center justify-center transition-transform duration-200 ${
              justShuffled ? "scale-[0.97]" : "scale-100"
            }`}
          >
            {/* Top Pointer */}
            <div className="absolute -top-2 z-10 h-0 w-0 border-l-[14px] border-r-[14px] border-t-[24px] border-l-transparent border-r-transparent border-t-rose-600 drop-shadow-md" />
            <canvas
              ref={canvasRef}
              className="h-[310px] w-[310px] sm:h-[380px] sm:w-[380px]"
            />
          </div>

          {/* Power Meter Bar (Hold to Spin) */}
          <div className="mt-4 w-full max-w-sm">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Gauge className="h-3.5 w-3.5 text-emerald-600" />
                Tenaga Putaran Manual
              </span>
              <span
                className={
                  power > 75
                    ? "text-rose-600"
                    : power > 45
                    ? "text-amber-600"
                    : "text-emerald-600"
                }
              >
                {isHolding ? `${power}%` : spinning ? "Berputar..." : "Siap"}
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-[width] duration-75 ${
                  power > 75
                    ? "bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500"
                    : power > 45
                    ? "bg-gradient-to-r from-emerald-500 to-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${power}%` }}
              />
            </div>
          </div>

          {/* Action Buttons: Shuffle + Hold-to-Spin */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={spinning || isHolding || wheelMembers.length < 2}
              onClick={handleShuffle}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
            >
              <Shuffle className="h-4 w-4" />
              Acak Urutan
              {shuffleCount > 0 && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-800">
                  {shuffleCount}x
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={spinning || wheelMembers.length === 0}
              onPointerDown={startHold}
              onPointerUp={releaseHold}
              onPointerLeave={() => {
                if (isHolding) releaseHold();
              }}
              onPointerCancel={() => {
                if (isHolding) releaseHold();
              }}
              className={`select-none touch-none inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold text-white shadow-lg transition disabled:opacity-50 ${
                isHolding
                  ? "scale-95 bg-amber-500 shadow-amber-500/30"
                  : "bg-emerald-600 shadow-emerald-600/25 hover:bg-emerald-700"
              }`}
            >
              <Disc3 className={`h-5 w-5 ${spinning ? "animate-spin" : ""}`} />
              {spinning
                ? "Sedang Berputar..."
                : isHolding
                ? "Lepas untuk Putar!"
                : "Tahan & Lepas untuk Putar"}
            </button>
          </div>

          <p className="mt-3 inline-flex items-center gap-1.5 text-center text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            Acak murni Crypto CSPRNG (Fisher-Yates) + fisika tenaga manual —
            pemenang dibaca dari posisi jarum saat berhenti.
          </p>
        </div>

        {/* Right: Controls & Fixed Order / Eligible List */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={onlyPaid}
                onChange={(e) => setOnlyPaid(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Hanya ikutkan anggota yang sudah LUNAS periode ini
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Urutan di Roda ({wheelMembers.length})
              </h3>
              {shuffleCount > 0 && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Diacak {shuffleCount}x
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {group.drawMode === "fixed_order"
                ? "Mode Giliran Tetap aktif: Anda bisa langsung klik 'Pilih' sesuai urutan."
                : "Klik 'Acak Urutan' untuk mengacak posisi potongan di roda sebelum diputar."}
            </p>

            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {wheelMembers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Tidak ada peserta tersisa (semua sudah menang atau belum lunas).
                </p>
              ) : (
                wheelMembers.map((m, idx) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            WHEEL_COLORS[idx % WHEEL_COLORS.length],
                        }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {m.name}
                        </p>
                        {m.fixedOrderNo && (
                          <p className="text-[11px] text-slate-400">
                            Slot #{m.fixedOrderNo}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => confirmWinner(m.id)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      Pilih
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Festive Winner Celebration Popup Modal */}
      {candidateWinner && (
        <div
          onClick={() => !saving && setCandidateWinner(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-300 bg-white p-8 text-center shadow-2xl"
          >
            {/* Decorative top gradient ribbon */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500" />
            <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-amber-300/25 blur-2xl" />

            <button
              type="button"
              disabled={saving}
              onClick={() => setCandidateWinner(null)}
              aria-label="Tutup"
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-lg shadow-amber-400/40">
              <Trophy className="h-10 w-10 animate-bounce" />
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-700">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Selamat Kepada Pemenang!
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            </div>

            <p className="mt-2 text-xs font-medium text-slate-500">
              {group.name} • {selectedPeriod.label}
            </p>

            <div className="mt-4 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/70 px-5 py-5">
              <p className="break-words text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {candidateWinner.name}
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                disabled={saving}
                onClick={() => confirmWinner(candidateWinner.id)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Simpan Pemenang Resmi
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setCandidateWinner(null)}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Putar Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

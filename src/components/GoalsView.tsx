import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Plus, Trash2, X } from "lucide-react";
import type { Goal } from "../types";
import { formatDateGroupLabel, formatRupiah, getTodayDate } from "../utils/format";

interface GoalsViewProps {
  goals: Goal[];
  onCreateGoal: (input: {
    name: string;
    target_amount: number;
    deadline: string | null;
    color: string;
  }) => void;
  onAdjustGoal: (goalId: string, deltaAmount: number, note: string) => void;
  onMarkCompleted: (goalId: string) => void;
  onDeleteGoal: (goalId: string) => void;
}

const GOAL_COLORS = [
  "#7C6EE6",
  "#2EB086",
  "#38BDF8",
  "#F59E0B",
  "#E06D7E",
];

const QUICK_CHIPS = [10_000, 20_000, 50_000, 100_000, 500_000];

export default function GoalsView({
  goals,
  onCreateGoal,
  onAdjustGoal,
  onMarkCompleted,
  onDeleteGoal,
}: GoalsViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [targetStr, setTargetStr] = useState("");
  const [deadline, setDeadline] = useState("");
  const [color, setColor] = useState(GOAL_COLORS[0]);

  const [adjustGoal, setAdjustGoal] = useState<{
    goal: Goal;
    mode: "deposit" | "withdraw";
  } | null>(null);
  const [adjustAmount, setAdjustAmount] = useState(0);
  const [adjustNote, setAdjustNote] = useState("");
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const activeGoals = goals.filter((g) => !g.completed);
  const completedGoals = goals.filter((g) => g.completed);

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = Number(targetStr.replace(/\D/g, ""));
    if (!name.trim() || !target || target <= 0) return;
    onCreateGoal({
      name: name.trim(),
      target_amount: target,
      deadline: deadline.trim() ? deadline.trim() : null,
      color,
    });
    setName("");
    setTargetStr("");
    setDeadline("");
    setColor(GOAL_COLORS[0]);
    setShowCreate(false);
  }

  function handleAdjustSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustGoal || adjustAmount <= 0) return;
    const signed = adjustGoal.mode === "deposit" ? adjustAmount : -adjustAmount;
    const defaultNote =
      adjustGoal.mode === "deposit" ? "Setor tabungan" : "Tarik tabungan";
    onAdjustGoal(adjustGoal.goal.id, signed, adjustNote.trim() || defaultNote);
    setAdjustGoal(null);
    setAdjustAmount(0);
    setAdjustNote("");
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-2 px-1">
        <div>
          <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.025em] text-[#18202C]">
            Goals
          </h1>
          <p className="text-[14px] text-slate-500 mt-0.5">Nabung buat target pribadi</p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="glass-pill rounded-full px-4 py-2.5 flex items-center gap-1.5 text-[14px] font-semibold text-[#18202C] shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={2.4} />
          <span>Goal Baru</span>
        </button>
      </header>

      {activeGoals.length === 0 && completedGoals.length === 0 ? (
        <div className="glass-card rounded-[28px] p-9 text-center space-y-2">
          <p className="text-[17px] font-semibold text-slate-700">Belum ada goal tabungan</p>
          <p className="text-[14px] text-slate-500 leading-relaxed">
            Bikin target baru lewat tombol Goal Baru di kanan atas.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeGoals.map((goal) => {
            const pct =
              goal.target_amount > 0
                ? Math.min(Math.round((goal.saved_amount / goal.target_amount) * 100), 100)
                : 0;
            const remaining = Math.max(goal.target_amount - goal.saved_amount, 0);
            const targetReached =
              goal.target_amount > 0 && goal.saved_amount >= goal.target_amount;
            const isExpanded = expandedHistoryId === goal.id;

            return (
              <section key={goal.id} className="glass-card rounded-[28px] p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: goal.color }}
                    />
                    <div className="min-w-0">
                      <h2 className="text-[18px] font-semibold text-[#18202C] truncate">
                        {goal.name}
                      </h2>
                      {goal.deadline && (
                        <p className="text-[13px] text-slate-500">
                          Target: {formatDateGroupLabel(goal.deadline)}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteGoal(goal.id)}
                    aria-label="Hapus goal"
                    className="w-9 h-9 rounded-full hover:bg-rose-50 flex items-center justify-center text-slate-400 hover:text-rose-600 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[15px] font-semibold tabular-nums text-slate-800">
                      {formatRupiah(goal.saved_amount)}
                    </span>
                    <span className="text-[13.5px] text-slate-500 tabular-nums">
                      dari {formatRupiah(goal.target_amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-slate-200/75 overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full transition-[width] duration-150"
                      style={{ width: `${pct}%`, backgroundColor: goal.color }}
                    />
                  </div>
                  <p className="text-[13.5px] text-slate-500">
                    {targetReached
                      ? "Target sudah terpenuhi. Tekan Selesai untuk menandai tercapai."
                      : `Kurang ${formatRupiah(remaining)} lagi`}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustGoal({ goal, mode: "deposit" });
                      setAdjustAmount(0);
                      setAdjustNote("");
                    }}
                    className="flex-1 py-3 rounded-2xl bg-emerald-50/90 border border-emerald-200/70 text-emerald-700 text-[14px] font-semibold"
                  >
                    + Setor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustGoal({ goal, mode: "withdraw" });
                      setAdjustAmount(0);
                      setAdjustNote("");
                    }}
                    className="flex-1 py-3 rounded-2xl bg-white/85 border border-slate-200/80 text-slate-700 text-[14px] font-semibold"
                  >
                    - Tarik
                  </button>

                  {targetReached && (
                    <button
                      type="button"
                      onClick={() => onMarkCompleted(goal.id)}
                      className="flex-1 py-3 rounded-2xl bg-[#18202C] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Selesai</span>
                    </button>
                  )}
                </div>

                {goal.contributions.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/60">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHistoryId(isExpanded ? null : goal.id)
                      }
                      className="w-full flex items-center justify-between text-[13px] font-medium text-slate-500 py-1.5"
                    >
                      <span>Riwayat setoran ({goal.contributions.length})</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    {isExpanded && (
                      <div className="mt-2 space-y-2 max-h-44 overflow-y-auto">
                        {[...goal.contributions].reverse().map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between text-[13.5px] py-2 px-3 rounded-2xl bg-white/65"
                          >
                            <div>
                              <p className="text-slate-700 font-medium">{c.note}</p>
                              <p className="text-[12px] text-slate-400">
                                {formatDateGroupLabel(c.date)}
                              </p>
                            </div>
                            <span
                              className={`font-semibold tabular-nums ${
                                c.amount >= 0 ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {c.amount >= 0 ? "+" : ""}
                              {formatRupiah(c.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {completedGoals.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="text-[14px] font-semibold text-slate-500 px-1">
            Tercapai ({completedGoals.length})
          </h2>
          {completedGoals.map((goal) => (
            <div
              key={goal.id}
              className="glass-card-soft rounded-[24px] p-4.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-5 h-5" strokeWidth={2.5} />
                </span>
                <div className="min-w-0">
                  <p className="text-[16px] font-semibold text-slate-800 truncate">
                    {goal.name}
                  </p>
                  <p className="text-[13.5px] text-slate-500 tabular-nums">
                    {formatRupiah(goal.saved_amount)} / {formatRupiah(goal.target_amount)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDeleteGoal(goal.id)}
                aria-label="Hapus goal selesai"
                className="w-9 h-9 rounded-full hover:bg-rose-50 flex items-center justify-center text-slate-400 hover:text-rose-600 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="glass-card w-full max-w-md rounded-[30px] p-6 space-y-4 bg-white/92"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-[#18202C]">Goal Tabungan Baru</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[14px] font-medium text-slate-600">Nama Goal</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Beli SSD, Dana Darurat"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="glass-input mt-1.5 w-full rounded-2xl px-4 py-3.5 text-[16px]"
                />
              </div>

              <div>
                <label className="text-[14px] font-medium text-slate-600">Target Nominal (Rp)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  inputMode="numeric"
                  placeholder="500000"
                  value={targetStr}
                  onChange={(e) => setTargetStr(e.target.value)}
                  className="glass-input mt-1.5 w-full rounded-2xl px-4 py-3.5 text-[16px] tabular-nums"
                />
              </div>

              <div>
                <label className="text-[14px] font-medium text-slate-600">
                  Target Tanggal (Opsional)
                </label>
                <input
                  type="date"
                  min={getTodayDate()}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="glass-input mt-1.5 w-full rounded-2xl px-4 py-3.5 text-[16px]"
                />
              </div>

              <div>
                <label className="text-[14px] font-medium text-slate-600">Warna Aksen</label>
                <div className="flex items-center gap-3 mt-2">
                  {GOAL_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full border-2 ${
                        color === c ? "border-[#18202C] scale-110" : "border-white"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#18202C] text-white text-[16px] font-semibold"
            >
              Simpan Goal
            </button>
          </form>
        </div>
      )}

      {adjustGoal && (
        <div className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleAdjustSubmit}
            className="glass-card w-full max-w-md rounded-[30px] p-6 space-y-4 bg-white/92"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-bold text-[#18202C]">
                  {adjustGoal.mode === "deposit" ? "Setor Tabungan" : "Tarik Tabungan"}
                </h2>
                <p className="text-[14px] text-slate-500">{adjustGoal.goal.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustGoal(null)}
                className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <input
                type="number"
                required
                min={1}
                inputMode="numeric"
                placeholder="Nominal"
                value={adjustAmount || ""}
                onChange={(e) => setAdjustAmount(Number(e.target.value) || 0)}
                className="glass-input w-full rounded-2xl px-4 py-3.5 text-[24px] font-bold tabular-nums"
              />
              <div className="flex flex-wrap gap-2 mt-2.5">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setAdjustAmount((prev) => prev + chip)}
                    className="px-3.5 py-2 rounded-full text-[13.5px] font-medium bg-slate-100 text-slate-700"
                  >
                    +{chip / 1000}rb
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAdjustAmount(0)}
                  className="px-3.5 py-2 rounded-full text-[13.5px] font-medium bg-rose-50 text-rose-600"
                >
                  Reset
                </button>
              </div>
            </div>

            <input
              type="text"
              placeholder="Catatan (opsional)"
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
              className="glass-input w-full rounded-2xl px-4 py-3.5 text-[16px]"
            />

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#18202C] text-white text-[16px] font-semibold"
            >
              Simpan
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

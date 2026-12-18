import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  History,
  TrendingUp,
} from "lucide-react";
import type { MonthlyBudgetSummary } from "../types";
import { formatMonthLabel, formatRupiah } from "../utils/format";

interface HomeViewProps {
  selectedMonth: string;
  onChangeMonth: (delta: number) => void;
  summary: MonthlyBudgetSummary;
  onOpenHistory: () => void;
}

export default function HomeView({
  selectedMonth,
  onChangeMonth,
  summary,
  onOpenHistory,
}: HomeViewProps) {
  const isFirstMonth = summary.baseline_months_used === 0 || summary.baseline_average === null;
  const rawPct = summary.progress_percent ?? 0;
  const barWidth = isFirstMonth
    ? summary.total_expense > 0
      ? 100
      : 0
    : Math.min(Math.max(rawPct, 0), 100);

  let baselineBadge = "Bulan ke-1";
  if (summary.baseline_months_used === 1) baselineBadge = "vs 1 bln lalu";
  else if (summary.baseline_months_used === 2) baselineBadge = "vs rata-rata 2 bln";
  else if (summary.baseline_months_used >= 3) baselineBadge = "vs rata-rata 3 bln";

  let barColorClass = "bg-[#7C6EE6]";
  if (!isFirstMonth) {
    if (rawPct <= 80) barColorClass = "bg-[#2EB086]";
    else if (rawPct <= 100) barColorClass = "bg-[#F59E0B]";
    else barColorClass = "bg-[#E06D7E]";
  }

  return (
    <div className="space-y-3.5">
      <header className="flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <h1 className="text-[30px] leading-[1.12] font-bold tracking-[-0.025em] text-[#18202C]">
            MyGolas
          </h1>
          <p className="text-[13.5px] text-slate-500 mt-0.5 whitespace-nowrap">
            Keuangan pribadi
          </p>
        </div>

        <div className="glass-pill rounded-full px-2 py-1.5 flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeMonth(-1)}
            aria-label="Bulan sebelumnya"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 hover:bg-white/80"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-[14px] font-semibold text-slate-700 px-1 min-w-[112px] text-center">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(1)}
            aria-label="Bulan berikutnya"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 hover:bg-white/80"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <section className="glass-card rounded-[26px] p-5 space-y-4">
        <div>
          <p className="text-[14px] font-medium text-slate-500">Selisih Bulan Ini</p>
          <p className="mt-1 text-[34px] leading-tight font-bold tracking-[-0.03em] tabular-nums text-[#18202C]">
            {formatRupiah(summary.net_balance)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[20px] bg-emerald-50/85 border border-emerald-200/60 p-3.5">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-emerald-700">
              <span className="w-7 h-7 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
              </span>
              <span>Income</span>
            </div>
            <p className="mt-2 text-[17.5px] font-bold tabular-nums text-slate-800">
              {formatRupiah(summary.total_income)}
            </p>
          </div>

          <div className="rounded-[20px] bg-rose-50/85 border border-rose-200/60 p-3.5">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-rose-700">
              <span className="w-7 h-7 rounded-full bg-rose-500/15 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-rose-600" />
              </span>
              <span>Outcome</span>
            </div>
            <p className="mt-2 text-[17.5px] font-bold tabular-nums text-slate-800">
              {formatRupiah(summary.total_expense)}
            </p>
          </div>
        </div>
      </section>

      <section className="glass-card rounded-[26px] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5 text-[#7C6EE6]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[17px] font-semibold text-[#18202C]">Budget Bulanan</h2>
              <p className="text-[13px] text-slate-500 truncate">
                {isFirstMonth ? "Perhitungan murni bulan ke-1" : "Pembanding pengeluaran"}
              </p>
            </div>
          </div>

          <span className="text-[12.5px] font-semibold px-3 py-1.5 rounded-full bg-white/85 border border-slate-200/70 text-slate-600 shrink-0">
            {baselineBadge}
          </span>
        </div>

        <div className="h-4 w-full rounded-full bg-slate-200/70 overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-[width] duration-150 ${barColorClass}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        {isFirstMonth ? (
          <div className="space-y-1">
            <div className="flex items-baseline justify-between text-[14px]">
              <span className="text-slate-500">Total keluar bulan ini</span>
              <span className="font-semibold tabular-nums text-slate-800">
                {formatRupiah(summary.total_expense)}
              </span>
            </div>
            <p className="text-[13px] text-slate-500 leading-snug">
              Bulan ke-1 dihitung murni. Perbandingan rata-rata aktif mulai bulan ke-2 (maks 3 bln).
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-baseline justify-between text-[14px]">
              <span className="font-semibold tabular-nums text-slate-700">
                {formatRupiah(summary.total_expense)} / {formatRupiah(summary.baseline_average ?? 0)}
              </span>
              <span
                className={`font-bold tabular-nums ${
                  rawPct > 100 ? "text-rose-600" : "text-slate-700"
                }`}
              >
                {Math.round(rawPct)}%
              </span>
            </div>
            <p className="text-[13px] text-slate-500 leading-snug">
              {rawPct > 100
                ? `Pengeluaran bulan ini ${Math.round(rawPct - 100)}% di atas rata-rata.`
                : `Masih dalam batas rata-rata ${summary.baseline_months_used} bulan terakhir.`}
            </p>
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={onOpenHistory}
        className="glass-button w-full rounded-[24px] px-5 py-3.5 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
            <History className="w-5 h-5 text-sky-600" />
          </span>
          <div>
            <p className="text-[16px] font-semibold text-[#18202C]">Cek History</p>
            <p className="text-[13.5px] text-slate-500">
              {summary.transaction_count > 0
                ? `${summary.transaction_count} catatan di ${formatMonthLabel(selectedMonth)}`
                : "Belum ada catatan bulan ini"}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
      </button>
    </div>
  );
}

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
    <div className="space-y-4">
      <header className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#18202C]">
            MyGolas
          </h1>
          <p className="text-xs text-slate-500">Ringkasan keuangan pribadi</p>
        </div>

        <div className="glass-pill rounded-full px-2 py-1 flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeMonth(-1)}
            aria-label="Bulan sebelumnya"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-600 hover:bg-white/80"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-700 px-1.5 min-w-[106px] text-center">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(1)}
            aria-label="Bulan berikutnya"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-600 hover:bg-white/80"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <section className="glass-card rounded-[28px] p-5 space-y-5">
        <div>
          <p className="text-xs font-medium text-slate-500">Selisih Bulan Ini</p>
          <p className="mt-1 text-[30px] font-bold tracking-tight tabular-nums text-[#18202C]">
            {formatRupiah(summary.net_balance)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[20px] bg-emerald-50/80 border border-emerald-200/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <span className="w-5 h-5 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
              </span>
              <span>Income</span>
            </div>
            <p className="mt-2 text-base font-semibold tabular-nums text-slate-800">
              {formatRupiah(summary.total_income)}
            </p>
          </div>

          <div className="rounded-[20px] bg-rose-50/80 border border-rose-200/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
              <span className="w-5 h-5 rounded-full bg-rose-500/15 flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
              </span>
              <span>Outcome</span>
            </div>
            <p className="mt-2 text-base font-semibold tabular-nums text-slate-800">
              {formatRupiah(summary.total_expense)}
            </p>
          </div>
        </div>
      </section>

      <section className="glass-card rounded-[28px] p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-[#7C6EE6]" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#18202C]">Budget Bulanan</h2>
              <p className="text-[11px] text-slate-500">
                {isFirstMonth ? "Perhitungan murni bulan pertama" : "Pembanding pengeluaran"}
              </p>
            </div>
          </div>

          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/80 border border-slate-200/70 text-slate-600">
            {baselineBadge}
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-200/70 overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-[width] duration-150 ${barColorClass}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        {isFirstMonth ? (
          <div className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-500">Total keluar bulan ini</span>
              <span className="font-semibold tabular-nums text-slate-800">
                {formatRupiah(summary.total_expense)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Bulan pertama dihitung apa adanya tanpa rata-rata. Perbandingan otomatis mulai aktif di bulan ke-2 hingga maksimal 3 bulan terakhir.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium tabular-nums text-slate-700">
                {formatRupiah(summary.total_expense)} / {formatRupiah(summary.baseline_average ?? 0)}
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  rawPct > 100 ? "text-rose-600" : "text-slate-700"
                }`}
              >
                {Math.round(rawPct)}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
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
        className="glass-button w-full rounded-[24px] px-5 py-4 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center">
            <History className="w-5 h-5 text-sky-600" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#18202C]">Cek History</p>
            <p className="text-xs text-slate-500">
              {summary.transaction_count > 0
                ? `${summary.transaction_count} catatan di ${formatMonthLabel(selectedMonth)}`
                : "Belum ada catatan bulan ini"}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400" />
      </button>
    </div>
  );
}

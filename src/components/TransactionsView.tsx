import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import type { Category, Transaction, TransactionType } from "../types";
import {
  formatDateGroupLabel,
  formatMonthLabel,
  formatRupiah,
} from "../utils/format";

interface TransactionsViewProps {
  selectedMonth: string;
  onChangeMonth: (delta: number) => void;
  transactions: Transaction[];
  categories: Category[];
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

export default function TransactionsView({
  selectedMonth,
  onChangeMonth,
  transactions,
  categories,
  onEditTransaction,
  onDeleteTransaction,
}: TransactionsViewProps) {
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const monthTransactions = useMemo(() => {
    return transactions
      .filter((tx) => tx.date.startsWith(selectedMonth))
      .filter((tx) => (typeFilter === "all" ? true : tx.tx_type === typeFilter))
      .filter((tx) => (categoryFilter === "all" ? true : tx.category_id === categoryFilter))
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.created_at - a.created_at;
      });
  }, [transactions, selectedMonth, typeFilter, categoryFilter]);

  const grouped = useMemo(() => {
    const groups: { date: string; items: Transaction[] }[] = [];
    for (const tx of monthTransactions) {
      const last = groups[groups.length - 1];
      if (last && last.date === tx.date) {
        last.items.push(tx);
      } else {
        groups.push({ date: tx.date, items: [tx] });
      }
    }
    return groups;
  }, [monthTransactions]);

  const visibleCategories = useMemo(() => {
    if (typeFilter === "all") return categories;
    return categories.filter((c) => c.tx_type === typeFilter);
  }, [categories, typeFilter]);

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#18202C]">
            Transaksi
          </h1>
          <p className="text-xs text-slate-500">Catatan bulanan & filter</p>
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

      <div className="glass-card-soft rounded-full p-1 flex items-center gap-1">
        {(
          [
            { id: "all", label: "Semua" },
            { id: "expense", label: "Keluar" },
            { id: "income", label: "Masuk" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTypeFilter(item.id);
              setCategoryFilter("all");
            }}
            className={`flex-1 py-2 rounded-full text-xs font-semibold transition-colors duration-100 ${
              typeFilter === item.id
                ? "bg-white text-[#18202C] shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border ${
            categoryFilter === "all"
              ? "bg-[#18202C] text-white border-[#18202C]"
              : "glass-card-soft text-slate-600"
          }`}
        >
          Semua Kategori
        </button>
        {visibleCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 ${
              categoryFilter === cat.id
                ? "bg-[#18202C] text-white border-[#18202C]"
                : "glass-card-soft text-slate-600"
            }`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: cat.color }}
            />
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      {grouped.length === 0 ? (
        <div className="glass-card rounded-[26px] p-8 text-center space-y-1.5">
          <p className="text-sm font-semibold text-slate-700">Belum ada transaksi</p>
          <p className="text-xs text-slate-500">
            Tekan tombol + di kanan bawah untuk catat pemasukan atau pengeluaran.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {grouped.map((group) => (
            <section key={group.date} className="glass-card rounded-[24px] p-4 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold text-slate-500">
                  {formatDateGroupLabel(group.date)}
                </h2>
                <span className="text-[11px] text-slate-400">
                  {group.items.length} item
                </span>
              </div>

              <div className="divide-y divide-slate-200/60">
                {group.items.map((tx) => {
                  const cat = categoryMap.get(tx.category_id);
                  const isIncome = tx.tx_type === "income";
                  return (
                    <div
                      key={tx.id}
                      className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 rounded-2xl shrink-0 flex items-center justify-center border border-white/70"
                          style={{
                            backgroundColor: `${cat?.color ?? "#64748B"}22`,
                          }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: cat?.color ?? "#64748B" }}
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {tx.note.trim() || cat?.name || "Transaksi"}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {cat?.name ?? "Umum"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            isIncome ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {formatRupiah(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          aria-label="Edit transaksi"
                          className="w-7 h-7 rounded-full hover:bg-white/80 flex items-center justify-center text-slate-400 hover:text-slate-700"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          aria-label="Hapus transaksi"
                          className="w-7 h-7 rounded-full hover:bg-rose-50 flex items-center justify-center text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

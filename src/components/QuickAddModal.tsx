import { useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import type { Category, Transaction, TransactionType } from "../types";
import { formatRupiah, getTodayDate } from "../utils/format";
import BottomSheet from "./BottomSheet";

interface QuickAddModalProps {
  open: boolean;
  editing: Transaction | null;
  categories: Category[];
  onClose: () => void;
  onSave: (tx: {
    id?: string;
    tx_type: TransactionType;
    amount: number;
    category_id: string;
    note: string;
    date: string;
  }) => void;
  onDelete?: (id: string) => void;
}

const QUICK_CHIPS = [10_000, 20_000, 50_000, 100_000];

export default function QuickAddModal({
  open,
  editing,
  categories,
  onClose,
  onSave,
  onDelete,
}: QuickAddModalProps) {
  const [txType, setTxType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState<number>(0);
  const [categoryId, setCategoryId] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [date, setDate] = useState<string>(getTodayDate());

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTxType(editing.tx_type);
      setAmount(editing.amount);
      setCategoryId(editing.category_id);
      setNote(editing.note);
      setDate(editing.date);
    } else {
      const defaultType: TransactionType = "expense";
      const firstCat = categories.find((c) => c.tx_type === defaultType);
      setTxType(defaultType);
      setAmount(0);
      setCategoryId(firstCat?.id ?? "");
      setNote("");
      setDate(getTodayDate());
    }
  }, [open, editing, categories]);

  const filteredCats = categories.filter((c) => c.tx_type === txType);
  const activeCatId = filteredCats.some((c) => c.id === categoryId)
    ? categoryId
    : filteredCats[0]?.id ?? "";

  function switchType(nextType: TransactionType) {
    setTxType(nextType);
    const first = categories.find((c) => c.tx_type === nextType);
    setCategoryId(first?.id ?? "");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (amount <= 0) return;
    onSave({
      id: editing?.id,
      tx_type: txType,
      amount,
      category_id: activeCatId,
      note: note.trim(),
      date: date || getTodayDate(),
    });
    onClose();
  }

  return (
    <BottomSheet open={open} onClose={onClose}>
      <form onSubmit={handleSubmit} className="px-5 pb-5 pt-2 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-bold text-[#18202C]">
            {editing ? "Edit Catatan" : "Catat Cepat"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="ios-press-sm w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="glass-card-soft relative rounded-full p-1.5 flex">
          <div
            aria-hidden="true"
            className={`absolute top-1.5 bottom-1.5 left-1.5 rounded-full shadow-xs transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              txType === "expense" ? "bg-rose-500" : "bg-emerald-500"
            }`}
            style={{
              width: "calc((100% - 12px) / 2)",
              transform: `translate3d(${txType === "expense" ? 0 : 100}%, 0, 0)`,
            }}
          />
          <button
            type="button"
            onClick={() => switchType("expense")}
            className={`relative z-10 flex-1 py-2.5 rounded-full text-[14.5px] font-semibold transition-colors duration-200 ${
              txType === "expense" ? "text-white" : "text-slate-600"
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => switchType("income")}
            className={`relative z-10 flex-1 py-2.5 rounded-full text-[14.5px] font-semibold transition-colors duration-200 ${
              txType === "income" ? "text-white" : "text-slate-600"
            }`}
          >
            Pemasukan
          </button>
        </div>

        <div className="space-y-2">
          <div className="rounded-2xl bg-slate-50/95 border border-slate-200/75 px-4 py-3">
            <p className="text-[13px] text-slate-400">Nominal</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-[17px] font-semibold text-slate-400">Rp</span>
              <input
                type="number"
                required
                min={1}
                inputMode="numeric"
                placeholder="0"
                value={amount || ""}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                className="w-full bg-transparent text-[30px] font-bold tabular-nums text-[#18202C] focus:outline-none"
              />
            </div>
            {amount > 0 && (
              <p className="text-[13px] text-slate-500 mt-1 tabular-nums">
                {formatRupiah(amount)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setAmount((prev) => prev + chip)}
                className="ios-press-sm px-3.5 py-2 rounded-full text-[14px] font-medium bg-white border border-slate-200/80 text-slate-700"
              >
                +{chip / 1000}rb
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAmount(0)}
              className="ios-press-sm px-3.5 py-2 rounded-full text-[14px] font-medium bg-rose-50 text-rose-600"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[14px] font-medium text-slate-600">Kategori</p>
          <div className="flex flex-wrap gap-2">
            {filteredCats.map((cat) => {
              const selected = activeCatId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`ios-press-sm px-3.5 py-2 rounded-full text-[14px] font-medium border flex items-center gap-2 transition-colors duration-150 ${
                    selected
                      ? "bg-[#18202C] text-white border-[#18202C]"
                      : "bg-white/85 border-slate-200/80 text-slate-700"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <input
            type="text"
            placeholder="Catatan (opsional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="glass-input w-full rounded-2xl px-4 py-3 text-[15px]"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="glass-input w-full rounded-2xl px-4 py-3 text-[15px]"
          />
        </div>

        <div className="flex items-center gap-2.5">
          {editing && onDelete && (
            <button
              type="button"
              onClick={() => {
                onDelete(editing.id);
                onClose();
              }}
              aria-label="Hapus transaksi"
              className="ios-press-sm p-3.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/70"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button
            type="submit"
            className="ios-press flex-1 py-3.5 rounded-2xl bg-[#18202C] text-white text-[16px] font-semibold"
          >
            {editing ? "Simpan Perubahan" : "Simpan Catatan"}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}

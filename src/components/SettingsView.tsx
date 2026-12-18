import { useRef, useState } from "react";
import type { User } from "firebase/auth";
import {
  ChevronRight,
  Cloud,
  CloudOff,
  Download,
  Info,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { AppData, Category, TransactionType } from "../types";
import { isFirebaseConfigured, signInUser, signOutUser } from "../services/firebase";
import BottomSheet from "./BottomSheet";

interface SettingsViewProps {
  data: AppData;
  user: User | null;
  syncStatus: string;
  onSyncNow: () => Promise<void>;
  onAddCategory: (cat: Omit<Category, "id">) => void;
  onDeleteCategory: (id: string) => void;
  onImportData: (incoming: AppData) => void;
}

const CAT_COLORS = [
  "#2EB086",
  "#38BDF8",
  "#7C6EE6",
  "#E06D7E",
  "#F59E0B",
  "#64748B",
];

export default function SettingsView({
  data,
  user,
  syncStatus,
  onSyncNow,
  onAddCategory,
  onDeleteCategory,
  onImportData,
}: SettingsViewProps) {
  const [catType, setCatType] = useState<TransactionType>("expense");
  const [catName, setCatName] = useState("");
  const [catColor, setCatColor] = useState(CAT_COLORS[0]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [backupMsg, setBackupMsg] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const firebaseReady = isFirebaseConfigured();
  const filteredCategories = data.categories.filter((c) => c.tx_type === catType);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      await signInUser(email, password);
      setPassword("");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Gagal login");
    } finally {
      setAuthBusy(false);
    }
  }

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    onAddCategory({
      name: catName.trim(),
      tx_type: catType,
      color: catColor,
      icon: "tag",
    });
    setCatName("");
  }

  function handleExportJson() {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mygolas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg("File backup JSON berhasil diunduh.");
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.goals)) {
          setBackupMsg("Format file JSON tidak valid.");
          return;
        }
        onImportData({
          transactions: parsed.transactions,
          goals: parsed.goals,
          categories:
            Array.isArray(parsed.categories) && parsed.categories.length > 0
              ? parsed.categories
              : data.categories,
          updated_at: Date.now(),
        });
        setBackupMsg("Data berhasil dipulihkan dari backup.");
      } catch {
        setBackupMsg("Gagal membaca file JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div className="space-y-5">
      <header className="px-1">
        <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.025em] text-[#18202C]">
          Atur
        </h1>
        <p className="text-[14px] text-slate-500 mt-0.5">Kategori, sinkronisasi & backup</p>
      </header>

      <section className="glass-card rounded-[28px] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
              {firebaseReady && user ? (
                <Cloud className="w-5 h-5 text-sky-600" />
              ) : (
                <CloudOff className="w-5 h-5 text-slate-500" />
              )}
            </span>
            <div>
              <h2 className="text-[17px] font-semibold text-[#18202C]">Firebase Sync</h2>
              <p className="text-[13.5px] text-slate-500">
                {firebaseReady ? syncStatus : "Mode Lokal (isi .env untuk aktifkan cloud)"}
              </p>
            </div>
          </div>
        </div>

        {firebaseReady &&
          (user ? (
            <div className="space-y-3 pt-1">
              <div className="rounded-2xl bg-white/75 border border-slate-200/70 px-4 py-3 text-[14px] text-slate-700">
                Login sebagai <span className="font-semibold">{user.email}</span>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => void onSyncNow()}
                  className="ios-press flex-1 py-3.5 rounded-2xl bg-[#18202C] text-white text-[15px] font-semibold flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Sync Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="ios-press px-5 py-3.5 rounded-2xl bg-white/85 border border-slate-200/80 text-[15px] font-semibold text-slate-700"
                >
                  Keluar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3 pt-1">
              <input
                type="email"
                required
                placeholder="Email Firebase Auth"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input w-full rounded-2xl px-4 py-3.5 text-[16px]"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-input w-full rounded-2xl px-4 py-3.5 text-[16px]"
              />
              {authError && <p className="text-[13px] text-rose-600">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="ios-press w-full py-3.5 rounded-2xl bg-[#18202C] text-white text-[15px] font-semibold disabled:opacity-60"
              >
                {authBusy ? "Masuk..." : "Masuk & Aktifkan Sync"}
              </button>
            </form>
          ))}
      </section>

      <section className="glass-card rounded-[28px] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-[#18202C]">Kategori</h2>
          <div className="glass-card-soft relative rounded-full p-1 flex items-center">
            <div
              aria-hidden="true"
              className="absolute top-1 bottom-1 left-1 rounded-full bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
              style={{
                width: "calc((100% - 8px) / 2)",
                transform: `translate3d(${catType === "expense" ? 0 : 100}%, 0, 0)`,
              }}
            />
            <button
              type="button"
              onClick={() => setCatType("expense")}
              className={`relative z-10 px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors duration-200 ${
                catType === "expense" ? "text-slate-800" : "text-slate-500"
              }`}
            >
              Keluar
            </button>
            <button
              type="button"
              onClick={() => setCatType("income")}
              className={`relative z-10 px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors duration-200 ${
                catType === "income" ? "text-slate-800" : "text-slate-500"
              }`}
            >
              Masuk
            </button>
          </div>
        </div>

        <form onSubmit={handleAddCategory} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Nama kategori baru"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="glass-input flex-1 min-w-0 w-full rounded-2xl px-4 py-3 text-[16px]"
            />
            <button
              type="submit"
              aria-label="Tambah kategori"
              className="ios-press px-4 py-3 rounded-2xl bg-[#18202C] text-white text-[15px] font-semibold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            {CAT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatColor(c)}
                className={`ios-press-sm w-7 h-7 rounded-full border-2 transition-transform duration-150 ${
                  catColor === c ? "border-[#18202C] scale-110" : "border-white"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </form>

        <div className="flex flex-wrap gap-2">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className="px-3.5 py-2 rounded-full bg-white/80 border border-slate-200/75 flex items-center gap-2 text-[14px] text-slate-700"
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              <span>{cat.name}</span>
              {filteredCategories.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  aria-label={`Hapus ${cat.name}`}
                  className="ios-press-sm text-slate-400 hover:text-rose-600 p-0.5"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card rounded-[28px] p-5 space-y-3.5">
        <div>
          <h2 className="text-[17px] font-semibold text-[#18202C]">Backup Lokal (JSON)</h2>
          <p className="text-[13.5px] text-slate-500 mt-0.5">
            Ekspor atau pulihkan data transaksi & goals.
          </p>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="ios-press flex-1 py-3.5 rounded-2xl bg-white/85 border border-slate-200/80 text-[15px] font-semibold text-slate-700 flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="ios-press flex-1 py-3.5 rounded-2xl bg-white/85 border border-slate-200/80 text-[15px] font-semibold text-slate-700 flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {backupMsg && <p className="text-[13px] text-slate-600">{backupMsg}</p>}
      </section>

      <button
        type="button"
        onClick={() => setShowInfo(true)}
        className="glass-button w-full rounded-[26px] px-5 py-4 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <Info className="w-5 h-5 text-[#7C6EE6]" />
          </span>
          <div>
            <p className="text-[16px] font-semibold text-[#18202C]">Info Fitur</p>
            <p className="text-[13.5px] text-slate-500">Cara kerja budget & goals</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
      </button>

      <BottomSheet open={showInfo} onClose={() => setShowInfo(false)}>
        <div className="px-6 pb-6 pt-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-bold text-[#18202C]">Info Fitur</h2>
            <button
              type="button"
              onClick={() => setShowInfo(false)}
              aria-label="Tutup"
              className="ios-press-sm w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3 text-[14px] leading-relaxed text-slate-600">
            <div className="rounded-2xl bg-white/75 border border-slate-200/70 p-3.5">
              <p className="font-semibold text-[#18202C]">Budget Bulanan</p>
              <p className="mt-0.5">
                Bulan ke-1 hitung pengeluaran murni. Bulan ke-2 bandingkan bulan ke-1, bulan ke-3 rata-rata 2 bulan, bulan ke-4 dst rata-rata 3 bulan terakhir.
              </p>
            </div>
            <div className="rounded-2xl bg-white/75 border border-slate-200/70 p-3.5">
              <p className="font-semibold text-[#18202C]">Goals</p>
              <p className="mt-0.5">
                Tombol Selesai muncul saat tabungan mencapai target, dan baru terceklist ketika dipencet.
              </p>
            </div>
            <div className="rounded-2xl bg-white/75 border border-slate-200/70 p-3.5">
              <p className="font-semibold text-[#18202C]">Sync & Backup</p>
              <p className="mt-0.5">
                Data tersimpan lokal di HP, otomatis sinkron ke Firebase saat login, dan bisa diekspor ke JSON.
              </p>
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}

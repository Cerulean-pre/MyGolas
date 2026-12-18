import { useRef, useState } from "react";
import type { User } from "firebase/auth";
import { Cloud, CloudOff, Download, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import type { AppData, Category, TransactionType } from "../types";
import { isFirebaseConfigured, signInUser, signOutUser } from "../services/firebase";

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
    <div className="space-y-4">
      <header className="px-1">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#18202C]">
          Atur
        </h1>
        <p className="text-xs text-slate-500">Kategori, sinkronisasi & backup</p>
      </header>

      <section className="glass-card rounded-[26px] p-4.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center">
              {firebaseReady && user ? (
                <Cloud className="w-4 h-4 text-sky-600" />
              ) : (
                <CloudOff className="w-4 h-4 text-slate-500" />
              )}
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#18202C]">Firebase Sync</h2>
              <p className="text-[11px] text-slate-500">
                {firebaseReady ? syncStatus : "Mode Lokal (isi .env untuk aktifkan cloud)"}
              </p>
            </div>
          </div>
        </div>

        {firebaseReady &&
          (user ? (
            <div className="space-y-2.5 pt-1">
              <div className="rounded-2xl bg-white/70 border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-700">
                Login sebagai <span className="font-semibold">{user.email}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void onSyncNow()}
                  className="flex-1 py-2.5 rounded-2xl bg-[#18202C] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-4 py-2.5 rounded-2xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-600"
                >
                  Keluar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-2.5 pt-1">
              <input
                type="email"
                required
                placeholder="Email Firebase Auth"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs"
              />
              {authError && <p className="text-[11px] text-rose-600">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 rounded-2xl bg-[#18202C] text-white text-xs font-semibold disabled:opacity-60"
              >
                {authBusy ? "Masuk..." : "Masuk & Aktifkan Sync"}
              </button>
            </form>
          ))}
      </section>

      <section className="glass-card rounded-[26px] p-4.5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#18202C]">Kategori</h2>
          <div className="glass-card-soft rounded-full p-0.5 flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setCatType("expense")}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                catType === "expense" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500"
              }`}
            >
              Keluar
            </button>
            <button
              type="button"
              onClick={() => setCatType("income")}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                catType === "income" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500"
              }`}
            >
              Masuk
            </button>
          </div>
        </div>

        <form onSubmit={handleAddCategory} className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Nama kategori baru"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="glass-input flex-1 rounded-2xl px-3.5 py-2 text-xs"
            />
            <button
              type="submit"
              aria-label="Tambah kategori"
              className="px-3.5 py-2 rounded-2xl bg-[#18202C] text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            {CAT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatColor(c)}
                className={`w-5 h-5 rounded-full border-2 ${
                  catColor === c ? "border-[#18202C]" : "border-white"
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
              className="px-3 py-1.5 rounded-full bg-white/75 border border-slate-200/70 flex items-center gap-2 text-xs text-slate-700"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              <span>{cat.name}</span>
              {filteredCategories.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  aria-label={`Hapus ${cat.name}`}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card rounded-[26px] p-4.5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-[#18202C]">Backup Lokal (JSON)</h2>
          <p className="text-[11px] text-slate-500">
            Ekspor atau pulihkan data transaksi & goals kapan saja.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex-1 py-2.5 rounded-2xl bg-white/85 border border-slate-200/80 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-2.5 rounded-2xl bg-white/85 border border-slate-200/80 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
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

        {backupMsg && <p className="text-[11px] text-slate-600">{backupMsg}</p>}
      </section>
    </div>
  );
}

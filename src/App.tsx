import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import BottomNav from "./components/BottomNav";
import GoalsView from "./components/GoalsView";
import HomeView from "./components/HomeView";
import QuickAddModal from "./components/QuickAddModal";
import SettingsView from "./components/SettingsView";
import TransactionsView from "./components/TransactionsView";
import {
  isFirebaseConfigured,
  onAuthChange,
  pullUserData,
  pushUserData,
} from "./services/firebase";
import {
  createSeedData,
  fetchMonthlySummary,
  loadAppData,
  saveAppData,
} from "./services/storage";
import type {
  AppData,
  Category,
  Goal,
  MonthlyBudgetSummary,
  TabKey,
  Transaction,
  TransactionType,
} from "./types";
import { computeMonthlySummary } from "./utils/analytics";
import {
  generateId,
  getCurrentMonth,
  getTodayDate,
  shiftMonth,
} from "./utils/format";

export default function App() {
  const [data, setData] = useState<AppData>(() => createSeedData());
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonth());
  const [summary, setSummary] = useState<MonthlyBudgetSummary>(() =>
    computeMonthlySummary([], getCurrentMonth())
  );

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState("Belum login");

  useEffect(() => {
    let active = true;
    loadAppData().then((initial) => {
      if (!active) return;
      setData(initial);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    let active = true;
    fetchMonthlySummary(data, selectedMonth).then((res) => {
      if (active) setSummary(res);
    });
    return () => {
      active = false;
    };
  }, [data, selectedMonth, loaded]);

  useEffect(() => {
    if (!loaded || !isFirebaseConfigured()) return;
    return onAuthChange(async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setSyncStatus("Belum login");
        return;
      }
      setSyncStatus("Menarik data cloud...");
      try {
        const remote = await pullUserData(nextUser.uid);
        if (remote && remote.updated_at > data.updated_at) {
          setData(remote);
          await saveAppData(remote);
        } else if (!remote || data.updated_at > remote.updated_at) {
          await pushUserData(nextUser.uid, data);
        }
        setSyncStatus("Tersinkron");
      } catch {
        setSyncStatus("Offline (tersimpan lokal)");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const persistData = useCallback(
    (updater: (prev: AppData) => AppData) => {
      setData((prev) => {
        const next: AppData = {
          ...updater(prev),
          updated_at: Date.now(),
        };
        void saveAppData(next);
        if (user) {
          setSyncStatus("Menyimpan ke cloud...");
          void pushUserData(user.uid, next)
            .then(() => setSyncStatus("Tersinkron"))
            .catch(() => setSyncStatus("Offline (tersimpan lokal)"));
        }
        return next;
      });
    },
    [user]
  );

  function handleSaveTransaction(input: {
    id?: string;
    tx_type: TransactionType;
    amount: number;
    category_id: string;
    note: string;
    date: string;
  }) {
    persistData((prev) => {
      if (input.id) {
        return {
          ...prev,
          transactions: prev.transactions.map((t) =>
            t.id === input.id
              ? {
                  ...t,
                  tx_type: input.tx_type,
                  amount: input.amount,
                  category_id: input.category_id,
                  note: input.note,
                  date: input.date,
                }
              : t
          ),
        };
      }
      const created: Transaction = {
        id: generateId(),
        tx_type: input.tx_type,
        amount: input.amount,
        category_id: input.category_id,
        note: input.note,
        date: input.date,
        created_at: Date.now(),
      };
      return {
        ...prev,
        transactions: [created, ...prev.transactions],
      };
    });
    setSelectedMonth(input.date.slice(0, 7));
  }

  function handleDeleteTransaction(id: string) {
    persistData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  }

  function handleCreateGoal(input: {
    name: string;
    target_amount: number;
    deadline: string | null;
    color: string;
  }) {
    const newGoal: Goal = {
      id: generateId(),
      name: input.name,
      target_amount: input.target_amount,
      saved_amount: 0,
      deadline: input.deadline,
      color: input.color,
      completed: false,
      completed_at: null,
      contributions: [],
      created_at: Date.now(),
    };
    persistData((prev) => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
    }));
  }

  function handleAdjustGoal(goalId: string, deltaAmount: number, note: string) {
    persistData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextSaved = Math.max(0, g.saved_amount + deltaAmount);
        return {
          ...g,
          saved_amount: nextSaved,
          contributions: [
            ...g.contributions,
            {
              id: generateId(),
              amount: deltaAmount,
              date: getTodayDate(),
              note,
              created_at: Date.now(),
            },
          ],
        };
      }),
    }));
  }

  function handleMarkGoalCompleted(goalId: string) {
    persistData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        if (g.saved_amount < g.target_amount || g.completed) return g;
        return {
          ...g,
          completed: true,
          completed_at: Date.now(),
        };
      }),
    }));
  }

  function handleDeleteGoal(goalId: string) {
    persistData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  }

  function handleAddCategory(cat: Omit<Category, "id">) {
    persistData((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...cat, id: generateId() }],
    }));
  }

  function handleDeleteCategory(id: string) {
    persistData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  }

  async function handleSyncNow() {
    if (!user) return;
    setSyncStatus("Menyinkronkan...");
    try {
      const remote = await pullUserData(user.uid);
      if (remote && remote.updated_at > data.updated_at) {
        setData(remote);
        await saveAppData(remote);
      } else {
        await pushUserData(user.uid, data);
      }
      setSyncStatus("Tersinkron");
    } catch {
      setSyncStatus("Gagal sync (offline)");
    }
  }

  return (
    <div className="min-h-screen safe-top pb-28 px-4">
      <main className="mx-auto max-w-md pt-2">
        {activeTab === "home" && (
          <HomeView
            selectedMonth={selectedMonth}
            onChangeMonth={(delta) => setSelectedMonth((m) => shiftMonth(m, delta))}
            summary={summary}
            onOpenHistory={() => setActiveTab("transaksi")}
          />
        )}

        {activeTab === "transaksi" && (
          <TransactionsView
            selectedMonth={selectedMonth}
            onChangeMonth={(delta) => setSelectedMonth((m) => shiftMonth(m, delta))}
            transactions={data.transactions}
            categories={data.categories}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setQuickAddOpen(true);
            }}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {activeTab === "goals" && (
          <GoalsView
            goals={data.goals}
            onCreateGoal={handleCreateGoal}
            onAdjustGoal={handleAdjustGoal}
            onMarkCompleted={handleMarkGoalCompleted}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {activeTab === "atur" && (
          <SettingsView
            data={data}
            user={user}
            syncStatus={syncStatus}
            onSyncNow={handleSyncNow}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            onImportData={(incoming) => persistData(() => incoming)}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickAdd={() => {
          setEditingTx(null);
          setQuickAddOpen(true);
        }}
      />

      <QuickAddModal
        open={quickAddOpen}
        editing={editingTx}
        categories={data.categories}
        onClose={() => {
          setQuickAddOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
      />
    </div>
  );
}

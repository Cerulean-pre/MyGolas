import { useCallback, useEffect, useRef, useState } from "react";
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

const TAB_ORDER: TabKey[] = ["home", "transaksi", "goals", "atur"];

export default function App() {
  const [data, setData] = useState<AppData>(() => createSeedData());
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [tabDirection, setTabDirection] = useState<1 | -1>(1);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonth());
  const [summary, setSummary] = useState<MonthlyBudgetSummary>(() =>
    computeMonthlySummary([], getCurrentMonth())
  );

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState("Belum login");

  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number; locked: "h" | "v" | null } | null>(null);

  const switchTab = useCallback(
    (nextTab: TabKey) => {
      if (nextTab === activeTab) return;
      const prevIdx = TAB_ORDER.indexOf(activeTab);
      const nextIdx = TAB_ORDER.indexOf(nextTab);
      setTabDirection(nextIdx >= prevIdx ? 1 : -1);
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  function handleTouchStart(e: React.TouchEvent) {
    if (quickAddOpen || e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-no-swipe='true'], .no-scrollbar, input, textarea, select")) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      locked: null,
    };
  }

  function handleTouchMove(e: React.TouchEvent) {
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;

    if (!start.locked) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.25) {
        start.locked = "h";
        setIsDragging(true);
      } else {
        start.locked = "v";
        return;
      }
    }

    if (start.locked !== "h") return;
    const currentIdx = TAB_ORDER.indexOf(activeTab);
    const atStartEdge = currentIdx === 0 && dx > 0;
    const atEndEdge = currentIdx === TAB_ORDER.length - 1 && dx < 0;
    const factor = atStartEdge || atEndEdge ? 0.06 : 0.18;
    const clamped = Math.max(-28, Math.min(28, dx * factor));
    setDragOffset(clamped);
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setIsDragging(false);
    setDragOffset(0);

    if (!start || start.locked !== "h" || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const currentIdx = TAB_ORDER.indexOf(activeTab);

    if (dx < -50 && currentIdx < TAB_ORDER.length - 1) {
      switchTab(TAB_ORDER[currentIdx + 1]);
    } else if (dx > 50 && currentIdx > 0) {
      switchTab(TAB_ORDER[currentIdx - 1]);
    }
  }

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
    const now = Date.now();
    persistData((prev) => {
      const targetGoal = prev.goals.find((g) => g.id === goalId);
      if (
        !targetGoal ||
        targetGoal.completed ||
        targetGoal.saved_amount < targetGoal.target_amount
      ) {
        return prev;
      }

      const expenseCategoryId =
        prev.categories.find((c) => c.id === "exp-daily")?.id ??
        prev.categories.find((c) => c.tx_type === "expense")?.id ??
        "exp-other";

      const goalExpense: Transaction = {
        id: generateId(),
        tx_type: "expense",
        amount: targetGoal.target_amount,
        category_id: expenseCategoryId,
        note: `Goal: ${targetGoal.name}`,
        date: getTodayDate(),
        created_at: now,
      };

      return {
        ...prev,
        transactions: [goalExpense, ...prev.transactions],
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                completed: true,
                completed_at: now,
              }
            : g
        ),
      };
    });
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
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="min-h-screen safe-top pb-36 px-4"
    >
      <main className="mx-auto max-w-md pt-2">
        <div
          style={{
            transform: dragOffset ? `translate3d(${dragOffset}px, 0, 0)` : undefined,
            transition: isDragging
              ? "none"
              : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div
            key={activeTab}
            className={tabDirection >= 0 ? "ios-page-right" : "ios-page-left"}
          >
            {activeTab === "home" && (
              <HomeView
                selectedMonth={selectedMonth}
                onChangeMonth={(delta) => setSelectedMonth((m) => shiftMonth(m, delta))}
                summary={summary}
                onOpenHistory={() => switchTab("transaksi")}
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
          </div>
        </div>
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={switchTab}
        onOpenQuickAdd={() => {
          setEditingTx(null);
          setQuickAddOpen(true);
        }}
        quickAddOpen={quickAddOpen}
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

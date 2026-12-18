import { invoke } from "@tauri-apps/api/core";
import type { AppData, Category, MonthlyBudgetSummary } from "../types";
import { computeMonthlySummary } from "../utils/analytics";

const LOCAL_KEY = "mygolas_data_v1";

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "inc-daily", name: "Gaji Harian", tx_type: "income", color: "#2EB086", icon: "wallet" },
  { id: "inc-bonus", name: "Bonus / Tip", tx_type: "income", color: "#38BDF8", icon: "sparkles" },
  { id: "inc-other", name: "Pemasukan Lain", tx_type: "income", color: "#818CF8", icon: "plus" },
  { id: "exp-food", name: "Makan & Minum", tx_type: "expense", color: "#E06D7E", icon: "utensils" },
  { id: "exp-transport", name: "Transport", tx_type: "expense", color: "#F59E0B", icon: "car" },
  { id: "exp-daily", name: "Kebutuhan Harian", tx_type: "expense", color: "#6366F1", icon: "shopping-bag" },
  { id: "exp-fun", name: "Hiburan", tx_type: "expense", color: "#A78BFA", icon: "gamepad" },
  { id: "exp-bills", name: "Tagihan", tx_type: "expense", color: "#FB7185", icon: "receipt" },
  { id: "exp-other", name: "Lainnya", tx_type: "expense", color: "#64748B", icon: "tag" },
];

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function createSeedData(): AppData {
  return {
    transactions: [],
    goals: [],
    categories: DEFAULT_CATEGORIES,
    updated_at: Date.now(),
  };
}

export async function loadAppData(): Promise<AppData> {
  if (isTauriRuntime()) {
    return invoke<AppData>("load_app_data");
  }
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) {
    const seed = createSeedData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(seed));
    return seed;
  }
  try {
    const parsed = JSON.parse(raw) as AppData;
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : DEFAULT_CATEGORIES,
      updated_at: typeof parsed.updated_at === "number" ? parsed.updated_at : Date.now(),
    };
  } catch {
    return createSeedData();
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("save_app_data", { data });
    return;
  }
  localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
}

export async function fetchMonthlySummary(
  data: AppData,
  targetMonth: string
): Promise<MonthlyBudgetSummary> {
  if (isTauriRuntime()) {
    return invoke<MonthlyBudgetSummary>("get_monthly_summary", {
      transactions: data.transactions,
      targetMonth,
    });
  }
  return computeMonthlySummary(data.transactions, targetMonth);
}

export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  tx_type: TransactionType;
  amount: number;
  category_id: string;
  note: string;
  date: string; // YYYY-MM-DD
  created_at: number;
}

export interface Category {
  id: string;
  name: string;
  tx_type: TransactionType;
  color: string;
  icon: string;
}

export interface GoalContribution {
  id: string;
  amount: number;
  date: string;
  note: string;
  created_at: number;
}

export interface Goal {
  id: string;
  name: string;
  target_amount: number;
  saved_amount: number;
  deadline: string | null;
  color: string;
  completed: boolean;
  completed_at: number | null;
  contributions: GoalContribution[];
  created_at: number;
}

export interface AppData {
  transactions: Transaction[];
  goals: Goal[];
  categories: Category[];
  updated_at: number;
}

export interface MonthlyBudgetSummary {
  month: string;
  total_income: number;
  total_expense: number;
  net_balance: number;
  baseline_average: number | null;
  baseline_months_used: number;
  progress_percent: number | null;
  transaction_count: number;
}

export type TabKey = "home" | "transaksi" | "goals" | "atur";

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TransactionType {
    Income,
    Expense,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transaction {
    pub id: String,
    pub tx_type: TransactionType,
    pub amount: i64,
    pub category_id: String,
    pub note: String,
    pub date: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub tx_type: TransactionType,
    pub color: String,
    pub icon: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GoalContribution {
    pub id: String,
    pub amount: i64,
    pub date: String,
    pub note: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Goal {
    pub id: String,
    pub name: String,
    pub target_amount: i64,
    pub saved_amount: i64,
    pub deadline: Option<String>,
    pub color: String,
    pub completed: bool,
    pub completed_at: Option<i64>,
    pub contributions: Vec<GoalContribution>,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppData {
    pub transactions: Vec<Transaction>,
    pub goals: Vec<Goal>,
    pub categories: Vec<Category>,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonthlyBudgetSummary {
    pub month: String,
    pub total_income: i64,
    pub total_expense: i64,
    pub net_balance: i64,
    pub baseline_average: Option<i64>,
    pub baseline_months_used: u8,
    pub progress_percent: Option<f64>,
    pub transaction_count: usize,
}

impl AppData {
    pub fn default_seeded() -> Self {
        Self {
            transactions: Vec::new(),
            goals: Vec::new(),
            categories: vec![
                Category {
                    id: "inc-daily".into(),
                    name: "Gaji Harian".into(),
                    tx_type: TransactionType::Income,
                    color: "#2EB086".into(),
                    icon: "wallet".into(),
                },
                Category {
                    id: "inc-bonus".into(),
                    name: "Bonus / Tip".into(),
                    tx_type: TransactionType::Income,
                    color: "#38BDF8".into(),
                    icon: "sparkles".into(),
                },
                Category {
                    id: "inc-other".into(),
                    name: "Pemasukan Lain".into(),
                    tx_type: TransactionType::Income,
                    color: "#818CF8".into(),
                    icon: "plus".into(),
                },
                Category {
                    id: "exp-food".into(),
                    name: "Makan & Minum".into(),
                    tx_type: TransactionType::Expense,
                    color: "#E06D7E".into(),
                    icon: "utensils".into(),
                },
                Category {
                    id: "exp-transport".into(),
                    name: "Transport".into(),
                    tx_type: TransactionType::Expense,
                    color: "#F59E0B".into(),
                    icon: "car".into(),
                },
                Category {
                    id: "exp-daily".into(),
                    name: "Kebutuhan Harian".into(),
                    tx_type: TransactionType::Expense,
                    color: "#6366F1".into(),
                    icon: "shopping-bag".into(),
                },
                Category {
                    id: "exp-fun".into(),
                    name: "Hiburan".into(),
                    tx_type: TransactionType::Expense,
                    color: "#A78BFA".into(),
                    icon: "gamepad".into(),
                },
                Category {
                    id: "exp-bills".into(),
                    name: "Tagihan".into(),
                    tx_type: TransactionType::Expense,
                    color: "#FB7185".into(),
                    icon: "receipt".into(),
                },
                Category {
                    id: "exp-other".into(),
                    name: "Lainnya".into(),
                    tx_type: TransactionType::Expense,
                    color: "#64748B".into(),
                    icon: "tag".into(),
                },
            ],
            updated_at: 0,
        }
    }
}

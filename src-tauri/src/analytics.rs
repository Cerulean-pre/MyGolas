use crate::models::{Goal, MonthlyBudgetSummary, Transaction, TransactionType};

fn parse_ym(ym: &str) -> Option<(i32, i32)> {
    let prefix = ym.get(0..7)?;
    let (y_str, m_str) = prefix.split_once('-')?;
    let year: i32 = y_str.parse().ok()?;
    let month: i32 = m_str.parse().ok()?;
    if !(1..=12).contains(&month) {
        return None;
    }
    Some((year, month))
}

fn ym_to_index(year: i32, month: i32) -> i32 {
    year * 12 + (month - 1)
}

fn index_to_ym(index: i32) -> String {
    let year = index.div_euclid(12);
    let month = index.rem_euclid(12) + 1;
    format!("{year:04}-{month:02}")
}

pub fn compute_monthly_summary(
    transactions: &[Transaction],
    target_month: &str,
) -> MonthlyBudgetSummary {
    let mut total_income: i64 = 0;
    let mut total_expense: i64 = 0;
    let mut transaction_count: usize = 0;
    let mut first_idx: Option<i32> = None;

    for tx in transactions {
        if let Some((y, m)) = parse_ym(&tx.date) {
            let idx = ym_to_index(y, m);
            first_idx = Some(match first_idx {
                Some(prev) => prev.min(idx),
                None => idx,
            });
        }

        if tx.date.starts_with(target_month) {
            transaction_count += 1;
            match tx.tx_type {
                TransactionType::Income => total_income += tx.amount,
                TransactionType::Expense => total_expense += tx.amount,
            }
        }
    }

    let mut baseline_average: Option<i64> = None;
    let mut baseline_months_used: u8 = 0;
    let mut progress_percent: Option<f64> = None;

    if let (Some((ty, tm)), Some(first)) = (parse_ym(target_month), first_idx) {
        let target_idx = ym_to_index(ty, tm);
        if target_idx > first {
            let window = (target_idx - first).min(3) as u8;
            let mut prev_sum: i64 = 0;
            for offset in 1..=(window as i32) {
                let ym = index_to_ym(target_idx - offset);
                for tx in transactions {
                    if tx.tx_type == TransactionType::Expense && tx.date.starts_with(&ym) {
                        prev_sum += tx.amount;
                    }
                }
            }
            let avg = ((prev_sum as f64) / (window as f64)).round() as i64;
            baseline_months_used = window;
            baseline_average = Some(avg);
            progress_percent = if avg > 0 {
                Some((total_expense as f64 / avg as f64) * 100.0)
            } else {
                Some(0.0)
            };
        }
    }

    MonthlyBudgetSummary {
        month: target_month.to_string(),
        total_income,
        total_expense,
        net_balance: total_income - total_expense,
        baseline_average,
        baseline_months_used,
        progress_percent,
        transaction_count,
    }
}

pub fn can_complete_goal(goal: &Goal) -> bool {
    !goal.completed && goal.target_amount > 0 && goal.saved_amount >= goal.target_amount
}

pub fn try_complete_goal(goal: &mut Goal, now_ms: i64) -> Result<(), String> {
    if !can_complete_goal(goal) {
        return Err("Goal belum memenuhi syarat untuk diselesaikan.".to_string());
    }
    goal.completed = true;
    goal.completed_at = Some(now_ms);
    Ok(())
}

pub fn create_goal_expense_tx(
    goal: &Goal,
    category_id: &str,
    date: &str,
    now_ms: i64,
) -> Transaction {
    Transaction {
        id: format!("goal-exp-{}-{now_ms}", goal.id),
        tx_type: TransactionType::Expense,
        amount: goal.target_amount,
        category_id: category_id.to_string(),
        note: format!("Goal: {}", goal.name),
        date: date.to_string(),
        created_at: now_ms,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_tx(id: &str, tx_type: TransactionType, amount: i64, date: &str) -> Transaction {
        Transaction {
            id: id.into(),
            tx_type,
            amount,
            category_id: "cat".into(),
            note: String::new(),
            date: date.into(),
            created_at: 0,
        }
    }

    #[test]
    fn month_1_has_no_baseline_average() {
        let txs = vec![
            make_tx("1", TransactionType::Income, 500_000, "2026-01-05"),
            make_tx("2", TransactionType::Expense, 200_000, "2026-01-10"),
        ];
        let summary = compute_monthly_summary(&txs, "2026-01");
        assert_eq!(summary.total_income, 500_000);
        assert_eq!(summary.total_expense, 200_000);
        assert_eq!(summary.baseline_months_used, 0);
        assert_eq!(summary.baseline_average, None);
        assert_eq!(summary.progress_percent, None);
    }

    #[test]
    fn month_2_uses_month_1_only() {
        let txs = vec![
            make_tx("1", TransactionType::Expense, 300_000, "2026-01-10"),
            make_tx("2", TransactionType::Expense, 150_000, "2026-02-10"),
        ];
        let summary = compute_monthly_summary(&txs, "2026-02");
        assert_eq!(summary.baseline_months_used, 1);
        assert_eq!(summary.baseline_average, Some(300_000));
        assert_eq!(summary.progress_percent, Some(50.0));
    }

    #[test]
    fn month_3_uses_average_of_first_2_months() {
        let txs = vec![
            make_tx("1", TransactionType::Expense, 200_000, "2026-01-10"),
            make_tx("2", TransactionType::Expense, 400_000, "2026-02-10"),
            make_tx("3", TransactionType::Expense, 300_000, "2026-03-10"),
        ];
        let summary = compute_monthly_summary(&txs, "2026-03");
        assert_eq!(summary.baseline_months_used, 2);
        assert_eq!(summary.baseline_average, Some(300_000));
        assert_eq!(summary.progress_percent, Some(100.0));
    }

    #[test]
    fn month_4_uses_average_of_3_previous_months() {
        let txs = vec![
            make_tx("1", TransactionType::Expense, 300_000, "2026-01-10"),
            make_tx("2", TransactionType::Expense, 600_000, "2026-02-10"),
            make_tx("3", TransactionType::Expense, 900_000, "2026-03-10"),
            make_tx("4", TransactionType::Expense, 300_000, "2026-04-10"),
        ];
        let summary = compute_monthly_summary(&txs, "2026-04");
        assert_eq!(summary.baseline_months_used, 3);
        assert_eq!(summary.baseline_average, Some(600_000));
        assert_eq!(summary.progress_percent, Some(50.0));
    }

    #[test]
    fn month_5_rolls_window_dropping_month_1() {
        let txs = vec![
            make_tx("1", TransactionType::Expense, 300_000, "2026-01-10"),
            make_tx("2", TransactionType::Expense, 600_000, "2026-02-10"),
            make_tx("3", TransactionType::Expense, 900_000, "2026-03-10"),
            make_tx("4", TransactionType::Expense, 300_000, "2026-04-10"),
            make_tx("5", TransactionType::Expense, 600_000, "2026-05-10"),
        ];
        let summary = compute_monthly_summary(&txs, "2026-05");
        assert_eq!(summary.baseline_months_used, 3);
        // Average of Feb (600k) + Mar (900k) + Apr (300k) = 600k
        assert_eq!(summary.baseline_average, Some(600_000));
        assert_eq!(summary.progress_percent, Some(100.0));
    }

    #[test]
    fn goal_completion_requires_target_met_and_explicit_call() {
        let mut goal = Goal {
            id: "g1".into(),
            name: "SSD".into(),
            target_amount: 500_000,
            saved_amount: 450_000,
            deadline: None,
            color: "#7C6EE6".into(),
            completed: false,
            completed_at: None,
            contributions: Vec::new(),
            created_at: 0,
        };
        assert!(!can_complete_goal(&goal));
        assert!(try_complete_goal(&mut goal, 1000).is_err());
        assert!(!goal.completed);

        goal.saved_amount = 500_000;
        assert!(can_complete_goal(&goal));
        assert!(!goal.completed);

        assert!(try_complete_goal(&mut goal, 2000).is_ok());
        assert!(goal.completed);
        assert_eq!(goal.completed_at, Some(2000));
    }

    #[test]
    fn goal_completion_builds_matching_expense_transaction() {
        let mut goal = Goal {
            id: "g2".into(),
            name: "pewangi ruangan kipas".into(),
            target_amount: 45_000,
            saved_amount: 45_000,
            deadline: None,
            color: "#2EB086".into(),
            completed: false,
            completed_at: None,
            contributions: Vec::new(),
            created_at: 0,
        };
        assert!(try_complete_goal(&mut goal, 5000).is_ok());
        let tx = create_goal_expense_tx(&goal, "exp-daily", "2026-12-19", 5000);
        assert_eq!(tx.tx_type, TransactionType::Expense);
        assert_eq!(tx.amount, 45_000);
        assert_eq!(tx.category_id, "exp-daily");
        assert_eq!(tx.note, "Goal: pewangi ruangan kipas");
        assert_eq!(tx.date, "2026-12-19");
    }
}

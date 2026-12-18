import type { MonthlyBudgetSummary, Transaction } from "../types";

function parseYm(ym: string): [number, number] | null {
  const parts = ym.slice(0, 7).split("-");
  if (parts.length !== 2) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }
  return [year, month];
}

function ymToIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

function indexToYm(index: number): string {
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

export function computeMonthlySummary(
  transactions: Transaction[],
  targetMonth: string
): MonthlyBudgetSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let transactionCount = 0;
  let firstIdx: number | null = null;

  for (const tx of transactions) {
    const parsed = parseYm(tx.date);
    if (parsed) {
      const idx = ymToIndex(parsed[0], parsed[1]);
      if (firstIdx === null || idx < firstIdx) {
        firstIdx = idx;
      }
    }
    if (tx.date.startsWith(targetMonth)) {
      transactionCount += 1;
      if (tx.tx_type === "income") {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
      }
    }
  }

  const targetParsed = parseYm(targetMonth);
  let baselineAverage: number | null = null;
  let baselineMonthsUsed = 0;
  let progressPercent: number | null = null;

  if (targetParsed && firstIdx !== null) {
    const targetIdx = ymToIndex(targetParsed[0], targetParsed[1]);
    if (targetIdx > firstIdx) {
      const window = Math.min(targetIdx - firstIdx, 3);
      let prevSum = 0;
      for (let offset = 1; offset <= window; offset += 1) {
        const ym = indexToYm(targetIdx - offset);
        for (const tx of transactions) {
          if (tx.tx_type === "expense" && tx.date.startsWith(ym)) {
            prevSum += tx.amount;
          }
        }
      }
      const avg = Math.round(prevSum / window);
      baselineMonthsUsed = window;
      baselineAverage = avg;
      progressPercent = avg > 0 ? (totalExpense / avg) * 100 : 0;
    }
  }

  return {
    month: targetMonth,
    total_income: totalIncome,
    total_expense: totalExpense,
    net_balance: totalIncome - totalExpense,
    baseline_average: baselineAverage,
    baseline_months_used: baselineMonthsUsed,
    progress_percent: progressPercent,
    transaction_count: transactionCount,
  };
}

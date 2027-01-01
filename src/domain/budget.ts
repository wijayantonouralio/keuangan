export interface Budget {
  id: string;
  monthKey: string;
  category: string;
  amount: number;
}

export function createBudgetId(monthKey: string, category: string): string {
  return `${monthKey}::${category}`;
}

export interface BudgetDraft {
  category: string;
  amount: string | number;
}

export function buildBudgets(monthKey: string, drafts: BudgetDraft[]): Budget[] {
  const budgets: Budget[] = [];
  const categories = new Set<string>();

  for (const draft of drafts) {
    const raw = typeof draft.amount === 'string' ? draft.amount.trim() : draft.amount;
    if (raw === '') continue;

    const amount = Number(raw);
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new RangeError(`Nilai anggaran "${draft.category}" harus angka bulat nol atau lebih.`);
    }
    if (amount === 0) continue;
    if (!draft.category.trim()) {
      throw new RangeError('Kategori anggaran tidak boleh kosong.');
    }
    if (categories.has(draft.category)) {
      throw new RangeError(`Kategori "${draft.category}" hanya boleh memiliki satu anggaran.`);
    }

    categories.add(draft.category);
    budgets.push({
      id: createBudgetId(monthKey, draft.category),
      monthKey,
      category: draft.category,
      amount,
    });
  }

  return budgets;
}

export type BudgetState = 'unbudgeted' | 'on-track' | 'warning' | 'over';

export interface BudgetRow {
  category: string;
  budgeted: number;
  actual: number;
  remaining: number;
  percent: number;
  state: BudgetState;
}

export interface BudgetSummary {
  rows: BudgetRow[];
  totalBudgeted: number;
  totalActual: number;
  totalRemaining: number;
  overCount: number;
}

export function calculateBudgetSummary(
  monthKey: string,
  transactions: { type: 'income' | 'expense'; amount: number; category: string; date: string }[],
  budgets: { monthKey: string; category: string; amount: number }[],
): BudgetSummary {
  const actualByCategory = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== 'expense' || !transaction.date.startsWith(monthKey)) continue;
    actualByCategory.set(
      transaction.category,
      (actualByCategory.get(transaction.category) ?? 0) + transaction.amount,
    );
  }

  const budgetByCategory = new Map<string, number>();
  for (const budget of budgets) {
    if (budget.monthKey !== monthKey || budget.amount <= 0) continue;
    budgetByCategory.set(budget.category, budget.amount);
  }

  const categories = new Set([...budgetByCategory.keys(), ...actualByCategory.keys()]);
  const rows = [...categories]
    .map((category) => {
      const budgeted = budgetByCategory.get(category) ?? 0;
      const actual = actualByCategory.get(category) ?? 0;
      const remaining = budgeted - actual;
      const percent = budgeted > 0 ? (actual / budgeted) * 100 : 0;

      let state: BudgetState;
      if (budgeted === 0 && actual > 0) state = 'unbudgeted';
      else if (actual > budgeted) state = 'over';
      else if (budgeted > 0 && actual >= budgeted * 0.8) state = 'warning';
      else state = 'on-track';

      return { category, budgeted, actual, remaining, percent, state };
    })
    .filter((row) => row.budgeted > 0 || row.actual > 0)
    .sort(
      (left, right) =>
        right.budgeted - left.budgeted ||
        right.actual - left.actual ||
        left.category.localeCompare(right.category),
    );

  const totalBudgeted = rows.reduce((total, row) => total + row.budgeted, 0);
  const totalActual = rows.reduce((total, row) => total + row.actual, 0);

  return {
    rows,
    totalBudgeted,
    totalActual,
    totalRemaining: totalBudgeted - totalActual,
    overCount: rows.filter((row) => row.state === 'over').length,
  };
}
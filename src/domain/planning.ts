export type PlanningType = 'saving' | 'dream' | 'plan';
export type PlanStatus = 'planned' | 'progress' | 'done';

export interface PlanningItem {
  id: string;
  type: PlanningType;
  title: string;
  targetAmount?: number;
  savedAmount?: number;
  targetDate?: string;
  status?: PlanStatus;
  note?: string;
}

export function addToSavedAmount(item: PlanningItem, amount: number): PlanningItem {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError('Jumlah tambahan harus angka bulat positif.');
  }

  return {
    ...item,
    savedAmount: (item.savedAmount ?? 0) + amount,
  };
}

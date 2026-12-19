import {
  createRecurringTransactionId,
  recurringOccurrencesThrough,
  validateRecurringRule,
  type RecurringRule,
} from '../domain/recurring';
import { getDatabase } from './database';

export async function listRecurringRules(): Promise<RecurringRule[]> {
  const database = await getDatabase();
  const rules = await database.getAll('recurringRules');
  return rules.sort(
    (left, right) =>
      left.startDate.localeCompare(right.startDate) ||
      left.category.localeCompare(right.category, 'id'),
  );
}

export async function saveRecurringRule(rule: RecurringRule): Promise<void> {
  validateRecurringRule(rule);

  const database = await getDatabase();
  await database.put('recurringRules', rule);
}

export async function deleteRecurringRule(id: string): Promise<void> {
  const database = await getDatabase();
  await database.delete('recurringRules', id);
}

export async function syncRecurringTransactions(
  rules: RecurringRule[],
  throughDate: string,
): Promise<number> {
  const database = await getDatabase();
  const transaction = database.transaction('transactions', 'readwrite');
  const store = transaction.objectStore('transactions');
  let created = 0;

  for (const rule of rules) {
    for (const occurrence of recurringOccurrencesThrough(rule, throughDate)) {
      const id = createRecurringTransactionId(rule.id, occurrence.date);
      if (await store.get(id)) continue;

      await store.put({
        id,
        type: rule.type,
        amount: rule.amount,
        date: occurrence.date,
        category: rule.category,
        accountId: rule.accountId,
        note: rule.note ?? `Rutiner: ${rule.category}`,
      });
      created += 1;
    }
  }

  await transaction.done;
  return created;
}
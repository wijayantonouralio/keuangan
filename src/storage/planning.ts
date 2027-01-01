import { addToSavedAmount, type PlanningItem, type PlanningType } from '../domain/planning';
import { getDatabase } from './database';

export async function listPlanning(type: PlanningType): Promise<PlanningItem[]> {
  const database = await getDatabase();
  const items = await database.getAllFromIndex('planning', 'by-type', type);
  return sortPlanning(items);
}

export async function listAllPlanning(): Promise<PlanningItem[]> {
  const database = await getDatabase();
  return sortPlanning(await database.getAll('planning'));
}

function sortPlanning(items: PlanningItem[]): PlanningItem[] {
  return items.sort((left, right) => {
    const leftDate = left.targetDate ?? '';
    const rightDate = right.targetDate ?? '';
    return rightDate.localeCompare(leftDate) || left.title.localeCompare(right.title);
  });
}

export async function savePlanning(item: PlanningItem): Promise<void> {
  if (!item.title.trim()) throw new RangeError('Planning title is required.');
  if (item.targetAmount !== undefined &&
    (!Number.isSafeInteger(item.targetAmount) || item.targetAmount <= 0)) {
    throw new RangeError('Planning target must be a positive whole amount.');
  }
  if (item.savedAmount !== undefined &&
    (!Number.isSafeInteger(item.savedAmount) || item.savedAmount < 0)) {
    throw new RangeError('Saved amount must be zero or positive.');
  }

  const database = await getDatabase();
  await database.put('planning', item);
}

export async function deletePlanning(id: string): Promise<void> {
  const database = await getDatabase();
  await database.delete('planning', id);
}

export async function addSavedAmount(id: string, amount: number): Promise<PlanningItem> {
  const database = await getDatabase();
  const item = await database.get('planning', id);
  if (!item) throw new Error('Planning item not found.');

  const updated = addToSavedAmount(item, amount);
  await database.put('planning', updated);
  return updated;
}

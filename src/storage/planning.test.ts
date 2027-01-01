import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { addSavedAmount, savePlanning } from './planning';

async function clearDatabase(): Promise<void> {
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase('kauangan');
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}

describe('planning storage', () => {
  it('adds to a savings total without replacing it', async () => {
    await clearDatabase();
    await savePlanning({
      id: 'saving-1',
      type: 'saving',
      title: 'Dana darurat',
      targetAmount: 1_000_000,
      savedAmount: 250_000,
    });

    const updated = await addSavedAmount('saving-1', 150_000);
    expect(updated.savedAmount).toBe(400_000);

    const reloaded = await addSavedAmount('saving-1', 50_000);
    expect(reloaded.savedAmount).toBe(450_000);
    expect(reloaded.targetAmount).toBe(1_000_000);
  });
});
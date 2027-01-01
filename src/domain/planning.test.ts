import { describe, expect, it } from 'vitest';
import { addToSavedAmount, type PlanningItem } from './planning';

const item: PlanningItem = {
  id: 'saving-1',
  type: 'saving',
  title: 'Dana darurat',
  targetAmount: 1_000_000,
  savedAmount: 250_000,
};

describe('addToSavedAmount', () => {
  it('adds to the saved total without changing the target', () => {
    const updated = addToSavedAmount(item, 150_000);

    expect(updated.savedAmount).toBe(400_000);
    expect(updated.targetAmount).toBe(1_000_000);
    expect(updated.title).toBe(item.title);
  });

  it('treats a missing saved amount as zero', () => {
    const updated = addToSavedAmount({ ...item, savedAmount: undefined }, 50_000);

    expect(updated.savedAmount).toBe(50_000);
  });

  it('rejects zero, negative, decimal, and unsafe amounts', () => {
    expect(() => addToSavedAmount(item, 0)).toThrow(RangeError);
    expect(() => addToSavedAmount(item, -1)).toThrow(RangeError);
    expect(() => addToSavedAmount(item, 1.5)).toThrow(RangeError);
    expect(() => addToSavedAmount(item, Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });
});
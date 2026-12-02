import { describe, expect, it } from 'vitest';
import { levelProgress, purchaseItem } from './progression';

describe('wardrobe progression', () => {
  it('advances at increasing task XP thresholds', () => {
    expect(levelProgress(0)).toEqual({ level: 1, progress: 0, needed: 5 });
    expect(levelProgress(4)).toEqual({ level: 1, progress: 4, needed: 5 });
    expect(levelProgress(5)).toEqual({ level: 2, progress: 0, needed: 6 });
    expect(levelProgress(10)).toEqual({ level: 2, progress: 5, needed: 6 });
    expect(levelProgress(11)).toEqual({ level: 3, progress: 0, needed: 7 });
  });
  it('requires both points and level, and never charges twice', () => {
    const owned = ['jersey'] as const;
    expect(purchaseItem(29, 0, [...owned], 'bow-tie')).toEqual({
      points: 29,
      ownedItemIds: owned,
    });
    expect(purchaseItem(60, 4, [...owned], 'bucket-hat')).toEqual({
      points: 60,
      ownedItemIds: owned,
    });
    const purchase = purchaseItem(60, 5, [...owned], 'bucket-hat');
    expect(purchase).toEqual({
      points: 0,
      ownedItemIds: ['jersey', 'bucket-hat'],
    });
    expect(purchaseItem(60, 5, purchase.ownedItemIds, 'bucket-hat')).toEqual({
      points: 60,
      ownedItemIds: purchase.ownedItemIds,
    });
    expect(purchaseItem(30, 0, [...owned], 'bow-tie')).toEqual({
      points: 0,
      ownedItemIds: ['jersey', 'bow-tie'],
    });
  });
});

import { wardrobeCatalog, type ItemId } from '../../config';
export function levelProgress(xp: number) {
  let level = 1;
  let remaining = Math.max(0, xp);
  while (remaining >= level + 4) {
    remaining -= level + 4;
    level++;
  }
  return { level, progress: remaining, needed: level + 4 };
}
export function purchaseItem(
  points: number,
  xp: number,
  ownedItemIds: ItemId[],
  id: ItemId,
) {
  const item = wardrobeCatalog.find((entry) => entry.id === id);
  if (
    !item ||
    ownedItemIds.includes(id) ||
    levelProgress(xp).level < item.level ||
    points < item.price
  )
    return { points, ownedItemIds };
  return { points: points - item.price, ownedItemIds: [...ownedItemIds, id] };
}

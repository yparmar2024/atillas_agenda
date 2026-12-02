import { Mascot, type EquippedItems } from '../components/Mascot';
import { wardrobeCatalog, type ItemId } from '../config';
import { levelProgress } from '../features/wardrobe/progression';
import '../styles/wardrobe.css';
type Props = {
  equippedItems: EquippedItems;
  onEquip: (items: EquippedItems) => void;
  points: number;
  xp: number;
  ownedItemIds: ItemId[];
  onPurchase: (id: ItemId) => void;
};
export function Wardrobe({
  equippedItems,
  onEquip,
  points,
  xp,
  ownedItemIds,
  onPurchase,
}: Props) {
  const { level, progress, needed } = levelProgress(xp);
  return (
    <div className="page wardrobe-page">
      <div className="page-heading">
        <h1>Attila’s wardrobe</h1>
        <p>Choose what Attila wears while you work.</p>
      </div>
      <section className="wardrobe-layout" aria-label="Wardrobe">
        <div className="wardrobe-preview">
          <Mascot equippedItems={equippedItems} />
          <span>Attila</span>
        </div>
        <div className="wardrobe-items">
          <h2>Your collection</h2>
          <p>
            Level {level} · {progress} / {needed} tasks toward level {level + 1}
          </p>
          <p>
            {points} points available · Earn points by finishing focus sessions.
          </p>
          {wardrobeCatalog.map((item) => {
            const owned = ownedItemIds.includes(item.id);
            const wearing = equippedItems[item.slot] === item.id;
            const locked = level < item.level;
            return (
              <div className="wardrobe-item" key={item.id}>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <p>
                    {owned
                      ? 'Owned'
                      : `${item.price} points · Level ${item.level}`}
                  </p>
                </div>
                {owned ? (
                  <button
                    className={wearing ? 'secondary' : 'primary'}
                    onClick={() =>
                      onEquip({
                        ...equippedItems,
                        [item.slot]: wearing ? undefined : item.id,
                      })
                    }
                  >
                    {wearing ? 'Remove' : 'Equip'}
                  </button>
                ) : (
                  <button
                    className="primary"
                    disabled={locked || points < item.price}
                    onClick={() => onPurchase(item.id)}
                  >
                    {locked
                      ? `Reach level ${item.level}`
                      : points < item.price
                        ? 'Not enough points'
                        : 'Unlock'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

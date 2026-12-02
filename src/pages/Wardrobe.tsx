import { Mascot, type EquippedItems } from '../components/Mascot';
import '../styles/wardrobe.css';
type Props = {
  equippedItems: EquippedItems;
  onEquip: (items: EquippedItems) => void;
};
export function Wardrobe({ equippedItems, onEquip }: Props) {
  const wearing = equippedItems.outfit === 'jersey';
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
          <h2>Your items</h2>
          <div className="wardrobe-item">
            <div>
              <h3>Stevens jersey</h3>
              <p>A familiar red jersey, ready to wear.</p>
            </div>
            <button
              className={wearing ? 'secondary' : 'primary'}
              onClick={() =>
                onEquip({
                  ...equippedItems,
                  outfit: wearing ? undefined : 'jersey',
                })
              }
            >
              {wearing ? 'Remove' : 'Equip'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

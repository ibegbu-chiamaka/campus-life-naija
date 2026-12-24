import { useMemo, useState } from 'react';
import CharacterPreview from './CharacterPreview';
import { FURNITURE_ITEMS, naira, type Character, type SaveState } from '../game/data';
import {
  CATEGORY_LABELS, ITEM_BY_ID, SHOP_ITEMS, SHOP_SECTIONS,
  type ItemCategory, type ShopItem, type ShopSection,
} from '../game/shopData';

type Tab = 'shop' | 'bag' | 'wardrobe';

export default function ShopPanel(props: {
  save: SaveState;
  displayCharacter: Character;
  bagColour?: string;
  initialTab?: Tab;
  onBuy: (item: ShopItem, qty: number, online: boolean) => void;
  onUse: (item: ShopItem) => void;
  onSell: (item: ShopItem) => void;
  onEquip: (slot: string, itemId: string | null) => void;
  onToggleFurniture: (id: string) => void;
  onSellFurniture: (id: string) => void;
}) {
  const { save } = props;
  const [tab, setTab] = useState<Tab>(props.initialTab ?? 'bag');
  const [section, setSection] = useState<ShopSection | 'All'>('All');
  const [online, setOnline] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});

  const shopItems = useMemo(
    () => SHOP_ITEMS.filter((i) => section === 'All' || i.section === section),
    [section]);

  const owned = Object.entries(save.inventory ?? {})
    .filter(([, n]) => n > 0)
    .map(([id, n]) => ({ item: ITEM_BY_ID[id], count: n }))
    .filter((x) => x.item);

  const byCategory = useMemo(() => {
    const map = new Map<ItemCategory, typeof owned>();
    for (const o of owned) {
      const arr = map.get(o.item.category) ?? [];
      arr.push(o);
      map.set(o.item.category, arr);
    }
    return [...map.entries()];
  }, [owned]);

  const equipped = save.equipped ?? {};
  const slots: { slot: string; label: string }[] = [
    { slot: 'top', label: '👕 Top' }, { slot: 'bottom', label: '👖 Bottom' },
    { slot: 'shoes', label: '👟 Shoes' }, { slot: 'bag', label: '🎒 Bag' },
  ];

  const itemActions = (item: ShopItem, count: number) => {
    const isEquipped = item.equipSlot && equipped[item.equipSlot] === item.id;
    return (
      <div className="row gap wrap">
        {item.consumable && (
          <button className="btn small primary" onClick={() => props.onUse(item)}>Use</button>
        )}
        {item.equipSlot && (
          <button className="btn small primary"
            onClick={() => props.onEquip(item.equipSlot!, isEquipped ? null : item.id)}>
            {isEquipped ? 'Unequip' : 'Equip'}
          </button>
        )}
        {item.sellable !== false && !isEquipped && (
          <button className="btn small ghost" onClick={() => props.onSell(item)}>
            Sell {naira(Math.round(item.price / 2))}
          </button>
        )}
        {count > 1 && <small className="muted">×{count} in bag</small>}
      </div>
    );
  };

  return (
    <div className="panel-body">
      <h2>🎒 Bag, Shop & Wardrobe</h2>
      <p className="muted">Balance {naira(save.money)} · ⭐ Reputation {Math.round(save.reputation ?? 10)}/100
        {(save.orders ?? []).length > 0 &&
          ` · 📦 ${(save.orders ?? []).length} phone order(s) arriving Day ${Math.min(...(save.orders ?? []).map((o) => o.arriveDay))}`}</p>
      <div className="phone-tabs" role="tablist" aria-label="Bag tabs">
        <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}>🛍️ Shop</button>
        <button className={tab === 'bag' ? 'on' : ''} onClick={() => setTab('bag')}>🎒 Bag</button>
        <button className={tab === 'wardrobe' ? 'on' : ''} onClick={() => setTab('wardrobe')}>👗 Wardrobe</button>
      </div>

      {tab === 'shop' && (<>
        <p className="muted">Campus Market & Shops — everything a student needs, from ankara to power banks.
        Buy in person, or order by phone (+₦500 delivery, arrives tomorrow).</p>
        <label className="row gap" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)}
            style={{ width: 'auto' }} />
          <span>📱 Order by phone instead (+₦500 delivery fee, arrives next day)</span>
        </label>
        <div className="chips">
          {(['All', ...SHOP_SECTIONS] as const).map((sec) => (
            <button key={sec} className={`chip ${section === sec ? 'on' : ''}`}
              onClick={() => setSection(sec)}>{sec}</button>
          ))}
        </div>
        <div className="shop-grid">
          {shopItems.map((item) => {
            const q = qty[item.id] ?? 1;
            const total = item.price * q + (online ? 500 : 0);
            const ownedCount = item.category === 'furniture'
              ? ((save.furnitureOwned ?? []).includes(item.id) ? 1 : 0)
              : (save.inventory[item.id] ?? 0);
            const furnitureOwned = item.category === 'furniture' && ownedCount > 0;
            return (
              <div className="shop-item" key={item.id}>
                <div className="shop-item-head">
                  <span className="shop-icon">{item.icon}</span>
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.section} · {CATEGORY_LABELS[item.category]}
                      {ownedCount > 0 ? ` · owned ×${ownedCount}` : ''}</small>
                  </div>
                  {item.colour && <span className="colour-dot" style={{ background: item.colour }} />}
                </div>
                <p>{item.blurb}{item.passive ? ` ${item.passive}` : ''}</p>
                <div className="row gap wrap" style={{ justifyContent: 'space-between' }}>
                  <strong className="price">{naira(item.price)}</strong>
                  {item.consumable && (
                    <span className="row gap">
                      <button className="btn small ghost" aria-label="Less"
                        onClick={() => setQty({ ...qty, [item.id]: Math.max(1, q - 1) })}>−</button>
                      <b>{q}</b>
                      <button className="btn small ghost" aria-label="More"
                        onClick={() => setQty({ ...qty, [item.id]: Math.min(10, q + 1) })}>+</button>
                    </span>
                  )}
                  <button className="btn small primary" disabled={furnitureOwned || save.money < total}
                    onClick={() => props.onBuy(item, item.consumable ? q : 1, online)}>
                    {furnitureOwned ? 'In your room ✅'
                      : save.money < total ? `Need ${naira(total)}`
                      : online ? `Order ${naira(total)}` : `Buy ${naira(total)}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </>)}

      {tab === 'bag' && (<>
        {owned.length === 0 && (save.furnitureOwned ?? []).length === 0 && (
          <p className="muted">Your bag is empty. Visit the Shop tab or the Campus Shops building to stock up.</p>
        )}
        {byCategory.map(([cat, items]) => (
          <div key={cat}>
            <h3>{CATEGORY_LABELS[cat]}</h3>
            {items.map(({ item, count }) => (
              <div className="friend" key={item.id}>
                <div>
                  <strong>{item.icon} {item.name} × {count}
                    {item.equipSlot && equipped[item.equipSlot] === item.id ? ' · Equipped ✅' : ''}</strong>
                  <small>{item.blurb}{item.passive ? ` ${item.passive}` : ''}</small>
                </div>
                {itemActions(item, count)}
              </div>
            ))}
          </div>
        ))}
        {(save.furnitureOwned ?? []).length > 0 && (<>
          <h3>🛋️ Furniture</h3>
          <p className="muted">Placed furniture appears in your room and gives its comfort bonus.
          Remove it to store it (no bonus while stored).</p>
          {(save.furnitureOwned ?? []).map((id) => {
            const item = FURNITURE_ITEMS[id];
            if (!item) return null;
            const placed = (save.furniture ?? []).includes(id);
            return (
              <div className="friend" key={id}>
                <div>
                  <strong>{item.icon} {item.name} {placed ? '· Placed in room ✅' : '· Stored'}</strong>
                  <small>{item.blurb} Comfort +{item.comfort} when placed.</small>
                </div>
                <div className="row gap wrap">
                  <button className="btn small primary" onClick={() => props.onToggleFurniture(id)}>
                    {placed ? 'Remove from room' : 'Place in room'}
                  </button>
                  <button className="btn small ghost" onClick={() => props.onSellFurniture(id)}>
                    Sell {naira(Math.round(item.price / 2))}
                  </button>
                </div>
              </div>
            );
          })}
        </>)}
        {(save.orders ?? []).length > 0 && (<>
          <h3>📦 Phone orders on the way</h3>
          {(save.orders ?? []).map((o) => (
            <div className="friend" key={o.id}>
              <div><strong>{ITEM_BY_ID[o.itemId]?.icon} {ITEM_BY_ID[o.itemId]?.name ?? o.itemId} × {o.qty}</strong>
              <small>Arrives Day {o.arriveDay} — delivery rider will notify you.</small></div>
            </div>
          ))}
        </>)}
      </>)}

      {tab === 'wardrobe' && (<>
        <div className="profile-grid">
          <CharacterPreview c={props.displayCharacter} size={130} bagColour={props.bagColour} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h3>Your outfit</h3>
            <p className="muted">Equipped clothes change how you look on campus and inside buildings.
            Buy more in the Shop (Clothing section).</p>
            {slots.map(({ slot, label }) => {
              const cur = equipped[slot] ? ITEM_BY_ID[equipped[slot]] : null;
              return (
                <div className="friend" key={slot}>
                  <div><strong>{label}</strong>
                    <small>{cur ? `${cur.icon} ${cur.name}` : 'Creator default'}</small></div>
                  {cur && <button className="btn small ghost" onClick={() => props.onEquip(slot, null)}>Unequip</button>}
                </div>
              );
            })}
          </div>
        </div>
        {slots.map(({ slot, label }) => {
          const options = owned.filter(({ item }) => item.equipSlot === slot);
          return (
            <div key={slot}>
              <h3>{label} you own</h3>
              {options.length === 0
                ? <p className="muted">Nothing yet — check the Shop's Clothing section.</p>
                : options.map(({ item, count }) => (
                  <div className="friend" key={item.id}>
                    <div>
                      <strong>{item.icon} {item.name}
                        {equipped[slot] === item.id ? ' · Equipped ✅' : ''}</strong>
                      <small>{item.blurb}</small>
                    </div>
                    {item.colour && <span className="colour-dot" style={{ background: item.colour }} />}
                    {itemActions(item, count)}
                  </div>
                ))}
            </div>
          );
        })}
      </>)}
    </div>
  );
}

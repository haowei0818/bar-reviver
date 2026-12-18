import { useState } from 'react';
import { CATEGORIES, activeItemsOf, type CategoryId, type MenuItem } from '../../domain/menu';
import { roundOf, type TableSession } from '../../domain/session';

export function Picker(props: {
  tableId: string;
  /** 這次是第幾次點餐 */
  round: number;
  menu: MenuItem[];
  session?: TableSession;
  onPick: (item: { id: string; name: string }) => void;
  onDone: () => void;
}) {
  const { tableId, round, menu, session, onPick, onDone } = props;
  const [cat, setCat] = useState<CategoryId>('classic');
  const items = activeItemsOf(cat, menu);
  const qtyOf = (id: string, thisRound: boolean) =>
    session?.lines
      .filter((l) => l.menuItemId === id && (roundOf(l) === round) === thisRound)
      .reduce((n, l) => n + l.qty, 0) ?? 0;
  return (
    <main className="screen">
      <header className="bar">
        <h1>{tableId} 加酒</h1>
        <span className="round-tag">第 {round} 次點餐</span>
        <button className="primary small" onClick={onDone}>完成</button>
      </header>
      <div role="tablist" className="tabs">
        {CATEGORIES.map((c) => (
          <button key={c.id} role="tab" aria-selected={c.id === cat} onClick={() => setCat(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="empty">目前沒有上架品項</p>
      ) : (
        <div className="menu">
          {items.map((m) => (
            <button key={m.id} className="item" onClick={() => onPick(m)}>
              <span className="name">{m.name}</span>
              {m.price !== null && <span className="price">${m.price}</span>}
              {qtyOf(m.id, true) > 0 && <span className="badge">這次 {qtyOf(m.id, true)}</span>}
              {qtyOf(m.id, false) > 0 && <span className="earlier">之前點過 {qtyOf(m.id, false)}</span>}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}

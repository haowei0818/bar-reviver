import { describe, it, expect } from 'vitest';
import { addItem, changeQty, setLineNotes, nextRound, roundsOf, cupCount, roundOf } from './session';
import { toSession, diff } from '../data/firestoreMapping';

const yewei = { id: 'r-02', name: '夜未央' };
const of = { id: 'c-08', name: 'Old Fashioned' };
const T = 'B5';

describe('分次點餐', () => {
  it('空桌的下一次是第 1 次；點過之後下一次是第 2 次', () => {
    expect(nextRound(undefined)).toBe(1);
    const s = addItem(undefined, T, yewei, 1000, 1);
    expect(nextRound(s)).toBe(2);
  });

  it('同一杯酒在不同次點餐分開記；同一次內仍累加', () => {
    let s = addItem(undefined, T, yewei, 1000, 1);
    s = addItem(s, T, yewei, 1010, 1);
    s = addItem(s, T, yewei, 5000, 2);
    s = addItem(s, T, of, 5010, 2);
    expect(s.lines.map((l) => [l.name, roundOf(l), l.qty])).toEqual([
      ['夜未央', 1, 2],
      ['夜未央', 2, 1],
      ['Old Fashioned', 2, 1],
    ]);
    expect(cupCount(s)).toBe(4);
    expect(nextRound(s)).toBe(3);
  });

  it('依次分組，帶每次的時間與杯數', () => {
    let s = addItem(undefined, T, yewei, 1000, 1);
    s = addItem(s, T, yewei, 5000, 2);
    s = addItem(s, T, of, 5010, 2);
    const g = roundsOf(s.lines);
    expect(g.map((r) => [r.round, r.at, r.cups])).toEqual([
      [1, 1000, 1],
      [2, 5000, 2],
    ]);
  });

  it('改版前沒有次數的資料視為第 1 次', () => {
    const legacy = { lineId: 'r-02', menuItemId: 'r-02', name: '夜未央', qty: 2, addedAt: 1000, tags: [], note: '' };
    expect(roundOf(legacy)).toBe(1);
    const s = addItem({ tableId: T, openedAt: 1000, lines: [legacy], note: '' }, T, yewei, 2000, 1);
    expect(s.lines).toHaveLength(1);
    expect(s.lines[0].qty).toBe(3);
  });

  it('第 2 次的備註只拆第 2 次那行；清掉備註併回第 2 次，不會跑去第 1 次', () => {
    let s = addItem(undefined, T, yewei, 1000, 1);
    s = addItem(s, T, yewei, 5000, 2);
    s = addItem(s, T, yewei, 5001, 2);
    const r2 = s.lines.find((l) => roundOf(l) === 2)!;
    s = setLineNotes(s, r2.lineId, { tags: ['少甜'], note: '' }, 1, 'n1', 6000);
    expect(s.lines.map((l) => [roundOf(l), l.qty, l.tags])).toEqual([
      [1, 1, []],
      [2, 1, []],
      [2, 1, ['少甜']],
    ]);
    s = setLineNotes(s, 'n1', { tags: [], note: '' }, 1, 'n2', 7000);
    expect(s.lines.map((l) => [roundOf(l), l.qty])).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it('第 2 次的整行減到 0 只刪那一行', () => {
    let s = addItem(undefined, T, yewei, 1000, 1);
    s = addItem(s, T, yewei, 5000, 2);
    const r2 = s.lines.find((l) => roundOf(l) === 2)!;
    s = changeQty(s, r2.lineId, -1)!;
    expect(s.lines.map((l) => [roundOf(l), l.qty])).toEqual([[1, 1]]);
  });

  it('雲端讀寫保留次數；舊文件沒有次數讀成第 1 次', () => {
    let s = addItem(undefined, T, yewei, 1000, 1);
    s = addItem(s, T, yewei, 5000, 2);
    const w = diff(undefined, s);
    expect(w.kind).toBe('merge');
    const doc: Record<string, any> = { openedAt: 1000, note: '', lines: {} };
    if (w.kind === 'merge') {
      for (const o of w.ops) {
        let cur = doc;
        o.path.slice(0, -1).forEach((k) => (cur = cur[k] ??= {}));
        const k = o.path[o.path.length - 1];
        if (o.op === 'set') cur[k] = o.value;
        if (o.op === 'inc') cur[k] = (cur[k] ?? 0) + o.by;
      }
    }
    const back = toSession(T, doc);
    expect(back!.lines.map((l) => [roundOf(l), l.qty])).toEqual([[1, 1], [2, 1]]);
    const old = toSession(T, { openedAt: 1, lines: { 'r-02': { name: '夜未央', qty: 1, addedAt: 1 } } });
    expect(roundOf(old!.lines[0])).toBe(1);
  });
});

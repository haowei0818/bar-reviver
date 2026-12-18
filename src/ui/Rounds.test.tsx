import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { createLocalRepo } from '../data/localRepo';

let now = new Date('2026-12-18T21:10:00+08:00').getTime();
const setup = () => {
  localStorage.clear();
  const repo = createLocalRepo(localStorage, () => now);
  const user = userEvent.setup();
  render(<App repo={repo} />);
  return { repo, user };
};
const order = async (user: ReturnType<typeof userEvent.setup>, ...names: string[]) => {
  await user.click(screen.getByRole('button', { name: '＋ 加酒' }));
  await user.click(screen.getByRole('tab', { name: 'REVIVER 調酒' }));
  for (const n of names) await user.click(screen.getByRole('button', { name: new RegExp(`^${n}`) }));
  await user.click(screen.getByRole('button', { name: '完成' }));
};

describe('第一次、第二次點餐分開註記', () => {
  it('每按一次「加酒」是新的一次點餐；同一杯酒在兩次裡分開列', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /^B5 空桌/ }));
    now = new Date('2026-12-18T21:10:00+08:00').getTime();
    await order(user, '夜未央', '夜未央');
    now = new Date('2026-12-18T22:05:00+08:00').getTime();
    await user.click(screen.getByRole('button', { name: '＋ 加酒' }));
    expect(screen.getByText('第 2 次點餐')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'REVIVER 調酒' }));
    await user.click(screen.getByRole('button', { name: /^夜未央/ }));
    expect(screen.getByRole('button', { name: /^夜未央/ })).toHaveTextContent('這次 1');
    await user.click(screen.getByRole('button', { name: '完成' }));

    const r1 = screen.getByRole('region', { name: '第 1 次點餐' });
    const r2 = screen.getByRole('region', { name: '第 2 次點餐' });
    expect(r1).toHaveTextContent('21:10');
    expect(r1).toHaveTextContent('2 杯');
    expect(within(r1).getByRole('listitem', { name: '夜未央' })).toHaveTextContent('×2');
    expect(r2).toHaveTextContent('22:05');
    expect(within(r2).getByRole('listitem', { name: '夜未央' })).toHaveTextContent('×1');
  });

  it('進去加酒但沒點就按完成，不會多出空的一次', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /^B6 空桌/ }));
    await order(user, '夜未央');
    await order(user);
    await order(user, '夜未央');
    expect(screen.getByRole('region', { name: '第 2 次點餐' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: '第 3 次點餐' })).toBeNull();
  });

  it('清桌後歷史也分次顯示', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /^B7 空桌/ }));
    await order(user, '夜未央');
    await order(user, '夜未央');
    await user.click(screen.getByRole('button', { name: '清桌' }));
    await user.click(screen.getByRole('button', { name: '確定清桌' }));
    await user.click(screen.getByRole('button', { name: '歷史' }));
    expect(screen.getByText(/第 1 次/)).toBeInTheDocument();
    expect(screen.getByText(/第 2 次/)).toBeInTheDocument();
  });
});

/**
 * BUG-114 — tooltip phải neo theo vị trí của anchor LÚC HIỆN, không phải lúc bắt đầu chờ:
 * bánh răng của ngăn thông báo nhận focus khi ngăn còn đang trượt vào.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Tooltip } from './Tooltip';

function rect(left: number, top: number): DOMRect {
  return { left, top, right: left + 36, bottom: top + 36, width: 36, height: 36, x: left, y: top, toJSON: () => ({}) };
}

describe('Tooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom đo mọi thứ bằng 0: cho khung nhìn một bề ngang thật để phép đẩy-vào-trong không ép về mép.
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1440);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('đọc lại toạ độ anchor khi hiện (anchor đã trượt tới chỗ cuối)', () => {
    render(
      <Tooltip label="Mở cài đặt">
        <button type="button">gear</button>
      </Tooltip>,
    );
    const anchor = screen.getByRole('button', { name: 'gear' }).parentElement as HTMLElement;
    const spy = vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(1700, 100));

    act(() => {
      screen.getByRole('button', { name: 'gear' }).focus();
    });
    spy.mockReturnValue(rect(500, 100)); // ngăn trượt xong trong lúc chờ 400 ms
    act(() => {
      vi.advanceTimersByTime(400);
    });

    const tip = screen.getByRole('tooltip').parentElement as HTMLElement;
    expect(tip.style.left).toBe('518px'); // 500 + 36 / 2
  });

  it('Esc đóng tooltip mà không phải rời chuột hay focus, và không lọt xuống lớp dưới (UI-16)', () => {
    const below = vi.fn();
    window.addEventListener('keydown', below);
    render(
      <Tooltip label="Vẽ tường" kbd="W">
        <button type="button">wall</button>
      </Tooltip>,
    );
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'wall' }).parentElement as HTMLElement);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(below).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(below).toHaveBeenCalledTimes(1);
    window.removeEventListener('keydown', below);
  });

  it('bấm (hoặc Enter) trên anchor thì tooltip ẩn, không đứng lại chỗ anchor vừa rời (BUG-197)', () => {
    render(
      <Tooltip label="Thu gọn">
        <button type="button">Mức 1</button>
      </Tooltip>,
    );
    const dot = screen.getByRole('button', { name: 'Mức 1' });

    fireEvent.mouseEnter(dot.parentElement as HTMLElement);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('tooltip')).toHaveTextContent('Thu gọn');

    fireEvent.click(dot);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('focus do script không khớp :focus-visible (ngăn mở bằng chuột) thì không hiện tooltip; focus bàn phím thì có (BUG-205)', () => {
    render(
      <Tooltip label="Mở cài đặt thông báo">
        <button type="button">gear</button>
      </Tooltip>,
    );
    const gear = screen.getByRole('button', { name: 'gear' });
    const matches = vi.spyOn(gear, 'matches').mockImplementation((selector) => selector !== ':focus-visible');

    act(() => {
      gear.focus();
      vi.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    act(() => {
      gear.blur();
    });
    matches.mockRestore();
    act(() => {
      gear.focus();
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('tooltip')).toHaveTextContent('Mở cài đặt thông báo');
  });
});

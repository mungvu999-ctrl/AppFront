/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { applyBlocks, applySlides, type Block } from '../dom';

const el = (): HTMLElement => ({ style: {}, dataset: { slide: 'up' } }) as unknown as HTMLElement;

const block = (): Block => ({ el: el(), lines: [el()], rest: [el()], win: [0, 0.1, 0.5, 0.6], onLoad: false });

describe('welcome text under prefers-reduced-motion (A11Y-08)', () => {
  it('still: lines fade instead of sliding, no parallax drift', () => {
    const b = block();
    applyBlocks([b], 0.05, 1, true);
    expect(b.el.style.transform).toBe('none');
    expect(b.lines[0]?.style.transform).toBeUndefined();
    expect(Number(b.lines[0]?.style.opacity)).toBeGreaterThan(0);
    expect(b.rest[0]?.style.transform).toBe('none');
  });

  it('default keeps the slide', () => {
    const b = block();
    applyBlocks([b], 0.05, 1);
    expect(b.lines[0]?.style.transform).toMatch(/translate3d/);
  });

  it('still: the book chrome fades out in place', () => {
    const s = el();
    applySlides([s], 0.5, 0, 1, true);
    expect(s.style.transform).toBe('none');
    expect(Number(s.style.opacity)).toBeLessThan(1);
  });
});

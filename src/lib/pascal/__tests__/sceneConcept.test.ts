// @vitest-environment node
/** GEMINI-01: mặt ngoài AI phối đi cùng phong cách của concept, nên mọi viewer dùng `sceneConceptOf` đều nhận. */
import { describe, expect, it } from 'vitest';

import type { DesignConceptState } from '@/api/schemas/designConcept';

import { sceneConceptOf } from '../sceneConcept';
import { SCENE_STYLES } from '../sceneStyles';

const T = '2026-12-24T01:00:00.000Z';
const look = { wallColor: '#e3c9ac', roofColor: '#6b6a6f', woodColor: '#966841', woodSlats: false, shutters: false, frame: 'dark' } as const;
const stateOf = (withLook: boolean): DesignConceptState => ({
  enabled: true,
  active: {
    id: 'dcn_1',
    suggested: true,
    status: 'done',
    createdAt: T,
    endedAt: T,
    result: {
      nameVi: 'Japandi',
      summaryVi: '',
      baseStyle: 'toi-gian',
      wall: { interior: 'library:paint-cream' },
      floor: {},
      models: {},
      additions: [],
      ...(withLook ? { look } : {}),
    },
  },
});

describe('sceneConceptOf', () => {
  it('có `look`: tường ngoài, mái theo AI; tường trong giữ của concept', () => {
    const style = sceneConceptOf({ state: stateOf(true) }).style;
    expect(style?.wall).toEqual({ interior: 'library:paint-cream', exterior: 'scene:mat_document_wall' });
    expect(style?.exterior?.roofTop).toBe('scene:mat_document_roof');
    expect(style?.materials?.find((material) => material.id === 'mat_document_wall')?.material.properties.color).toBe('#e3c9ac');
  });

  it('không có `look`: mặt ngoài của phong cách gốc', () => {
    const style = sceneConceptOf({ state: stateOf(false) }).style;
    expect(style?.wall.exterior).toBe(SCENE_STYLES['toi-gian'].wall.exterior);
    expect(style?.materials).toBe(SCENE_STYLES['toi-gian'].materials);
  });
});

/** @vitest-environment node */
/**
 * NO-883 — `readProjectRuleConfig`: một chỗ phân giải cấu hình luật cho mọi nơi đọc. Bản đã lưu thắng; chưa
 * lưu thì bộ luật khớp `buildingType`; đọc cài đặt hỏng thì giữ mặc định, không thêm đường lỗi.
 */
import { describe, expect, it, vi } from 'vitest';

import { createMockApiClient } from '@/api/__mocks__/client';
import type { ApiClient, ApiError } from '@/api/client';
import type { PROJECT_BUILDING_TYPES } from '@/api/schemas/projectSettings';
import { RULE_PRESETS } from '@/domain/rules/presets';

import { readProjectRuleConfig } from '../projectRuleConfig';

const OFFICE = RULE_PRESETS.find((preset) => preset.kind === 'commercial');
const SAVED = { 'WALL-THICKNESS': { enabled: false } };
const failure = { kind: 'network' } as unknown as ApiError;

async function clientWith(
  revision: number,
  buildingType: (typeof PROJECT_BUILDING_TYPES)[number] | 'fail',
) {
  const base = createMockApiClient();
  const settings = await base.projectSettings.read({ projectId: 'project-1' });
  if (!settings.ok) throw new Error('mock projectSettings.read hỏng');
  const ruleRead = vi
    .fn<ApiClient['ruleConfig']['read']>()
    .mockResolvedValue({ ok: true, data: { revision, overrides: revision > 0 ? SAVED : {} } });
  const settingsRead = vi
    .fn<ApiClient['projectSettings']['read']>()
    .mockResolvedValue(
      buildingType === 'fail'
        ? { ok: false, error: failure }
        : { ok: true, data: { ...settings.data, buildingType } },
    );

  return {
    client: {
      ruleConfig: { ...base.ruleConfig, read: ruleRead },
      projectSettings: { ...base.projectSettings, read: settingsRead },
    },
    ruleRead,
    settingsRead,
  };
}

describe('readProjectRuleConfig (NO-883)', () => {
  it('chưa lưu + Văn phòng → bộ luật "Văn phòng", revision vẫn 0, tín hiệu huỷ đi theo', async () => {
    const { client, settingsRead } = await clientWith(0, 'office');
    const signal = new AbortController().signal;

    const result = await readProjectRuleConfig(client, { projectId: 'P-1', signal });

    expect(result).toEqual({
      ok: true,
      data: { revision: 0, overrides: OFFICE?.config.overrides },
    });
    expect(settingsRead).toHaveBeenCalledWith({ projectId: 'P-1', signal });
  });

  it('chưa lưu + loại giữ mặc định (Thương mại) → nguyên bản nhận', async () => {
    const { client } = await clientWith(0, 'commercial');

    expect(await readProjectRuleConfig(client, { projectId: 'P-1' })).toEqual({
      ok: true,
      data: { revision: 0, overrides: {} },
    });
  });

  it('đã lưu → bản lưu, không đọc cài đặt', async () => {
    const { client, settingsRead } = await clientWith(2, 'office');

    expect(await readProjectRuleConfig(client, { projectId: 'P-1' })).toEqual({
      ok: true,
      data: { revision: 2, overrides: SAVED },
    });
    expect(settingsRead).not.toHaveBeenCalled();
  });

  it('đọc cài đặt hỏng → mặc định như trước, không phải lỗi', async () => {
    const { client } = await clientWith(0, 'fail');

    expect(await readProjectRuleConfig(client, { projectId: 'P-1' })).toEqual({
      ok: true,
      data: { revision: 0, overrides: {} },
    });
  });

  it('đọc cấu hình luật hỏng → trả nguyên lỗi ấy, không đọc cài đặt', async () => {
    const { client, ruleRead, settingsRead } = await clientWith(0, 'office');
    ruleRead.mockResolvedValue({ ok: false, error: failure });

    expect(await readProjectRuleConfig(client, { projectId: 'P-1' })).toEqual({
      ok: false,
      error: failure,
    });
    expect(settingsRead).not.toHaveBeenCalled();
  });

  it('client không có projectSettings → nguyên bản nhận', async () => {
    const { client } = await clientWith(0, 'office');

    expect(
      await readProjectRuleConfig({ ruleConfig: client.ruleConfig }, { projectId: 'P-1' }),
    ).toEqual({
      ok: true,
      data: { revision: 0, overrides: {} },
    });
  });
});

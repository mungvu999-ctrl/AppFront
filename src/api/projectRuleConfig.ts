/**
 * N21 đã phân giải (NO-883): cấu hình luật dự án thật sự dùng, cho MỌI nơi đọc nó — màn Quy chuẩn, báo
 * cáo luật, chi tiết vi phạm, lớp QC (`ruleSettingsGateway.read`) và lượt nạp cho kiểm luật trực tiếp
 * (`hooks/useProjectSpatial.ts`). Luật phân giải nằm ở `resolveProjectRuleOverrides` (miền, thuần).
 *
 * Chỉ đọc thêm cài đặt dự án khi cấu hình chưa từng lưu (`revision: 0`) — bản đã lưu luôn thắng, nên
 * không cần `buildingType`. Đọc cài đặt hỏng thì giữ bản nhận (mặc định, như trước NO-883): không thêm
 * đường lỗi nào cho nơi gọi.
 */
import { resolveProjectRuleOverrides } from '@/domain/rules/presets';

import type { ApiClient, ApiResult, ReadProjectRuleConfigInput } from './client';
import type { ProjectRuleConfig } from './schemas/ruleConfig';

/** `projectSettings` vắng (client rút gọn của bài kiểm) thì không phân giải — trả nguyên bản nhận. */
export type ProjectRuleConfigReader = Pick<ApiClient, 'ruleConfig'> &
  Partial<Pick<ApiClient, 'projectSettings'>>;

export async function readProjectRuleConfig(
  client: ProjectRuleConfigReader,
  input: ReadProjectRuleConfigInput,
): Promise<ApiResult<ProjectRuleConfig>> {
  const saved = await client.ruleConfig.read(input);

  if (!saved.ok || saved.data.revision > 0 || client.projectSettings === undefined) {
    return saved;
  }

  const settings = await client.projectSettings.read({
    projectId: input.projectId,
    ...(input.signal !== undefined ? { signal: input.signal } : {}),
  });

  if (!settings.ok) {
    return saved;
  }

  return {
    ok: true,
    data: {
      ...saved.data,
      overrides: resolveProjectRuleOverrides(saved.data, settings.data.buildingType),
    },
  };
}

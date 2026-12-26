/**
 * Phong cách cảnh của lượt mở trang 3D: ai thắng (concept AI → bản xem thử trên máy → dự án → gợi ý của hồ sơ → mặc
 * định), màu mặt ngoài theo hồ sơ (MAU-01), và các lối ghi mà thẻ "Phong cách" (`../SceneStyleCard.tsx`) gọi.
 */
import type { ApiClient } from '@/api/client';
import type { DesignConcept, DesignConceptState, DesignStyleId } from '@/api/schemas/designConcept';
import { settingsForWrite, type ProjectSettings } from '@/api/schemas/projectSettings';
import { styleWithDocumentLook } from '@/lib/pascal/documentLook';
import { readSceneStyle, type SceneStyle, type SceneStyleId } from '@/lib/pascal/sceneStyles';

/** Phong cách cảnh của lượt mở trang (W4a) — thẻ "Phong cách" đọc nó. */
export interface ProjectSceneStyle {
  readonly projectId: string;
  readonly id: SceneStyleId;
  /** Ghi phong cách vào dự án (PUT N6, ném khi hỏng); vắng khi không có quyền sửa cài đặt hoặc chưa đọc được cài đặt. */
  readonly saveToProject?: (id: SceneStyleId) => Promise<void>;
  /** AID-01 — có khi N47 báo bật và người dùng sửa được cài đặt (quyền của N48); vắng = thẻ năm kiểu cũ. */
  readonly designConcept?: ProjectDesignConcept;
  /** MAU-01 — có khi BE đọc được màu nhà từ hồ sơ. `save` ghi công tắc vào dự án, vắng khi không có quyền. */
  readonly documentLook?: {
    readonly on: boolean;
    readonly suggested?: SceneStyleId;
    readonly save?: (on: boolean) => Promise<void>;
  };
  /** GEMINI-01 — nút "Tạo ảnh đẹp": có khi N47 báo `photoEnabled` và người dùng có quyền của N48. `styleLabel` cho câu mô tả. */
  readonly scenePhoto?: { readonly styleLabel: string };
}

/** Concept AI của dự án lúc mở trang + hai lối gọi (ném khi hỏng). */
export interface ProjectDesignConcept {
  readonly state: DesignConceptState;
  /** N48; `undefined` = quay về đề xuất AI. */
  readonly select: (styleId: DesignStyleId | undefined) => Promise<DesignConcept>;
  /** N47. */
  readonly read: () => Promise<DesignConceptState>;
}

interface StyleInput {
  readonly client: Pick<ApiClient, 'projectSettings' | 'designConcept'>;
  readonly projectId: string;
  /** N5; `null` = đọc hỏng, phong cách lùi về bộ nhớ máy (W4a). */
  readonly settings: ProjectSettings | null;
  /** Phong cách của concept AI đã xong; thắng mọi phong cách khác. */
  readonly conceptStyle: SceneStyle | undefined;
  readonly conceptState: DesignConceptState | null;
  readonly canEdit: boolean;
}

/** Hai lối gọi concept AI của thẻ; máy chủ báo hỏng thì ném đúng lỗi ấy. */
const conceptActions = ({ client, projectId }: StyleInput, state: DesignConceptState): ProjectDesignConcept => ({
  state,
  select: async (styleId) => {
    const result = await client.designConcept.select({ projectId, ...(styleId === undefined ? {} : { styleId }) });
    if (!result.ok) throw result.error;
    return result.data;
  },
  read: async () => {
    const result = await client.designConcept.read({ projectId });
    if (!result.ok) throw result.error;
    return result.data;
  },
});

/** Phong cách dựng cảnh và nguồn cho thẻ "Phong cách". */
export const projectStyleOf = (input: StyleInput): { readonly style: SceneStyle; readonly source: ProjectSceneStyle } => {
  const { client, projectId, settings, conceptStyle, conceptState, canEdit } = input;
  const look = settings?.documentLook;
  const on = look !== undefined && settings?.useDocumentLook !== false;
  // Chưa ai chọn phong cách thì theo gợi ý của hồ sơ; màu mặt ngoài của hồ sơ đè lên phong cách nào cũng vậy.
  const inner = conceptStyle ?? readSceneStyle(() => localStorage, { id: projectId, style: settings?.sceneStyle ?? look?.style });
  // GEMINI-01: AI đã phối mặt ngoài thì `conceptStyle` mang sẵn `look` (`sceneConceptOf`), trong đó đã giữ màu hồ sơ ghi rõ.
  const byAi = conceptState?.active?.result?.look !== undefined;
  const style = on && !byAi ? styleWithDocumentLook(inner, look) : inner;
  // Gửi đủ thân như màn Cài đặt, đúng `revision` vừa đọc; 409 thì ném, thẻ báo lỗi.
  const save =
    settings === null || !canEdit
      ? undefined
      : async (change: { sceneStyle: SceneStyleId } | { useDocumentLook: boolean }): Promise<void> => {
          const { revision, body } = settingsForWrite(settings);
          const result = await client.projectSettings.replace({ projectId, baseVersion: revision, body: { ...body, ...change } });
          if (!result.ok) throw result.error;
        };

  return {
    style,
    source: {
      projectId,
      id: style.id,
      ...(save === undefined ? {} : { saveToProject: (sceneStyle: SceneStyleId) => save({ sceneStyle }) }),
      ...(look === undefined
        ? {}
        : {
            documentLook: {
              on: on || byAi,
              ...(look.style === undefined ? {} : { suggested: look.style }),
              // AI luôn giữ màu hồ sơ ghi rõ, nên lúc ấy công tắc khoá ở "bật".
              ...(save === undefined || byAi ? {} : { save: (next: boolean) => save({ useDocumentLook: next }) }),
            },
          }),
      ...(conceptState?.enabled === true && canEdit ? { designConcept: conceptActions(input, conceptState) } : {}),
      ...(conceptState?.photoEnabled === true && canEdit ? { scenePhoto: { styleLabel: style.label } } : {}),
    },
  };
};

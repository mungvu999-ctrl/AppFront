/**
 * Nguồn dữ liệu của màn tải bản vẽ — mọi lời gọi ra khỏi màn đi qua đây.
 *
 * Cùng khuôn `projectSettingsGateway.ts` và `accountSettingsGateway.ts`: một
 * `interface` cho hình dạng, một factory nhận `ApiClient` để test cắm
 * `createMockApiClient()` vào đúng phép ánh xạ mà bản sản phẩm dùng (R-70), và
 * một factory thứ hai dựng client thật cho container.
 *
 * ## Vì sao đọc tầng qua `projects.read`, không qua `floors.list`
 *
 * `client.floors.list({ projectId })` nay đã lồng dưới dự án
 * (`ENDPOINTS.floors.list(projectId)`), nhưng màn này vẫn đọc tầng qua
 * `projects.read({ projectId }).data.floors` như `projectSettingsGateway.ts`
 * và giữ cách đó từ trước F-03 — một lượt đọc đủ cho cả dự án lẫn tầng:
 * danh sách tầng của một dự án là một trường của chính dự án đó.
 *
 * ## `pageIndex`
 *
 * Trang PDF được chọn (từ 0) đi qua `CreateFloorUploadInput` xuống thân #5, và
 * qua `EnqueueOfflineUploadInput` vào lệnh hàng đợi. Vắng thì khoá không xuất hiện.
 *
 * ## Lệnh `uploadDrawing` trong hàng đợi ngoại tuyến
 *
 * Lệnh chỉ là **dấu đếm** cho ConnectionStates ("chờ đồng bộ"): nó không mang
 * được `File`, nên màn — nơi giữ tệp — tự tải khi mạng về và tự gỡ lệnh. Tệp
 * không sống qua lượt tải lại trang, nên lệnh của một phiên đã đóng là lệnh mồ
 * côi và bị gỡ lúc mở màn (`clearOrphanUploads`). Lệnh mang mã phiên (tab) đã
 * ghi nó; lệnh của tab khác còn sống — biết qua Web Locks — được giữ (NO-400,
 * xem `src/lib/offline/markerCommands.ts`).
 *
 * ## Bốn việc file này KHÔNG làm
 *
 * 1. **Không tự chia khúc, không tự đếm song song, không tự viết trần dung
 *    lượng.** `sliceIntoChunks`, `createUploadScheduler` và
 *    `MAX_UPLOAD_FILE_SIZE_BYTES` đã có nhà ở `src/lib/upload`; ở đây chỉ gọi
 *    `createUploadTask` và `runUploadQueue`.
 * 2. **Không bóp tần suất báo tiến độ.** `createUploadTask` đã bóp xuống
 *    `PROGRESS_EMITS_PER_SECOND` (4/giây) — thêm một lớp nữa là tạo bản thứ hai
 *    sẽ lệch.
 * 3. **Không viết câu tiếng Việt cho lỗi mạng.** Câu lấy nguyên từ
 *    `describeError(toAppError(...)).description` (L-03).
 * 4. **Không giữ trạng thái màn.** Hook giữ; file này chỉ là cái seam.
 */

import { createAppApiClient } from '@/api/appClient';
import { readRemovalPreview, sendRemoveDrawing } from './serverDrawing';
import type { ApiClient, ApiResult, CreateFloorInput, DrawingCrop, Floor, Project } from '@/api/client';
import { describeError, toAppError } from '@/lib/errors';
import type { AppError } from '@/lib/errors';
import { readWireError } from '@/lib/errors/wireError';
import { createUuid } from '@/lib/http/ids';
import { createUndoTicket, UNDO_WINDOW_MS } from '@/lib/mutations/undoTicket';
import type { UndoTicket } from '@/lib/mutations/undoTicket';
import { createNetworkMonitor } from '@/lib/offline/networkMonitor';
import type { NetworkMonitor } from '@/lib/offline/networkMonitor';
import {
  defaultTabLocks,
  holdTabSession,
  isUploadDrawingCommand,
  readLiveTabSessions,
  TAB_SESSION_ID,
  UPLOAD_DRAWING_COMMAND_KIND,
  type TabLocks,
} from '@/lib/offline/markerCommands';
import { addPendingCommand, deletePendingCommand, listPendingCommands } from '@/lib/offline/queueStore';
import {
  createUploadScheduler,
  createUploadTask,
  guessFloorFromFileName,
  isTerminalUploadError,
  validateUploadFile,
} from '@/lib/upload';
import type {
  FloorGuess,
  UploadCandidate,
  UploadFailure,
  UploadFile,
  UploadTask,
  UploadTaskState,
  UploadValidation,
} from '@/lib/upload';

/* -------------------------------------------------------------------------- */
/* Kiểu.                                                                       */
/* -------------------------------------------------------------------------- */

const CAD_NOT_SUPPORTED_CODE = 'CAD_NOT_SUPPORTED';
export const CAD_NOT_SUPPORTED_SENTENCE = 'Bản vẽ CAD (.dwg) chưa được hỗ trợ; hãy xuất sang PDF rồi tải lại.';

export interface ReadProjectFloorsInput {
  readonly projectId: string;
}

export interface CreateFloorUploadInput {
  readonly file: UploadFile;
  readonly floorId: string;
  readonly projectId: string;
  readonly onProgress: (state: UploadTaskState) => void;
  /** Trang PDF (từ 0) cần dựng; vắng với ảnh và PDF một trang. */
  readonly pageIndex?: number;
  /** Vùng của tầng này trên tờ nhiều tầng; vắng = cả trang. */
  readonly crop?: DrawingCrop;
  readonly id?: string;
}

/**
 * Một lượt tải bị hoãn vì mất mạng.
 *
 * `command` là dữ liệu thuần — hàng đợi ngoại tuyến giữ nó qua IndexedDB, nên
 * nó không được mang `File`, `AbortSignal` hay bất cứ thứ gì không tuần tự hoá
 * được. Tệp thật nằm lại trong bộ nhớ của màn; hàng đợi chỉ ghi **ý định**.
 */
export interface EnqueueOfflineUploadInput {
  readonly projectId: string;
  readonly floorId: string;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly pageIndex?: number;
}

/** Một thất bại, đã thành câu người đọc được. */
export interface FloorUploadFailure {
  /** Câu tiếng Việt, lấy nguyên từ `describeError` — không viết lại. */
  readonly sentence: string;
  /** Loại lỗi của L-03, để nơi gọi biết đây là 413/422 hay lỗi mạng. */
  readonly kind: AppError['kind'];
  /** Thử lại có nghĩa hay không. `false` với 413 và 422. */
  readonly isRetryable: boolean;
}

/** Dự án mới cho một căn hộ riêng (K19): một tầng, chờ đúng một bản vẽ. */
export interface CreatedApartmentProject {
  readonly projectId: string;
  readonly floorId: string;
}

/** Tên tầng và chiều cao thông thủy mặc định của dự án một căn (chung cư một tầng). */
export const APARTMENT_FLOOR_NAME = 'Tầng 1';
export const APARTMENT_FLOOR_HEIGHT_MM = 3000;

export interface CreateRemovalTicketInput {
  readonly description: string;
  readonly undo: () => void;
  readonly now?: () => number;
}

/**
 * Cái seam.
 *
 * Mỗi phương thức là một việc màn cần từ thế giới bên ngoài, và không có việc
 * nào khác. Hook không nhập `src/api` hay `src/lib/upload` trực tiếp.
 */
export interface FloorUploadGateway {
  /** Danh sách tầng của một dự án — đọc qua `projects.read`, xem đầu file. */
  readonly readFloors: (input: ReadProjectFloorsInput) => Promise<ApiResult<readonly Floor[]>>;
  /**
   * #24 thô dưới khoá `project.detail` — chỉ khi bộ đệm chưa có tên dự án (mở thẳng
   * đường dẫn), để breadcrumb vẫn nêu tên (BUG-165).
   */
  readonly readProject: (input: ReadProjectFloorsInput & { readonly signal?: AbortSignal }) => Promise<ApiResult<Project>>;
  /** #16: tạo một tầng ngay trên màn này (QA-05). Vắng thì "Thêm tầng" dẫn sang Quản lý tầng như cũ. */
  readonly createFloor?: (input: CreateFloorInput) => Promise<ApiResult<Floor>>;
  /** BUG-59/60: gỡ bản vẽ đang dùng của tầng ở máy chủ. Vắng (fake) thì xoá/gán lại chỉ đổi màn như cũ. */
  readonly removeDrawing?: typeof sendRemoveDrawing;
  /** NO-885: số chỗ sửa tay sẽ mất nếu gỡ bản vẽ của tầng. Vắng thì coi là 0 — máy chủ vẫn chặn bằng 409. */
  readonly readRemovalPreview?: typeof readRemovalPreview;
  /** N53: huỷ lượt chạy của đúng một lượt tải — tệp rời tầng mà bản vẽ hiện tại của tầng không phải của nó. */
  readonly cancelUpload?: (input: { readonly projectId: string; readonly uploadId: string }) => Promise<ApiResult<unknown>>;
  /** Nhận hay từ chối một tệp: dung lượng → định dạng → (chỉ PDF) số trang. */
  readonly validateFile: (file: UploadCandidate) => Promise<UploadValidation>;
  /** Đoán tầng từ một cái tên. Trượt là câu trả lời bình thường, không phải lỗi. */
  readonly guessFloor: (name: string) => FloorGuess;
  /**
   * Ảnh nhỏ từng trang của một PDF chưa tải lên (N41, UX41 U05): `data:` URL theo thứ tự
   * trang. Lỗi hay không có ảnh → mảng rỗng, ô chọn trang lùi về danh sách chữ.
   */
  readonly readPageThumbnails?: (input: { readonly projectId: string; readonly file: Blob }) => Promise<readonly string[]>;
  /** Một lượt tải: `initUpload` → các khúc → `complete`, kèm huỷ và trạng thái. */
  readonly createUpload: (input: CreateFloorUploadInput) => UploadTask;
  /**
   * "Xử lý lại" không kèm tệp mới (QA-06): chạy lại lượt tải mới nhất của mọi tầng từ tệp
   * gốc (N7 → N51). Tầng đang chạy (409 `PIPELINE_RUNNING`) coi như đã chạy lại.
   */
  readonly rerunLatestUploads?: (input: { readonly projectId: string }) => Promise<ApiResult<undefined>>;
  /** Ghi ý định tải vào hàng đợi ngoại tuyến. Mã lệnh, hoặc `null` khi hàng đợi từ chối. */
  readonly enqueueOffline: (input: EnqueueOfflineUploadInput) => Promise<number | null>;
  /** Gỡ một lệnh đã ghi — màn đã tự tải tệp ấy, hoặc tệp không còn đi tầng ấy (NO-392). */
  readonly dropOffline: (commandId: number) => Promise<void>;
  /**
   * Gỡ lệnh `uploadDrawing` của dự án mà phiên ghi nó đã đóng — tệp đã mất cùng
   * lượt tải lại trang. Lệnh của tab khác còn sống và lệnh loại khác giữ nguyên.
   */
  readonly clearOrphanUploads: (projectId: string) => Promise<void>;
  /**
   * Theo dõi mạng. Bắt đầu ngay, trả hàm dọn dẹp.
   *
   * Không hook nào trong repo bọc `createNetworkMonitor`, và luật R-68 cấm thêm
   * một hook vào `src/lib` trong lượt dựng màn — nên chỗ nối nằm ở đây, một lần.
   */
  readonly watchNetwork: (listener: (isOnline: boolean) => void) => () => void;
  /** Một câu cho lỗi đến từ `src/api`. */
  readonly describeApiFailure: (error: unknown) => FloorUploadFailure;
  /** Một câu cho lỗi đến từ một lượt tải hỏng giữa chừng. */
  readonly describeUploadFailure: (failure: UploadFailure) => FloorUploadFailure;
  /** Vé hoàn tác 8 giây cho một lượt xoá tệp (D-05). */
  readonly createRemovalTicket: (input: CreateRemovalTicketInput) => UndoTicket;
  /** Mã mới cho một tệp vừa nhận. */
  readonly createFileId: () => string;
  /**
   * Tạo một dự án nháp có một tầng, để tải riêng một bản vẽ căn hộ vào đó (K19). Cùng
   * `projects.create` mà hộp thoại tạo dự án dùng; hook làm mới danh sách dự án.
   */
  readonly createApartmentProject: (input: { readonly name: string }) => Promise<ApiResult<CreatedApartmentProject>>;
}

export interface CreateFloorUploadGatewayOptions {
  /** Bộ theo dõi mạng tiêm được — test cắm bản giả để khỏi ping thật. */
  readonly networkMonitor?: NetworkMonitor;
  /** Web Locks — mặc định `navigator.locks`; `null` là trình duyệt không có. */
  readonly locks?: TabLocks | null;
  /** Mã phiên của tab — mặc định `TAB_SESSION_ID`; test giả hai tab bằng hai mã. */
  readonly sessionId?: string;
}

/** Cửa sổ hoàn tác, tái xuất để hook và test không viết lại con số (R-71). */
export { UNDO_WINDOW_MS };

/* -------------------------------------------------------------------------- */
/* Chuyển đổi.                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Câu riêng cho từng mã lỗi tệp của máy chủ (U29). Câu chung của 422 ("Kiểm tra lại các trường
 * được đánh dấu") không đúng ở màn này: không có trường nào để đánh dấu, lỗi nằm ở chính tệp.
 */
export const FILE_ERROR_SENTENCES: ReadonlyMap<string, string> = new Map([
  [CAD_NOT_SUPPORTED_CODE, CAD_NOT_SUPPORTED_SENTENCE],
  ['PDF_ENCRYPTED', 'PDF này có mật khẩu nên không mở được. Hãy bỏ mật khẩu rồi tải lại, hoặc chọn tệp khác.'],
  ['FILE_TYPE_MISMATCH', 'Nội dung tệp không khớp đuôi tệp: đây không phải ảnh hay PDF thật. Hãy chọn tệp khác.'],
  ['PDF_UNREADABLE', 'Không đọc được tệp PDF này. Hãy xuất lại PDF hoặc chọn tệp khác.'],
  ['FILE_CORRUPT', 'Tệp bị hỏng, không đọc được. Hãy chọn tệp khác.'],
  ['IMAGE_TOO_LARGE', 'Ảnh quá lớn để xử lý. Hãy giảm độ phân giải ảnh rồi tải lại.'],
  ['NOT_A_FLOOR_PLAN', 'Tệp này trông không giống bản vẽ mặt bằng. Hãy chọn đúng bản vẽ.'],
]);

function toFailure(error: AppError): FloorUploadFailure {
  // Lỗi của #5 đã bị `uploadTask` bọc thành `AppError`, nên `readWireError`
  // trả `null`; mã dây còn nguyên ở `error.code`.
  const fileSentence = FILE_ERROR_SENTENCES.get(error.code);

  if (fileSentence !== undefined) {
    return { sentence: fileSentence, kind: error.kind, isRetryable: false };
  }

  return {
    sentence: describeError(error).description,
    kind: error.kind,
    isRetryable: error.retryable,
  };
}

/* -------------------------------------------------------------------------- */
/* Cửa vào.                                                                    */
/* -------------------------------------------------------------------------- */

export function createFloorUploadGateway(
  client: ApiClient,
  options: CreateFloorUploadGatewayOptions = {},
): FloorUploadGateway {
  const locks = options.locks === undefined ? defaultTabLocks() : options.locks;
  const sessionId = options.sessionId ?? TAB_SESSION_ID;
  // Mọi lượt tải của màn đi qua MỘT hàng có trần `MAX_PARALLEL_UPLOADS`: gán bốn tệp một lúc
  // thì lượt thứ tư chờ một chỗ trống, không bay init song song (BUG-532).
  const uploadPool = createUploadScheduler();

  return {
    readFloors: async ({ projectId }) => {
      const result = await client.projects.read({ projectId });

      if (!result.ok) {
        return result;
      }

      return { ok: true, data: result.data.floors };
    },

    readProject: ({ projectId, signal }) =>
      client.projects.read({ projectId, ...(signal !== undefined ? { signal } : {}) }),

    createFloor: (input) => client.floors.create(input),

    cancelUpload: (input) => client.drawings.cancel(input),

    validateFile: (file) => validateUploadFile(file),

    guessFloor: (name) => guessFloorFromFileName(name),

    readPageThumbnails: async ({ file, projectId }) => {
      const result = await client.drawings.pageThumbnails({ file, projectId });

      return result.ok ? result.data : [];
    },

    createUpload: ({ crop, file, floorId, id, onProgress, pageIndex, projectId }) => {
      const task = createUploadTask({
        api: client.drawings,
        file,
        floorId,
        projectId,
        onProgress,
        ...(pageIndex !== undefined ? { pageIndex } : {}),
        ...(crop !== undefined ? { crop } : {}),
        ...(id !== undefined ? { id } : {}),
      });

      // Huỷ lúc còn chờ chỗ: `start` của task đã huỷ trả `cancelled` ngay và nhả chỗ.
      return { ...task, start: () => uploadPool.run(() => task.start()) };
    },

    rerunLatestUploads: async ({ projectId }) => {
      const latest = await client.drawings.latestUploads({ projectId });

      if (!latest.ok) {
        return latest;
      }

      for (const { uploadId } of latest.data) {
        const result = await client.drawings.rerun({ idempotencyKey: createUuid(), projectId, uploadId });

        if (!result.ok && readWireError(result.error)?.code !== 'PIPELINE_RUNNING') {
          return result;
        }
      }

      return { ok: true, data: undefined };
    },

    enqueueOffline: async ({ fileName, floorId, pageIndex, projectId, sizeBytes }) => {
      // Khoá phiên được cấp trước khi lệnh hiện ra, để tab khác mở màn không
      // thấy lệnh mà chưa thấy khoá (NO-400).
      await holdTabSession(sessionId, locks);

      const result = await addPendingCommand({
        projectId,
        command: {
          kind: UPLOAD_DRAWING_COMMAND_KIND,
          // Dòng ConnectionStates đọc `label` (`toPendingRow`); thiếu nó thì hiện
          // "Thay đổi chưa đặt tên".
          label: `Tải bản vẽ ${fileName} khi có mạng`,
          fileName,
          floorId,
          projectId,
          sizeBytes,
          sessionId,
          ...(pageIndex !== undefined ? { pageIndex } : {}),
        },
      });

      return result.ok ? result.data.id : null;
    },

    dropOffline: async (commandId) => {
      await deletePendingCommand(commandId);
    },

    clearOrphanUploads: async (projectId) => {
      const listed = await listPendingCommands(projectId);

      if (!listed.ok) {
        return;
      }

      // Đọc khoá SAU khi đọc lệnh: lệnh nào đã có trong danh sách thì tab của nó
      // đã được cấp khoá trước đó (`enqueueOffline`), nên không bị coi là chết oan.
      const isAlive = await readLiveTabSessions(sessionId, locks);

      for (const pending of listed.data) {
        const command = pending.command as { readonly sessionId?: unknown };

        if (isUploadDrawingCommand(command) && !isAlive(command.sessionId)) {
          await deletePendingCommand(pending.id);
        }
      }
    },

    watchNetwork: (listener) => {
      const monitor = options.networkMonitor ?? createNetworkMonitor();
      const unsubscribe = monitor.subscribe((status) => {
        listener(status.online);
      });

      monitor.start();
      listener(monitor.getStatus().online);

      return () => {
        unsubscribe();
        monitor.stop();
      };
    },

    describeApiFailure: (error) => {
      const appError = toAppError(error);

      // `isTerminalUploadError` là cùng phép kiểm mà `uploadTask` dùng cho 401/403/404/413/422
      // (BUG-573); gọi lại nó ở đây giữ cho hai nơi không lệch nhau về "thử lại
      // có nghĩa hay không".
      return {
        ...toFailure(appError),
        isRetryable: appError.retryable && !isTerminalUploadError(error),
      };
    },

    describeUploadFailure: (failure) => ({
      ...toFailure(failure.error),
      isRetryable: failure.error.retryable && !failure.terminal,
    }),

    createRemovalTicket: ({ description, now, undo }) =>
      createUndoTicket({
        description,
        undo,
        ...(now !== undefined ? { now } : {}),
      }),

    createFileId: () => createUuid(),

    createApartmentProject: async ({ name }) => {
      const floorId = createUuid();
      const floor: Floor = {
        id: floorId,
        name: APARTMENT_FLOOR_NAME,
        elevationMm: 0,
        heightMm: APARTMENT_FLOOR_HEIGHT_MM,
        order: 0,
        drawings: [],
      };
      const result = await client.projects.create({
        body: { name, status: 'draft', floors: [floor] },
        idempotencyKey: createUuid(),
      });

      if (!result.ok) {
        return result;
      }

      // Máy chủ giữ mã tầng do máy khách đặt; phòng khi nó cấp mã khác thì lấy tầng duy nhất nó trả.
      const stored = result.data.floors.find((candidate) => candidate.id === floorId) ?? result.data.floors[0];

      return { ok: true, data: { projectId: result.data.id, floorId: stored?.id ?? floorId } };
    },
  };
}

/** Cổng dựng trên client thật của ứng dụng — thứ container gọi. */
export function createAppFloorUploadGateway(): FloorUploadGateway {
  return { ...createFloorUploadGateway(createAppApiClient()), removeDrawing: sendRemoveDrawing, readRemovalPreview };
}

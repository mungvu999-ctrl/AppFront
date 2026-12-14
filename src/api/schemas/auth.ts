import { z } from 'zod';

/**
 * N8–N10 — quên mật khẩu và nhận lời mời (HOP-DONG-MOI §3). Ba đường công
 * khai, có rate limit; cả ba trả 204 nên chỉ thân gửi có schema.
 *
 * Mảnh lá khai lại tại chỗ thay vì nhập `EmailSchema`/`PasswordSchema` của
 * `./index.ts`: file mới không nhập `./index` (HOP-DONG-MOI §0). Thứ tự kiểm
 * giữ nguyên khuôn ấy — `.min(1)` trước, để ô trống báo "chưa nhập" trước "sai
 * dạng" hay "quá ngắn".
 */

/**
 * Longest address the server accepts (RFC 5321 path limit; AppBack `apps/api/auth/emails.py`).
 * Declared in this leaf so `./index.ts`, `./users.ts` and `./members.ts` share one figure
 * without importing `./index` (BUG-010).
 */
export const MAX_EMAIL_LENGTH = 254;

/** Shortest password the form will send. Anything shorter is a typo, not an attempt. */
export const MIN_PASSWORD_LENGTH = 8;

const emailSchema = z.string().min(1).email().max(MAX_EMAIL_LENGTH);

/**
 * `.min(1)` first: empty reads as missing, four characters reads as short.
 * Length counts code points, like the BE `min_length` (BUG-P07-010): `z.string().min()`
 * counts UTF-16 units, so "Aaa1" + two emoji (6 code points) would slip through.
 * Declared in this leaf so reset, invitation and account forms share one rule.
 */
export const PasswordSchema = z
  .string()
  .min(1)
  .superRefine((value, ctx) => {
    if (value !== '' && [...value].length < MIN_PASSWORD_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.too_small,
        minimum: MIN_PASSWORD_LENGTH,
        type: 'string',
        inclusive: true,
      });
    }
  });
const tokenSchema = z.string().min(1).max(512);

/** N8 — luôn 204, kể cả khi địa chỉ không có tài khoản (C27). */
export const PasswordResetRequestSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

/** N9 — token sai hoặc hết hạn → 422 `PASSWORD_RESET_TOKEN_INVALID`. */
export const PasswordResetConfirmSchema = z
  .object({
    newPassword: PasswordSchema,
    token: tokenSchema,
  })
  .strict();

export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;

/**
 * N10 — đường vào duy nhất cho người mới (K7: không có đăng ký công khai).
 *
 * `fullName` trim **trước** khi đo, nên một tên toàn dấu cách là tên chưa nhập,
 * và dây mang đúng bản đã trim (khuôn `FullNameSchema` của `./index.ts`). Trần
 * 120: BE trả 422 `field:"fullName"` khi tên dài quá 120 (`B1-03.md:35`) — và
 * tên nhận ở đây cũng là tên mà `MeSchema` (1–120) của N11 trả về.
 */
export const AcceptInvitationSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120),
    password: PasswordSchema,
    token: tokenSchema,
  })
  .strict();

export type AcceptInvitation = z.infer<typeof AcceptInvitationSchema>;

/**
 * N10b — `POST /api/auth/invitations/preview` (`auth_preview_invitation`,
 * UIFIX-B2): kiểm token TRƯỚC khi hiện form nhận lời mời. Chỉ đọc, không tiêu
 * token. Token đi trong thân, không lên URL (K11).
 *
 * 422 tách ba mã: `INVITATION_TOKEN_INVALID` (link sai), `INVITATION_TOKEN_EXPIRED`
 * (hết hạn hoặc đã bị "Gửi lại" thay), `INVITATION_TOKEN_USED` (đã nhận).
 */
export const InvitationPreviewRequestSchema = z
  .object({
    token: tokenSchema,
  })
  .strict();

export type InvitationPreviewRequest = z.infer<typeof InvitationPreviewRequestSchema>;

export const INVITATION_ROLES = ['admin', 'engineer', 'viewer'] as const;

/** `inviterName` vắng hẳn khi không tìm được người mời (W2). */
export const InvitationPreviewSchema = z
  .object({
    email: z.string().min(1),
    expiresAt: z.string().datetime({ offset: true }),
    inviterName: z.string().min(1).optional(),
    role: z.enum(INVITATION_ROLES),
    status: z.literal('valid'),
  })
  .strict();

export type InvitationPreview = z.infer<typeof InvitationPreviewSchema>;

export const INVITATION_PREVIEW_ERROR_CODES = [
  'INVITATION_TOKEN_INVALID',
  'INVITATION_TOKEN_EXPIRED',
  'INVITATION_TOKEN_USED',
] as const;

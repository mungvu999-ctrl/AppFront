import APPFRONT_LICENSES from './appfrontLicenses.json' with { type: 'json' };

/** Giấy phép từng mẫu AppFront (`assets/appfront-items/<folder>`); `credit` chỉ có ở mẫu CC BY (bắt buộc ghi công). */
export const APPFRONT_LICENSE_OF: Readonly<Record<string, { readonly license: string; readonly source: string; readonly credit?: string }>> =
  APPFRONT_LICENSES;

/** Ghi công mẫu AppFront CC BY theo `asset.src` (`…/items/<folder>/model.glb`): `asset.id` là `appfront-<kind>`, không phải thư mục. */
export const appfrontCreditOf = (src: string): string | undefined => {
  const folder = /\/items\/([^/]+)\/model\.glb$/.exec(src)?.[1];
  return folder === undefined ? undefined : APPFRONT_LICENSE_OF[folder]?.credit;
};

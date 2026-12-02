/**
 * Ba ô nhập thẳng tỷ lệ: tỷ lệ ghi trên bản vẽ "1:100" (UX41 U01), diện tích căn (UX-R4 U11) và
 * rộng × dài căn (D1). Mỗi ô gắn theo tầng để đổi tầng không mang sang; các ô loại trừ nhau.
 * Tách từ `useScaleCalibration.ts` (NHA-45).
 */

import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import { millimetresPerPixel, type MillimetresPerPixel } from '@/domain/units/scale';

import {
  mmPerPxAt,
  mmPerPxFromFlatArea,
  outlinesAreaM2,
  parseFlatAreaM2,
  ratioFromFlatSize,
  wallBoxPx,
} from './scaleCheck';
import { planSizeAt, type FloorLayerDocument } from './scaleGeometry';
import type { FlatSizeEntryState } from './types';
import type { ApplyOutcome } from './useScaleApply';

/** D1: chữ trong ô rộng/dài (mm) → số; trống hoặc sai thì `NaN`. */
function parseMm(text: string): number {
  const value = Number(text.replace(/[.\s]/g, '').replace(',', '.'));
  return text.trim() === '' ? Number.NaN : value;
}

/** BUG-38: ô rộng/dài có chữ mà không phải số mm dương ("-5", "abc"). Ô trống chưa phải lỗi. */
export const isBadMmText = (text: string): boolean => text.trim() !== '' && !(parseMm(text) > 0);

const EMPTY_SIZE_ENTRY: FlatSizeEntryState = { widthText: '', lengthText: '', isSwapped: false, isOuter: true };

export interface TypedRatioEntriesOptions {
  readonly floorId: string;
  readonly layerDocument: FloorLayerDocument | undefined;
  readonly setSuggestionFloorId: Dispatch<SetStateAction<string | null>>;
  readonly setApplyOutcome: Dispatch<SetStateAction<ApplyOutcome>>;
}

/** Chữ trong ba ô, tỷ lệ mỗi ô suy ra, và `typedRatio` — tỷ lệ người dùng gõ thẳng (nếu có). */
export function useTypedRatioEntries({
  floorId,
  layerDocument,
  setSuggestionFloorId,
  setApplyOutcome,
}: TypedRatioEntriesOptions) {
  /** UX41 U01: chữ "1:100" người dùng gõ, gắn theo tầng để đổi tầng không mang sang. */
  const [ratioEntry, setRatioEntry] = useState<{ readonly floorId: string; readonly text: string } | null>(null);
  /** UX-R4 U11: diện tích căn (m²) người dùng gõ, gắn theo tầng như `ratioEntry`. */
  const [areaEntry, setAreaEntry] = useState<{ readonly floorId: string; readonly text: string } | null>(null);
  /** D1: ô "Căn rộng × dài (mm)" của tầng đang mở. */
  const [sizeEntry, setSizeEntry] = useState<(FlatSizeEntryState & { readonly floorId: string }) | null>(null);

  const sourceDpi = layerDocument?.sourceDpi ?? null;
  const ratioText = ratioEntry?.floorId === floorId ? ratioEntry.text : '';
  /** "1:100", "1/100" hoặc "100" → 100; chữ khác → `null`. */
  const ratioDenominator = useMemo<number | null>(() => {
    const match = /^\s*(?:1\s*[:/]\s*)?(\d+(?:[.,]\d+)?)\s*$/.exec(ratioText);
    const value = match?.[1] === undefined ? Number.NaN : Number(match[1].replace(',', '.'));

    return Number.isFinite(value) && value > 0 ? value : null;
  }, [ratioText]);
  const ratioEntryRatio = useMemo<MillimetresPerPixel | null>(
    () =>
      sourceDpi === null || ratioDenominator === null
        ? null
        : millimetresPerPixel(mmPerPxAt(ratioDenominator, sourceDpi)),
    [ratioDenominator, sourceDpi],
  );
  const areaText = areaEntry?.floorId === floorId ? areaEntry.text : '';
  const areaM2 = useMemo(() => parseFlatAreaM2(areaText), [areaText]);
  /** Diện tích căn ở tỷ lệ đã dựng: tổng các phòng; chưa có phòng thì hộp bao tường. */
  const builtAreaM2 = useMemo<number | null>(() => {
    if (layerDocument === undefined) {
      return null;
    }
    const rooms = outlinesAreaM2(layerDocument.layer.rooms.map((room) => room.outline));
    const box = planSizeAt(layerDocument, layerDocument.level.scaleMillimetresPerPixel ?? null);
    const area = rooms > 0 ? rooms : box === null ? 0 : (box.widthMm * box.heightMm) / 1_000_000;

    return area > 0 ? area : null;
  }, [layerDocument]);
  const areaEntryRatio = useMemo<MillimetresPerPixel | null>(() => {
    const built = layerDocument?.level.scaleMillimetresPerPixel;
    const value =
      areaM2 === null || builtAreaM2 === null || built === undefined
        ? null
        : mmPerPxFromFlatArea(areaM2, built, builtAreaM2);

    return value === null ? null : millimetresPerPixel(value);
  }, [areaM2, builtAreaM2, layerDocument?.level.scaleMillimetresPerPixel]);
  /** Cỡ căn ở tỷ lệ suy từ diện tích — để người dùng soi trước khi xác nhận (ví dụ ≈ 8,7 × 8,2 m). */
  const areaPlanSize = useMemo(() => planSizeAt(layerDocument, areaEntryRatio), [areaEntryRatio, layerDocument]);
  const sizeState: FlatSizeEntryState = sizeEntry?.floorId === floorId ? sizeEntry : EMPTY_SIZE_ENTRY;
  /** D1: tỷ lệ từ rộng × dài căn, đo trên hộp bao tường (mép ngoài hoặc tim tường). */
  const sizeEntryResult = useMemo(() => {
    const built = layerDocument?.level.scaleMillimetresPerPixel;
    if (layerDocument === undefined || built === undefined || built <= 0) {
      return null;
    }
    const box = wallBoxPx(
      layerDocument.layer.walls.map((wall) => ({
        x1: wall.centreline.start.x / built,
        y1: wall.centreline.start.y / built,
        x2: wall.centreline.end.x / built,
        y2: wall.centreline.end.y / built,
        thicknessPx: wall.thicknessMm / built,
      })),
      sizeState.isOuter,
    );
    return box === null
      ? null
      : ratioFromFlatSize(parseMm(sizeState.widthText), parseMm(sizeState.lengthText), box, sizeState.isSwapped);
  }, [layerDocument, sizeState]);
  const sizeEntryRatio = sizeEntryResult === null ? null : millimetresPerPixel(sizeEntryResult.mmPerPx);
  /** Tỷ lệ người dùng gõ thẳng (1:N, diện tích hoặc rộng × dài căn); các ô loại trừ nhau. */
  const typedRatio = ratioEntryRatio ?? areaEntryRatio ?? sizeEntryRatio;

  /** UX41 U01: gõ tỷ lệ ghi trên bản vẽ ("1:100"); chỉ có ô này khi N16 mang `sourceDpi`. */
  const onChangeDrawingRatio = useCallback(
    (text: string) => {
      setRatioEntry({ floorId, text });
      setAreaEntry(null);
      setSizeEntry(null);
      setApplyOutcome(null);
    },
    [floorId, setApplyOutcome],
  );

  /** UX-R4 U11: gõ diện tích căn (m²); ô 1:N bị xoá để chỉ một nguồn tỷ lệ. */
  const onChangeFlatArea = useCallback(
    (text: string) => {
      setAreaEntry({ floorId, text });
      setRatioEntry(null);
      setSizeEntry(null);
      setSuggestionFloorId(null);
      setApplyOutcome(null);
    },
    [floorId, setApplyOutcome, setSuggestionFloorId],
  );

  /** D1: sửa một phần ô rộng × dài; các ô tỷ lệ khác bị xoá để chỉ một nguồn. */
  const onChangeFlatSize = useCallback(
    (patch: Partial<FlatSizeEntryState>) => {
      setSizeEntry((current) => ({
        ...(current?.floorId === floorId ? current : EMPTY_SIZE_ENTRY),
        ...patch,
        floorId,
      }));
      setRatioEntry(null);
      setAreaEntry(null);
      setSuggestionFloorId(null);
      setApplyOutcome(null);
    },
    [floorId, setApplyOutcome, setSuggestionFloorId],
  );

  /** Một nguồn tỷ lệ khác vừa được chọn (hàng kích thước, đoạn kéo, thẻ gợi ý): bỏ ô 1:N và ô diện tích. */
  const clearRatioAndAreaEntries = useCallback(() => {
    setRatioEntry(null);
    setAreaEntry(null);
  }, []);

  return {
    sourceDpi,
    ratioText,
    ratioDenominator,
    ratioEntryRatio,
    areaText,
    areaM2,
    builtAreaM2,
    areaEntryRatio,
    areaPlanSize,
    sizeState,
    sizeEntryResult,
    typedRatio,
    onChangeDrawingRatio,
    onChangeFlatArea,
    onChangeFlatSize,
    clearRatioAndAreaEntries,
  };
}

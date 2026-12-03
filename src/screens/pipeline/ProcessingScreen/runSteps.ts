import { formatClockTime } from '@/lib/format/datetime';
import { getPipelineStages } from '@/lib/realtime/pipeline';

/** QA-11: mốc xong (hay hỏng) của từng bước một lượt N7b, theo thứ tự pipeline; bước chưa có mốc bị bỏ. */
export function stepTimesOf(
  stepEndedAt: Readonly<Record<string, string>> | undefined,
): { readonly label: string; readonly timeLabel: string }[] {
  return getPipelineStages().flatMap((stage) => {
    const endedAt = stepEndedAt?.[stage.id];
    return endedAt === undefined ? [] : [{ label: stage.label, timeLabel: formatClockTime(Date.parse(endedAt)) }];
  });
}

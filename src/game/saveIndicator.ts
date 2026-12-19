import { SAVE_KEY } from './constants';
import type { CloudSyncStatus } from '../net/worldTypes';

/** Tiny sidecar written only after the real local save succeeds. */
export const LAST_SAVED_AT_KEY = `${SAVE_KEY}:last-saved-at`;

export function readLastSavedAtMarker(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SAVED_AT_KEY);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.trunc(value) : null;
  } catch {
    return null;
  }
}

export function writeLastSavedAtMarker(savedAt: number): void {
  try {
    if (Number.isFinite(savedAt) && savedAt > 0) {
      localStorage.setItem(LAST_SAVED_AT_KEY, String(Math.trunc(savedAt)));
    }
  } catch {
    // The save itself already succeeded; the indicator is best-effort.
  }
}

export function cloudSyncLabelAr(status: CloudSyncStatus): string {
  switch (status) {
    case 'synced':
      return 'متزامن سحابيًا';
    case 'pending':
      return 'المزامنة قيد الانتظار';
    case 'local-only':
      return 'حفظ على الجهاز فقط';
    case 'failed':
      return 'فشل الحفظ السحابي';
  }
}

export function formatLastSaveAr(
  lastSavedAt: number | null | undefined,
  status: CloudSyncStatus,
  nowMs: number = Date.now()
): string {
  const sync = cloudSyncLabelAr(status);
  if (
    typeof lastSavedAt !== 'number' ||
    !Number.isFinite(lastSavedAt) ||
    lastSavedAt <= 0
  ) {
    return `آخر حفظ: غير مسجل بعد · ${sync}`;
  }
  const ageMs = Math.max(0, nowMs - lastSavedAt);
  const when =
    ageMs < 60_000
      ? 'قبل أقل من دقيقة'
      : ageMs < 3_600_000
        ? `قبل ${Math.floor(ageMs / 60_000)} دقيقة`
        : new Date(lastSavedAt).toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
          });
  return `آخر حفظ: ${when} · ${sync}`;
}

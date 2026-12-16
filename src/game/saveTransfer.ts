// V3.425 release/save-sync gate (ChatGPT+Instinct consultation):
// export/import envelope with checksum — a truncated or edited file
// is refused by name, never half-loaded or mixed with another shape.
import { SAVE_VERSION, TOTAL_CUBES } from './constants';
import type { PersistedSaveData } from './types';

export interface SaveTransferEnvelope {
  kind: 'noor-al-shaab-save';
  version: number;
  exportedAt: number;
  checksum: string;
  save: PersistedSaveData;
}

/** FNV-1a over the canonical save JSON (integrity, not secrecy). */
export function saveChecksum(saveJson: string): string {
  let h = 2166136261;
  for (let i = 0; i < saveJson.length; i++) {
    h = Math.imul(h ^ saveJson.charCodeAt(i), 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function buildSaveTransfer(
  save: PersistedSaveData,
  exportedAt: number
): SaveTransferEnvelope {
  return {
    kind: 'noor-al-shaab-save',
    version: save.version,
    exportedAt: Math.trunc(exportedAt),
    checksum: saveChecksum(JSON.stringify(save)),
    save,
  };
}

export type SaveTransferResult =
  | { ok: true; save: PersistedSaveData }
  | { ok: false; reasonAr: string };

export function parseSaveTransfer(text: string): SaveTransferResult {
  let parsed: Partial<SaveTransferEnvelope>;
  try {
    parsed = JSON.parse(text) as Partial<SaveTransferEnvelope>;
  } catch {
    return { ok: false, reasonAr: 'الملف مش حفظ نور الشعب — اترفض.' };
  }
  if (
    !parsed ||
    parsed.kind !== 'noor-al-shaab-save' ||
    typeof parsed.version !== 'number' ||
    typeof parsed.checksum !== 'string' ||
    !parsed.save ||
    typeof parsed.save !== 'object'
  ) {
    return { ok: false, reasonAr: 'الملف ناقص بيانات الحفظ — اترفض.' };
  }
  if (parsed.version > SAVE_VERSION) {
    return { ok: false, reasonAr: 'الحفظ من نسخة أحدث من اللعبة — حدّث الأول.' };
  }
  const save = parsed.save as PersistedSaveData;
  if (save.version !== parsed.version) {
    return { ok: false, reasonAr: 'إصدار الحفظ مش مطابق للملف — اترفض.' };
  }
  if (saveChecksum(JSON.stringify(save)) !== parsed.checksum) {
    return { ok: false, reasonAr: 'الحفظ اتعدّل أو اتقطع — اترفض ومفيش حاجة اتغيرت.' };
  }
  if (
    !Array.isArray(save.cubes) ||
    save.cubes.length !== TOTAL_CUBES ||
    !save.warehouse ||
    typeof save.gold !== 'number' ||
    (save.version === 3 &&
      (!Array.isArray(save.bridges) || !Array.isArray(save.systemNotices)))
  ) {
    return { ok: false, reasonAr: 'شكل الحفظ ناقص — اترفض.' };
  }
  return { ok: true, save };
}

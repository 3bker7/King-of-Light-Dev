import type { AwayReportData } from './types';

/** V3.2762: identity of one absence window. Late cloud/world
 *  setters used to re-set the same report after the player
 *  closed it, so «بينما كنت غائباً» returned with identical
 *  content. A dismissed signature stays closed; a genuinely
 *  later absence (different window) still shows. */
export function awayReportSignature(
  report: AwayReportData | null | undefined,
): string | null {
  if (!report) return null;
  return [
    report.elapsedSeconds,
    report.absence?.rawElapsedSeconds ?? '',
    report.absence?.goldDelta ?? '',
    report.populationDelta,
  ].join('|');
}

export function shouldShowAwayReport(
  report: AwayReportData | null | undefined,
  dismissedSignature: string | null,
): boolean {
  if (!report) return false;
  return awayReportSignature(report) !== dismissedSignature;
}

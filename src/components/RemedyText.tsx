// Actionable deep-links: renders a line's text with every named remedy as
// a DISTINCTIVELY COLOURED LINK (class `remedy-link`, one shared style in
// src/index.css). A tap jumps straight into that remedy's action via
// onExecute. Remedies whose label does not occur verbatim in the text are
// dropped by splitTextByRemedies, so a stale label can never render a link
// that lies about where it jumps.
import { REMEDY_LINK_CLASS, splitTextByRemedies } from '../game/remedies';
import type { AdvisorAction, Remedy } from '../game/types';
import { adviceAvailability } from './adviceAvailability';

interface RemedyTextProps {
  textAr: string;
  remedies: Remedy[];
  onExecute: (action: AdvisorAction) => void;
  /** AUD-11: locked remedies render as plain words + opening level,
   *  never as a tappable link to something the player cannot use. */
  playerLevel?: number;
  isDeveloper?: boolean;
}

export function RemedyText({
  textAr,
  remedies,
  onExecute,
  playerLevel = 99,
  isDeveloper = false,
}: RemedyTextProps) {
  if (!remedies || remedies.length === 0) {
    return <span>{textAr}</span>;
  }
  const segments = splitTextByRemedies(textAr, remedies);
  return (
    <span>
      {segments.map((seg, i) => {
        const availability = seg.remedy
          ? adviceAvailability(seg.remedy.action, playerLevel, isDeveloper)
          : null;
        if (seg.remedy && availability && !availability.available) {
          return (
            <span key={i}>
              {seg.text}{' '}
              <span className="font-extrabold text-[#8A5F12]">
                (الفتح في المستوى {availability.unlockLevel ?? ''})
              </span>
            </span>
          );
        }
        return seg.remedy ? (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExecute(seg.remedy!.action);
            }}
            className={REMEDY_LINK_CLASS}
          >
            {seg.text}
          </button>
        ) : (
          <span key={i}>{seg.text}</span>
        );
      })}
    </span>
  );
}

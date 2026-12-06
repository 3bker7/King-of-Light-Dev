// Actionable deep-links: renders a line's text with every named remedy as
// a DISTINCTIVELY COLOURED LINK (class `remedy-link`, one shared style in
// src/index.css). A tap jumps straight into that remedy's action via
// onExecute. Remedies whose label does not occur verbatim in the text are
// dropped by splitTextByRemedies, so a stale label can never render a link
// that lies about where it jumps.
import { REMEDY_LINK_CLASS, splitTextByRemedies } from '../game/remedies';
import type { AdvisorAction, Remedy } from '../game/types';

interface RemedyTextProps {
  textAr: string;
  remedies: Remedy[];
  onExecute: (action: AdvisorAction) => void;
}

export function RemedyText({ textAr, remedies, onExecute }: RemedyTextProps) {
  if (!remedies || remedies.length === 0) {
    return <span>{textAr}</span>;
  }
  const segments = splitTextByRemedies(textAr, remedies);
  return (
    <span>
      {segments.map((seg, i) =>
        seg.remedy ? (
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
        )
      )}
    </span>
  );
}

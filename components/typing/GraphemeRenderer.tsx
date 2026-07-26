import { cn } from '@/lib/utils';
import {
  getEquivalentKhmerUnitStatuses,
  splitKhmerUnits,
} from '@/lib/khmer-units';
import { GraphemeStatus } from '@/types/typing';
import type { IndicateTypos } from '@/types/settings';

interface GraphemeRendererProps {
  grapheme: string;
  status: GraphemeStatus;
  isCurrent?: boolean;
  typed?: string | null;
  blindMode?: boolean;
  indicateTypos?: IndicateTypos;
}

const SPACE = ' ';
const ZWSP = '​';

function resolveDisplayStatus(
  status: GraphemeStatus,
  blindMode: boolean,
): GraphemeStatus {
  if (blindMode && (status === 'incorrect' || status === 'extra')) {
    return 'pending';
  }
  return status;
}

export function GraphemeRenderer({
  grapheme,
  status,
  isCurrent,
  typed,
  blindMode = false,
  indicateTypos = 'underline',
}: GraphemeRendererProps) {
  const displayStatus = resolveDisplayStatus(status, blindMode);
  const hideTypoDecoration = indicateTypos === 'off';
  const isSpace = grapheme === SPACE || grapheme === ZWSP;

  if (isSpace) {
    const className = cn(
      displayStatus === 'correct' && 'grapheme-correct',
      displayStatus === 'incorrect' && 'grapheme-incorrect',
      displayStatus === 'extra' && 'grapheme-extra',
      displayStatus === 'typing' && 'grapheme-typing',
      displayStatus === 'pending' && (isCurrent ? 'grapheme-current' : 'grapheme-pending'),
      hideTypoDecoration && displayStatus === 'incorrect' && 'grapheme-no-typo-hint',
      hideTypoDecoration && displayStatus === 'extra' && 'grapheme-no-typo-hint',
    );
    return (
      <span className={className} data-status={status} style={{ display: 'inline-block', minWidth: '0.5em' }}>
        {displayStatus === 'incorrect' && !blindMode ? '·' : ' '}
      </span>
    );
  }

  if (displayStatus === 'typing' && typed !== undefined && typed !== null) {
    const units = splitKhmerUnits(grapheme);
    const statuses = getEquivalentKhmerUnitStatuses(grapheme, typed);
    return (
      <span data-status="typing">
        {units.map((unit, i) => (
          <span
            key={i}
            className={statuses[i] === 'correct' ? 'grapheme-correct' : 'grapheme-pending'}
          >
            {unit}
          </span>
        ))}
      </span>
    );
  }

  const className = cn(
    displayStatus === 'correct' && 'grapheme-correct',
    displayStatus === 'incorrect' && 'grapheme-incorrect',
    displayStatus === 'extra' && 'grapheme-extra',
    displayStatus === 'typing' && 'grapheme-typing',
    displayStatus === 'pending' && (isCurrent ? 'grapheme-current' : 'grapheme-pending'),
    hideTypoDecoration && displayStatus === 'incorrect' && 'grapheme-no-typo-hint',
    hideTypoDecoration && displayStatus === 'extra' && 'grapheme-no-typo-hint',
  );

  return (
    <span className={className} data-status={status}>
      {grapheme}
    </span>
  );
}

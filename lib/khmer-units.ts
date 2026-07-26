const COENG = '\u17D2';
const TA = '\u178F';
const DA = '\u178A';
const COENG_TA = `${COENG}${TA}`;
const COENG_DA = `${COENG}${DA}`;

export type KhmerUnitStatus = 'correct' | 'pending';

/** Keep a COENG marker and its consonant together for progress rendering. */
export function splitKhmerUnits(text: string): string[] {
  const units: string[] = [];
  const chars = [...text];

  for (let index = 0; index < chars.length; index++) {
    if (chars[index] === COENG && index + 1 < chars.length) {
      units.push(chars[index] + chars[index + 1]);
      index++;
    } else {
      units.push(chars[index]);
    }
  }
  return units;
}

function equivalentUnitKey(unit: string): string {
  return unit === COENG_DA ? COENG_TA : unit;
}

function unitPool(text: string): Map<string, number> {
  const pool = new Map<string, number>();
  for (const unit of splitKhmerUnits(text)) {
    const key = equivalentUnitKey(unit);
    pool.set(key, (pool.get(key) ?? 0) + 1);
  }
  return pool;
}

function consume(pool: Map<string, number>, unit: string): boolean {
  const key = equivalentUnitKey(unit);
  const available = pool.get(key) ?? 0;
  if (available === 0) return false;
  pool.set(key, available - 1);
  return true;
}

/** Remove typed units while preserving the target spelling of what remains. */
export function subtractEquivalentKhmerUnits(target: string, typed: string): string {
  const typedUnits = unitPool(typed);
  return splitKhmerUnits(target)
    .map((unit) => {
      if (consume(typedUnits, unit)) return '';
      if (unit.startsWith(COENG) && consume(typedUnits, COENG)) {
        return unit.slice(COENG.length);
      }
      return unit;
    })
    .join('');
}

/** Resolve per-unit progress with COENG TA/DA treated as equivalent. */
export function getEquivalentKhmerUnitStatuses(
  target: string,
  typed: string | null | undefined,
): KhmerUnitStatus[] {
  const targetUnits = splitKhmerUnits(target);
  if (!typed) return targetUnits.map(() => 'pending');

  const typedUnits = unitPool(typed);
  return targetUnits.map((unit) => (
    consume(typedUnits, unit) ? 'correct' : 'pending'
  ));
}

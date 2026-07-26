// NiDA Khmer Unicode keyboard layout — reverse and forward mappings.
// Independently maintained against the MIT Khmer Unicode for macOS layout and
// Khmer Software Initiative typing guides. See THIRD_PARTY_NOTICES.md.
import { subtractEquivalentKhmerUnits } from '@/lib/khmer-units';

export type KeyModifier = 'shift' | 'altgr' | null;

export interface KeyPress {
  khmer: string;
  key: string;
  modifier: KeyModifier;
  label: string; // e.g. "K", "Shift+J", "AltGr+E"
}

export interface NidaBinding {
  output: string;
  key: string;
  modifier: KeyModifier;
}

// Physical key display names for labels
const KEY_NAME: Record<string, string> = {
  'space': 'Space',
  '`': '`',
  '-': '-',
  '=': '=',
  '[': '[',
  ']': ']',
  '\\': '\\',
  ';': ';',
  "'": "'",
  ',': ',',
  '.': '.',
  '/': '/',
};

function keyName(key: string): string {
  return KEY_NAME[key] ?? key.toUpperCase();
}

function makeLabel(key: string, modifier: KeyModifier): string {
  const k = keyName(key);
  if (modifier === 'shift') return `Shift+${k}`;
  if (modifier === 'altgr') return `AltGr+${k}`;
  return k;
}

// Reverse map: single Unicode char → NiDA key position.
// Multi-char shortcuts (ាំ, េះ, ោះ, ុំ, ុះ) are intentionally omitted;
// each component char has its own entry.
const NIDA_SINGLE_CHARACTER_MAP: Record<string, { key: string; modifier: KeyModifier }> = {
  // ── Q row ─────────────────────────────────────────────────────────────────
  'ឆ': { key: 'q', modifier: null },
  'ឈ': { key: 'q', modifier: 'shift' },
  'ៜ': { key: 'q', modifier: 'altgr' },
  'ឹ': { key: 'w', modifier: null },
  'ឺ': { key: 'w', modifier: 'shift' },
  '៝': { key: 'w', modifier: 'altgr' },
  'េ': { key: 'e', modifier: null },
  'ែ': { key: 'e', modifier: 'shift' },
  'ឯ': { key: 'e', modifier: 'altgr' },
  'រ': { key: 'r', modifier: null },
  'ឬ': { key: 'r', modifier: 'shift' },
  'ឫ': { key: 'r', modifier: 'altgr' },
  'ត': { key: 't', modifier: null },
  'ទ': { key: 't', modifier: 'shift' },
  'ឨ': { key: 't', modifier: 'altgr' },
  'យ': { key: 'y', modifier: null },
  'ួ': { key: 'y', modifier: 'shift' },
  'ុ': { key: 'u', modifier: null },
  'ូ': { key: 'u', modifier: 'shift' },
  'ិ': { key: 'i', modifier: null },
  'ី': { key: 'i', modifier: 'shift' },
  'ឦ': { key: 'i', modifier: 'altgr' },
  'ោ': { key: 'o', modifier: null },
  'ៅ': { key: 'o', modifier: 'shift' },
  'ឱ': { key: 'o', modifier: 'altgr' },
  'ផ': { key: 'p', modifier: null },
  'ភ': { key: 'p', modifier: 'shift' },
  'ឰ': { key: 'p', modifier: 'altgr' },
  'ៀ': { key: '[', modifier: null },
  'ឿ': { key: '[', modifier: 'shift' },
  'ឩ': { key: '[', modifier: 'altgr' },
  'ឪ': { key: ']', modifier: null },
  'ឧ': { key: ']', modifier: 'shift' },
  'ឳ': { key: ']', modifier: 'altgr' },
  'ឮ': { key: '\\', modifier: null },
  'ឭ': { key: '\\', modifier: 'shift' },
  // ── A row (home row) ───────────────────────────────────────────────────────
  'ា': { key: 'a', modifier: null },
  'ស': { key: 's', modifier: null },
  'ៃ': { key: 's', modifier: 'shift' },
  'ដ': { key: 'd', modifier: null },
  'ឌ': { key: 'd', modifier: 'shift' },
  'ថ': { key: 'f', modifier: null },
  'ធ': { key: 'f', modifier: 'shift' },
  'ង': { key: 'g', modifier: null },
  'អ': { key: 'g', modifier: 'shift' },
  'ហ': { key: 'h', modifier: null },
  'ះ': { key: 'h', modifier: 'shift' },
  '្': { key: 'j', modifier: null },     // COENG (U+17D2) — subscript marker
  'ញ': { key: 'j', modifier: 'shift' },
  'ក': { key: 'k', modifier: null },
  'គ': { key: 'k', modifier: 'shift' },
  'ឝ': { key: 'k', modifier: 'altgr' },
  'ល': { key: 'l', modifier: null },
  'ឡ': { key: 'l', modifier: 'shift' },
  'ើ': { key: ';', modifier: null },
  // `;` shift = ោះ (2-char shortcut) — ោ is O, ះ is Shift+H; no single-char entry needed
  '់': { key: "'", modifier: null },
  '៉': { key: "'", modifier: 'shift' },
  'ៈ': { key: "'", modifier: 'altgr' },
  // ── Z row ─────────────────────────────────────────────────────────────────
  'ឋ': { key: 'z', modifier: null },
  'ឍ': { key: 'z', modifier: 'shift' },
  'ខ': { key: 'x', modifier: null },
  'ឃ': { key: 'x', modifier: 'shift' },
  'ច': { key: 'c', modifier: null },
  'ជ': { key: 'c', modifier: 'shift' },
  'វ': { key: 'v', modifier: null },
  'ប': { key: 'b', modifier: null },
  'ព': { key: 'b', modifier: 'shift' },
  'ឞ': { key: 'b', modifier: 'altgr' },
  'ន': { key: 'n', modifier: null },
  'ណ': { key: 'n', modifier: 'shift' },
  'ម': { key: 'm', modifier: null },
  'ំ': { key: 'm', modifier: 'shift' },   // Nikahit (U+17C6)
  '។': { key: '.', modifier: null },
  '៕': { key: '.', modifier: 'shift' },
  '៊': { key: '/', modifier: null },
  // ── Number row ────────────────────────────────────────────────────────────
  '«': { key: '`', modifier: null },
  '»': { key: '`', modifier: 'shift' },
  '១': { key: '1', modifier: null },
  '២': { key: '2', modifier: null },
  'ៗ': { key: '2', modifier: 'shift' },
  '៣': { key: '3', modifier: null },
  '៤': { key: '4', modifier: null },
  '៛': { key: '4', modifier: 'shift' },
  '៥': { key: '5', modifier: null },
  '៦': { key: '6', modifier: null },
  '៍': { key: '6', modifier: 'shift' },
  '៧': { key: '7', modifier: null },
  '័': { key: '7', modifier: 'shift' },
  '៨': { key: '8', modifier: null },
  '៏': { key: '8', modifier: 'shift' },
  '៩': { key: '9', modifier: null },
  '០': { key: '0', modifier: null },
  'ឥ': { key: '-', modifier: null },
  '៌': { key: '-', modifier: 'shift' },
  'ឲ': { key: '=', modifier: null },
  '៑': { key: '3', modifier: 'altgr' },
  '៙': { key: '6', modifier: 'altgr' },
  '៚': { key: '7', modifier: 'altgr' },
  '៎': { key: '=', modifier: 'altgr' },
  '៖': { key: ';', modifier: 'altgr' },
};

/**
 * Complete output bindings used by the NiDA typing guide. Multi-codepoint
 * shortcuts must participate in planning before their individual characters.
 */
export const NIDA_BINDINGS: readonly NidaBinding[] = [
  ...Object.entries(NIDA_SINGLE_CHARACTER_MAP).map(([output, binding]) => ({ output, ...binding })),
  { output: 'ាំ', key: 'a', modifier: 'shift' },
  { output: 'េះ', key: 'v', modifier: 'shift' },
  { output: 'ោះ', key: ';', modifier: 'shift' },
  { output: 'ុំ', key: ',', modifier: null },
  { output: 'ុះ', key: ',', modifier: 'shift' },
  { output: '\u200B', key: 'space', modifier: null },
  { output: ' ', key: 'space', modifier: 'shift' },
  { output: '!', key: '1', modifier: 'shift' },
  { output: '"', key: '3', modifier: 'shift' },
  { output: '%', key: '5', modifier: 'shift' },
  { output: '(', key: '9', modifier: 'shift' },
  { output: ')', key: '0', modifier: 'shift' },
  { output: '?', key: '/', modifier: 'shift' },
];

export const NIDA_MAP: Record<string, { key: string; modifier: KeyModifier }> =
  Object.fromEntries(NIDA_BINDINGS.map(({ output, key, modifier }) => [
    output,
    { key, modifier },
  ]));

const DISPLAY_KEYS = [
  '`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=',
  'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\',
  'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'",
  'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'space',
] as const;

// Derive visual legends from the same binding table used by key planning.
export const KEY_CHARS: Record<string, { base: string; shift?: string }> =
  Object.fromEntries(DISPLAY_KEYS.map((key) => {
    const base = NIDA_BINDINGS.find(
      (binding) => binding.key === key && binding.modifier === null,
    )?.output ?? key;
    const shift = NIDA_BINDINGS.find(
      (binding) => binding.key === key && binding.modifier === 'shift',
    )?.output;
    return [key, shift ? { base, shift } : { base }];
  }));

// Physical keyboard row layout (key identifiers)
export const KEYBOARD_ROWS: string[][] = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

interface PlannedKeys {
  presses: KeyPress[];
  unmapped: number;
}

function betterPlan(candidate: PlannedKeys, current: PlannedKeys | undefined): boolean {
  if (!current) return true;
  if (candidate.unmapped !== current.unmapped) return candidate.unmapped < current.unmapped;
  return candidate.presses.length < current.presses.length;
}

// Decompose a grapheme cluster into the shortest complete NiDA key sequence.
export function decomposeCluster(cluster: string): KeyPress[] {
  const chars = Array.from(cluster);
  const plans: Array<PlannedKeys | undefined> = new Array(chars.length + 1);
  plans[chars.length] = { presses: [], unmapped: 0 };

  for (let index = chars.length - 1; index >= 0; index--) {
    const skipped = plans[index + 1]!;
    let best: PlannedKeys = {
      presses: skipped.presses,
      unmapped: skipped.unmapped + 1,
    };

    for (const binding of NIDA_BINDINGS) {
      const outputChars = Array.from(binding.output);
      if (outputChars.length > chars.length - index) continue;
      const matches = outputChars.every((char, offset) => chars[index + offset] === char);
      if (!matches) continue;

      const rest = plans[index + outputChars.length];
      if (!rest) continue;
      const candidate: PlannedKeys = {
        presses: [
          {
            khmer: binding.output,
            key: binding.key,
            modifier: binding.modifier,
            label: makeLabel(binding.key, binding.modifier),
          },
          ...rest.presses,
        ],
        unmapped: rest.unmapped,
      };
      if (betterPlan(candidate, best)) best = candidate;
    }
    plans[index] = best;
  }

  return plans[0]?.presses ?? [];
}

export function getRemainingKeyPresses(
  target: string,
  typedSoFar = '',
): KeyPress[] {
  return decomposeCluster(subtractEquivalentKhmerUnits(target, typedSoFar));
}

// Return a Set of 'modifier+key' strings for a cluster, used to highlight keys.
// Format: 'none+q', 'shift+k', 'altgr+e'
export function clusterToKeySet(cluster: string, typedSoFar = ''): Set<string> {
  const set = new Set<string>();
  for (const { key, modifier } of getRemainingKeyPresses(cluster, typedSoFar)) {
    set.add(`${modifier ?? 'none'}+${key}`);
  }
  return set;
}

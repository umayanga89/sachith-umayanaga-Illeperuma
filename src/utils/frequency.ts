export const FM_MIN_MHZ = 76.0;
export const FM_MAX_MHZ = 108.0;
export const FM_STEP_MHZ = 0.1;
export const DEFAULT_FREQUENCY = '98.5';

export interface PresetStation {
  frequency: string;
  name: string;
  nameSi: string;
  regionLabel: string;
}

export const PRESET_STATIONS: PresetStation[] = [
  {
    frequency: '88.0',
    name: 'Open Lounge',
    nameSi: 'නිදහස් කතාබහ',
    regionLabel: 'Public Band',
  },
  {
    frequency: '94.5',
    name: 'Colombo Hub',
    nameSi: 'කොළඹ හමුව',
    regionLabel: 'Community',
  },
  {
    frequency: '98.5',
    name: 'Free Talk',
    nameSi: 'සාමාන්‍ය නාලිකාව',
    regionLabel: 'Main Channel',
  },
  {
    frequency: '102.3',
    name: 'Night Drive',
    nameSi: 'රාත්‍රී සංවාද',
    regionLabel: 'Late Hours',
  },
  {
    frequency: '106.8',
    name: 'Global Relay',
    nameSi: 'ලෝක හඬ',
    regionLabel: 'Open Relay',
  },
];

/**
 * Clamps and snaps a frequency value to the nearest 0.1 MHz step within [76.0, 108.0].
 */
export function normalizeFrequency(input: number | string): string {
  const numeric = typeof input === 'string' ? Number.parseFloat(input.trim()) : input;
  if (!Number.isFinite(numeric)) {
    return DEFAULT_FREQUENCY;
  }
  const clamped = Math.min(FM_MAX_MHZ, Math.max(FM_MIN_MHZ, numeric));
  const tenths = Math.round(clamped * 10);
  return (tenths / 10).toFixed(1);
}

/**
 * Validates whether a raw user string represents a valid FM frequency within range.
 */
export function isValidFrequencyInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^\d{2,3}(\.\d{1,2})?$/.test(trimmed)) {
    return false;
  }
  const val = Number.parseFloat(trimmed);
  return Number.isFinite(val) && val >= FM_MIN_MHZ && val <= FM_MAX_MHZ;
}

/**
 * Steps a frequency up or down by delta * 0.1 MHz, clamping at bounds.
 */
export function stepFrequency(currentFreq: string, steps: number): string {
  const currentTenths = Math.round(Number.parseFloat(normalizeFrequency(currentFreq)) * 10);
  const nextTenths = Math.min(
    Math.round(FM_MAX_MHZ * 10),
    Math.max(Math.round(FM_MIN_MHZ * 10), currentTenths + Math.round(steps)),
  );
  return (nextTenths / 10).toFixed(1);
}

/**
 * Converts a frequency to a 0..100 percentage position along the FM scale bar.
 */
export function frequencyToPercent(freq: string): number {
  const val = Number.parseFloat(normalizeFrequency(freq));
  const pct = ((val - FM_MIN_MHZ) / (FM_MAX_MHZ - FM_MIN_MHZ)) * 100;
  return Math.min(100, Math.max(0, Number(pct.toFixed(2))));
}

/**
 * Parses an initial frequency from a URL query string (?freq=101.3).
 */
export function parseFrequencyFromSearch(search: string): string {
  const params = new URLSearchParams(search);
  const raw = params.get('freq');
  if (!raw || !isValidFrequencyInput(raw)) {
    return DEFAULT_FREQUENCY;
  }
  return normalizeFrequency(raw);
}

/**
 * Finds the next active frequency above the current one (wrapping around).
 */
export function findNextActiveFrequency(
  currentFreq: string,
  activeFrequencies: string[],
): string | null {
  if (activeFrequencies.length === 0) {
    return null;
  }
  const normalizedCurrent = normalizeFrequency(currentFreq);
  const sorted = [...new Set(activeFrequencies.map((f) => normalizeFrequency(f)))].sort(
    (a, b) => Number.parseFloat(a) - Number.parseFloat(b),
  );
  const higher = sorted.find(
    (f) => Number.parseFloat(f) > Number.parseFloat(normalizedCurrent),
  );
  if (higher) {
    return higher;
  }
  return sorted[0] === normalizedCurrent && sorted.length === 1 ? null : sorted[0];
}

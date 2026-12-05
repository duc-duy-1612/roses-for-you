export type ExperienceStage = 'envelope' | 'vortex' | 'name' | 'flower';

export interface StageTimings {
  /** Initial convergence duration from scattered cloud to envelope (seconds) */
  envelopeIntroDuration: number;
  /** Duration of vortex ignition, peak spin, and horizontal unwind before name forms (seconds) */
  vortexDuration: number;
  /** Duration of centered hero name display before blooming into flower (seconds) */
  nameHoldDuration: number;
  /** Duration of staggered botanical unfolding into the 3D rose (seconds) */
  flowerBloomDuration: number;
}

export const STAGE_TIMINGS: StageTimings = {
  envelopeIntroDuration: 1.35,
  vortexDuration: 3.45,
  nameHoldDuration: 3.75,
  flowerBloomDuration: 1.95,
};

export interface ExperienceContent {
  envelopeTitle: string;
  openCta: string;
  recipientName: string;
  dedicationSubtitle: string;
  rotateHint: string;
  readNoteCta: string;
  noteLines: string[];
  noteClosing: string;
}

const DEFAULT_NOTE_LINES: string[] = [
  'In a sky full of fleeting stars,',
  'you are the quiet light my heart always finds.',
  'Every moment with you feels like a gentle melody',
  'I never want to end.',
];

function sanitizeParam(raw: string | null, maxLen: number): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Resolves display copy with optional URL query personalization:
 *   ?to=Anna&sub=Forever+Yours&note=Line+one|Line+two
 */
export function resolveExperienceContent(): ExperienceContent {
  let recipientName = 'My Love';
  let dedicationSubtitle = 'ONLY FOR YOU';
  let noteLines = DEFAULT_NOTE_LINES;

  if (typeof window !== 'undefined' && window.location.search) {
    const params = new URLSearchParams(window.location.search);
    const customTo = sanitizeParam(params.get('to'), 28);
    const customSub = sanitizeParam(params.get('sub'), 36);
    const customNote = params.get('note');

    if (customTo) recipientName = customTo;
    if (customSub) dedicationSubtitle = customSub.toUpperCase();
    if (customNote && customNote.trim().length > 0) {
      const parsed = customNote
        .split(/\||\n/)
        .map((line) => line.trim().slice(0, 96))
        .filter(Boolean)
        .slice(0, 6);
      if (parsed.length > 0) {
        noteLines = parsed;
      }
    }
  }

  return {
    envelopeTitle: 'For You',
    openCta: 'CLICK TO OPEN',
    recipientName,
    dedicationSubtitle,
    rotateHint: 'DRAG TO ROTATE · SCROLL TO ZOOM',
    readNoteCta: 'READ MY NOTE',
    noteLines,
    noteClosing: 'Forever Yours',
  };
}

export const EXPERIENCE_CONTENT: ExperienceContent = resolveExperienceContent();

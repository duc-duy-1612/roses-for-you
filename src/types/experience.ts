export type ExperienceStage = 'envelope' | 'vortex' | 'name' | 'flower' | 'heart';

export interface StageTimings {
  envelopeIntroDuration: number;
  vortexDuration: number;
  nameHoldDuration: number;
  flowerBloomDuration: number;
  heartMorphDuration: number;
}

export const STAGE_TIMINGS: StageTimings = {
  envelopeIntroDuration: 1.35,
  vortexDuration: 3.45,
  nameHoldDuration: 3.75,
  flowerBloomDuration: 1.95,
  heartMorphDuration: 1.55,
};

export interface ExperienceContent {
  envelopeTitle: string;
  openCta: string;
  recipientName: string;
  dedicationSubtitle: string;
  wishSubtitle: string;
  rotateHint: string;
  readNoteCta: string;
  sendWishCta: string;
  backToRoseCta: string;
  noteLines: string[];
  noteClosing: string;
  photoUrl: string | null;
  openCreatorOnLoad: boolean;
}

export const DEFAULT_NOTE_LINES: string[] = [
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

export function sanitizePhotoUrl(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return null;
  if (trimmed.startsWith('https://') || trimmed.startsWith('./')) {
    return trimmed;
  }
  return null;
}

/**
 * Resolves display copy & optional personalization from URL query parameters:
 *   ?to=Anna&sub=Forever+Yours&note=Line+1|Line+2&img=https://...&create=1
 */
export function resolveExperienceContent(): ExperienceContent {
  let recipientName = 'My Love';
  let dedicationSubtitle = 'ONLY FOR YOU';
  let noteLines = DEFAULT_NOTE_LINES;
  let photoUrl: string | null = null;
  let openCreatorOnLoad = false;

  if (typeof window !== 'undefined' && window.location.search) {
    const params = new URLSearchParams(window.location.search);
    const customTo = sanitizeParam(params.get('to'), 28);
    const customSub = sanitizeParam(params.get('sub'), 36);
    const customNote = params.get('note');
    photoUrl = sanitizePhotoUrl(params.get('img'));
    openCreatorOnLoad = params.get('create') === '1' || params.get('create') === 'true';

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
    wishSubtitle: 'MAKE A WISH',
    rotateHint: 'DRAG TO ROTATE · SCROLL OR DOUBLE-TAP TO ZOOM',
    readNoteCta: 'READ MY NOTE',
    sendWishCta: 'SEND A WISH',
    backToRoseCta: 'BACK TO ROSE',
    noteLines,
    noteClosing: 'Forever Yours',
    photoUrl,
    openCreatorOnLoad,
  };
}

export const EXPERIENCE_CONTENT: ExperienceContent = resolveExperienceContent();

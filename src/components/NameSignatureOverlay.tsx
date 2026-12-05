import type { ExperienceContent, ExperienceStage } from '../types/experience';

interface NameSignatureOverlayProps {
  stage: ExperienceStage;
  content: ExperienceContent;
  hasDraggedFlower: boolean;
  onOpenNote: () => void;
}

export function NameSignatureOverlay({
  stage,
  content,
  hasDraggedFlower,
  onOpenNote,
}: NameSignatureOverlayProps) {
  const modeClass =
    stage === 'name'
      ? 'mode-hero'
      : stage === 'flower'
        ? 'mode-flower'
        : '';

  const isVisible = stage === 'name' || stage === 'flower';
  const isFlower = stage === 'flower';

  return (
    <>
      <div className="signature-layer" aria-hidden={!isVisible}>
        <div className={`signature-stack ${modeClass}`}>
          <p className="signature-subtitle">{content.dedicationSubtitle}</p>
          <p className="signature-name">{content.recipientName}</p>
        </div>
      </div>

      <div className={`flower-footer-actions ${isFlower ? 'is-visible' : ''}`}>
        <button
          type="button"
          className="note-trigger-pill"
          onClick={onOpenNote}
          tabIndex={isFlower ? 0 : -1}
          aria-hidden={!isFlower}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <polyline points="3 7 12 13 21 7" />
          </svg>
          <span>{content.readNoteCta}</span>
        </button>

        <p
          className={`rotate-hint ${isFlower ? 'is-visible' : ''} ${
            hasDraggedFlower ? 'is-dimmed' : ''
          }`}
          aria-hidden={!isFlower}
        >
          {content.rotateHint}
        </p>
      </div>
    </>
  );
}

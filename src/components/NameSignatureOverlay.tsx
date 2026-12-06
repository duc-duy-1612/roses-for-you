import type { ExperienceContent, ExperienceStage } from '../types/experience';

interface NameSignatureOverlayProps {
  stage: ExperienceStage;
  content: ExperienceContent;
  hasDraggedFlower: boolean;
  onOpenNote: () => void;
  onToggleWishHeart: () => void;
}

export function NameSignatureOverlay({
  stage,
  content,
  hasDraggedFlower,
  onOpenNote,
  onToggleWishHeart,
}: NameSignatureOverlayProps) {
  const isShowcase = stage === 'flower' || stage === 'heart';
  const isHeart = stage === 'heart';

  const modeClass =
    stage === 'name'
      ? 'mode-hero'
      : isShowcase
        ? 'mode-flower'
        : '';

  const isVisible = stage === 'name' || isShowcase;

  return (
    <>
      <div className="signature-layer" aria-hidden={!isVisible}>
        <div className={`signature-stack ${modeClass}`}>
          <p className="signature-subtitle">
            {isHeart ? content.wishSubtitle : content.dedicationSubtitle}
          </p>
          <p className="signature-name">{content.recipientName}</p>
        </div>
      </div>

      <div className={`flower-footer-actions ${isShowcase ? 'is-visible' : ''}`}>
        <div className="flower-action-row">
          <button
            type="button"
            className="note-trigger-pill"
            onClick={onOpenNote}
            tabIndex={isShowcase ? 0 : -1}
            aria-hidden={!isShowcase}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <polyline points="3 7 12 13 21 7" />
            </svg>
            <span>{content.readNoteCta}</span>
          </button>

          <button
            type="button"
            className={`note-trigger-pill wish-trigger-pill ${isHeart ? 'is-heart-active' : ''}`}
            onClick={onToggleWishHeart}
            tabIndex={isShowcase ? 0 : -1}
            aria-hidden={!isShowcase}
            aria-pressed={isHeart}
          >
            {isHeart ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            )}
            <span>{isHeart ? content.backToRoseCta : content.sendWishCta}</span>
          </button>
        </div>

        <p
          className={`rotate-hint ${isShowcase ? 'is-visible' : ''} ${
            hasDraggedFlower ? 'is-dimmed' : ''
          }`}
          aria-hidden={!isShowcase}
        >
          {content.rotateHint}
        </p>
      </div>
    </>
  );
}

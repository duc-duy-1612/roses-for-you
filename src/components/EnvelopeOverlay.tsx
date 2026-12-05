import { EXPERIENCE_CONTENT } from '../types/experience';

interface EnvelopeOverlayProps {
  visible: boolean;
  exiting: boolean;
  onOpen: () => void;
}

export function EnvelopeOverlay({ visible, exiting, onOpen }: EnvelopeOverlayProps) {
  const stateClass = exiting ? 'is-exiting' : visible ? 'is-visible' : '';

  return (
    <div className={`envelope-overlay ${stateClass}`} aria-hidden={!visible}>
      <button
        type="button"
        className="envelope-hit-zone"
        onClick={onOpen}
        tabIndex={visible ? 0 : -1}
        aria-label="Open letter for you"
      >
        <h1 className="envelope-title">{EXPERIENCE_CONTENT.envelopeTitle}</h1>
      </button>

      <div className="envelope-cta-wrapper">
        <button
          type="button"
          className="envelope-cta-pill"
          onClick={onOpen}
          tabIndex={visible ? 0 : -1}
        >
          {EXPERIENCE_CONTENT.openCta}
        </button>
      </div>
    </div>
  );
}

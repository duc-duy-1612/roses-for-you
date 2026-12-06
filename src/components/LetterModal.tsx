import { useEffect, useRef } from 'react';
import type { ExperienceContent } from '../types/experience';

interface LetterModalProps {
  open: boolean;
  content: ExperienceContent;
  onClose: () => void;
}

export function LetterModal({ open, content, onClose }: LetterModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="letter-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="letter-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="letter-modal-heading"
      >
        {content.photoUrl ? (
          <div className="letter-modal-photo-frame">
            <img
              src={content.photoUrl}
              alt={`Memory photo for ${content.recipientName}`}
              className="letter-modal-photo"
              loading="lazy"
            />
          </div>
        ) : (
          <div className="letter-modal-seal" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
        )}

        <p className="letter-modal-kicker">{content.dedicationSubtitle}</p>
        <h2 id="letter-modal-heading" className="letter-modal-salutation">
          Dearest {content.recipientName},
        </h2>

        <div className="letter-modal-body">
          {content.noteLines.map((line, index) => (
            <p
              key={index}
              className="letter-modal-line"
              style={{ animationDelay: `${0.18 + index * 0.16}s` }}
            >
              {line}
            </p>
          ))}
        </div>

        <p className="letter-modal-closing">{content.noteClosing}</p>

        <button
          ref={closeBtnRef}
          type="button"
          className="letter-modal-close"
          onClick={onClose}
        >
          Back to Rose
        </button>
      </div>
    </div>
  );
}

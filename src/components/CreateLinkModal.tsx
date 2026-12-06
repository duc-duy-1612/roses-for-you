import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_NOTE_LINES,
  sanitizePhotoUrl,
  type ExperienceContent,
} from '../types/experience';

interface CreateLinkModalProps {
  open: boolean;
  currentContent: ExperienceContent;
  onApplyPreview: (next: {
    recipientName: string;
    dedicationSubtitle: string;
    noteLines: string[];
    photoUrl: string | null;
  }) => void;
  onClose: () => void;
}

export function CreateLinkModal({
  open,
  currentContent,
  onApplyPreview,
  onClose,
}: CreateLinkModalProps) {
  const [recipient, setRecipient] = useState(currentContent.recipientName);
  const [subtitle, setSubtitle] = useState(currentContent.dedicationSubtitle);
  const [noteText, setNoteText] = useState(currentContent.noteLines.join('\n'));
  const [photoInput, setPhotoInput] = useState(currentContent.photoUrl ?? '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    const cleanTo = recipient.trim();
    const cleanSub = subtitle.trim();
    const cleanLines = noteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 6);
    const cleanPhoto = sanitizePhotoUrl(photoInput);

    if (cleanTo && cleanTo !== 'My Love') params.set('to', cleanTo);
    if (cleanSub && cleanSub.toUpperCase() !== 'ONLY FOR YOU') params.set('sub', cleanSub);
    if (cleanLines.length > 0 && cleanLines.join('|') !== DEFAULT_NOTE_LINES.join('|')) {
      params.set('note', cleanLines.join('|'));
    }
    if (cleanPhoto) params.set('img', cleanPhoto);

    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }, [noteText, photoInput, recipient, subtitle]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback selection handled via readonly input
    }
  };

  const handlePreview = () => {
    const cleanLines = noteText
      .split(/\r?\n/)
      .map((l) => l.trim().slice(0, 96))
      .filter(Boolean)
      .slice(0, 6);

    onApplyPreview({
      recipientName: recipient.trim().slice(0, 28) || 'My Love',
      dedicationSubtitle: (subtitle.trim().slice(0, 36) || 'ONLY FOR YOU').toUpperCase(),
      noteLines: cleanLines.length > 0 ? cleanLines : DEFAULT_NOTE_LINES,
      photoUrl: sanitizePhotoUrl(photoInput),
    });
    onClose();
  };

  return (
    <div
      className="letter-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="letter-modal-card creator-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="creator-modal-heading"
      >
        <p className="letter-modal-kicker">GIFT LINK BUILDER</p>
        <h2 id="creator-modal-heading" className="letter-modal-salutation creator-modal-title">
          Personalize Your Rose
        </h2>

        <div className="creator-form">
          <div className="creator-row">
            <label className="creator-field">
              <span>Recipient Name</span>
              <input
                type="text"
                maxLength={28}
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="My Love"
              />
            </label>
            <label className="creator-field">
              <span>Subtitle</span>
              <input
                type="text"
                maxLength={36}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="ONLY FOR YOU"
              />
            </label>
          </div>

          <label className="creator-field">
            <span>Secret Note (up to 6 lines)</span>
            <textarea
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write your heartfelt note..."
            />
          </label>

          <label className="creator-field">
            <span>Optional Memory Photo URL (https://...)</span>
            <input
              type="url"
              value={photoInput}
              onChange={(e) => setPhotoInput(e.target.value)}
              placeholder="https://example.com/photo.jpg"
            />
          </label>

          <label className="creator-field">
            <span>Shareable Link</span>
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="creator-url-output"
            />
          </label>
        </div>

        <div className="creator-actions">
          <button type="button" className="letter-modal-close" onClick={handleCopy}>
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
          <button type="button" className="letter-modal-close creator-btn-primary" onClick={handlePreview}>
            Preview Live
          </button>
        </div>
      </div>
    </div>
  );
}

interface TopControlsProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReplay: () => void;
}

export function TopControls({
  soundEnabled,
  onToggleSound,
  onReplay,
}: TopControlsProps) {
  return (
    <nav className="top-controls" aria-label="Experience controls">
      <button
        type="button"
        className={`control-pill control-pill--icon ${soundEnabled ? 'is-active' : ''}`}
        onClick={onToggleSound}
        aria-label={soundEnabled ? 'Mute ambient sound' : 'Play ambient sound'}
        aria-pressed={soundEnabled}
        title={soundEnabled ? 'Sound On' : 'Sound Off'}
      >
        {soundEnabled ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        )}
      </button>

      <button
        type="button"
        className="control-pill"
        onClick={onReplay}
        aria-label="Replay animation from beginning"
        title="Replay"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>Replay</span>
      </button>
    </nav>
  );
}

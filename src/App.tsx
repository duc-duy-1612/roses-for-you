import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EnvelopeOverlay } from './components/EnvelopeOverlay';
import { LetterModal } from './components/LetterModal';
import { NameSignatureOverlay } from './components/NameSignatureOverlay';
import { ParticleScene } from './components/ParticleScene';
import { TopControls } from './components/TopControls';
import { ambientAudio } from './engine/ambientAudio';
import {
  resolveExperienceContent,
  STAGE_TIMINGS,
  type ExperienceStage,
} from './types/experience';

export function App() {
  const content = useMemo(() => resolveExperienceContent(), []);

  const [stage, setStage] = useState<ExperienceStage>('envelope');
  const [envelopeReady, setEnvelopeReady] = useState(false);
  const [envelopeExiting, setEnvelopeExiting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [userMutedSound, setUserMutedSound] = useState(false);
  const [hasDraggedFlower, setHasDraggedFlower] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [replayToken, setReplayToken] = useState(0);

  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  // Sync dynamic document title when ?to= URL personalization is provided
  useEffect(() => {
    document.title = `For You — ${content.recipientName}`;
  }, [content.recipientName]);

  useEffect(() => {
    setEnvelopeReady(false);
    const id = window.setTimeout(() => {
      setEnvelopeReady(true);
    }, 320);
    return () => window.clearTimeout(id);
  }, [replayToken]);

  useEffect(() => {
    ambientAudio.preload();
    return () => {
      clearScheduledTimers();
      ambientAudio.dispose();
    };
  }, [clearScheduledTimers]);

  const handleOpenLetter = useCallback(() => {
    if (stage !== 'envelope') return;

    clearScheduledTimers();
    setEnvelopeExiting(true);
    setStage('vortex');

    if (!soundEnabled && !userMutedSound) {
      const started = ambientAudio.setEnabled(true);
      setSoundEnabled(started);
    }
    ambientAudio.playStageCue('vortex');

    const vortexMs = Math.round(STAGE_TIMINGS.vortexDuration * 1000);
    const nameHoldMs = Math.round(STAGE_TIMINGS.nameHoldDuration * 1000);

    schedule(() => {
      setStage('name');
      ambientAudio.playStageCue('name');
    }, vortexMs);

    schedule(() => {
      setStage('flower');
      ambientAudio.playStageCue('flower');
    }, vortexMs + nameHoldMs);
  }, [clearScheduledTimers, schedule, soundEnabled, stage, userMutedSound]);

  const handleReplay = useCallback(() => {
    clearScheduledTimers();
    setNoteOpen(false);
    setEnvelopeExiting(false);
    setHasDraggedFlower(false);
    setStage('envelope');
    setReplayToken((prev) => prev + 1);
  }, [clearScheduledTimers]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setUserMutedSound(!next);
      return ambientAudio.setEnabled(next);
    });
  }, []);

  const handleUserDragStart = useCallback(() => {
    setHasDraggedFlower(true);
  }, []);

  const stageAnnouncement = useMemo(() => {
    switch (stage) {
      case 'envelope':
        return `Letter ready: ${content.envelopeTitle}. Activate Click to Open to reveal.`;
      case 'vortex':
        return 'Opening letter.';
      case 'name':
        return `Dedicated to ${content.recipientName}.`;
      case 'flower':
        return `${content.dedicationSubtitle}, ${content.recipientName}. Interactive 3D rose revealed. Drag to rotate, scroll or pinch to zoom, or open Read My Note.`;
    }
  }, [content, stage]);

  return (
    <main className="experience-root">
      <ParticleScene
        stage={stage}
        recipientName={content.recipientName}
        replayToken={replayToken}
        interactionLocked={noteOpen}
        onUserDragStart={handleUserDragStart}
      />

      <EnvelopeOverlay
        visible={stage === 'envelope' && envelopeReady}
        exiting={envelopeExiting && stage !== 'envelope'}
        onOpen={handleOpenLetter}
      />

      <NameSignatureOverlay
        stage={stage}
        content={content}
        hasDraggedFlower={hasDraggedFlower}
        onOpenNote={() => setNoteOpen(true)}
      />

      <TopControls
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onReplay={handleReplay}
      />

      <LetterModal
        open={noteOpen}
        content={content}
        onClose={() => setNoteOpen(false)}
      />

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {stageAnnouncement}
      </p>
    </main>
  );
}

export default App;

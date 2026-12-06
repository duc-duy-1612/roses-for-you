import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CreateLinkModal } from './components/CreateLinkModal';
import { EnvelopeOverlay } from './components/EnvelopeOverlay';
import { LetterModal } from './components/LetterModal';
import { NameSignatureOverlay } from './components/NameSignatureOverlay';
import { ParticleScene } from './components/ParticleScene';
import { TopControls } from './components/TopControls';
import { ambientAudio } from './engine/ambientAudio';
import {
  resolveExperienceContent,
  STAGE_TIMINGS,
  type ExperienceContent,
  type ExperienceStage,
} from './types/experience';

export function App() {
  const [content, setContent] = useState<ExperienceContent>(() => resolveExperienceContent());

  const [stage, setStage] = useState<ExperienceStage>('envelope');
  const [envelopeReady, setEnvelopeReady] = useState(false);
  const [envelopeExiting, setEnvelopeExiting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [userMutedSound, setUserMutedSound] = useState(false);
  const [hasDraggedFlower, setHasDraggedFlower] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(() => resolveExperienceContent().openCreatorOnLoad);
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

  const handleApplyCreatorPreview = useCallback(
    (next: {
      recipientName: string;
      dedicationSubtitle: string;
      noteLines: string[];
      photoUrl: string | null;
    }) => {
      setContent((prev) => ({
        ...prev,
        recipientName: next.recipientName,
        dedicationSubtitle: next.dedicationSubtitle,
        noteLines: next.noteLines,
        photoUrl: next.photoUrl,
      }));
      handleReplay();
    },
    [handleReplay],
  );

  const handleToggleWishHeart = useCallback(() => {
    setStage((prev) => {
      if (prev === 'flower') return 'heart';
      if (prev === 'heart') return 'flower';
      return prev;
    });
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
        return `${content.dedicationSubtitle}, ${content.recipientName}. Interactive 3D crimson rose revealed. Drag to rotate, scroll or double-tap to zoom, or choose Read My Note or Send a Wish.`;
      case 'heart':
        return `${content.wishSubtitle}, ${content.recipientName}. Floating 3D crystal crimson heart revealed. Drag to rotate or choose Back to Rose.`;
    }
  }, [content, stage]);

  return (
    <main className="experience-root">
      <ParticleScene
        stage={stage}
        recipientName={content.recipientName}
        replayToken={replayToken}
        interactionLocked={noteOpen || creatorOpen}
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
        onToggleWishHeart={handleToggleWishHeart}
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

      <CreateLinkModal
        open={creatorOpen}
        currentContent={content}
        onApplyPreview={handleApplyCreatorPreview}
        onClose={() => setCreatorOpen(false)}
      />

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {stageAnnouncement}
      </p>
    </main>
  );
}

export default App;

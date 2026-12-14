import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FastForward,
  Languages,
  Sparkles,
  Turtle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAST_BY_ID } from '../../data/cast';
import {
  buildComicAudioSrc,
  COMIC_BEATS_BY_ID,
  resolvePanelStage,
  type ComicPanelSpec,
} from '../../data/comics';
import { getPiazzaForChapter } from '../../data/piazzas';
import { soundEngine, type SpeechSegment } from '../../engine/audio';
import { getStageXPercent } from '../../engine/vignetteMotion';
import type { EquippedPiazzaDecorations, Gender } from '../../types/game';
import { PiazzaBackdrop } from '../stall/PiazzaBackdrop';
import { ModalDialog } from './ModalDialog';
import { VignetteCharacterStage } from './VignetteCharacterStage';

export interface ComicBeatModalProps {
  beatId: string | null;
  mode?: 'pre-shift' | 'post-shift' | 'replay';
  equippedPiazzaDecorations?: EquippedPiazzaDecorations;
  muted?: boolean;
  onToggleMute?: () => void;
  onDismiss: () => void;
}

function buildNarratorSegment(
  beatId: string,
  panel: ComicPanelSpec,
): SpeechSegment | null {
  if (!panel.narratorIt) return null;
  return {
    src: buildComicAudioSrc(beatId, panel.id, 'narrator', false),
    slowSrc: buildComicAudioSrc(beatId, panel.id, 'narrator', true),
    fallbackText: panel.narratorIt,
    voiceGender: 'm',
    tag: 'narrator',
  };
}

function buildDialogueSegment(
  beatId: string,
  panel: ComicPanelSpec,
  speakerGender: Gender,
): SpeechSegment {
  return {
    src: buildComicAudioSrc(beatId, panel.id, 'line', false),
    slowSrc: buildComicAudioSrc(beatId, panel.id, 'line', true),
    fallbackText: panel.italianLine,
    voiceGender: speakerGender,
    tag: 'dialogue',
  };
}

export function ComicBeatModal({
  beatId,
  mode = 'pre-shift',
  equippedPiazzaDecorations,
  muted = false,
  onToggleMute,
  onDismiss,
}: ComicBeatModalProps) {
  const [panelIndex, setPanelIndex] = useState(0);
  const [prevPanelIndex, setPrevPanelIndex] = useState<number | null>(null);
  const [prevBeatId, setPrevBeatId] = useState(beatId);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [showEnglish, setShowEnglish] = useState(false);
  const [activeAudioPhase, setActiveAudioPhase] = useState<'narrator' | 'dialogue' | null>(
    null,
  );
  const [speechSpeed, setSpeechSpeed] = useState<'normal' | 'slow'>('normal');
  const [speechReplayNonce, setSpeechReplayNonce] = useState(0);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);

  if (beatId !== prevBeatId) {
    setPrevBeatId(beatId);
    setPanelIndex(0);
    setPrevPanelIndex(null);
    setDirection(1);
    setShowEnglish(false);
    setActiveAudioPhase(null);
    setSpeechSpeed('normal');
    setSpeechReplayNonce(0);
  }

  const beat = beatId ? COMIC_BEATS_BY_ID[beatId] : undefined;
  const piazza = beat ? getPiazzaForChapter(beat.chapterId) : undefined;
  const panels = beat?.panels ?? [];
  const clampedIndex =
    panels.length > 0 ? Math.min(Math.max(panelIndex, 0), panels.length - 1) : 0;
  const panel = panels[clampedIndex];
  const isReplay = mode === 'replay';
  const isLastPanel = panels.length > 0 && clampedIndex >= panels.length - 1;

  const stageSlots = useMemo(() => {
    if (!beat) return [];
    return resolvePanelStage(beat, clampedIndex);
  }, [beat, clampedIndex]);

  const activeSpeakerSpec = panel
    ? CAST_BY_ID[panel.speakerId] ?? CAST_BY_ID['nonna-rosa']
    : undefined;

  const speakerSide =
    stageSlots.find((s) => s.isSpeaking)?.side ?? 'center';

  const handlePhaseChange = useCallback((tag: string | null) => {
    setActiveAudioPhase(
      tag === 'narrator' || tag === 'dialogue' ? tag : null,
    );
  }, []);

  // Auto-play Italian narrator + dialogue when entering a panel (or unmuting)
  useEffect(() => {
    if (!beat || !panel || !activeSpeakerSpec) return;

    if (muted) {
      soundEngine.stopVoice();
      setActiveAudioPhase(null);
      return;
    }

    const segments: SpeechSegment[] = [];
    const narratorSeg = buildNarratorSegment(beat.id, panel);
    if (narratorSeg) segments.push(narratorSeg);
    segments.push(buildDialogueSegment(beat.id, panel, activeSpeakerSpec.gender));

    const timer = window.setTimeout(() => {
      void soundEngine.playSpeechSequence(segments, {
        slow: false,
        pauseMs: 260,
        onSegmentChange: handlePhaseChange,
      });
    }, 120);

    return () => {
      window.clearTimeout(timer);
      soundEngine.stopVoice();
      setActiveAudioPhase(null);
    };
  }, [beat, panel, activeSpeakerSpec, muted, handlePhaseChange]);

  const handleDismiss = useCallback(() => {
    soundEngine.stopVoice();
    setActiveAudioPhase(null);
    onDismiss();
  }, [onDismiss]);

  const goToPanel = useCallback(
    (nextIndex: number) => {
      if (!beat) return;
      const bounded = Math.min(Math.max(nextIndex, 0), beat.panels.length - 1);
      if (bounded === clampedIndex) return;
      soundEngine.unlock();
      soundEngine.stopVoice();
      setActiveAudioPhase(null);
      setPrevPanelIndex(clampedIndex);
      setDirection(bounded > clampedIndex ? 1 : -1);
      setShowEnglish(false);
      setSpeechSpeed('normal');
      setPanelIndex(bounded);
    },
    [beat, clampedIndex],
  );

  const goPrev = useCallback(() => {
    if (clampedIndex > 0) {
      goToPanel(clampedIndex - 1);
    }
  }, [clampedIndex, goToPanel]);

  const goNext = useCallback(() => {
    if (!beat) return;
    if (clampedIndex < beat.panels.length - 1) {
      goToPanel(clampedIndex + 1);
    } else {
      handleDismiss();
    }
  }, [beat, clampedIndex, goToPanel, handleDismiss]);

  const toggleEnglish = useCallback(() => {
    setShowEnglish((prev) => !prev);
  }, []);

  const playNarrator = useCallback(() => {
    if (!beat || !panel) return;
    const seg = buildNarratorSegment(beat.id, panel);
    if (!seg) return;
    soundEngine.unlock();
    void soundEngine.playSpeechSequence([seg], {
      slow: false,
      onSegmentChange: handlePhaseChange,
    });
  }, [beat, panel, handlePhaseChange]);

  const playDialogue = useCallback(
    (slow = false) => {
      if (!beat || !panel || !activeSpeakerSpec) return;
      soundEngine.unlock();
      setSpeechSpeed(slow ? 'slow' : 'normal');
      setSpeechReplayNonce((n) => n + 1);
      const seg = buildDialogueSegment(beat.id, panel, activeSpeakerSpec.gender);
      void soundEngine.playSpeechSequence([seg], {
        slow,
        onSegmentChange: handlePhaseChange,
      });
    },
    [beat, panel, activeSpeakerSpec, handlePhaseChange],
  );

  // Keyboard shortcuts while vignette is open
  useEffect(() => {
    if (!beat || !panel) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key;
      if (key === 'ArrowRight') {
        if (
          clampedIndex >= beat.panels.length - 1 &&
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement !== primaryBtnRef.current
        ) {
          return;
        }
        e.preventDefault();
        goNext();
      } else if (key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (key === 'e' || key === 'E' || key === 't' || key === 'T') {
        e.preventDefault();
        toggleEnglish();
      } else if (key === 'r' || key === 'R') {
        e.preventDefault();
        playDialogue(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beat, panel, clampedIndex, goNext, goPrev, toggleEnglish, playDialogue]);

  const primaryCtaLabel = !isLastPanel
    ? 'Next'
    : mode === 'pre-shift'
      ? 'Start Shift'
      : mode === 'post-shift'
        ? 'Continue'
        : 'Done';

  return (
    <ModalDialog
      open={Boolean(beat && piazza && panel)}
      onClose={handleDismiss}
      labelledBy="comic-beat-title"
      closedByAny={isReplay}
      className="w-[min(94dvw,432px)]"
    >
      {beat && piazza && panel && (
        <div className="flex flex-col max-h-[88dvh] bg-[#FFF8EE]">
          {/* Header Bar */}
          <div className="shrink-0 px-3.5 py-2.5 bg-[#3B2316] text-[#FFF8E7] flex items-center justify-between gap-2 border-b-2 border-[#D49A3A]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FFE08A]">
                <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Chapter {beat.chapterId} · Shift {beat.triggerShiftId}
                </span>
              </div>
              <h1
                id="comic-beat-title"
                className="font-display font-bold text-base leading-tight truncate"
              >
                {showEnglish ? beat.titleEn : beat.titleIt}
              </h1>
            </div>

            <div className="shrink-0 flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleEnglish}
                aria-pressed={showEnglish}
                aria-label="Switch caption language between Italian and English"
                className={`rounded-full border px-2.5 py-1 text-[11px] font-black tracking-wide inline-flex items-center gap-1 transition-colors active:scale-95 ${
                  showEnglish
                    ? 'bg-[#FFE08A] border-[#FAF3E3] text-[#3B2316]'
                    : 'bg-[#543726] hover:bg-[#6A4531] border-[#D49A3A]/75 text-[#FFF8E7]'
                }`}
              >
                <span className={showEnglish ? 'opacity-55' : 'underline underline-offset-2'}>
                  IT
                </span>
                <span aria-hidden="true" className="opacity-50">
                  |
                </span>
                <span className={showEnglish ? 'underline underline-offset-2' : 'opacity-65'}>
                  EN
                </span>
              </button>

              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute vignette audio' : 'Mute vignette audio'}
                  className="w-7 h-7 rounded-full bg-[#543726] hover:bg-[#6A4531] border border-[#D49A3A]/70 text-[#FFE08A] inline-flex items-center justify-center active:scale-95 transition-transform"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleDismiss}
                className="rounded-full bg-[#543726] hover:bg-[#6A4531] border border-[#D49A3A]/70 px-2.5 py-1 text-xs font-extrabold text-[#FFE08A] inline-flex items-center gap-1 active:scale-95 transition-transform"
                aria-label={isReplay ? 'Close story vignette' : 'Skip story vignette'}
              >
                {isReplay ? (
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <>
                    <span>Skip</span>
                    <FastForward className="w-3 h-3" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Scroll-safe Storybook Body */}
          <div data-modal-scroll="" className="flex-1 min-h-0 flex flex-col">
            {/* One Large Framed Scene */}
            <div className="p-2.5 pb-1.5 bg-[#FFF8EE]">
              <div
                onPointerDown={(e) => {
                  if (
                    e.target instanceof Element &&
                    e.target.closest('button')
                  ) {
                    swipeStartRef.current = null;
                    return;
                  }
                  swipeStartRef.current = { x: e.clientX, y: e.clientY };
                }}
                onPointerMove={(e) => {
                  if (!swipeStartRef.current) return;
                  const dx = e.clientX - swipeStartRef.current.x;
                  const dy = e.clientY - swipeStartRef.current.y;
                  if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                    swipeStartRef.current = null;
                    if (dx < 0 && clampedIndex < panels.length - 1) {
                      goToPanel(clampedIndex + 1);
                    } else if (dx > 0 && clampedIndex > 0) {
                      goToPanel(clampedIndex - 1);
                    }
                  }
                }}
                onPointerUp={() => {
                  swipeStartRef.current = null;
                }}
                onPointerCancel={() => {
                  swipeStartRef.current = null;
                }}
                style={{ touchAction: 'pan-y' }}
                className="relative h-[clamp(235px,37dvh,296px)] rounded-2xl border-[2.5px] border-[#3B2316] shadow-[0_3px_0_#3B2316] overflow-hidden bg-[#FAF3E3] select-none"
              >
                <motion.div
                  className="pointer-events-none absolute inset-0 z-0"
                  aria-hidden="true"
                  initial={false}
                  animate={
                    prefersReducedMotion
                      ? { x: 0, scale: 1 }
                      : {
                          x:
                            speakerSide === 'left'
                              ? 5
                              : speakerSide === 'right'
                                ? -5
                                : 0,
                          scale: 1.04,
                        }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 120, damping: 24 }
                  }
                >
                  <PiazzaBackdrop
                    piazzaId={piazza.id}
                    equippedDecorations={equippedPiazzaDecorations}
                    focalY={0.47}
                  />
                </motion.div>

                {/* Subtle warm comic vignette scrim so foreground portraits pop */}
                <div
                  className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#3B2316]/32 via-transparent to-[#3B2316]/12"
                  aria-hidden="true"
                />

                {/* Top Narrator Ribbon */}
                <AnimatePresence mode="wait">
                  {panel.narratorIt && (
                    <motion.div
                      key={`${beat.id}-${panel.id}-narrator`}
                      initial={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                      }
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="absolute top-2.5 inset-x-2.5 z-20 flex items-start justify-center"
                    >
                      <div
                        className={`inline-flex items-center gap-1.5 max-w-full rounded-xl bg-[#FFF6DA]/96 border-2 border-[#3B2316] px-2.5 py-1 shadow-[0_2px_0_#3B2316] transition-shadow ${
                          activeAudioPhase === 'narrator'
                            ? 'ring-2 ring-[#E2A83E]'
                            : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={toggleEnglish}
                          className="text-left text-[11px] font-extrabold text-[#4B2C1A] leading-snug active:opacity-75"
                          aria-label="Toggle narrator caption between Italian and English"
                        >
                          {showEnglish && panel.narratorEn
                            ? panel.narratorEn
                            : panel.narratorIt}
                        </button>

                        <button
                          type="button"
                          onClick={playNarrator}
                          className={`shrink-0 w-6 h-6 rounded-full border border-[#3B2316]/40 flex items-center justify-center transition-colors active:scale-90 ${
                            activeAudioPhase === 'narrator'
                              ? 'bg-[#E2A83E] text-[#3B2316]'
                              : 'bg-[#FFFDF7] hover:bg-[#FFE9AC] text-[#3B2316]'
                          }`}
                          aria-label="Replay Italian narrator voice"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Persistent Animated Character Stage */}
                <VignetteCharacterStage
                  key={beat.id}
                  beat={beat}
                  panelIndex={clampedIndex}
                  prevPanelIndex={prevPanelIndex}
                  activeAudioPhase={activeAudioPhase}
                  speechSpeed={speechSpeed}
                  speechReplayNonce={speechReplayNonce}
                  prefersReducedMotion={prefersReducedMotion}
                />
              </div>
            </div>

            {/* Connected Speech-Bubble Dialogue Card */}
            <div className="px-2.5 pt-2">
              <div
                className={`relative rounded-2xl border-2 border-[#3B2316] shadow-[0_2px_0_#3B2316] transition-colors ${
                  showEnglish ? 'bg-[#FFF6E3]' : 'bg-[#FFFDF7]'
                } ${
                  activeAudioPhase === 'dialogue' ? 'ring-2 ring-[#E2A83E]' : ''
                }`}
              >
                {/* Pointer tail aimed at the speaking character */}
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[7px] inset-x-0 flex justify-center"
                  initial={false}
                  animate={{ x: getStageXPercent(speakerSide) }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.1 }
                      : { type: 'spring', stiffness: 320, damping: 26 }
                  }
                >
                  <div
                    className={`w-3 h-3 rotate-45 border-t-2 border-l-2 border-[#3B2316] transition-colors ${
                      showEnglish ? 'bg-[#FFF6E3]' : 'bg-[#FFFDF7]'
                    }`}
                  />
                </motion.div>

                {/* Top row: Speaker + Voice controls (sibling buttons, never nested) */}
                <div className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-[#C45D3E] truncate">
                      {panel.speakerNameIt}
                    </span>
                    {activeAudioPhase === 'dialogue' && (
                      <span
                        className="inline-flex items-center gap-0.5 rounded-full bg-[#FFE9AC] border border-[#D49A3A] px-1.5 py-0 text-[9px] font-black text-[#6E4414]"
                        aria-hidden="true"
                      >
                        <Volume2 className="w-2.5 h-2.5 animate-pulse" />
                        <span>IT</span>
                      </span>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => playDialogue(false)}
                      className="h-7 px-2 rounded-full bg-[#FAF0DC] hover:bg-[#FFE9AC] border border-[#3B2316]/35 text-[#3B2316] text-[10.5px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition-transform"
                      aria-label={`Replay Italian voice for ${panel.speakerNameIt}`}
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => playDialogue(true)}
                      className="h-7 px-2 rounded-full bg-[#FAF0DC] hover:bg-[#FFE9AC] border border-[#3B2316]/35 text-[#3B2316] text-[10.5px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition-transform"
                      aria-label={`Play Italian voice slowly for ${panel.speakerNameIt}`}
                    >
                      <Turtle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>0.7×</span>
                    </button>
                  </div>
                </div>

                {/* Main interactive caption button: tap to swap Italian <-> English */}
                <button
                  type="button"
                  onClick={toggleEnglish}
                  className="w-full px-3 pb-2.5 pt-0.5 text-left rounded-b-2xl active:opacity-80 transition-opacity"
                  aria-label={
                    showEnglish
                      ? 'Showing English caption. Tap to switch back to Italian.'
                      : 'Showing Italian caption. Tap to switch to English.'
                  }
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={`${beat.id}-${panel.id}-${showEnglish ? 'en' : 'it'}`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction * 8 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction * -6 }
                      }
                      transition={{ duration: 0.14, ease: 'easeOut' }}
                      className="font-display font-bold text-[15px] text-[#2C1D16] leading-snug"
                    >
                      “{showEnglish ? panel.englishTranslation : panel.italianLine}”
                    </motion.p>
                  </AnimatePresence>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] font-extrabold text-[#7A5B47]">
                    <Languages className="w-3 h-3 shrink-0 text-[#C45D3E]" aria-hidden="true" />
                    <span>
                      {showEnglish
                        ? 'English · Tap for Italiano'
                        : 'Italiano · Tap for English'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Footer Navigation Bar */}
          <div className="shrink-0 px-3 pt-2.5 pb-3 flex items-center justify-between gap-2 bg-[#FFF8EE]">
            <button
              type="button"
              disabled={clampedIndex === 0}
              onClick={goPrev}
              className="rounded-xl border-2 border-[#3B2316] bg-[#FAF0DC] hover:bg-[#F3E2C1] disabled:opacity-40 disabled:pointer-events-none px-3 py-2 text-xs font-extrabold text-[#3B2316] inline-flex items-center gap-1 active:translate-y-0.5 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-1.5" aria-label={`Panel ${clampedIndex + 1} of ${panels.length}`}>
              {panels.map((p, idx) => {
                const active = idx === clampedIndex;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => goToPanel(idx)}
                    aria-label={`Go to panel ${idx + 1} of ${panels.length}`}
                    aria-current={active ? 'step' : undefined}
                    className={`h-2.5 rounded-full border border-[#3B2316] transition-all ${
                      active
                        ? 'w-5 bg-[#C45D3E]'
                        : 'w-2.5 bg-[#E8D5BC] hover:bg-[#D9BF9C]'
                    }`}
                  />
                );
              })}
              <span className="ml-1 text-[10.5px] font-black text-[#7A5B47] tabular-nums">
                {clampedIndex + 1}/{panels.length}
              </span>
            </div>

            <button
              ref={primaryBtnRef}
              type="button"
              onClick={goNext}
              autoFocus
              className="rounded-xl bg-[#C45D3E] hover:bg-[#B24B2D] border-2 border-[#3B2316] text-white font-display font-bold text-sm px-3.5 py-2 shadow-[0_2px_0_#3B2316] inline-flex items-center justify-center gap-1 active:translate-y-0.5 transition-all"
            >
              {isLastPanel && mode !== 'replay' && (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{primaryCtaLabel}</span>
              {(!isLastPanel || mode !== 'replay') && (
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}

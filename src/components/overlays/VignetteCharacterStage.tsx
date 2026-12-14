import {
  AnimatePresence,
  motion,
  useAnimate,
  useMotionValue,
} from 'motion/react';
import { useEffect, useMemo, useRef } from 'react';
import { CAST_BY_ID } from '../../data/cast';
import type { ComicBeatSpec } from '../../data/comics';
import { soundEngine } from '../../engine/audio';
import {
  collectBeatPortraitPaths,
  computeFallbackSpeechEnergy,
  computeVoiceTransform,
  getBeatGestureKeyframes,
  getCharacterMotionProfile,
  getConversationalTiltDeg,
  getOffstageXPercent,
  getStageXPercent,
  resolveStageTransitions,
  type StageSlotTransitionMeta,
} from '../../engine/vignetteMotion';
import { assetUrl } from '../../utils/assetUrl';
import { CharacterPortrait } from '../customer/CharacterPortrait';

export interface VignetteCharacterStageProps {
  beat: ComicBeatSpec;
  panelIndex: number;
  prevPanelIndex: number | null;
  activeAudioPhase: 'narrator' | 'dialogue' | null;
  speechSpeed: 'normal' | 'slow';
  speechReplayNonce: number;
  prefersReducedMotion: boolean;
}

function ComicEmoteAccent({
  mood,
  side,
}: {
  mood: 'happy' | 'impatient';
  side: 'left' | 'right' | 'center';
}) {
  const positionClass =
    side === 'left' ? 'left-0 sm:-left-1' : 'right-0 sm:-right-1';

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.5, y: 6 }}
      animate={{
        opacity: [0, 1, 1, 0],
        scale: [0.5, 1.12, 1, 0.9],
        y: [6, -2, -4, -7],
      }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      transition={{ duration: 0.82, times: [0, 0.22, 0.65, 1], ease: 'easeOut' }}
      className={`pointer-events-none absolute top-[20%] ${positionClass} z-30 w-9 h-9`}
    >
      {mood === 'happy' ? (
        <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible">
          <path
            d="M17 4 L19.2 10.2 L25.5 12.4 L19.2 14.6 L17 20.8 L14.8 14.6 L8.5 12.4 L14.8 10.2 Z"
            fill="#E2A83E"
            stroke="#2C1E16"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M28.5 18 L29.8 21.5 L33.2 22.8 L29.8 24.1 L28.5 27.6 L27.2 24.1 L23.8 22.8 L27.2 21.5 Z"
            fill="#FAF3E3"
            stroke="#2C1E16"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle
            cx="8"
            cy="24"
            r="2.1"
            fill="#E2A83E"
            stroke="#2C1E16"
            strokeWidth="1.4"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible">
          <path
            d="M10 24 L4.5 13.5 M18.5 18.5 L18.5 5.5 M25.5 23 L32.5 14"
            stroke="#2C1E16"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M10 24 L4.5 13.5 M18.5 18.5 L18.5 5.5 M25.5 23 L32.5 14"
            stroke="#C85A32"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle
            cx="29"
            cy="26"
            r="2"
            fill="#C85A32"
            stroke="#2C1E16"
            strokeWidth="1.3"
          />
        </svg>
      )}
    </motion.div>
  );
}

interface VignetteActorProps {
  beatId: string;
  panelId: string;
  meta: StageSlotTransitionMeta;
  prevPanelIndex: number | null;
  activeAudioPhase: 'narrator' | 'dialogue' | null;
  speechSpeed: 'normal' | 'slow';
  speechReplayNonce: number;
  prefersReducedMotion: boolean;
}

function VignetteActor({
  beatId,
  panelId,
  meta,
  prevPanelIndex,
  activeAudioPhase,
  speechSpeed,
  speechReplayNonce,
  prefersReducedMotion,
}: VignetteActorProps) {
  const { slot } = meta;
  const castMember =
    CAST_BY_ID[slot.characterId] ?? CAST_BY_ID['nonna-rosa'];
  const profile = getCharacterMotionProfile(slot.characterId);
  const isSpeaking = slot.isSpeaking;
  const isTalking = isSpeaking && activeAudioPhase === 'dialogue';

  const portraitMood =
    slot.mood === 'happy'
      ? 'happy'
      : slot.mood === 'impatient'
        ? 'sad'
        : 'neutral';

  const stageX = getStageXPercent(slot.side);
  const offstageX = getOffstageXPercent(meta.entranceSide);
  const beatKey = isSpeaking
    ? `${beatId}:${panelId}:${speechReplayNonce}`
    : `${beatId}:${panelId}`;

  const [beatScope, animateBeat] = useAnimate();
  const beatKeyframes = useMemo(
    () => getBeatGestureKeyframes(meta, profile),
    [meta, profile],
  );

  // Trigger mood acting beat or listener reaction without remounting CharacterPortrait
  useEffect(() => {
    const el = beatScope.current;
    if (!el) return;
    if (prefersReducedMotion) {
      el.style.transform = 'none';
      return;
    }

    const controls = animateBeat(
      el,
      {
        x: beatKeyframes.x,
        y: beatKeyframes.y,
        scaleX: beatKeyframes.scaleX,
        scaleY: beatKeyframes.scaleY,
        rotate: beatKeyframes.rotate,
      },
      {
        duration: beatKeyframes.duration,
        delay: beatKeyframes.delay,
        ease: 'easeOut',
      },
    );

    return () => {
      controls.stop();
    };
  }, [beatKey, beatKeyframes, animateBeat, beatScope, prefersReducedMotion]);

  // Layer 4: Live voice-synced puppetry driven by Web Audio AnalyserNode or fallback cadence
  const voiceY = useMotionValue(0);
  const voiceScaleX = useMotionValue(1);
  const voiceScaleY = useMotionValue(1);
  const voiceRotate = useMotionValue(0);
  const smoothedEnergyRef = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      smoothedEnergyRef.current = 0;
      voiceY.set(0);
      voiceScaleX.set(1);
      voiceScaleY.set(1);
      voiceRotate.set(0);
      return;
    }

    if (!isTalking && smoothedEnergyRef.current <= 0.002) {
      smoothedEnergyRef.current = 0;
      voiceY.set(0);
      voiceScaleX.set(1);
      voiceScaleY.set(1);
      voiceRotate.set(0);
      return;
    }

    let rafId: number | null = null;
    const startMs = performance.now();

    const tick = (now: number) => {
      const elapsedSec = Math.max(0, (now - startMs) / 1000);
      let raw = 0;

      if (isTalking) {
        if (soundEngine.hasLiveVoiceAnalyser()) {
          raw = soundEngine.getVoiceEnergy();
        } else if (elapsedSec > 0.06) {
          raw = computeFallbackSpeechEnergy(
            elapsedSec,
            slot.mood,
            speechSpeed === 'slow',
          );
        }
      }

      let smoothed = smoothedEnergyRef.current;
      if (isTalking) {
        const rate = raw > smoothed ? 0.34 : 0.16;
        smoothed += (raw - smoothed) * rate;
      } else {
        smoothed *= 0.78;
        if (smoothed < 0.004) {
          smoothed = 0;
        }
      }
      smoothedEnergyRef.current = smoothed;

      const t = computeVoiceTransform(
        smoothed,
        elapsedSec,
        slot.mood,
        profile,
        slot.side,
      );
      voiceY.set(t.y);
      voiceScaleX.set(t.scaleX);
      voiceScaleY.set(t.scaleY);
      voiceRotate.set(t.rotate);

      if (isTalking || smoothed > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [
    isTalking,
    prefersReducedMotion,
    slot.mood,
    slot.side,
    speechSpeed,
    profile,
    voiceY,
    voiceScaleX,
    voiceScaleY,
    voiceRotate,
  ]);

  const conversationalTilt = prefersReducedMotion
    ? 0
    : getConversationalTiltDeg(
        slot.side,
        isSpeaking,
        meta.totalOnStage,
        profile.isCouple,
      );

  const showEmoteAccent =
    !prefersReducedMotion &&
    isSpeaking &&
    (slot.mood === 'happy' || slot.mood === 'impatient');

  return (
    /* Layer 1: Stage Blocking (wing entrances, center <-> side glides, exits) */
    <motion.div
      className="pointer-events-none absolute inset-x-0 bottom-[-10px] flex justify-center"
      style={{ zIndex: isSpeaking ? 20 : 10 }}
      initial={
        prefersReducedMotion
          ? { opacity: 0, x: stageX }
          : slot.side === 'center'
            ? { opacity: 0, x: '0%', y: 24, scale: 0.94 }
            : { opacity: 0, x: offstageX, y: 12 }
      }
      animate={{ opacity: 1, x: stageX, y: 0, scale: 1 }}
      exit={
        prefersReducedMotion
          ? { opacity: 0, transition: { duration: 0.14 } }
          : {
              opacity: 0,
              x: offstageX,
              y: 8,
              transition: { duration: 0.22, ease: 'easeIn' },
            }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0.15 }
          : {
              type: 'spring',
              stiffness: 250,
              damping: 24,
              mass: 0.9,
              delay: prevPanelIndex === null && !isSpeaking ? 0.06 : 0,
            }
      }
    >
      {/* Layer 2: Focus & Conversational Blocking */}
      <motion.div
        className="relative flex items-end justify-center origin-bottom transition-[filter] duration-300 ease-out"
        style={{
          transformOrigin: 'bottom center',
          filter: isSpeaking
            ? 'brightness(1) saturate(1)'
            : 'brightness(0.84) saturate(0.76)',
        }}
        animate={
          prefersReducedMotion
            ? {
                scale: isSpeaking ? 1 : 0.94,
                y: isSpeaking ? 0 : 4,
                opacity: isSpeaking ? 1 : 0.74,
                rotate: 0,
              }
            : {
                scale: isSpeaking ? 1.04 : 0.89,
                y: isSpeaking ? 0 : 7,
                opacity: isSpeaking ? 1 : 0.74,
                rotate: conversationalTilt,
              }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0.15 }
            : { type: 'spring', stiffness: 290, damping: 23 }
        }
      >
        <AnimatePresence>
          {showEmoteAccent && (
            <ComicEmoteAccent
              key={beatKey}
              mood={slot.mood === 'happy' ? 'happy' : 'impatient'}
              side={slot.side}
            />
          )}
        </AnimatePresence>

        {/* Layer 3: Mood Beat Gesture & Listener Reaction */}
        <motion.div
          ref={beatScope}
          className="relative flex items-end justify-center origin-bottom"
          style={{ transformOrigin: 'bottom center' }}
        >
          {/* Layer 4: Live Voice & Organic Idle */}
          <motion.div
            className="origin-bottom"
            style={{
              transformOrigin: 'bottom center',
              y: voiceY,
              scaleX: voiceScaleX,
              scaleY: voiceScaleY,
              rotate: voiceRotate,
            }}
          >
            <motion.div
              className="origin-bottom"
              style={{ transformOrigin: 'bottom center' }}
              animate={
                prefersReducedMotion || isTalking
                  ? { scaleY: 1, scaleX: 1, rotate: 0 }
                  : {
                      scaleY: [1, 1.014, 1],
                      scaleX: [1, 0.994, 1],
                      rotate: [-profile.swayDeg, profile.swayDeg, -profile.swayDeg],
                    }
              }
              transition={
                prefersReducedMotion || isTalking
                  ? { duration: 0.18, ease: 'easeOut' }
                  : {
                      duration: profile.breathPeriod,
                      delay: profile.breathPhaseDelay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
            >
              <CharacterPortrait
                characterId={slot.characterId}
                appearance={castMember.fallbackAppearance}
                mood={portraitMood}
                isVipAudioOnly={slot.mood === 'vip-shades'}
                size="stage"
                animateMotion={false}
              />
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function VignetteCharacterStage({
  beat,
  panelIndex,
  prevPanelIndex,
  activeAudioPhase,
  speechSpeed,
  speechReplayNonce,
  prefersReducedMotion,
}: VignetteCharacterStageProps) {
  // Preload all portrait variants used across panels in this vignette beat
  useEffect(() => {
    if (typeof Image === 'undefined') return;
    const paths = collectBeatPortraitPaths(beat);
    for (const path of paths) {
      const img = new Image();
      img.src = assetUrl(path);
    }
  }, [beat]);

  const transitions = useMemo(
    () => resolveStageTransitions(beat, panelIndex, prevPanelIndex),
    [beat, panelIndex, prevPanelIndex],
  );

  const panelId = beat.panels[panelIndex]?.id ?? String(panelIndex);
  const speakerSide =
    transitions.find((t) => t.slot.isSpeaking)?.slot.side ?? 'center';
  const spotlightX = getStageXPercent(speakerSide);

  return (
    <div className="relative z-10 h-full w-full pointer-events-none">
      {/* Warm speaker spotlight glow */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[85%] flex justify-center z-0"
        initial={false}
        animate={{ x: spotlightX }}
        transition={
          prefersReducedMotion
            ? { duration: 0.12 }
            : { type: 'spring', stiffness: 220, damping: 26 }
        }
      >
        <div
          className="w-[230px] h-full"
          style={{
            background:
              'radial-gradient(ellipse 68% 72% at 50% 62%, rgba(255, 240, 200, 0.34) 0%, rgba(226, 168, 62, 0.14) 48%, transparent 78%)',
          }}
        />
      </motion.div>

      {/* Persistent cast members keyed by characterId so actors glide smoothly across turns */}
      <AnimatePresence initial={true}>
        {transitions.map((meta) => (
          <VignetteActor
            key={meta.slot.characterId}
            beatId={beat.id}
            panelId={panelId}
            meta={meta}
            prevPanelIndex={prevPanelIndex}
            activeAudioPhase={activeAudioPhase}
            speechSpeed={speechSpeed}
            speechReplayNonce={speechReplayNonce}
            prefersReducedMotion={prefersReducedMotion}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

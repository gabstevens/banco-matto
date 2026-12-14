import { getCharacterPortraitPath, type PortraitMood } from '../data/cast';
import {
  resolvePanelStage,
  type ComicBeatSpec,
  type PanelStageSlot,
} from '../data/comics';

export interface CharacterMotionProfile {
  energy: number;
  breathPeriod: number;
  breathPhaseDelay: number;
  swayDeg: number;
  isCouple?: boolean;
}

export const CHARACTER_MOTION_PROFILES: Record<string, CharacterMotionProfile> = {
  'nonna-rosa': {
    energy: 1.05,
    breathPeriod: 2.75,
    breathPhaseDelay: 0.15,
    swayDeg: 0.7,
  },
  'la-sindaca-bernardi': {
    energy: 1.15,
    breathPeriod: 2.4,
    breathPhaseDelay: 0.65,
    swayDeg: 0.55,
  },
  'la-professoressa-conti': {
    energy: 0.88,
    breathPeriod: 3.35,
    breathPhaseDelay: 0.9,
    swayDeg: 0.45,
  },
  'marco-il-postino': {
    energy: 1.1,
    breathPeriod: 2.95,
    breathPhaseDelay: 0.35,
    swayDeg: 0.9,
  },
  'beppe-e-pippo': {
    energy: 1.18,
    breathPeriod: 2.55,
    breathPhaseDelay: 1.15,
    swayDeg: 0.95,
  },
  'capitana-tonia': {
    energy: 1.28,
    breathPeriod: 2.35,
    breathPhaseDelay: 0.25,
    swayDeg: 1.0,
  },
  'elena-la-viaggiatrice': {
    energy: 0.92,
    breathPeriod: 3.45,
    breathPhaseDelay: 0.8,
    swayDeg: 0.5,
  },
  'chef-lorenza': {
    energy: 1.24,
    breathPeriod: 2.5,
    breathPhaseDelay: 0.45,
    swayDeg: 0.9,
  },
  'zia-marta': {
    energy: 1.22,
    breathPeriod: 2.65,
    breathPhaseDelay: 1.3,
    swayDeg: 1.05,
  },
  'capitan-salvo': {
    energy: 1.12,
    breathPeriod: 3.1,
    breathPhaseDelay: 0.55,
    swayDeg: 0.85,
  },
  'sofia-e-luca': {
    energy: 0.96,
    breathPeriod: 3.2,
    breathPhaseDelay: 1.05,
    swayDeg: 0.42,
    isCouple: true,
  },
};

const DEFAULT_MOTION_PROFILE: CharacterMotionProfile = {
  energy: 1.0,
  breathPeriod: 2.85,
  breathPhaseDelay: 0.2,
  swayDeg: 0.7,
};

export function getCharacterMotionProfile(characterId: string): CharacterMotionProfile {
  return CHARACTER_MOTION_PROFILES[characterId] ?? DEFAULT_MOTION_PROFILE;
}

export interface StageSlotTransitionMeta {
  slot: PanelStageSlot;
  wasOnStage: boolean;
  prevSide: PanelStageSlot['side'] | null;
  prevMood: PortraitMood | null;
  moodChanged: boolean;
  becameSpeaker: boolean;
  stayedSpeaker: boolean;
  entranceSide: PanelStageSlot['side'];
  totalOnStage: number;
}

export function resolveStageTransitions(
  beat: ComicBeatSpec,
  panelIndex: number,
  prevPanelIndex: number | null,
): StageSlotTransitionMeta[] {
  const currentSlots = resolvePanelStage(beat, panelIndex);
  const prevSlots =
    prevPanelIndex !== null ? resolvePanelStage(beat, prevPanelIndex) : [];

  return currentSlots.map((slot) => {
    const prevSlot = prevSlots.find((p) => p.characterId === slot.characterId);
    const wasOnStage = Boolean(prevSlot);
    return {
      slot,
      wasOnStage,
      prevSide: prevSlot ? prevSlot.side : null,
      prevMood: prevSlot ? prevSlot.mood : null,
      moodChanged: prevSlot ? prevSlot.mood !== slot.mood : false,
      becameSpeaker: slot.isSpeaking && (!prevSlot || !prevSlot.isSpeaking),
      stayedSpeaker: slot.isSpeaking && Boolean(prevSlot?.isSpeaking),
      entranceSide: slot.side,
      totalOnStage: currentSlots.length,
    };
  });
}

export function getStageXPercent(side: PanelStageSlot['side']): string {
  if (side === 'left') return '-25%';
  if (side === 'right') return '25%';
  return '0%';
}

export function getOffstageXPercent(side: PanelStageSlot['side']): string {
  if (side === 'left') return '-64%';
  if (side === 'right') return '64%';
  return '0%';
}

export function getConversationalTiltDeg(
  side: PanelStageSlot['side'],
  isSpeaking: boolean,
  totalOnStage: number,
  isCouple = false,
): number {
  if (totalOnStage <= 1 || side === 'center') return 0;
  const base = isSpeaking ? 1.4 : 0.7;
  const dir = side === 'left' ? 1 : -1;
  return dir * base * (isCouple ? 0.65 : 1);
}

export interface BeatGestureKeyframes {
  x: number[];
  y: number[];
  scaleX: number[];
  scaleY: number[];
  rotate: number[];
  duration: number;
  delay: number;
}

function clamp(value: number, min: number, max: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  return clamped === 0 ? 0 : clamped;
}

export function getBeatGestureKeyframes(
  meta: StageSlotTransitionMeta,
  profile: CharacterMotionProfile,
): BeatGestureKeyframes {
  const { slot } = meta;
  const amp = profile.isCouple
    ? 0.72
    : clamp(profile.energy, 0.85, 1.15);
  const toward = slot.side === 'left' ? 1 : slot.side === 'right' ? -1 : 0.6;

  if (slot.isSpeaking) {
    if (slot.mood === 'happy') {
      return {
        x: [0, 0, 0, 0, 0],
        y: [
          0,
          clamp(-4.1 * amp, -4.5, 0),
          0.8,
          clamp(-2.4 * amp, -4.5, 0),
          0,
        ],
        scaleX: [1, 1 - 0.04 * amp, 1 + 0.028 * amp, 1 - 0.02 * amp, 1],
        scaleY: [1, 1 + 0.052 * amp, 1 - 0.036 * amp, 1 + 0.028 * amp, 1],
        rotate: [
          0,
          clamp(-1.5 * amp, -2.4, 2.4),
          clamp(1.4 * amp, -2.4, 2.4),
          clamp(-0.5 * amp, -2.4, 2.4),
          0,
        ],
        duration: 0.62,
        delay: 0,
      };
    }

    if (slot.mood === 'impatient') {
      return {
        x: [0, -3.2 * amp, 3.2 * amp, -2.2 * amp, 1.3 * amp, 0],
        y: [
          0,
          clamp(-2.3 * amp, -4.5, 0),
          0.6,
          clamp(-1.3 * amp, -4.5, 0),
          0.4,
          0,
        ],
        scaleX: [
          1,
          1 + 0.035 * amp,
          1 - 0.03 * amp,
          1 + 0.02 * amp,
          1 - 0.008 * amp,
          1,
        ],
        scaleY: [
          1,
          1 - 0.044 * amp,
          1 + 0.04 * amp,
          1 - 0.02 * amp,
          1 + 0.009 * amp,
          1,
        ],
        rotate: [
          0,
          clamp(-2.0 * amp, -2.4, 2.4),
          clamp(1.85 * amp, -2.4, 2.4),
          clamp(-1.1 * amp, -2.4, 2.4),
          clamp(0.55 * amp, -2.4, 2.4),
          0,
        ],
        duration: 0.52,
        delay: 0,
      };
    }

    return {
      x: [0, toward * 1.4 * amp, 0, 0],
      y: [0, clamp(-2.4 * amp, -4.5, 0), 0.5, 0],
      scaleX: [1, 1 - 0.018 * amp, 1 + 0.013 * amp, 1],
      scaleY: [1, 1 + 0.028 * amp, 1 - 0.014 * amp, 1],
      rotate: [
        0,
        clamp(toward * 1.3 * amp, -2.4, 2.4),
        clamp(-toward * 0.45 * amp, -2.4, 2.4),
        0,
      ],
      duration: 0.46,
      delay: 0,
    };
  }

  const listenerToward =
    slot.side === 'left' ? 1 : slot.side === 'right' ? -1 : 0;

  if (meta.moodChanged) {
    if (slot.mood === 'happy') {
      return {
        x: [0, 0, 0],
        y: [0, clamp(-3.0 * amp, -4.5, 0), 0],
        scaleX: [1, 0.975, 1],
        scaleY: [1, 1.04, 1],
        rotate: [0, clamp(listenerToward * 1.1, -2.4, 2.4), 0],
        duration: 0.42,
        delay: 0.08,
      };
    }
    if (slot.mood === 'impatient') {
      return {
        x: [0, -listenerToward * 2.2, listenerToward * 1.2, 0],
        y: [0, clamp(-1.8 * amp, -4.5, 0), 0.4, 0],
        scaleX: [1, 1.028, 0.985, 1],
        scaleY: [1, 0.965, 1.022, 1],
        rotate: [
          0,
          clamp(-listenerToward * 1.5, -2.4, 2.4),
          clamp(listenerToward * 0.6, -2.4, 2.4),
          0,
        ],
        duration: 0.42,
        delay: 0.08,
      };
    }
    return {
      x: [0, 0, 0],
      y: [0, clamp(-1.4 * amp, -4.5, 0), 0],
      scaleX: [1, 0.99, 1],
      scaleY: [1, 1.02, 1],
      rotate: [0, clamp(listenerToward * 0.9, -2.4, 2.4), 0],
      duration: 0.42,
      delay: 0.08,
    };
  }

  if (meta.wasOnStage) {
    return {
      x: [0, 0, 0],
      y: [0, -1.1, 0],
      scaleX: [1, 0.992, 1],
      scaleY: [1, 1.016, 1],
      rotate: [0, clamp(listenerToward * 0.85, -2.4, 2.4), 0],
      duration: 0.38,
      delay: 0.16,
    };
  }

  return {
    x: [0, 0, 0],
    y: [0, 0, 0],
    scaleX: [1, 1.01, 1],
    scaleY: [1, 0.986, 1],
    rotate: [0, clamp(listenerToward * 0.4, -2.4, 2.4), 0],
    duration: 0.34,
    delay: 0.06,
  };
}

export interface VoiceTransform {
  y: number;
  scaleX: number;
  scaleY: number;
  rotate: number;
}

export function computeVoiceTransform(
  energy: number,
  elapsedSec: number,
  mood: PortraitMood,
  profile: CharacterMotionProfile,
  side: PanelStageSlot['side'],
): VoiceTransform {
  const e = clamp(energy, 0, 1);
  if (e === 0) {
    return { y: 0, scaleX: 1, scaleY: 1, rotate: 0 };
  }

  const scale = clamp(profile.energy, 0.8, 1.25) * (profile.isCouple ? 0.72 : 1);
  const liftFactor = mood === 'happy' ? 1.15 : mood === 'impatient' ? 1.08 : 0.95;
  const freq = mood === 'impatient' ? 11.5 : mood === 'happy' ? 9.4 : 8.2;
  const swayAmp = mood === 'impatient' ? 1.85 : mood === 'happy' ? 1.55 : 1.2;
  const sideOffset = side === 'right' ? 1.1 : side === 'left' ? 0.3 : 0.7;

  return {
    y: clamp(-e * 2.9 * scale * liftFactor, -3.5, 0),
    scaleX: clamp(1 - e * 0.028 * scale * liftFactor, 0.965, 1),
    scaleY: clamp(1 + e * 0.042 * scale * liftFactor, 1, 1.05),
    rotate: clamp(Math.sin(elapsedSec * freq + sideOffset) * e * swayAmp * scale, -2.4, 2.4),
  };
}

export function computeFallbackSpeechEnergy(
  elapsedSec: number,
  mood: PortraitMood,
  slow: boolean,
): number {
  const speed = slow ? 0.72 : 1;
  const t = Math.max(0, elapsedSec) * speed;
  const syllable = 0.5 + 0.5 * Math.sin(t * 14.5) * Math.cos(t * 5.7 + 0.4);
  const phrase = 0.65 + 0.35 * Math.sin(t * 2.9 - 0.5);
  const breathDip = Math.sin(t * 1.65) < -0.82 ? 0.22 : 1;
  const moodBoost = mood === 'impatient' ? 1.12 : mood === 'happy' ? 1.06 : 0.95;
  return clamp(syllable * phrase * breathDip * moodBoost, 0, 1);
}

export function collectBeatPortraitPaths(beat: ComicBeatSpec): string[] {
  const paths = new Set<string>();
  for (let i = 0; i < beat.panels.length; i++) {
    const slots = resolvePanelStage(beat, i);
    for (const slot of slots) {
      paths.add(getCharacterPortraitPath(slot.characterId, slot.mood));
    }
  }
  return [...paths];
}

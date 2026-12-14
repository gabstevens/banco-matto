import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'bun:test';
import {
  ADJECTIVES,
  formatOrderFullItalian,
  formatOrderShortItalian,
  inflectAdjective,
  QUANTITY_STAMPS,
} from '../../data/adjectives';
import {
  ALL_SHIFTS,
  CHAPTERS,
  getShiftById,
} from '../../data/campaign';
import { CAST_BY_ID, CAST_MEMBERS, type PortraitMood } from '../../data/cast';
import {
  buildComicAudioSrc,
  COMIC_BEATS,
  COMIC_BEATS_BY_ID,
  resolvePanelStage,
} from '../../data/comics';
import { ECONOMY_CONFIG } from '../../data/economyConfig';
import {
  ALL_PIAZZA_DECORATIONS,
  isPiazzaUnlockedForProfile,
  PIAZZAS,
  resolveGameplayPiazzaId,
} from '../../data/piazzas';
import { STALL_UPGRADES } from '../../data/upgrades';
import { CATALOG, CATALOG_BY_ID, INFINITIVE_CATALOG, NOUN_CATALOG } from '../../data/vocab';
import { DEFAULT_PROFILE } from '../../db/database';
import { useGameStore } from '../../store/useGameStore';
import type { ActiveCustomer, CustomerOrder, OrderQuantity, WordProgress } from '../../types/game';
import { soundEngine } from '../audio';
import { parseQuantityAndQuery, resolveExactOrBest } from '../matcher';
import {
  computeShiftStars,
  createInitialProgress,
  generateCampaignShiftQueue,
  generateEndlessQueue,
  generateTimedRefillOrders,
} from '../scheduler';
import {
  CHARACTER_MOTION_PROFILES,
  collectBeatPortraitPaths,
  computeFallbackSpeechEnergy,
  computeVoiceTransform,
  getBeatGestureKeyframes,
  getCharacterMotionProfile,
  resolveStageTransitions,
} from '../vignetteMotion';
import {
  computeCampaignUnlocksUpToShift,
  selectEndlessWordPool,
  selectShiftWordPool,
} from '../wordSelector';

function mkTestOrder(
  orderId: string,
  wordId: string,
  overrides: Partial<CustomerOrder> = {},
): CustomerOrder {
  const quantity: OrderQuantity = overrides.quantity ?? 1;
  const word = CATALOG_BY_ID[wordId]!;
  return {
    orderId,
    characterId: 'nonna-rosa',
    wordId,
    quantity,
    levelAtArrival: 1,
    items: overrides.items ?? [
      {
        itemIndex: 0,
        wordId,
        quantity,
        adjectiveId: overrides.adjectiveId,
        modalFrame: word.kind === 'infinitive' ? word.requestCarrier : undefined,
        levelAtArrival: 1,
        delivered: false,
      },
    ],
    isVipAudioOnly: false,
    isMattoDaily: false,
    appearance: {
      skin: '#EAC09E',
      hairStyle: 0,
      hairColor: '#2A1B14',
      outfitStyle: 0,
      outfitColor: '#C45D3E',
      hatStyle: 0,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
    ...overrides,
  };
}

function mkTestActiveCustomer(
  order: CustomerOrder,
  lane: 0 | 1 | 2,
  overrides: Partial<ActiveCustomer> = {},
): ActiveCustomer {
  return {
    order,
    lane,
    patienceMs: 25000,
    maxPatienceMs: 25000,
    deliveredQty: 0,
    deliveredItemIndices: [],
    firstItemServedAt: null,
    status: 'waiting',
    peekedPicture: false,
    revealedVipText: false,
    usedBubbleHint: false,
    smudgeWiped: !order.isRainSmudged,
    ferryTimerMs: order.isFerryHorn ? ECONOMY_CONFIG.twistBonuses.ferryHornTimerMs : null,
    ferryMaxTimerMs: order.isFerryHorn ? ECONOMY_CONFIG.twistBonuses.ferryHornTimerMs : null,
    ferryHornMissed: false,
    ferryPopMessage: null,
    coupleGlowRemainingMs: null,
    couplePartnerServed: false,
    wrongAttempts: 0,
    reactionMessage: null,
    reactionSubtext: null,
    lastCoinDelta: null,
    ...overrides,
  };
}

describe('Campaign structure, decoupled vocabulary, Piazzas & comics', () => {
  test('models 8 asymmetric chapters summing to 160 shifts with exact content quotas', () => {
    expect(CHAPTERS.length).toBe(8);
    expect(CHAPTERS.map((c) => c.shiftCount)).toEqual([12, 16, 18, 20, 22, 24, 24, 24]);
    expect(ALL_SHIFTS.length).toBe(160);

    const totalNewNouns = ALL_SHIFTS.reduce((sum, s) => sum + s.newNounQuota, 0);
    const uniqueAdjs = new Set(ALL_SHIFTS.flatMap((s) => s.newAdjectives));
    const uniqueInfs = new Set(ALL_SHIFTS.flatMap((s) => s.newInfinitives));
    const uniqueNums = new Set(ALL_SHIFTS.flatMap((s) => s.newQuantities));

    expect(totalNewNouns).toBe(274);
    expect(uniqueAdjs.size).toBe(42);
    expect(uniqueInfs.size).toBe(8);
    expect(uniqueNums.size).toBe(7);
    expect(ALL_SHIFTS.every((s) => s.mechanics.allowTrash)).toBe(true);
  });

  test('keeps vocab words strictly decoupled from chapterId or shiftId', () => {
    for (const word of CATALOG) {
      const record = word as unknown as Record<string, unknown>;
      expect('chapterId' in record).toBe(false);
      expect('shiftId' in record).toBe(false);
    }
  });

  test('validates all 31 story vignettes (Ch. 1-2 enriched 3+ panels) and 8 Piazzas (24 real-art decorations) + 8 Finale Souvenirs', () => {
    expect(COMIC_BEATS.length).toBe(31);
    for (const beat of COMIC_BEATS) {
      const shift = getShiftById(beat.triggerShiftId);
      expect(shift).toBeDefined();
      expect(beat.panels.length).toBeGreaterThanOrEqual(2);
      if (beat.chapterId <= 2) {
        expect(beat.panels.length).toBeGreaterThanOrEqual(3);
      }

      const panelIds = new Set<string>();
      for (const panel of beat.panels) {
        expect(panel.id.length).toBeGreaterThan(0);
        expect(panelIds.has(panel.id)).toBe(false);
        panelIds.add(panel.id);

        expect(CAST_BY_ID[panel.speakerId]).toBeDefined();
        if (panel.listenerId) {
          expect(CAST_BY_ID[panel.listenerId]).toBeDefined();
        }
        expect(panel.italianLine.length).toBeGreaterThan(3);
        expect(panel.englishTranslation.length).toBeGreaterThan(3);
        if (panel.narratorIt) {
          expect(panel.narratorEn && panel.narratorEn.length > 0).toBe(true);
        }
      }
    }

    const publicRoot = resolve(import.meta.dir, '../../../public');
    expect(PIAZZAS.length).toBe(8);
    expect(ALL_PIAZZA_DECORATIONS.length).toBe(24);
    for (const p of PIAZZAS) {
      expect(p.decorations.length).toBe(3);
      expect(p.decorations.filter((d) => d.slot === 'landmark').length).toBe(1);
      expect(p.decorations.filter((d) => d.slot === 'seating').length).toBe(1);
      expect(p.decorations.filter((d) => d.slot === 'detail').length).toBe(1);
      expect(p.completionPerk.id.length).toBeGreaterThan(0);
      for (const dec of p.decorations) {
        expect(ECONOMY_CONFIG.piazzaDecorationPrices[dec.id]).toBe(dec.cost);
        for (const piece of dec.pieces) {
          expect(existsSync(resolve(publicRoot, piece.assetPath.slice(1)))).toBe(true);
        }
      }
    }

    const souvenirs = STALL_UPGRADES.filter((u) => u.chapterFinaleReward !== undefined);
    expect(souvenirs.length).toBe(8);
    for (const s of souvenirs) {
      expect(s.cost).toBe(0);
      expect(s.slot).toBe('souvenir');
    }
  });

  test('resolves 1-character solo & 2-character vignette staging, audio paths, Ch. 1-2 MP3 assets, and store flow', () => {
    // Solo opening panel on 1.1
    const beat11 = COMIC_BEATS_BY_ID['comic-1-1']!;
    expect(resolvePanelStage(beat11, 0)).toEqual([
      {
        characterId: 'nonna-rosa',
        mood: 'impatient',
        isSpeaking: true,
        side: 'center',
      },
    ]);

    // Consistent 2-character left/right stage across turns with dimmed listener
    expect(resolvePanelStage(beat11, 1)).toEqual([
      {
        characterId: 'nonna-rosa',
        mood: 'neutral',
        isSpeaking: false,
        side: 'left',
      },
      {
        characterId: 'marco-il-postino',
        mood: 'neutral',
        isSpeaking: true,
        side: 'right',
      },
    ]);
    expect(resolvePanelStage(beat11, 2)).toEqual([
      {
        characterId: 'nonna-rosa',
        mood: 'happy',
        isSpeaking: true,
        side: 'left',
      },
      {
        characterId: 'marco-il-postino',
        mood: 'happy',
        isSpeaking: false,
        side: 'right',
      },
    ]);

    const beat13 = COMIC_BEATS_BY_ID['comic-1-3']!;
    expect(resolvePanelStage(beat13, 0)).toEqual([
      {
        characterId: 'la-sindaca-bernardi',
        mood: 'impatient',
        isSpeaking: true,
        side: 'left',
      },
      {
        characterId: 'nonna-rosa',
        mood: 'neutral',
        isSpeaking: false,
        side: 'right',
      },
    ]);
    expect(resolvePanelStage(beat13, 1)).toEqual([
      {
        characterId: 'la-sindaca-bernardi',
        mood: 'impatient',
        isSpeaking: false,
        side: 'left',
      },
      {
        characterId: 'nonna-rosa',
        mood: 'happy',
        isSpeaking: true,
        side: 'right',
      },
    ]);

    // Fallback staging on Ch. 3-8 beats without explicit stageCast
    const beat31 = COMIC_BEATS_BY_ID['comic-3-1']!;
    expect(resolvePanelStage(beat31, 0)).toEqual([
      {
        characterId: 'elena-la-viaggiatrice',
        mood: 'neutral',
        isSpeaking: true,
        side: 'left',
      },
      {
        characterId: 'la-sindaca-bernardi',
        mood: 'neutral',
        isSpeaking: false,
        side: 'right',
      },
    ]);
    expect(resolvePanelStage(beat31, 1)).toEqual([
      {
        characterId: 'elena-la-viaggiatrice',
        mood: 'neutral',
        isSpeaking: false,
        side: 'left',
      },
      {
        characterId: 'la-sindaca-bernardi',
        mood: 'impatient',
        isSpeaking: true,
        side: 'right',
      },
    ]);

    // Deterministic audio source paths
    expect(buildComicAudioSrc('comic-1-1', 'p1', 'narrator')).toBe(
      '/audio/comics/comic-1-1_p1_narrator.mp3',
    );
    expect(buildComicAudioSrc('comic-1-1', 'p1', 'narrator', true)).toBe(
      '/audio/comics/comic-1-1_p1_narrator_slow.mp3',
    );
    expect(buildComicAudioSrc('comic-2-16', 'p3', 'line')).toBe(
      '/audio/comics/comic-2-16_p3_line.mp3',
    );
    expect(buildComicAudioSrc('comic-2-16', 'p3', 'line', true)).toBe(
      '/audio/comics/comic-2-16_p3_line_slow.mp3',
    );

    // Every Chapter 1 & 2 panel has normal + slow MP3 assets on disk
    const publicRoot = resolve(import.meta.dir, '../../../public');
    for (const beat of COMIC_BEATS.filter((b) => b.chapterId <= 2)) {
      for (const panel of beat.panels) {
        const linePath = resolve(
          publicRoot,
          buildComicAudioSrc(beat.id, panel.id, 'line', false).slice(1),
        );
        const lineSlowPath = resolve(
          publicRoot,
          buildComicAudioSrc(beat.id, panel.id, 'line', true).slice(1),
        );
        expect(existsSync(linePath)).toBe(true);
        expect(existsSync(lineSlowPath)).toBe(true);

        if (panel.narratorIt) {
          const narrPath = resolve(
            publicRoot,
            buildComicAudioSrc(beat.id, panel.id, 'narrator', false).slice(1),
          );
          const narrSlowPath = resolve(
            publicRoot,
            buildComicAudioSrc(beat.id, panel.id, 'narrator', true).slice(1),
          );
          expect(existsSync(narrPath)).toBe(true);
          expect(existsSync(narrSlowPath)).toBe(true);
        }
      }
    }

    // Store vignette pre-shift & replay lifecycle
    useGameStore.setState({
      stallOpened: true,
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      replayingComicBeatId: null,
      modalPaused: false,
      profile: {
        ...DEFAULT_PROFILE,
        seenComicBeatIds: [],
      },
    });

    useGameStore.getState().startShift(1);
    let st = useGameStore.getState();
    expect(st.pendingComicBeatId).toBe('comic-1-1');
    expect(st.pendingPostComicAction).toBe('start-shift');
    expect(st.modalPaused).toBe(true);

    useGameStore.getState().dismissComicBeat();
    st = useGameStore.getState();
    expect(st.pendingComicBeatId).toBeNull();
    expect(st.modalPaused).toBe(false);
    expect(st.profile.seenComicBeatIds).toContain('comic-1-1');

    useGameStore.getState().openComicBeatReplay('comic-1-1');
    expect(useGameStore.getState().replayingComicBeatId).toBe('comic-1-1');
    useGameStore.getState().closeComicBeatReplay();
    expect(useGameStore.getState().replayingComicBeatId).toBeNull();
  });

  test('computes persistent vignette stage transitions, cast motion profiles, grounded gestures, voice clamps & portrait assets', () => {
    const beat11 = COMIC_BEATS_BY_ID['comic-1-1']!;
    const p0 = resolveStageTransitions(beat11, 0, null);
    expect(p0).toHaveLength(1);
    expect(p0[0]).toMatchObject({
      slot: { characterId: 'nonna-rosa', side: 'center', isSpeaking: true },
      wasOnStage: false,
      becameSpeaker: true,
    });

    const p0To1 = resolveStageTransitions(beat11, 1, 0);
    expect(p0To1).toHaveLength(2);
    expect(p0To1[0]).toMatchObject({
      slot: { characterId: 'nonna-rosa', side: 'left', mood: 'neutral', isSpeaking: false },
      wasOnStage: true,
      prevSide: 'center',
      prevMood: 'impatient',
      moodChanged: true,
      becameSpeaker: false,
      stayedSpeaker: false,
    });
    expect(p0To1[1]).toMatchObject({
      slot: { characterId: 'marco-il-postino', side: 'right', isSpeaking: true },
      wasOnStage: false,
      entranceSide: 'right',
      becameSpeaker: true,
    });

    const beat13 = COMIC_BEATS_BY_ID['comic-1-3']!;
    const p1To2 = resolveStageTransitions(beat13, 2, 1);
    expect(p1To2[0]).toMatchObject({
      slot: { characterId: 'la-sindaca-bernardi', mood: 'happy', isSpeaking: false },
      moodChanged: true,
      prevMood: 'impatient',
    });
    expect(p1To2[1]).toMatchObject({
      slot: { characterId: 'nonna-rosa', isSpeaking: true },
      stayedSpeaker: true,
    });

    // Every cast member has a distinct motion profile with positive energy & breathing cadence
    expect(CAST_MEMBERS).toHaveLength(11);
    for (const member of CAST_MEMBERS) {
      const profile = CHARACTER_MOTION_PROFILES[member.id];
      expect(profile).toBeDefined();
      expect(profile.energy).toBeGreaterThan(0);
      expect(profile.breathPeriod).toBeGreaterThan(0);
      expect(getCharacterMotionProfile(member.id)).toEqual(profile);
    }

    // Grounded beat gesture & voice transform bounds across moods, characters, and extreme energies
    const moods: PortraitMood[] = ['neutral', 'happy', 'impatient', 'vip-shades'];
    const allMetas = [...p0, ...p0To1, ...p1To2];
    for (const member of CAST_MEMBERS) {
      const profile = getCharacterMotionProfile(member.id);
      for (const meta of allMetas) {
        const kf = getBeatGestureKeyframes(meta, profile);
        for (const y of kf.y) {
          expect(y).toBeGreaterThanOrEqual(-4.5);
        }
        for (const r of kf.rotate) {
          expect(Math.abs(r)).toBeLessThanOrEqual(2.4);
        }
      }
      for (const mood of moods) {
        for (const energy of [0, 0.5, 1, 2]) {
          for (const t of [0, 0.17, 0.43, 1.25]) {
            const vt = computeVoiceTransform(energy, t, mood, profile, 'left');
            expect(vt.y).toBeGreaterThanOrEqual(-3.5);
            expect(vt.y).toBeLessThanOrEqual(0);
            expect(vt.scaleY).toBeLessThanOrEqual(1.05);
            expect(vt.scaleY).toBeGreaterThanOrEqual(1);
            expect(vt.scaleX).toBeGreaterThanOrEqual(0.965);
            expect(vt.scaleX).toBeLessThanOrEqual(1);
            expect(Math.abs(vt.rotate)).toBeLessThanOrEqual(2.4);
          }
        }
      }
    }

    // Fallback speech cadence yields finite [0, 1] values
    for (const mood of moods) {
      for (const slow of [false, true]) {
        for (let t = 0; t <= 4.5; t += 0.25) {
          const val = computeFallbackSpeechEnergy(t, mood, slow);
          expect(Number.isFinite(val)).toBe(true);
          expect(val).toBeGreaterThanOrEqual(0);
          expect(val).toBeLessThanOrEqual(1);
        }
      }
    }

    // Deduplicated beat portrait paths all resolve to real WebP assets under public/
    const publicRoot = resolve(import.meta.dir, '../../../public');
    for (const beat of COMIC_BEATS) {
      const paths = collectBeatPortraitPaths(beat);
      expect(paths.length).toBeGreaterThan(0);
      expect(new Set(paths).size).toBe(paths.length);
      for (const p of paths) {
        expect(existsSync(resolve(publicRoot, p.slice(1)))).toBe(true);
      }
    }

    // Idle voice analyser queries cleanly return false / 0
    expect(soundEngine.hasLiveVoiceAnalyser()).toBe(false);
    expect(soundEngine.getVoiceEnergy()).toBe(0);
  });
});

describe('Shift Word Selector & Endless drip', () => {
  test('honors pinnedUnlocks and produces 0 new unlocks on Ripasso / Ora di Punta shifts', () => {
    const s1 = computeCampaignUnlocksUpToShift(1, CATALOG);
    expect(s1.newlyUnlockedWordIds).toEqual(['caffe', 'pane', 'acqua']);

    const s2 = computeCampaignUnlocksUpToShift(2, CATALOG);
    expect(s2.newlyUnlockedWordIds).toEqual(['mela', 'latte']);

    const s4Ripasso = computeCampaignUnlocksUpToShift(4, CATALOG, ['pizza', 'vino']);
    expect(s4Ripasso.newlyUnlockedWordIds).toEqual([]);

    const s6Rush = computeCampaignUnlocksUpToShift(6, CATALOG, ['torta']);
    expect(s6Rush.newlyUnlockedWordIds).toEqual([]);

    const s210 = getShiftById('2.10')!;
    const u210 = computeCampaignUnlocksUpToShift(s210.globalIndex, CATALOG);
    expect(u210.newlyUnlockedInfinitiveIds).toEqual(['mangiare', 'bere', 'dormire', 'pagare']);

    const s213 = getShiftById('2.13')!;
    const u213 = computeCampaignUnlocksUpToShift(s213.globalIndex, CATALOG);
    expect(u213.newlyUnlockedInfinitiveIds).toEqual(['aprire', 'chiudere', 'leggere', 'correre']);
  });

  test('prioritizes lower-mastery earlier words in ~70/30 blend and recycles gracefully past 78 nouns', () => {
    const shift20 = getShiftById('2.8')!;
    const unlocks20 = computeCampaignUnlocksUpToShift(shift20.globalIndex, CATALOG);
    expect(unlocks20.earlierWordIds.length).toBeGreaterThan(2);

    const weakestEarlier = unlocks20.earlierWordIds[0];
    const masteredEarlier = unlocks20.earlierWordIds[unlocks20.earlierWordIds.length - 1];

    const progressMap: Record<string, WordProgress> = {};
    for (const id of unlocks20.unlockedWordIds) {
      progressMap[id] = {
        ...createInitialProgress(id),
        level: id === weakestEarlier ? 0 : id === masteredEarlier ? 3 : 2,
        timesCorrect: id === weakestEarlier ? 0 : 12,
        timesWrong: id === weakestEarlier ? 4 : 0,
        nextReviewAt: id === weakestEarlier ? 0 : Date.now() + 999999,
      };
    }

    const poolRes = selectShiftWordPool({
      shiftConfig: shift20,
      catalog: CATALOG,
      progressMap,
      targetSlots: 20,
    });
    expect(poolRes.selectedWordIds.length).toBe(20);
    expect(poolRes.selectedWordIds).toContain(weakestEarlier);

    // Late campaign shifts gracefully recycle once 78 nouns are all unlocked
    const s100 = generateCampaignShiftQueue({
      shiftNumber: 100,
      catalog: CATALOG,
      progressMap: {},
      mattoDailyWordId: 'caffe',
      mattoDailyAlreadyClaimed: true,
    });
    expect(s100.orders.length).toBeGreaterThanOrEqual(12);
    expect(s100.orders.every((o) => Boolean(CATALOG_BY_ID[o.wordId]))).toBe(true);
    expect(NOUN_CATALOG.length).toBe(78);

    // Endless drip releases 2-3 still-locked bonus words, and 0 on dripBonusCount: 0
    const subsetUnlocked = CATALOG.slice(0, 60).map((w) => w.id);
    const endlessRun1 = selectEndlessWordPool({
      catalog: CATALOG,
      progressMap: {},
      unlockedWordIds: subsetUnlocked,
      targetSlots: 16,
    });
    expect(endlessRun1.newlyDrippedBonusIds.length).toBe(3);

    const endlessRefill = selectEndlessWordPool({
      catalog: CATALOG,
      progressMap: {},
      unlockedWordIds: subsetUnlocked,
      targetSlots: 8,
      dripBonusCount: 0,
    });
    expect(endlessRefill.newlyDrippedBonusIds).toEqual([]);
  });
});

describe('Buoni Azione infinitives & 42 adjectives (visual + abstract seals)', () => {
  test('matches infinitives cleanly without colliding with aperto/vicino and inflects new adjectives + x6-x8', () => {
    expect(resolveExactOrBest('eat', CATALOG)?.wordId).toBe('mangiare');
    expect(resolveExactOrBest('to eat', CATALOG)?.wordId).toBe('mangiare');
    expect(resolveExactOrBest('sleep', CATALOG)?.wordId).toBe('dormire');
    expect(resolveExactOrBest('to sleep', CATALOG)?.wordId).toBe('dormire');
    expect(resolveExactOrBest('open', CATALOG)?.wordId).toBe('aprire');
    expect(resolveExactOrBest('close', CATALOG)?.wordId).toBe('chiudere');

    // Adjective phrases remain collision-free
    expect(parseQuantityAndQuery('open door')).toMatchObject({
      adjectiveId: 'aperto',
      term: 'door',
    });
    expect(resolveExactOrBest('open door', CATALOG)?.wordId).toBe('porta');
    expect(parseQuantityAndQuery('near house')).toMatchObject({
      adjectiveId: 'vicino',
      term: 'house',
    });

    // Irregular & abstract adjective agreement
    expect(inflectAdjective('fresco', 'm', false)).toBe('fresco');
    expect(inflectAdjective('fresco', 'm', true)).toBe('freschi');
    expect(inflectAdjective('fresco', 'f', true)).toBe('fresche');
    expect(inflectAdjective('lungo', 'm', true)).toBe('lunghi');
    expect(inflectAdjective('lungo', 'f', true)).toBe('lunghe');
    expect(inflectAdjective('felice', 'f', false)).toBe('felice');
    expect(inflectAdjective('felice', 'f', true)).toBe('felici');
    expect(inflectAdjective('buono', 'f', false)).toBe('buona');
    expect(inflectAdjective('buono', 'm', true)).toBe('buoni');
    expect(inflectAdjective('buono', 'f', true)).toBe('buone');
    expect(inflectAdjective('facile', 'm', true)).toBe('facili');

    expect(ADJECTIVES.length).toBe(42);
    expect(QUANTITY_STAMPS.map((q) => q.quantity)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(formatOrderShortItalian(CATALOG_BY_ID['mela'], 6)).toBe('Sei mele!');
    expect(formatOrderFullItalian(CATALOG_BY_ID['caffe'], 8, 'pronto')).toBe(
      'Vorrei otto caffè pronti!',
    );
    expect(formatOrderShortItalian(CATALOG_BY_ID['dormire'], 1, undefined, 'Devo dormire!')).toBe(
      'Devo dormire!',
    );
  });

  test('makes Infinitive Action Tickets immune to quantity/adjective stamps with shake, while allowing box & delivery', () => {
    const dormire = CATALOG_BY_ID['dormire']!;
    expect(dormire.kind).toBe('infinitive');

    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: 35,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      armedTool: null,
      rejectedStampSlotId: null,
      rejectedStampSeq: 0,
      progressMap: {},
      combo: 0,
      coinsEarnedToday: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 2,
      pendingQueue: [],
      focusedOrderId: 'ord-dormire',
      prepSlots: [null, null],
      activeCustomers: [
        mkTestActiveCustomer(mkTestOrder('ord-dormire', 'dormire'), 1),
        mkTestActiveCustomer(mkTestOrder('ord-mela', 'mela'), 0),
      ],
    });

    expect(useGameStore.getState().conjureWord('dormire', 3, 'rosso')).toBe(true);
    let slot = useGameStore.getState().prepSlots[0]!;
    // Infinitive strips quantity & adjective even on direct typed conjure
    expect(slot.wordId).toBe('dormire');
    expect(slot.quantity).toBe(1);
    expect(slot.adjectiveId).toBeUndefined();

    // Quantity & adjective stamps bounce off with gentle shake
    useGameStore.getState().applyQuantityStampToSlot(slot.slotId, 4);
    let st = useGameStore.getState();
    expect(st.prepSlots[0]?.quantity).toBe(1);
    expect(st.rejectedStampSlotId).toBe(slot.slotId);
    expect(st.rejectedStampSeq).toBe(1);

    useGameStore.getState().applyAdjectiveStampToSlot(slot.slotId, 'buono');
    st = useGameStore.getState();
    expect(st.prepSlots[0]?.adjectiveId).toBeUndefined();
    expect(st.rejectedStampSeq).toBe(2);

    // Boxing and delivering works cleanly
    useGameStore.getState().wrapPrepSlot(slot.slotId);
    expect(useGameStore.getState().prepSlots[0]?.isBoxed).toBe(true);
    useGameStore.getState().deliverItem(slot.slotId, 'ord-dormire');

    st = useGameStore.getState();
    expect(st.prepSlots[0]).toBeNull();
    expect(st.activeCustomers.find((c) => c.order.orderId === 'ord-dormire')?.status).toBe('served');
    expect(st.coinsEarnedToday).toBeGreaterThan(ECONOMY_CONFIG.orderPayouts.baseOrderCoins);
    expect(INFINITIVE_CATALOG.every((inf) => inf.kind === 'infinitive')).toBe(true);
  });
});

describe('Timed shifts & all 5 chapter twists', () => {
  test('runs ripasso_veloce (120s) & ora_di_punta (150s), locks refills to shift adjectives, and finishes at 0ms', () => {
    const shift314 = getShiftById('3.14')!;
    const shift27 = getShiftById('2.7')!;

    expect(computeShiftStars(13, 0, 0, { mode: 'timed', focus: 'ripasso_veloce' })).toBe(3);
    expect(computeShiftStars(8, 0, 0, { mode: 'timed', focus: 'ripasso_veloce' })).toBe(2);
    expect(computeShiftStars(4, 0, 0, { mode: 'timed', focus: 'ripasso_veloce' })).toBe(1);
    expect(computeShiftStars(16, 0, 0, { mode: 'timed', focus: 'ora_di_punta' })).toBe(3);

    useGameStore.getState().startShift(shift314.globalIndex, { skipComic: true });
    let st = useGameStore.getState();
    expect(st.shiftMode).toBe('timed');
    expect(st.shiftTimeRemainingMs).toBe(120_000);
    expect(st.shiftAdjectiveIds.length).toBeLessThanOrEqual(6);

    const refill = generateTimedRefillOrders({
      shiftNumber: shift314.globalIndex,
      catalog: CATALOG,
      progressMap: {},
      unlockedWordIds: [],
      shiftAdjectiveIds: st.shiftAdjectiveIds,
      unlockedQuantities: st.unlockedShiftQuantities,
      mattoDailyWordId: 'caffe',
      mattoDailyAlreadyClaimed: true,
      count: 10,
    });
    const allowedAdj = new Set(st.shiftAdjectiveIds);
    for (const o of refill) {
      for (const it of o.items) {
        if (it.adjectiveId) {
          expect(allowedAdj.has(it.adjectiveId as typeof st.shiftAdjectiveIds[number])).toBe(true);
        }
      }
    }

    useGameStore.getState().startShift(shift27.globalIndex, { skipComic: true });
    st = useGameStore.getState();
    expect(st.shiftMode).toBe('timed');
    expect(st.shiftTimeRemainingMs).toBe(150_000);

    // Reaching 0ms completes timed shift & generates DaySummary
    useGameStore.setState({
      shiftTimeRemainingMs: 120,
      servedCountToday: 13,
      pendingComicBeatId: null,
      modalPaused: false,
      daySummary: null,
    });
    useGameStore.getState().tickTimers(200);
    st = useGameStore.getState();
    expect(st.shiftTimeRemainingMs).toBe(0);
    expect(st.daySummary?.shiftMode).toBe('timed');
    expect(st.daySummary?.starsEarned).toBe(2);
  });

  test('supports Dual-Item Orders & Combo Harmony Bonus (Ch. 3-4 twist)', () => {
    const shiftCh4 = getShiftById('4.3')!;
    const dualOrder = mkTestOrder('ord-dual', 'caffe', {
      items: [
        {
          itemIndex: 0,
          wordId: 'caffe',
          quantity: 1,
          levelAtArrival: 1,
          delivered: false,
        },
        {
          itemIndex: 1,
          wordId: 'panino',
          quantity: 2,
          levelAtArrival: 1,
          delivered: false,
        },
      ],
    });

    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: shiftCh4.globalIndex,
      activeShiftId: shiftCh4.id,
      activeMechanics: shiftCh4.mechanics,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      armedTool: null,
      combo: 0,
      coinsEarnedToday: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      harmonyCountToday: 0,
      totalOrdersToday: 3,
      pendingQueue: [],
      focusedOrderId: 'ord-dual',
      prepSlots: [
        {
          slotId: 'slot-caffe',
          slotIndex: 0,
          wordId: 'caffe',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
        {
          slotId: 'slot-panino',
          slotIndex: 1,
          wordId: 'panino',
          variantIndex: 0,
          quantity: 2,
          isBoxed: true,
          addedAt: 2,
          lastUsedAt: 2,
          isNewConjure: false,
        },
      ],
      activeCustomers: [
        mkTestActiveCustomer(dualOrder, 1),
        mkTestActiveCustomer(mkTestOrder('ord-extra', 'mela'), 0),
      ],
    });

    // Deliver item 1 -> customer stays waiting, harmony clock starts
    useGameStore.getState().deliverItem('slot-caffe', 'ord-dual');
    let st = useGameStore.getState();
    let dualCust = st.activeCustomers.find((c) => c.order.orderId === 'ord-dual')!;
    expect(dualCust.status).toBe('waiting');
    expect(dualCust.deliveredItemIndices).toEqual([0]);
    expect(dualCust.firstItemServedAt).not.toBeNull();
    expect(st.servedCountToday).toBe(0);

    // Deliver item 2 immediately -> Combo Harmony bonus fires
    useGameStore.getState().deliverItem('slot-panino', 'ord-dual');
    st = useGameStore.getState();
    dualCust = st.activeCustomers.find((c) => c.order.orderId === 'ord-dual')!;
    expect(dualCust.status).toBe('served');
    expect(dualCust.comboHarmonyTriggered).toBe(true);
    expect(st.harmonyCountToday).toBe(1);
    expect(st.servedCountToday).toBe(1);
  });

  test('supports Rain-Smudged wipe (Ch. 5) & Ferry Horn 2x + non-walkoff horn pop-off (Ch. 6)', () => {
    const smudgeOrder = mkTestOrder('ord-rain', 'ombrello', {
      isRainSmudged: true,
      smudgedToken: 'ombrello',
    });
    const ferryFast = mkTestOrder('ord-ferry-fast', 'pesce', {
      isFerryHorn: true,
    });
    const ferrySlow = mkTestOrder('ord-ferry-slow', 'acqua', {
      isFerryHorn: true,
    });

    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: getShiftById('6.4')!.globalIndex,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      armedTool: null,
      combo: 3,
      coinsEarnedToday: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 4,
      pendingQueue: [],
      focusedOrderId: 'ord-rain',
      prepSlots: [
        {
          slotId: 'slot-pesce',
          slotIndex: 0,
          wordId: 'pesce',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
      ],
      activeCustomers: [
        mkTestActiveCustomer(smudgeOrder, 0),
        mkTestActiveCustomer(ferryFast, 1, { ferryTimerMs: 9000 }),
        mkTestActiveCustomer(ferrySlow, 2, { ferryTimerMs: 120 }),
      ],
    });

    // Rain-Smudged starts un-wiped; wiping sets smudgeWiped: true
    expect(useGameStore.getState().activeCustomers[0].smudgeWiped).toBe(false);
    useGameStore.getState().wipeSmudge('ord-rain');
    expect(useGameStore.getState().activeCustomers[0].smudgeWiped).toBe(true);

    // Ferry horn expires on ord-ferry-slow -> stays in line as normal customer, combo preserved
    useGameStore.getState().tickTimers(200);
    let st = useGameStore.getState();
    const slowed = st.activeCustomers.find((c) => c.order.orderId === 'ord-ferry-slow')!;
    expect(slowed.ferryHornMissed).toBe(true);
    expect(slowed.status).toBe('waiting');
    expect(st.combo).toBe(3);

    // Serving ord-ferry-fast before ferry timer expires grants 2x coins (even integer)
    useGameStore.getState().deliverItem('slot-pesce', 'ord-ferry-fast');
    st = useGameStore.getState();
    const fastDelta =
      st.activeCustomers.find((c) => c.order.orderId === 'ord-ferry-fast')?.lastCoinDelta ?? 0;
    expect(fastDelta % 2).toBe(0);
    expect(fastDelta).toBeGreaterThanOrEqual(
      ECONOMY_CONFIG.orderPayouts.baseOrderCoins * ECONOMY_CONFIG.twistBonuses.ferryHornMultiplier,
    );
  });

  test('supports Paired Couples: middle->edge solo slide, 10s Celebration glow & solo walkoff fallback (Ch. 7)', () => {
    const coupleShift = getShiftById('7.3')!;
    const soloOrder = mkTestOrder('ord-solo', 'vino');
    const partnerA = mkTestOrder('ord-cp-a', 'torta', {
      couplePairId: 'pair-1',
      coupleRole: 'left',
    });
    const partnerB = mkTestOrder('ord-cp-b', 'fiore', {
      couplePairId: 'pair-1',
      coupleRole: 'right',
    });

    // Solo customer occupies middle lane 1; spawn cooldown ready; couple waiting at head of queue
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: coupleShift.globalIndex,
      activeMechanics: coupleShift.mechanics,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      armedTool: null,
      combo: 0,
      coinsEarnedToday: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      coupleBonusCountToday: 0,
      totalOrdersToday: 4,
      spawnCooldownMs: 0,
      pendingQueue: [partnerA, partnerB],
      focusedOrderId: 'ord-solo',
      prepSlots: [
        {
          slotId: 'slot-torta',
          slotIndex: 0,
          wordId: 'torta',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
        {
          slotId: 'slot-fiore',
          slotIndex: 1,
          wordId: 'fiore',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
          addedAt: 2,
          lastUsedAt: 2,
          isNewConjure: false,
        },
      ],
      activeCustomers: [mkTestActiveCustomer(soloOrder, 1, { patienceMs: 30000 })],
    });

    // Tick triggers couple spawn: middle-lane solo slides to lane 0, couple lands on adjacent lanes 1 & 2
    useGameStore.getState().tickTimers(100);
    let st = useGameStore.getState();
    const soloMoved = st.activeCustomers.find((c) => c.order.orderId === 'ord-solo')!;
    const custA = st.activeCustomers.find((c) => c.order.orderId === 'ord-cp-a')!;
    const custB = st.activeCustomers.find((c) => c.order.orderId === 'ord-cp-b')!;
    expect(soloMoved.lane).toBe(0);
    expect([custA.lane, custB.lane]).toEqual([1, 2]);

    // Serving Partner A gives Partner B a ~10s celebration glow
    useGameStore.getState().deliverItem('slot-torta', 'ord-cp-a');
    st = useGameStore.getState();
    const custBAfterA = st.activeCustomers.find((c) => c.order.orderId === 'ord-cp-b')!;
    expect(custBAfterA.couplePartnerServed).toBe(true);
    expect(custBAfterA.coupleGlowRemainingMs).toBe(ECONOMY_CONFIG.twistBonuses.pairedCoupleGlowMs);

    // Serving Partner B within glow window awards Paired Couple Celebration bonus
    useGameStore.getState().deliverItem('slot-fiore', 'ord-cp-b');
    st = useGameStore.getState();
    const custBServed = st.activeCustomers.find((c) => c.order.orderId === 'ord-cp-b')!;
    expect(custBServed.coupleBonusTriggered).toBe(true);
    expect(st.coupleBonusCountToday).toBe(1);

    // Walkoff solo fallback: if one partner walks off, surviving partner turns solo
    const pair2A = mkTestOrder('ord-p2a', 'mela', {
      couplePairId: 'pair-2',
      coupleRole: 'left',
    });
    const pair2B = mkTestOrder('ord-p2b', 'pane', {
      couplePairId: 'pair-2',
      coupleRole: 'right',
    });
    useGameStore.setState({
      activeCustomers: [
        mkTestActiveCustomer(pair2A, 1, { patienceMs: 100 }),
        mkTestActiveCustomer(pair2B, 2, { patienceMs: 15000 }),
      ],
      pendingQueue: [],
      totalOrdersToday: 4,
      servedCountToday: 0,
    });
    useGameStore.getState().tickTimers(200);
    const survivor = useGameStore
      .getState()
      .activeCustomers.find((c) => c.order.orderId === 'ord-p2b')!;
    expect(survivor.status).toBe('waiting');
    expect(survivor.order.couplePairId).toBeUndefined();
    expect(survivor.couplePartnerServed).toBe(false);
  });
});

describe('Piazza unlocks, Studio decoration purchases & Finale rewards', () => {
  test('resolves gameplay Piazza by chapter (or Endless selection) and enforces chapter unlock for customization', async () => {
    expect(
      resolveGameplayPiazzaId({ isEndlessRun: false, chapterId: 1 }),
    ).toBe('piazza-del-sole');
    expect(
      resolveGameplayPiazzaId({ isEndlessRun: false, chapterId: 2 }),
    ).toBe('il-prato-del-tendone');
    expect(
      resolveGameplayPiazzaId({
        isEndlessRun: true,
        endlessPiazzaId: 'il-molo-del-porto',
        chapterId: 8,
      }),
    ).toBe('il-molo-del-porto');

    useGameStore.setState({
      stallOpened: true,
      profile: {
        ...DEFAULT_PROFILE,
        coins: 1200,
        highestUnlockedShift: 1,
        dayNumber: 1,
        unlockedPiazzas: ['piazza-del-sole'],
        equippedPiazzaId: 'piazza-del-sole',
      },
    });

    // At Shift 1, Ch. 1 Piazza is unlocked and Ch. 2 Piazza is locked
    let st = useGameStore.getState();
    expect(isPiazzaUnlockedForProfile('piazza-del-sole', st.profile)).toBe(true);
    expect(isPiazzaUnlockedForProfile('il-prato-del-tendone', st.profile)).toBe(false);

    // Locked Ch. 2 Piazza decoration purchase is rejected without spending coins
    const ch2DecId = 'il-prato-del-tendone_landmark_striped-circus-tent';
    await useGameStore
      .getState()
      .buyOrEquipPiazzaDecoration('il-prato-del-tendone', 'landmark', ch2DecId);
    st = useGameStore.getState();
    expect(st.profile.coins).toBe(1200);
    expect(st.profile.unlockedPiazzaDecorations).not.toContain(ch2DecId);
    expect(st.profile.equippedPiazzaDecorations['il-prato-del-tendone']?.landmark).toBeUndefined();

    // Buying & equipping a Ch. 1 Piazza decoration deducts economy cost and toggles clean
    const decId = 'piazza-del-sole_landmark_stone-fountain';
    const cost = ECONOMY_CONFIG.piazzaDecorationPrices[decId];
    await useGameStore
      .getState()
      .buyOrEquipPiazzaDecoration('piazza-del-sole', 'landmark', decId);
    st = useGameStore.getState();
    expect(st.profile.coins).toBe(1200 - cost);
    expect(st.profile.unlockedPiazzaDecorations).toContain(decId);
    expect(st.profile.equippedPiazzaDecorations['piazza-del-sole']?.landmark).toBe(decId);

    // Toggling off unequips cleanly while staying unlocked
    await useGameStore
      .getState()
      .buyOrEquipPiazzaDecoration('piazza-del-sole', 'landmark', decId);
    st = useGameStore.getState();
    expect(st.profile.coins).toBe(1200 - cost);
    expect(st.profile.unlockedPiazzaDecorations).toContain(decId);
    expect(st.profile.equippedPiazzaDecorations['piazza-del-sole']?.landmark).toBeUndefined();

    // Unlocking Chapter 2 (Shift 13 = 2.1) unlocks Ch. 2 Piazza for customization
    const shift21 = getShiftById('2.1')!;
    useGameStore.getState().startShift(shift21.globalIndex, { skipComic: true });
    st = useGameStore.getState();
    expect(st.activeChapterId).toBe(2);
    expect(st.profile.highestUnlockedShift).toBe(13);
    expect(st.profile.unlockedPiazzas).toContain('il-prato-del-tendone');
    expect(isPiazzaUnlockedForProfile('il-prato-del-tendone', st.profile)).toBe(true);
    expect(
      resolveGameplayPiazzaId({
        isEndlessRun: st.isEndlessRun,
        endlessPiazzaId: st.endlessConfig.piazzaId,
        chapterId: st.activeChapterId,
      }),
    ).toBe('il-prato-del-tendone');

    // Replaying Shift 1.1 resolves Ch. 1 Piazza for gameplay
    useGameStore.getState().startShift(1, { skipComic: true });
    st = useGameStore.getState();
    expect(st.activeChapterId).toBe(1);
    expect(
      resolveGameplayPiazzaId({
        isEndlessRun: st.isEndlessRun,
        endlessPiazzaId: st.endlessConfig.piazzaId,
        chapterId: st.activeChapterId,
      }),
    ).toBe('piazza-del-sole');

    // Buying Ch. 2 decoration now succeeds and deducts exact economy cost
    const ch2Cost = ECONOMY_CONFIG.piazzaDecorationPrices[ch2DecId];
    const coinsBeforeCh2 = st.profile.coins;
    await useGameStore
      .getState()
      .buyOrEquipPiazzaDecoration('il-prato-del-tendone', 'landmark', ch2DecId);
    st = useGameStore.getState();
    expect(st.profile.coins).toBe(coinsBeforeCh2 - ch2Cost);
    expect(st.profile.unlockedPiazzaDecorations).toContain(ch2DecId);
    expect(st.profile.equippedPiazzaDecorations['il-prato-del-tendone']?.landmark).toBe(
      ch2DecId,
    );
  });

  test('awards Postcard, free Souvenir, next chapter & Endless Mode at Chapter Finales', async () => {
    const finale1 = getShiftById('1.12')!;
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      isEndlessRun: false,
      activeShiftNumber: finale1.globalIndex,
      activeShiftId: finale1.id,
      activeChapterId: 1,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      servedCountToday: finale1.customerCount - 1,
      walkedOffCountToday: 0,
      totalOrdersToday: finale1.customerCount,
      profile: {
        ...DEFAULT_PROFILE,
        coins: 100,
        unlockedPiazzas: ['piazza-del-sole'],
        seenComicBeatIds: ['comic-1-12'],
      },
      prepSlots: [
        {
          slotId: 'slot-end-1',
          slotIndex: 0,
          wordId: 'caffe',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
      ],
      pendingQueue: [],
      focusedOrderId: 'ord-fin-1',
      activeCustomers: [mkTestActiveCustomer(mkTestOrder('ord-fin-1', 'caffe'), 1)],
    });

    useGameStore.getState().deliverItem('slot-end-1', 'ord-fin-1');
    await new Promise((resolve) => setTimeout(resolve, 1150));

    const after1 = useGameStore.getState();
    expect(after1.profile.unlockedPostcards).toContain(1);
    expect(after1.profile.unlockedSouvenirs).toContain('souvenir-ch1-bell');
    expect(after1.profile.unlockedUpgrades).toContain('souvenir-ch1-bell');
    expect(after1.profile.highestUnlockedShift).toBe(13);
    // Chapter 2 unlocks upon clearing 1.12 Finale, unlocking Il Prato del Tendone
    expect(after1.profile.unlockedPiazzas).toContain('il-prato-del-tendone');
    expect(after1.daySummary?.unlockedPiazzaId).toBe('il-prato-del-tendone');
    expect(after1.daySummary?.awardedPostcardChapter).toBe(1);
    expect(after1.daySummary?.awardedSouvenirId).toBe('souvenir-ch1-bell');

    // Shift 8.24 timed finale completion awards Golden Key + Endless Mode synchronously via tickTimers
    const finale8 = getShiftById('8.24')!;
    expect(finale8.isFinale).toBe(true);
    useGameStore.setState({
      isPlayingShift: true,
      activeShiftNumber: finale8.globalIndex,
      activeShiftId: finale8.id,
      activeChapterId: 8,
      shiftMode: 'timed',
      shiftTimeRemainingMs: 100,
      servedCountToday: 16,
      walkedOffCountToday: 0,
      daySummary: null,
      pendingComicBeatId: null,
      modalPaused: false,
      profile: {
        ...after1.profile,
        seenComicBeatIds: ['comic-1-12', 'comic-8-24'],
      },
    });
    useGameStore.getState().tickTimers(200);
    const after8 = useGameStore.getState();
    expect(after8.profile.unlockedPostcards).toContain(8);
    expect(after8.profile.unlockedSouvenirs).toContain('souvenir-ch8-key');
    expect(after8.profile.unlockedUpgrades).toContain('souvenir-ch8-key');
    expect(after8.profile.endlessUnlocked).toBe(true);
    expect(after8.daySummary?.unlockedEndless).toBe(true);
    expect(after8.daySummary?.awardedSouvenirId).toBe('souvenir-ch8-key');

    // Running Endless Mode drips 2-3 still-locked bonus words once catalog exceeds the 274 campaign noun quota
    const extraCampaignNouns = Array.from({ length: 274 - NOUN_CATALOG.length }, (_, idx) => ({
      ...CATALOG[0],
      id: `extra-noun-${idx + 1}`,
      it: `parola${idx + 1}`,
      pluralIt: `parole${idx + 1}`,
      en: `word ${idx + 1}`,
    }));
    const endlessBonusNouns = [
      { ...CATALOG[0], id: 'bonus-1', it: 'limone', pluralIt: 'limoni', en: 'lemon' },
      { ...CATALOG[0], id: 'bonus-2', it: 'miele', pluralIt: 'mieli', en: 'honey' },
      { ...CATALOG[0], id: 'bonus-3', it: 'burro', pluralIt: 'burri', en: 'butter' },
      { ...CATALOG[0], id: 'bonus-4', it: 'pepe', pluralIt: 'pepi', en: 'pepper' },
    ];
    const bigCatalog = [...CATALOG, ...extraCampaignNouns, ...endlessBonusNouns];
    const endlessRes = generateEndlessQueue({
      endlessConfig: {
        piazzaId: 'piazza-delle-stelle',
        mode: 'customers',
        twists: {
          rainSmudged: true,
          ferryHorn: true,
          pairedCouples: false,
          audioVips: true,
        },
      },
      catalog: bigCatalog,
      progressMap: {},
      unlockedWordIds: CATALOG.map((w) => w.id),
      mattoDailyWordId: 'caffe',
      mattoDailyAlreadyClaimed: true,
    });
    expect(endlessRes.newlyDrippedBonusIds).toEqual(['bonus-1', 'bonus-2', 'bonus-3']);
    expect(endlessRes.orders.length).toBe(14);
  });
});

import { ECONOMY_CONFIG } from '../data/economyConfig';
import {
  DEFAULT_EQUIPMENT_LEVELS,
  EQUIPMENT_TRACK_BY_ID,
  EQUIPMENT_TRACKS,
} from '../data/equipment';
import {
  isChapterUnlockedForProfile,
  isPiazzaUnlockedForProfile,
  PIAZZAS,
  PIAZZAS_BY_ID,
} from '../data/piazzas';
import { STALL_UPGRADES } from '../data/upgrades';
import type {
  EquipmentLevel,
  EquipmentTierSpec,
  EquipmentTrackId,
  MasteryLevel,
  OrderQuantity,
  PlayerProfile,
  ShiftFocus,
  StallUpgrade,
  WordKind,
} from '../types/game';

export interface ActiveEconomyPerks {
  cleanOrderTipPct: number;
  allOrderTipPct: number;
  patienceBonusPct: number;
  registerDrainRate: number;
  comboBonusCap: number;
  comboExtraPerStep: number;
  harmonyWindowBonusMs: number;
  comboMistakeShield: boolean;
  vipAudioBonusMult: number;
  rainNoWipeBonusCoins: number;
  slowBellGraceMs: number;
  dualAndInfinitiveMult: number;
  ferryTimerBonusMs: number;
  harmonyRewardMult: number;
  coupleGlowBonusMs: number;
  coupleRewardMult: number;
  infinitiveFlatBonus: number;
  adjectiveFlatBonus: number;
  completedPiazzaIds: string[];
}

export function isPiazzaCompleted(
  piazzaId: string,
  unlockedDecorationIds: readonly string[] = [],
): boolean {
  const piazza = PIAZZAS_BY_ID[piazzaId];
  if (!piazza || piazza.decorations.length === 0) return false;
  const unlocked = new Set(unlockedDecorationIds);
  return piazza.decorations.every((d) => unlocked.has(d.id));
}

export function computeActivePerks(
  profile: Partial<Pick<PlayerProfile, 'equipmentLevels' | 'unlockedPiazzaDecorations'>>,
): ActiveEconomyPerks {
  const levels = {
    ...DEFAULT_EQUIPMENT_LEVELS,
    ...(profile.equipmentLevels ?? {}),
  };

  const espressoLvl = levels.espresso ?? 0;
  const patienceLvl = levels.patience ?? 0;
  const comboLvl = levels.combo ?? 0;
  const audioLvl = levels.audio ?? 0;
  const twistsLvl = levels.twists ?? 0;

  let allOrderTipPct = 0;
  let patienceBonusPct =
    patienceLvl === 1 ? 0.1 : patienceLvl === 2 ? 0.2 : patienceLvl >= 3 ? 0.3 : 0;
  let harmonyWindowBonusMs =
    comboLvl === 2 ? 2000 : comboLvl >= 3 ? 3500 : 0;
  let ferryTimerBonusMs =
    twistsLvl === 2 ? 4000 : twistsLvl >= 3 ? 6000 : 0;
  let coupleGlowBonusMs = twistsLvl >= 3 ? 4000 : 0;
  let infinitiveFlatBonus = 0;
  let adjectiveFlatBonus = 0;

  const unlockedDecs = profile.unlockedPiazzaDecorations ?? [];
  const completedPiazzaIds: string[] = [];

  for (const piazza of PIAZZAS) {
    if (!isPiazzaCompleted(piazza.id, unlockedDecs)) continue;
    completedPiazzaIds.push(piazza.id);
    const perk = piazza.completionPerk;
    switch (perk.kind) {
      case 'all_tips_pct':
        allOrderTipPct += perk.value;
        break;
      case 'infinitive_flat':
        infinitiveFlatBonus += perk.value;
        break;
      case 'harmony_window_ms':
        harmonyWindowBonusMs += perk.value;
        break;
      case 'adjective_flat':
        adjectiveFlatBonus += perk.value;
        break;
      case 'patience_pct':
        patienceBonusPct += perk.value;
        break;
      case 'ferry_timer_ms':
        ferryTimerBonusMs += perk.value;
        break;
      case 'couple_glow_ms':
        coupleGlowBonusMs += perk.value;
        break;
    }
  }

  return {
    cleanOrderTipPct:
      espressoLvl === 1 ? 0.15 : espressoLvl === 2 ? 0.3 : espressoLvl >= 3 ? 0.45 : 0,
    allOrderTipPct,
    patienceBonusPct,
    registerDrainRate: patienceLvl >= 3 ? 0.12 : 0.16,
    comboBonusCap:
      comboLvl === 1
        ? 7
        : comboLvl === 2
          ? 9
          : comboLvl >= 3
            ? 12
            : ECONOMY_CONFIG.orderPayouts.comboBonusCap,
    comboExtraPerStep: comboLvl >= 3 ? 3 : comboLvl === 2 ? 2 : comboLvl === 1 ? 1 : 0,
    harmonyWindowBonusMs,
    comboMistakeShield: comboLvl >= 3,
    vipAudioBonusMult:
      audioLvl === 1 ? 1.5 : audioLvl === 2 ? 1.75 : audioLvl >= 3 ? 2.0 : 1,
    rainNoWipeBonusCoins:
      audioLvl === 1
        ? 12
        : audioLvl === 2
          ? 18
          : audioLvl >= 3
            ? 24
            : ECONOMY_CONFIG.orderPayouts.rainNoWipeBonus,
    slowBellGraceMs: audioLvl === 2 ? 2000 : audioLvl >= 3 ? 3000 : 0,
    dualAndInfinitiveMult: twistsLvl >= 1 ? 1.5 : 1,
    ferryTimerBonusMs,
    harmonyRewardMult: twistsLvl >= 2 ? 1.5 : 1,
    coupleGlowBonusMs,
    coupleRewardMult: twistsLvl >= 3 ? 1.5 : 1,
    infinitiveFlatBonus,
    adjectiveFlatBonus,
    completedPiazzaIds,
  };
}

export interface ComputeOrderPayoutInput {
  levelAtArrival: MasteryLevel;
  adjectiveLevelAtArrival?: MasteryLevel;
  quantity: OrderQuantity;
  hasAdjective: boolean;
  wordKind: WordKind;
  itemIndex: 0 | 1;
  isOrderComplete: boolean;
  nextCombo: number;
  correctFirstTry: boolean;
  peekedPicture: boolean;
  usedBubbleHint: boolean;
  isVipAudioOnly: boolean;
  revealedVipText: boolean;
  isRainSmudged: boolean;
  smudgeWiped: boolean;
  patienceRatio: number;
  characterId: string;
  isMattoDailyMatch: boolean;
  comboHarmonyTriggered: boolean;
  coupleBonusTriggered: boolean;
  ferryBonusEarned: boolean;
  isEndlessRun: boolean;
  enabledEndlessTwistsCount: number;
  perks: ActiveEconomyPerks;
}

export function computeOrderPayout(input: ComputeOrderPayoutInput): number {
  const payouts = ECONOMY_CONFIG.orderPayouts;
  const twists = ECONOMY_CONFIG.twistBonuses;
  const { perks } = input;

  let base =
    payouts.baseOrderCoins +
    input.levelAtArrival * payouts.masteryLevelBonus +
    (input.quantity > 1 ? payouts.pluralBonus : 0) +
    (input.hasAdjective ? payouts.adjectiveBonus + perks.adjectiveFlatBonus : 0) +
    (input.wordKind === 'infinitive'
      ? Math.round(
          (payouts.infinitiveBonus + perks.infinitiveFlatBonus) *
            perks.dualAndInfinitiveMult,
        )
      : 0) +
    (input.itemIndex === 1
      ? Math.round(payouts.dualSecondItemBonus * perks.dualAndInfinitiveMult)
      : 0);

  const hadKnowledge =
    input.levelAtArrival >= 1 || (input.adjectiveLevelAtArrival ?? 0) >= 1;
  if (hadKnowledge && !input.peekedPicture && !input.usedBubbleHint) {
    base += payouts.noPeekBonus;
  }

  if (
    input.isOrderComplete &&
    input.isVipAudioOnly &&
    !input.revealedVipText &&
    !input.usedBubbleHint
  ) {
    base += Math.round(payouts.vipAudioBonus * perks.vipAudioBonusMult);
  }

  if (input.isOrderComplete && input.isRainSmudged && !input.smudgeWiped) {
    base += perks.rainNoWipeBonusCoins;
  }

  if (
    input.isOrderComplete &&
    input.patienceRatio >= payouts.quickServicePatienceRatio
  ) {
    base +=
      input.characterId === 'nonna-rosa'
        ? payouts.nonnaQuickServiceBonus
        : payouts.quickServiceBonus;
  }

  if (input.isOrderComplete) {
    const comboSteps = Math.min(Math.max(input.nextCombo - 1, 0), perks.comboBonusCap);
    base += comboSteps * (payouts.comboPerStepBonus + perks.comboExtraPerStep);
  }

  if (input.isMattoDailyMatch) {
    base = Math.round(base * payouts.mattoDailyMultiplier);
  }

  const isCleanOrder =
    input.correctFirstTry &&
    !input.peekedPicture &&
    !input.usedBubbleHint &&
    !input.revealedVipText;
  const tipMult =
    1 + perks.allOrderTipPct + (isCleanOrder ? perks.cleanOrderTipPct : 0);
  let total = Math.round(base * tipMult);

  if (input.comboHarmonyTriggered) {
    total += Math.round(twists.comboHarmonyBonusCoins * perks.harmonyRewardMult);
  }
  if (input.coupleBonusTriggered) {
    total += Math.round(twists.pairedCoupleBonusCoins * perks.coupleRewardMult);
  }

  if (input.ferryBonusEarned) {
    total *= twists.ferryHornMultiplier;
  }

  if (input.isEndlessRun && input.enabledEndlessTwistsCount > 0) {
    total = Math.round(
      total * (1 + input.enabledEndlessTwistsCount * twists.endlessTwistMultiplierStep),
    );
  }

  return total;
}

export function computeShiftCompletionBonus(params: {
  starsEarned: 1 | 2 | 3;
  chapterId: number;
  focus: ShiftFocus;
  isFinale: boolean;
  isEndless: boolean;
}): number {
  const chapterScale =
    1 + (Math.max(1, params.chapterId) - 1) * ECONOMY_CONFIG.chapterCompletionScaleStep;
  let bonus = Math.round(
    ECONOMY_CONFIG.shiftCompletionBonus[params.starsEarned] * chapterScale,
  );
  if (params.focus === 'ora_di_punta' || params.isEndless) {
    bonus = Math.round(bonus * ECONOMY_CONFIG.oraDiPuntaCompletionMultiplier);
  }
  if (!params.isEndless && params.isFinale) {
    bonus += Math.round(ECONOMY_CONFIG.finaleBonusCoins * chapterScale);
  }
  return bonus;
}

export function isUpgradeChapterUnlocked(
  upgrade: Pick<StallUpgrade, 'unlockChapter' | 'chapterFinaleReward'>,
  profile: Pick<PlayerProfile, 'highestUnlockedShift' | 'dayNumber'>,
): boolean {
  const requiredChapter = upgrade.chapterFinaleReward ?? upgrade.unlockChapter ?? 1;
  return isChapterUnlockedForProfile(requiredChapter, profile);
}

export function getEquipmentLevel(
  trackId: EquipmentTrackId,
  profile: Partial<Pick<PlayerProfile, 'equipmentLevels'>>,
): EquipmentLevel {
  return profile.equipmentLevels?.[trackId] ?? 0;
}

export function getEquipmentNextTier(
  trackId: EquipmentTrackId,
  profile: Partial<Pick<PlayerProfile, 'equipmentLevels'>>,
): EquipmentTierSpec | null {
  const level = getEquipmentLevel(trackId, profile);
  const track = EQUIPMENT_TRACK_BY_ID[trackId];
  if (!track || level === 3) return null;
  return track.tiers[level] ?? null;
}

export interface ShopItemRef {
  kind: 'banco' | 'equipment' | 'piazza';
  id: string;
  nameEn: string;
  cost: number;
}

export interface ShopAffordabilitySummary {
  affordableCount: number;
  cheapestAffordable: ShopItemRef | null;
  nextGoal: (ShopItemRef & { coinsNeeded: number }) | null;
}

export function getShopAffordabilitySummary(
  profile: Pick<
    PlayerProfile,
    | 'coins'
    | 'highestUnlockedShift'
    | 'dayNumber'
    | 'unlockedUpgrades'
    | 'unlockedPiazzaDecorations'
    | 'equipmentLevels'
  >,
): ShopAffordabilitySummary {
  const candidates: ShopItemRef[] = [];
  const unlockedUpgrades = new Set(profile.unlockedUpgrades ?? []);
  const unlockedDecs = new Set(profile.unlockedPiazzaDecorations ?? []);

  for (const u of STALL_UPGRADES) {
    if (u.chapterFinaleReward !== undefined || u.cost <= 0) continue;
    if (unlockedUpgrades.has(u.id)) continue;
    if (!isUpgradeChapterUnlocked(u, profile)) continue;
    candidates.push({
      kind: 'banco',
      id: u.id,
      nameEn: u.nameEn,
      cost: u.cost,
    });
  }

  for (const track of EQUIPMENT_TRACKS) {
    const nextTier = getEquipmentNextTier(track.id, profile);
    if (!nextTier) continue;
    if (!isChapterUnlockedForProfile(nextTier.unlockChapter, profile)) continue;
    candidates.push({
      kind: 'equipment',
      id: nextTier.id,
      nameEn: nextTier.nameEn,
      cost: nextTier.cost,
    });
  }

  for (const piazza of PIAZZAS) {
    if (!isPiazzaUnlockedForProfile(piazza.id, profile)) continue;
    for (const dec of piazza.decorations) {
      if (unlockedDecs.has(dec.id)) continue;
      candidates.push({
        kind: 'piazza',
        id: dec.id,
        nameEn: dec.nameEn,
        cost: dec.cost,
      });
    }
  }

  candidates.sort((a, b) => a.cost - b.cost);
  const affordable = candidates.filter((c) => c.cost <= profile.coins);
  const unaffordable = candidates.filter((c) => c.cost > profile.coins);

  return {
    affordableCount: affordable.length,
    cheapestAffordable: affordable[0] ?? null,
    nextGoal: unaffordable[0]
      ? {
          ...unaffordable[0],
          coinsNeeded: unaffordable[0].cost - profile.coins,
        }
      : null,
  };
}

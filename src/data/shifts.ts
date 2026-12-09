import type { CustomerOrder } from '../types/game';
import { ADJECTIVES_BY_ID, type AdjectiveId } from './adjectives';
import {
  ALL_SHIFTS,
  getPrepSlotCapacity as getCampaignPrepSlotCapacity,
  getShiftByGlobalIndex,
  type CampaignShiftConfig,
} from './campaign';

export interface ShiftConfig {
  shiftNumber: number;
  shiftId: string;
  chapterId: number;
  title: string;
  subtitle: string;
  stage: 1 | 2 | 3;
  customerCount: number;
  rushFromResolved: number;
  campaign: CampaignShiftConfig;
}

function toLegacyShiftConfig(c: CampaignShiftConfig): ShiftConfig {
  const stage: 1 | 2 | 3 = c.globalIndex === 1 ? 1 : c.globalIndex === 2 ? 2 : 3;
  const rushFromResolved =
    c.mechanics.maxConcurrent >= 3
      ? c.focus === 'ora_di_punta' || c.globalIndex >= 10
        ? 1
        : 2
      : 99;
  return {
    shiftNumber: c.globalIndex,
    shiftId: c.id,
    chapterId: c.chapterId,
    title: c.title,
    subtitle: c.subtitle,
    stage,
    customerCount: c.customerCount,
    rushFromResolved,
    campaign: c,
  };
}

export const MAP_SHIFTS: ShiftConfig[] = ALL_SHIFTS.slice(0, 12).map(toLegacyShiftConfig);

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  return toLegacyShiftConfig(getShiftByGlobalIndex(shiftNumber));
}

export function getPrepSlotCapacity(shiftNumber: number): 1 | 2 {
  return getCampaignPrepSlotCapacity(shiftNumber);
}

const DEFAULT_ADJECTIVES: readonly AdjectiveId[] = [
  'rosso',
  'grande',
  'caldo',
  'verde',
  'piccolo',
  'bianco',
];

export function computeShiftAdjectives(
  orders: Pick<CustomerOrder, 'adjectiveId' | 'items'>[],
  shiftNumber: number,
  unlockedAdjectives?: readonly AdjectiveId[],
): AdjectiveId[] {
  const chosen: AdjectiveId[] = [];
  const seen = new Set<AdjectiveId>();

  const addAdj = (raw?: string) => {
    const id = raw as AdjectiveId | undefined;
    if (id && ADJECTIVES_BY_ID[id] && !seen.has(id) && chosen.length < 6) {
      seen.add(id);
      chosen.push(id);
    }
  };

  const campaignCfg = getShiftByGlobalIndex(shiftNumber);
  for (const id of campaignCfg.newAdjectives) {
    addAdj(id);
  }

  for (const order of orders) {
    addAdj(order.adjectiveId);
    if (order.items) {
      for (const item of order.items) {
        addAdj(item.adjectiveId);
      }
    }
  }

  const pool =
    unlockedAdjectives && unlockedAdjectives.length > 0
      ? unlockedAdjectives
      : DEFAULT_ADJECTIVES;

  // Prefer recent unlocked adjectives first (towards end of unlocked list), then earlier
  for (let i = pool.length - 1; i >= 0 && chosen.length < 6; i--) {
    addAdj(pool[i]);
  }

  // Only fill from DEFAULT_ADJECTIVES when no unlocked list was explicitly given
  if (!unlockedAdjectives && chosen.length < 4) {
    for (const id of DEFAULT_ADJECTIVES) {
      if (chosen.length >= 4) break;
      addAdj(id);
    }
  }

  return chosen;
}

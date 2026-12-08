import type { CustomerOrder } from '../types/game';
import { ADJECTIVES_BY_ID, type AdjectiveId } from './adjectives';

export interface ShiftConfig {
  shiftNumber: number;
  title: string;
  subtitle: string;
  stage: 1 | 2 | 3;
  customerCount: number;
  rushFromResolved: number; // resolvedCount threshold for 3 concurrent customers
}

const HANDCRAFTED_SHIFTS: ShiftConfig[] = [
  {
    shiftNumber: 1,
    title: 'Morning Opening',
    subtitle: 'Core nouns & gentle solo intro',
    stage: 1,
    customerCount: 8,
    rushFromResolved: 5,
  },
  {
    shiftNumber: 2,
    title: 'Piazza Neighbors',
    subtitle: 'Two-at-a-time counter triage',
    stage: 1,
    customerCount: 9,
    rushFromResolved: 3,
  },
  {
    shiftNumber: 3,
    title: 'Ora di Punta!',
    subtitle: 'Lively 3-customer market rush',
    stage: 1,
    customerCount: 9,
    rushFromResolved: 1,
  },
  {
    shiftNumber: 4,
    title: 'Double Orders',
    subtitle: 'Numbers & plurals (due, tre, quattro)',
    stage: 2,
    customerCount: 9,
    rushFromResolved: 4,
  },
  {
    shiftNumber: 5,
    title: 'Busy Bakery',
    subtitle: 'Plurals + rush waves',
    stage: 2,
    customerCount: 10,
    rushFromResolved: 2,
  },
  {
    shiftNumber: 6,
    title: 'Colors of Italy',
    subtitle: 'First visual adjectives & stamps',
    stage: 3,
    customerCount: 10,
    rushFromResolved: 4,
  },
  {
    shiftNumber: 7,
    title: 'Amalfi Noon',
    subtitle: 'Big, small, hot & cold orders',
    stage: 3,
    customerCount: 10,
    rushFromResolved: 2,
  },
  {
    shiftNumber: 8,
    title: 'Espresso Hour',
    subtitle: 'New, old, broken & dirty agreements',
    stage: 3,
    customerCount: 10,
    rushFromResolved: 2,
  },
  {
    shiftNumber: 9,
    title: 'VIP Parade',
    subtitle: 'Mixed Stages 1–3 & listening pros',
    stage: 3,
    customerCount: 10,
    rushFromResolved: 2,
  },
  {
    shiftNumber: 10,
    title: 'Sunset Rush',
    subtitle: 'Bustling evening piazza',
    stage: 3,
    customerCount: 11,
    rushFromResolved: 1,
  },
  {
    shiftNumber: 11,
    title: 'Festa del Banco',
    subtitle: 'Village festival orders',
    stage: 3,
    customerCount: 11,
    rushFromResolved: 1,
  },
  {
    shiftNumber: 12,
    title: 'Gran Mercato Matto',
    subtitle: 'Master shopkeeper celebration',
    stage: 3,
    customerCount: 12,
    rushFromResolved: 1,
  },
];

export const MAP_SHIFTS = HANDCRAFTED_SHIFTS;

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  if (shiftNumber <= HANDCRAFTED_SHIFTS.length) {
    return HANDCRAFTED_SHIFTS[Math.max(0, shiftNumber - 1)];
  }
  return {
    shiftNumber,
    title: `Market Shift ${shiftNumber}`,
    subtitle: 'Endless piazza rush · Stages 1–3',
    stage: 3,
    customerCount: 11,
    rushFromResolved: 1,
  };
}

export function getPrepSlotCapacity(shiftNumber: number): 1 | 2 {
  return shiftNumber <= 2 ? 1 : 2;
}

const DEFAULT_ADJECTIVES: readonly AdjectiveId[] = [
  'rosso',
  'grande',
  'caldo',
  'freddo',
  'rotto',
  'nuovo',
];

const SHIFT_ADJECTIVE_PRESETS: Record<number, readonly AdjectiveId[]> = {
  6: ['rosso', 'blu', 'verde', 'giallo', 'nero', 'bianco'],
  7: ['grande', 'piccolo', 'caldo', 'freddo', 'rosso', 'blu'],
  8: ['nuovo', 'vecchio', 'rotto', 'sporco', 'caldo', 'freddo'],
};

const EXTENDED_ADJECTIVES: readonly AdjectiveId[] = [
  'rosso',
  'grande',
  'caldo',
  'freddo',
  'rotto',
  'nuovo',
  'blu',
  'verde',
  'giallo',
  'piccolo',
  'sporco',
  'vecchio',
  'nero',
  'bianco',
];

export function computeShiftAdjectives(
  orders: Pick<CustomerOrder, 'adjectiveId'>[],
  shiftNumber: number,
): AdjectiveId[] {
  const chosen: AdjectiveId[] = [];
  const seen = new Set<AdjectiveId>();

  for (const order of orders) {
    const id = order.adjectiveId as AdjectiveId | undefined;
    if (id && ADJECTIVES_BY_ID[id] && !seen.has(id)) {
      seen.add(id);
      chosen.push(id);
    }
  }

  const preset =
    shiftNumber <= 5
      ? DEFAULT_ADJECTIVES
      : (SHIFT_ADJECTIVE_PRESETS[shiftNumber] ?? EXTENDED_ADJECTIVES);

  for (const id of preset) {
    if (chosen.length >= 6) break;
    if (!seen.has(id)) {
      seen.add(id);
      chosen.push(id);
    }
  }

  if (chosen.length < 4) {
    for (const id of DEFAULT_ADJECTIVES) {
      if (chosen.length >= 4) break;
      if (!seen.has(id)) {
        seen.add(id);
        chosen.push(id);
      }
    }
  }

  return chosen;
}

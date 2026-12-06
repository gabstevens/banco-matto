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

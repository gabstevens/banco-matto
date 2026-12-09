import type { CustomerAppearance, Gender } from '../types/game';

export type PortraitMood = 'neutral' | 'happy' | 'impatient' | 'vip-shades';

export interface CastMemberSpec {
  id: string;
  nameIt: string;
  roleEn: string;
  gender: Gender;
  isRegular: boolean;
  guestChapterId?: number;
  isCouplePortrait?: boolean;
  hasDedicatedVipShades?: boolean;
  parrotEcho?: boolean;
  prefersBulk?: boolean;
  prefersDualOrders?: boolean;
  prefersVipAudio?: boolean;
  description: string;
  fallbackAppearance: CustomerAppearance;
}

export const CAST_MEMBERS: CastMemberSpec[] = [
  // 5 Recurring Village Regulars
  {
    id: 'nonna-rosa',
    nameIt: 'Nonna Rosa',
    roleEn: 'Espresso perfectionist',
    gender: 'f',
    isRegular: true,
    description: 'Silver bun, oversized glasses, floral apron.',
    fallbackAppearance: {
      skin: '#EAC09E',
      hairStyle: 2,
      hairColor: '#CFCFD4',
      outfitStyle: 3,
      outfitColor: '#C85A32',
      hatStyle: 0,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
  {
    id: 'la-sindaca-bernardi',
    nameIt: 'La Sindaca Bernardi',
    roleEn: 'Brisk town mayor',
    gender: 'f',
    isRegular: true,
    prefersBulk: true,
    description: 'Tricolor sash, clipboard, brisk posture; orders in bulk.',
    fallbackAppearance: {
      skin: '#D59C73',
      hairStyle: 1,
      hairColor: '#5A3825',
      outfitStyle: 5,
      outfitColor: '#2E5B88',
      hatStyle: 0,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
  {
    id: 'la-professoressa-conti',
    nameIt: 'La Professoressa Conti',
    roleEn: 'Perceptive scholar',
    gender: 'f',
    isRegular: true,
    hasDedicatedVipShades: true,
    prefersVipAudio: true,
    description: 'Silk scarf, sharp gaze; frequently tests Audio-Only VIP listening.',
    fallbackAppearance: {
      skin: '#F7D9C4',
      hairStyle: 3,
      hairColor: '#6F7278',
      outfitStyle: 4,
      outfitColor: '#7D5278',
      hatStyle: 0,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
  {
    id: 'marco-il-postino',
    nameIt: 'Marco il Postino',
    roleEn: 'Daydreaming postman',
    gender: 'm',
    isRegular: true,
    hasDedicatedVipShades: true,
    prefersVipAudio: true,
    description: 'Tilted postal cap, overflowing leather satchel.',
    fallbackAppearance: {
      skin: '#EAC09E',
      hairStyle: 0,
      hairColor: '#8E562E',
      outfitStyle: 2,
      outfitColor: '#3A7CA5',
      hatStyle: 3,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'm',
    },
  },
  {
    id: 'beppe-e-pippo',
    nameIt: 'Beppe & Pippo',
    roleEn: 'Street musician & terrier',
    gender: 'm',
    isRegular: true,
    prefersDualOrders: true,
    description: 'Flat cap, accordion strap, and terrier Pippo in a basket.',
    fallbackAppearance: {
      skin: '#D59C73',
      hairStyle: 2,
      hairColor: '#5A3825',
      outfitStyle: 0,
      outfitColor: '#5B7A47',
      hatStyle: 3,
      facialHair: 'moustache',
      eyewear: 'none',
      voiceGender: 'm',
    },
  },

  // 6 Chapter Guest Characters (7 Named Humans)
  {
    id: 'capitana-tonia',
    nameIt: 'Capitana Tonia',
    roleEn: 'Circus ringmaster',
    gender: 'f',
    isRegular: false,
    guestChapterId: 2,
    description: 'Theatrical ringmaster with crooked top hat and velvet cape.',
    fallbackAppearance: {
      skin: '#F7D9C4',
      hairStyle: 0,
      hairColor: '#782E26',
      outfitStyle: 5,
      outfitColor: '#B85564',
      hatStyle: 3,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
  {
    id: 'elena-la-viaggiatrice',
    nameIt: 'Elena la Viaggiatrice',
    roleEn: 'Mysterious traveler',
    gender: 'f',
    isRegular: false,
    guestChapterId: 3,
    prefersDualOrders: true,
    description: 'Trench-coated guidebook writer off the night train.',
    fallbackAppearance: {
      skin: '#EAC09E',
      hairStyle: 1,
      hairColor: '#2E1C14',
      outfitStyle: 4,
      outfitColor: '#B98D5A',
      hatStyle: 3,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
  {
    id: 'chef-lorenza',
    nameIt: 'Chef Lorenza',
    roleEn: 'Celebrity festival chef',
    gender: 'f',
    isRegular: false,
    guestChapterId: 4,
    prefersDualOrders: true,
    description: 'Theatrical chef improvising the summer sagra menu.',
    fallbackAppearance: {
      skin: '#D59C73',
      hairStyle: 2,
      hairColor: '#2E1C14',
      outfitStyle: 1,
      outfitColor: '#FFFDF8',
      hatStyle: 2,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
  {
    id: 'zia-marta',
    nameIt: 'Zia Marta',
    roleEn: 'Village meteorologist',
    gender: 'f',
    isRegular: false,
    guestChapterId: 5,
    description: 'Eccentric forecaster with wind-blown hair and brass barometer.',
    fallbackAppearance: {
      skin: '#EAC09E',
      hairStyle: 3,
      hairColor: '#D8C7A8',
      outfitStyle: 5,
      outfitColor: '#3F5D73',
      hatStyle: 1,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
  {
    id: 'capitan-salvo',
    nameIt: 'Capitan Salvo',
    roleEn: 'Harbor sea captain + parrot',
    gender: 'm',
    isRegular: false,
    guestChapterId: 6,
    parrotEcho: true,
    description: 'Gruff golden-hearted captain whose green parrot echoes his last word.',
    fallbackAppearance: {
      skin: '#B6774E',
      hairStyle: 1,
      hairColor: '#6F7278',
      outfitStyle: 2,
      outfitColor: '#2E5B88',
      hatStyle: 3,
      facialHair: 'moustache',
      eyewear: 'none',
      voiceGender: 'm',
    },
  },
  {
    id: 'sofia-e-luca',
    nameIt: 'Sofia & Luca',
    roleEn: 'Wedding couple',
    gender: 'f',
    isRegular: false,
    guestChapterId: 7,
    isCouplePortrait: true,
    description: 'Sweet newlyweds celebrating under the olive trees.',
    fallbackAppearance: {
      skin: '#F7D9C4',
      hairStyle: 0,
      hairColor: '#5A3825',
      outfitStyle: 3,
      outfitColor: '#FAF3E3',
      hatStyle: 0,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'f',
    },
  },
];

export const CAST_BY_ID: Record<string, CastMemberSpec> = Object.fromEntries(
  CAST_MEMBERS.map((c) => [c.id, c]),
);

export const REGULAR_CAST_IDS = CAST_MEMBERS.filter((c) => c.isRegular).map((c) => c.id);
export const GUEST_CAST_IDS = CAST_MEMBERS.filter((c) => !c.isRegular).map((c) => c.id);

export function getCharacterPortraitPath(
  characterId: string,
  mood: PortraitMood,
): string {
  const member = CAST_BY_ID[characterId];
  if (mood === 'vip-shades') {
    if (member?.hasDedicatedVipShades) {
      return `/assets/characters/${characterId}_vip-shades.webp`;
    }
    return `/assets/characters/${characterId}_neutral.webp`;
  }
  return `/assets/characters/${characterId}_${mood}.webp`;
}

export function getChapterCastPool(chapterId: number, includeAllGuests = false): string[] {
  if (includeAllGuests || chapterId >= 8) {
    return CAST_MEMBERS.map((c) => c.id);
  }
  const guest = CAST_MEMBERS.find((c) => c.guestChapterId === chapterId);
  return guest ? [...REGULAR_CAST_IDS, guest.id] : [...REGULAR_CAST_IDS];
}

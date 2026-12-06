import type { CustomerAppearance, Gender } from '../types/game';

const SKIN_TONES = ['#F7D9C4', '#EAC09E', '#D59C73', '#B6774E', '#8D5533', '#613820'];
const HAIR_COLORS = ['#2E1C14', '#5A3825', '#8E562E', '#C98A3C', '#D8C7A8', '#782E26', '#6F7278'];
const OUTFIT_COLORS = [
  '#DF7356',
  '#3A7CA5',
  '#4F7953',
  '#E5A932',
  '#7D5278',
  '#B85564',
  '#3F5D73',
];

export function generateCustomerAppearance(
  voiceGender: Gender,
  isVipAudioOnly: boolean,
  seedHint = 0,
): CustomerAppearance {
  const rand = (n: number, salt: number) =>
    Math.abs(Math.floor(Math.sin(seedHint * 9301 + salt * 49297 + Date.now() * 0.001) * 10000)) % n;

  // Pick cohesive Italian market archetypes (tourist, chef, local shopper, VIP)
  const outfitStyle = isVipAudioOnly ? 4 : rand(6, 4);
  const hatStyle = isVipAudioOnly
    ? 0
    : outfitStyle === 1
      ? 2 // Chef wears chef toque!
      : rand(5, 6) === 1
        ? 1 // Straw sunhat
        : rand(5, 7) === 2
          ? 3 // Beret/fedora
          : 0;

  return {
    skin: SKIN_TONES[rand(SKIN_TONES.length, 1)],
    hairStyle: rand(4, 2),
    hairColor: HAIR_COLORS[rand(HAIR_COLORS.length, 3)],
    outfitStyle,
    outfitColor: outfitStyle === 1 ? '#FFFDF8' : OUTFIT_COLORS[rand(OUTFIT_COLORS.length, 5)],
    hatStyle,
    facialHair: voiceGender === 'm' && rand(3, 8) === 0 ? 'moustache' : 'none',
    eyewear: isVipAudioOnly ? 'vip-shades' : 'none',
    voiceGender,
  };
}

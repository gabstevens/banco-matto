import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lock,
  MapPin,
  Paintbrush,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { QUANTITY_STAMPS, type AdjectiveId } from '../../data/adjectives';
import {
  isPiazzaUnlockedForProfile,
  PIAZZA_DECORATIONS_BY_ID,
  PIAZZAS,
  PIAZZAS_BY_ID,
} from '../../data/piazzas';
import { getWoodTheme, getWrapTheme, STALL_UPGRADES } from '../../data/upgrades';
import { soundEngine } from '../../engine/audio';
import {
  getShopAffordabilitySummary,
  isUpgradeChapterUnlocked,
} from '../../engine/economy';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type {
  EquipmentTrackId,
  PiazzaSlot,
  PlayerProfile,
  TryOnPreview,
} from '../../types/game';
import { CustomizationModal } from '../overlays/CustomizationModal';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { ComeBell } from '../stall/ComeBell';
import { CounterTrinket } from '../stall/CounterTrinket';
import { MajolicaFrieze } from '../stall/MajolicaFrieze';
import { PrepSlotParcelContent } from '../stall/PaperSlipItem';
import { BoxStationIcon } from '../stall/WoodenCounter';

interface BancoStudioViewProps {
  profile: PlayerProfile;
  previewPiazzaId: string;
  tryOnPreview: TryOnPreview | null;
  onTryOn: (preview: TryOnPreview | null) => void;
  onSelectPreviewPiazza: (piazzaId: string) => void;
  onBuyOrEquip: (upgradeId: string) => void;
  onBuyEquipmentTier: (trackId: EquipmentTrackId) => void;
  onBuyOrEquipPiazzaDecoration: (
    piazzaId: string,
    slot: PiazzaSlot,
    decorationId: string,
  ) => void;
}

const SHOWCASE_SLOTS = [
  { wordId: 'caffe', variantIndex: 0, quantity: 1 as const, isBoxed: false, tilt: '-1.4deg' },
  { wordId: 'mela', variantIndex: 0, quantity: 1 as const, isBoxed: true, tilt: '0deg' },
];

const SHOWCASE_QTY_STAMPS = QUANTITY_STAMPS.slice(0, 3);
const SHOWCASE_ADJECTIVES: AdjectiveId[] = ['rosso', 'grande', 'caldo'];

export function BancoStudioView({
  profile,
  previewPiazzaId,
  tryOnPreview,
  onTryOn,
  onSelectPreviewPiazza,
  onBuyOrEquip,
  onBuyEquipmentTier,
  onBuyOrEquipPiazzaDecoration,
}: BancoStudioViewProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [piazzaMenuOpen, setPiazzaMenuOpen] = useState(false);
  const [bellRinging, setBellRinging] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);

  const unlockedPiazzas = PIAZZAS.filter((p) =>
    isPiazzaUnlockedForProfile(p.id, profile),
  );
  const activePiazza =
    (PIAZZAS_BY_ID[previewPiazzaId] &&
    isPiazzaUnlockedForProfile(previewPiazzaId, profile)
      ? PIAZZAS_BY_ID[previewPiazzaId]
      : unlockedPiazzas[0]) ?? PIAZZAS[0];

  const displayedTiles =
    tryOnPreview?.kind === 'banco' && tryOnPreview.slot === 'tiles'
      ? tryOnPreview.upgradeId
      : profile.equippedTiles;
  const displayedWood =
    tryOnPreview?.kind === 'banco' && tryOnPreview.slot === 'wood'
      ? tryOnPreview.upgradeId
      : (profile.equippedWood ?? 'wood-walnut');
  const displayedWrap =
    tryOnPreview?.kind === 'banco' && tryOnPreview.slot === 'wrap'
      ? tryOnPreview.upgradeId
      : (profile.equippedWrap ?? 'wrap-kraft');
  const displayedBell =
    tryOnPreview?.kind === 'banco' && tryOnPreview.slot === 'bell'
      ? tryOnPreview.upgradeId
      : (profile.equippedBell ?? 'bell-brass');
  const displayedTrinket =
    tryOnPreview?.kind === 'banco' && tryOnPreview.slot === 'trinket'
      ? tryOnPreview.upgradeId
      : profile.equippedTrinket;
  const displayedSouvenir =
    tryOnPreview?.kind === 'banco' && tryOnPreview.slot === 'souvenir'
      ? tryOnPreview.upgradeId
      : (profile.equippedSouvenir ?? 'souvenir-none');

  const woodTheme = getWoodTheme(displayedWood);
  const wrapTheme = getWrapTheme(displayedWrap);
  const hasAffordable = getShopAffordabilitySummary(profile).affordableCount > 0;

  const tryOnInfo = (() => {
    if (!tryOnPreview) return null;
    if (tryOnPreview.kind === 'banco') {
      const u = STALL_UPGRADES.find((item) => item.id === tryOnPreview.upgradeId);
      if (!u) return null;
      const isSouvenir = u.chapterFinaleReward !== undefined;
      const isUnlocked =
        profile.unlockedUpgrades.includes(u.id) ||
        (isSouvenir && profile.unlockedSouvenirs.includes(u.id));
      const chapterUnlocked = isUpgradeChapterUnlocked(u, profile);
      return {
        nameEn: u.nameEn,
        cost: u.cost,
        isSouvenir,
        chapterLocked: !isSouvenir && !chapterUnlocked,
        unlockChapter: u.unlockChapter ?? 1,
        chapterFinaleReward: u.chapterFinaleReward,
        isUnlocked,
        canAfford: !isSouvenir && chapterUnlocked && profile.coins >= u.cost,
        actionLabel: 'Equip' as const,
        onCommit: () => onBuyOrEquip(u.id),
      };
    }

    if (!isPiazzaUnlockedForProfile(tryOnPreview.piazzaId, profile)) return null;
    const dec = PIAZZA_DECORATIONS_BY_ID[tryOnPreview.decorationId];
    if (!dec) return null;
    const isUnlocked = profile.unlockedPiazzaDecorations.includes(dec.id);
    return {
      nameEn: dec.nameEn,
      cost: dec.cost,
      isSouvenir: false,
      chapterLocked: false,
      unlockChapter: 1,
      chapterFinaleReward: undefined,
      isUnlocked,
      canAfford: profile.coins >= dec.cost,
      actionLabel: 'Place' as const,
      onCommit: () =>
        onBuyOrEquipPiazzaDecoration(tryOnPreview.piazzaId, tryOnPreview.slot, dec.id),
    };
  })();

  useEffect(() => {
    if (!piazzaMenuOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (selectorRef.current && !selectorRef.current.contains(e.target as Node)) {
        setPiazzaMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPiazzaMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [piazzaMenuOpen]);

  const cycleUnlockedPiazza = (delta: -1 | 1) => {
    if (unlockedPiazzas.length <= 1) return;
    const currentIdx = unlockedPiazzas.findIndex((p) => p.id === activePiazza.id);
    const baseIdx = currentIdx >= 0 ? currentIdx : 0;
    const nextIdx =
      (baseIdx + delta + unlockedPiazzas.length) % unlockedPiazzas.length;
    soundEngine.playPickup();
    onSelectPreviewPiazza(unlockedPiazzas[nextIdx].id);
  };

  const triggerBellPreview = () => {
    soundEngine.playBell();
    setBellRinging(true);
    setTimeout(() => setBellRinging(false), 380);
  };

  const playShowcaseWord = (wordId: string) => {
    const word = CATALOG_BY_ID[wordId];
    if (!word) return;
    soundEngine.playWordSolo(
      word.id,
      word.kind === 'infinitive' ? word.it : `${word.articleDef}${word.it}`,
    );
  };

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Open Piazza Stage — lets full-bleed CeramicWall show at gameplay scale */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-3.5 pt-2 pb-2">
        <div className="relative flex items-start justify-between gap-2">
          {/* Left: Piazza Preview Selector */}
          <div ref={selectorRef} className="relative min-w-0">
            <div className="inline-flex items-center rounded-2xl bg-[#FFF8E7]/94 border-2 border-[#3B2316] shadow-[0_3px_0_rgba(59,35,22,0.28)] overflow-hidden max-w-[270px]">
              {unlockedPiazzas.length > 1 && (
                <button
                  type="button"
                  onClick={() => cycleUnlockedPiazza(-1)}
                  className="px-1.5 py-2 text-[#3B2316] hover:bg-[#F3E2C3] border-r border-[#3B2316]/25 active:scale-95 transition-transform shrink-0"
                  aria-label="Previous unlocked location"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  setPiazzaMenuOpen((prev) => !prev);
                }}
                aria-expanded={piazzaMenuOpen}
                aria-haspopup="listbox"
                aria-label={`Previewing ${activePiazza.nameIt}. Choose Location`}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-left min-w-0 hover:bg-[#FAF0DB] active:scale-[0.99] transition-transform"
              >
                <MapPin
                  className="w-3.5 h-3.5 text-[#C45D3E] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-display font-bold text-xs text-[#3B2316] truncate">
                  {activePiazza.chapterId}. {activePiazza.nameIt}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#7A5B47] shrink-0 transition-transform ${
                    piazzaMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {unlockedPiazzas.length > 1 && (
                <button
                  type="button"
                  onClick={() => cycleUnlockedPiazza(1)}
                  className="px-1.5 py-2 text-[#3B2316] hover:bg-[#F3E2C3] border-l border-[#3B2316]/25 active:scale-95 transition-transform shrink-0"
                  aria-label="Next unlocked location"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {piazzaMenuOpen && (
              <div
                role="listbox"
                aria-label="Choose a Location to preview"
                className="absolute left-0 top-full mt-1.5 z-40 w-[264px] max-h-[260px] overflow-y-auto overscroll-contain touch-pan-y rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2316] shadow-2xl p-1.5 space-y-1"
              >
                {PIAZZAS.map((p) => {
                  const unlocked = isPiazzaUnlockedForProfile(p.id, profile);
                  const active = p.id === activePiazza.id;
                  const placedCount = Object.values(
                    profile.equippedPiazzaDecorations?.[p.id] ?? {},
                  ).filter(Boolean).length;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      disabled={!unlocked}
                      onClick={() => {
                        if (!unlocked) return;
                        soundEngine.playPickup();
                        onSelectPreviewPiazza(p.id);
                        setPiazzaMenuOpen(false);
                      }}
                      className={`w-full rounded-xl px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-[#3B2316] text-[#FFF8E7]'
                          : unlocked
                            ? 'bg-[#FFFDF7] hover:bg-[#FAF0DB] text-[#3B2316]'
                            : 'bg-[#F2E7D5]/80 text-[#8C7460] opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-display font-bold text-xs truncate">
                          {p.chapterId}. {p.nameIt}
                        </p>
                        <p
                          className={`text-[10px] font-semibold truncate ${
                            active ? 'text-[#FFE08A]' : 'text-[#7A5B47]'
                          }`}
                        >
                          {unlocked ? p.nameEn : `Unlocks in Chapter ${p.chapterId}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {unlocked ? (
                          <>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                                active
                                  ? 'bg-[#FFE08A]/20 text-[#FFE08A]'
                                  : 'bg-[#EFE1C6] text-[#5C3824]'
                              }`}
                            >
                              {placedCount}/3
                            </span>
                            {active && (
                              <Check
                                className="w-3.5 h-3.5 text-[#FFE08A]"
                                aria-hidden="true"
                              />
                            )}
                          </>
                        ) : (
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Customize Icon Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playPickup();
              setPiazzaMenuOpen(false);
              setCustomizeOpen(true);
            }}
            aria-label="Customize Banco and Locations"
            title="Banco Shop"
            className="relative w-10 h-10 rounded-2xl bg-[#C45D3E] hover:bg-[#B24B2D] border-2 border-[#3B2316] text-[#FFF8E7] shadow-[0_3px_0_#3B2316] flex items-center justify-center active:translate-y-0.5 transition-all shrink-0"
          >
            <Paintbrush className="w-5 h-5" aria-hidden="true" />
            {hasAffordable && (
              <span
                aria-label="Affordable items available"
                className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#E5A932] border-2 border-[#3B2316]"
              />
            )}
          </button>
        </div>

        {tryOnInfo && (
          <div className="rounded-2xl bg-[#3B2316]/94 border-2 border-[#FFE08A] px-3 py-2 text-[#FFF8E7] shadow-xl flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider text-[#FFE08A]">
                <Eye className="w-3 h-3" aria-hidden="true" />
                Try-On
              </span>
              <p className="font-display font-bold text-xs text-[#FFF8E7] truncate leading-tight">
                {tryOnInfo.nameEn}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {tryOnInfo.isUnlocked ? (
                <button
                  type="button"
                  onClick={tryOnInfo.onCommit}
                  className="rounded-xl bg-[#528A48] hover:bg-[#46773E] border border-[#FFF8E7]/40 px-2.5 py-1 text-xs font-extrabold text-white active:scale-95 transition-transform"
                >
                  {tryOnInfo.actionLabel}
                </button>
              ) : tryOnInfo.isSouvenir ? (
                <span className="rounded-xl bg-[#5E3A24] px-2 py-1 text-[11px] font-extrabold text-[#DECAB0] inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  <span>Ch.{tryOnInfo.chapterFinaleReward}</span>
                </span>
              ) : tryOnInfo.chapterLocked ? (
                <span className="rounded-xl bg-[#5E3A24] px-2 py-1 text-[11px] font-extrabold text-[#DECAB0] inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  <span>Ch.{tryOnInfo.unlockChapter}</span>
                </span>
              ) : tryOnInfo.canAfford ? (
                <button
                  type="button"
                  onClick={tryOnInfo.onCommit}
                  className="rounded-xl bg-[#E5A932] hover:bg-[#D89B24] border border-[#FFF8E7] px-2.5 py-1 text-xs font-black text-[#3B2316] active:scale-95 transition-transform"
                >
                  Buy {tryOnInfo.cost} C
                </button>
              ) : (
                <span className="rounded-xl bg-[#5E3A24] px-2 py-1 text-[11px] font-extrabold text-[#DECAB0] inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  <span>{tryOnInfo.cost} C</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  setCustomizeOpen(true);
                }}
                className="rounded-xl bg-[#5E3A24] hover:bg-[#6E452C] border border-[#FFE08A]/40 px-2.5 py-1 text-xs font-extrabold text-[#FFE9AC] active:scale-95 transition-transform"
              >
                Shop
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  onTryOn(null);
                }}
                aria-label="Exit try-on preview"
                className="w-7 h-7 rounded-full bg-[#5E3A24] hover:bg-[#6E452C] text-[#FFE08A] flex items-center justify-center active:scale-95 transition-transform"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Wooden Market Counter matching Play Mode */}
      <section
        aria-label="Banco stall counter"
        className="relative z-20 w-full shrink-0 select-none"
      >
        {/* Upper Wooden Counter Ledge: Come? Bell + Counter Trinket */}
        <div
          className="px-2.5 py-1.5 flex items-center gap-2 border-y-[2.5px] shadow-[inset_0_2px_0_rgba(255,232,194,0.42),inset_0_-3px_6px_rgba(59,35,22,0.25)]"
          style={{
            background: woodTheme.ledgeBg,
            borderColor: woodTheme.borderColor,
          }}
        >
          <ComeBell
            ringing={bellRinging}
            equippedBell={displayedBell}
            onRingSlow={triggerBellPreview}
          />
          <div className="flex-1" aria-hidden="true" />
          <CounterTrinket
            equippedTrinket={displayedTrinket}
            equippedSouvenir={displayedSouvenir}
          />
        </div>

        {/* Majolica Ceramic Tile Frieze */}
        <MajolicaFrieze equippedTiles={displayedTiles} />

        {/* Wooden Skirt & 3-Column Workbench */}
        <div
          className="px-2 pt-1.5 pb-[max(0.5rem,calc(env(safe-area-inset-bottom)*0.55))]"
          style={{ backgroundColor: woodTheme.skirtBg }}
        >
          <div
            className="relative rounded-2xl border-2 p-1.5 shadow-[inset_0_2px_0_rgba(255,235,200,0.35),inset_0_-5px_10px_rgba(59,35,22,0.3),0_5px_12px_rgba(59,35,22,0.22)]"
            style={{
              background: woodTheme.trayBg,
              borderColor: woodTheme.borderColor,
            }}
          >
            <div className="flex items-stretch gap-1.5">
              {/* Decorative Left Quantity Drawer */}
              <div
                aria-hidden="true"
                className="w-[52px] sm:w-[58px] h-[132px] sm:h-[144px] shrink-0 rounded-xl bg-[#4B2C1B]/55 border border-[#3B2316]/60 overflow-hidden p-1 flex flex-col gap-1"
              >
                {SHOWCASE_QTY_STAMPS.map((q) => (
                  <div
                    key={q.quantity}
                    className="h-[38px] shrink-0 rounded-lg border-2 border-[#3B2316]/75 bg-[#FFFDF5] flex items-center justify-center"
                  >
                    <span className="text-[13px] font-black text-[#B23B26] leading-none">
                      {q.badge}
                    </span>
                  </div>
                ))}
              </div>

              {/* Center Showcase Prep Slots + Box & Trash */}
              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  {SHOWCASE_SLOTS.map((slot) => {
                    const word = CATALOG_BY_ID[slot.wordId];
                    return (
                      <button
                        key={slot.wordId}
                        type="button"
                        onClick={() => playShowcaseWord(slot.wordId)}
                        style={{
                          transform: `rotate(${slot.tilt})`,
                          ...(slot.isBoxed
                            ? {
                                background: wrapTheme.boxBg,
                                borderColor: wrapTheme.borderColor,
                              }
                            : {}),
                        }}
                        aria-label={
                          word
                            ? `Listen to ${word.articleDef}${word.it} (${word.en})`
                            : undefined
                        }
                        className={`relative overflow-hidden flex items-center justify-center rounded-xl border-2 p-1.5 w-full h-[84px] sm:h-[94px] active:scale-95 transition-transform ${
                          slot.isBoxed
                            ? 'kraft-box-card'
                            : 'paper-slip-card border-[#3B2316]/70'
                        }`}
                      >
                        <PrepSlotParcelContent
                          wordId={slot.wordId}
                          variantIndex={slot.variantIndex}
                          quantity={slot.quantity}
                          isBoxed={slot.isBoxed}
                          equippedWrap={displayedWrap}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Decorative Box + Trash Row */}
                <div
                  aria-hidden="true"
                  className="grid grid-cols-2 gap-1.5 h-[42px] sm:h-[44px]"
                >
                  <div className="rounded-xl border-2 border-[#3B2316] bg-[#F5E4C8] px-2 py-1 flex items-center justify-center gap-1.5 text-[#3B2316]">
                    <BoxStationIcon className="w-6 h-5 shrink-0" equippedWrap={displayedWrap} />
                    <span className="text-xs font-black">Box</span>
                  </div>
                  <div className="rounded-xl border-2 border-[#3B2316] bg-[#4B2E1E] px-2 py-1 flex items-center justify-center gap-1.5 text-[#FFF3DC]">
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-xs font-black">Trash</span>
                  </div>
                </div>
              </div>

              {/* Decorative Right Adjective Drawer */}
              <div
                aria-hidden="true"
                className="w-[52px] sm:w-[58px] h-[132px] sm:h-[144px] shrink-0 rounded-xl bg-[#4B2C1B]/55 border border-[#3B2316]/60 overflow-hidden p-1 flex flex-col gap-1"
              >
                {SHOWCASE_ADJECTIVES.map((adjId) => (
                  <div
                    key={adjId}
                    className="h-[38px] shrink-0 rounded-lg border-2 border-[#3B2316]/75 bg-[#FFFDF5] flex items-center justify-center"
                  >
                    <AdjectiveBadge adjectiveId={adjId} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <CustomizationModal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        profile={profile}
        previewPiazzaId={activePiazza.id}
        tryOnPreview={tryOnPreview}
        onTryOn={onTryOn}
        onSelectPreviewPiazza={onSelectPreviewPiazza}
        onBuyOrEquip={onBuyOrEquip}
        onBuyEquipmentTier={onBuyEquipmentTier}
        onBuyOrEquipPiazzaDecoration={onBuyOrEquipPiazzaDecoration}
      />
    </div>
  );
}

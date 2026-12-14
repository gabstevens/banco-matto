import {
  Award,
  Check,
  Eye,
  Lock,
  Sparkles,
  Store,
  Trees,
  TrendingUp,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { EQUIPMENT_TRACKS } from '../../data/equipment';
import {
  isChapterUnlockedForProfile,
  isPiazzaUnlockedForProfile,
  PIAZZAS,
  PIAZZAS_BY_ID,
} from '../../data/piazzas';
import { getBellTheme, getWrapTheme, STALL_UPGRADES } from '../../data/upgrades';
import { soundEngine } from '../../engine/audio';
import {
  getEquipmentLevel,
  getEquipmentNextTier,
  isPiazzaCompleted,
  isUpgradeChapterUnlocked,
} from '../../engine/economy';
import type {
  EquipmentTrackId,
  PiazzaSlot,
  PlayerProfile,
  TryOnPreview,
  UpgradeSlot,
} from '../../types/game';
import { AssetImage } from '../common/AssetImage';
import { SouvenirSvgFallback, TrinketSvgFallback } from '../stall/CounterTrinket';
import { EquipmentIcon } from '../stall/EquipmentIcon';
import { ModalDialog } from './ModalDialog';

interface CustomizationModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  previewPiazzaId: string;
  tryOnPreview: TryOnPreview | null;
  onTryOn: (preview: TryOnPreview) => void;
  onSelectPreviewPiazza: (piazzaId: string) => void;
  onBuyOrEquip: (upgradeId: string) => void;
  onBuyEquipmentTier: (trackId: EquipmentTrackId) => void;
  onBuyOrEquipPiazzaDecoration: (
    piazzaId: string,
    slot: PiazzaSlot,
    decorationId: string,
  ) => void;
}

type ModalTab = 'banco' | 'upgrades' | 'piazza';

const BANCO_SLOTS: { slot: UpgradeSlot; label: string }[] = [
  { slot: 'awning', label: 'Awnings' },
  { slot: 'tiles', label: 'Tiles' },
  { slot: 'wood', label: 'Counter' },
  { slot: 'wrap', label: 'Boxes' },
  { slot: 'bell', label: 'Bell' },
  { slot: 'trinket', label: 'Trinkets' },
  { slot: 'souvenir', label: 'Souvenirs' },
];

const PIAZZA_SLOT_LABEL: Record<PiazzaSlot, string> = {
  landmark: 'Landmark',
  seating: 'Seating',
  detail: 'Detail',
};

export function CustomizationModal({
  open,
  onClose,
  profile,
  previewPiazzaId,
  tryOnPreview,
  onTryOn,
  onSelectPreviewPiazza,
  onBuyOrEquip,
  onBuyEquipmentTier,
  onBuyOrEquipPiazzaDecoration,
}: CustomizationModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('banco');
  const [activeBancoSlot, setActiveBancoSlot] = useState<UpgradeSlot>('awning');
  const [inspectingPiazzaId, setInspectingPiazzaId] = useState<string>(previewPiazzaId);

  useEffect(() => {
    if (open) {
      setInspectingPiazzaId(previewPiazzaId);
    }
  }, [open, previewPiazzaId]);

  const isBancoItemEquipped = (id: string) =>
    profile.equippedAwning === id ||
    profile.equippedTiles === id ||
    (profile.equippedWood ?? 'wood-walnut') === id ||
    (profile.equippedWrap ?? 'wrap-kraft') === id ||
    (profile.equippedBell ?? 'bell-brass') === id ||
    profile.equippedTrinket === id ||
    (profile.equippedSouvenir ?? 'souvenir-none') === id;

  const inspectedPiazza =
    PIAZZAS_BY_ID[inspectingPiazzaId] ??
    PIAZZAS_BY_ID[previewPiazzaId] ??
    PIAZZAS[0];
  const isInspectedPiazzaUnlocked = isPiazzaUnlockedForProfile(
    inspectedPiazza.id,
    profile,
  );
  const equippedDecs =
    profile.equippedPiazzaDecorations?.[inspectedPiazza.id] ?? {};

  const ownedPiazzaDecCount = inspectedPiazza.decorations.filter((d) =>
    profile.unlockedPiazzaDecorations.includes(d.id),
  ).length;
  const inspectedPiazzaCompleted = isPiazzaCompleted(
    inspectedPiazza.id,
    profile.unlockedPiazzaDecorations,
  );

  const totalEquipmentLevels = EQUIPMENT_TRACKS.reduce(
    (sum, t) => sum + getEquipmentLevel(t.id, profile),
    0,
  );

  const hasAffordableBanco = STALL_UPGRADES.some(
    (u) =>
      u.chapterFinaleReward === undefined &&
      u.cost > 0 &&
      !profile.unlockedUpgrades.includes(u.id) &&
      isUpgradeChapterUnlocked(u, profile) &&
      profile.coins >= u.cost,
  );
  const hasAffordableEquipment = EQUIPMENT_TRACKS.some((t) => {
    const next = getEquipmentNextTier(t.id, profile);
    return (
      next &&
      isChapterUnlockedForProfile(next.unlockChapter, profile) &&
      profile.coins >= next.cost
    );
  });
  const hasAffordablePiazza = PIAZZAS.some(
    (p) =>
      isPiazzaUnlockedForProfile(p.id, profile) &&
      p.decorations.some(
        (d) =>
          !profile.unlockedPiazzaDecorations.includes(d.id) &&
          profile.coins >= d.cost,
      ),
  );

  const handleSelectPiazzaChip = (piazzaId: string) => {
    soundEngine.playPickup();
    setInspectingPiazzaId(piazzaId);
    if (isPiazzaUnlockedForProfile(piazzaId, profile)) {
      onSelectPreviewPiazza(piazzaId);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      labelledBy="customization-modal-title"
      closedByAny={true}
      className="w-[min(var(--modal-safe-width),432px)] h-[var(--modal-safe-height)]"
    >
      <div className="flex flex-col flex-1 min-h-0 h-full bg-[#FFF8EE]">
        {/* Header */}
        <div className="shrink-0 bg-[#462918] text-[#FFF8E7] px-4 pt-3.5 pb-3 border-b-2 border-[#3B2316] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h1
              id="customization-modal-title"
              className="font-display font-bold text-lg leading-tight"
            >
              Banco Shop
            </h1>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE9AC] border border-[#3B2316] px-2.5 py-0.5 text-xs font-black text-[#3B2316]">
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#E5A932] border border-[#3B2316] text-[8px] font-black text-[#3B2316]"
                >
                  C
                </span>
                <span>{profile.coins}</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                autoFocus
                className="w-8 h-8 rounded-full bg-[#5E3A24] hover:bg-[#71472E] border border-[#FFE08A]/40 text-[#FFE08A] flex items-center justify-center active:scale-95 transition-transform"
                aria-label="Close customization shop"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Shop category"
            className="grid grid-cols-3 gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'banco'}
              onClick={() => {
                soundEngine.playPickup();
                setActiveTab('banco');
              }}
              className={`relative rounded-xl py-1.5 px-2 text-xs font-extrabold inline-flex items-center justify-center gap-1 border transition-transform active:scale-95 ${
                activeTab === 'banco'
                  ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316]'
                  : 'bg-[#5E3A24] text-[#EFE1C6] border-transparent hover:bg-[#6E452C]'
              }`}
            >
              <Store className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Banco</span>
              {hasAffordableBanco && activeTab !== 'banco' && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#E5A932]"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'upgrades'}
              onClick={() => {
                soundEngine.playPickup();
                setActiveTab('upgrades');
              }}
              className={`relative rounded-xl py-1.5 px-2 text-xs font-extrabold inline-flex items-center justify-center gap-1 border transition-transform active:scale-95 ${
                activeTab === 'upgrades'
                  ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316]'
                  : 'bg-[#5E3A24] text-[#EFE1C6] border-transparent hover:bg-[#6E452C]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Upgrades</span>
              {hasAffordableEquipment && activeTab !== 'upgrades' && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#E5A932]"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'piazza'}
              onClick={() => {
                soundEngine.playPickup();
                setActiveTab('piazza');
              }}
              className={`relative rounded-xl py-1.5 px-2 text-xs font-extrabold inline-flex items-center justify-center gap-1 border transition-transform active:scale-95 ${
                activeTab === 'piazza'
                  ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316]'
                  : 'bg-[#5E3A24] text-[#EFE1C6] border-transparent hover:bg-[#6E452C]'
              }`}
            >
              <Trees className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Locations</span>
              {hasAffordablePiazza && activeTab !== 'piazza' && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#E5A932]"
                />
              )}
            </button>
          </div>
        </div>

        {/* Sub-controls */}
        <div className="shrink-0 px-3.5 py-2.5 bg-[#FFF8E7] border-b-2 border-[#DECAB0] space-y-2">
          {activeTab === 'banco' ? (
            <>
              <div
                className="chip-scroller pb-0.5"
                role="tablist"
                aria-label="Stall categories"
              >
                {BANCO_SLOTS.map(({ slot, label }) => {
                  const active = activeBancoSlot === slot;
                  const slotHasAffordable = STALL_UPGRADES.some(
                    (u) =>
                      u.slot === slot &&
                      u.chapterFinaleReward === undefined &&
                      u.cost > 0 &&
                      !profile.unlockedUpgrades.includes(u.id) &&
                      isUpgradeChapterUnlocked(u, profile) &&
                      profile.coins >= u.cost,
                  );
                  return (
                    <button
                      key={slot}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        soundEngine.playPickup();
                        setActiveBancoSlot(slot);
                      }}
                      className={`rounded-xl py-1.5 px-2.5 text-xs font-extrabold border-2 inline-flex items-center gap-1 transition-transform active:scale-95 ${
                        active
                          ? 'bg-[#3B2316] text-[#FFF8E7] border-[#3B2316]'
                          : 'bg-[#FFFDF5] text-[#5C3824] border-[#DECAB0] hover:bg-[#FAF0DB]'
                      }`}
                    >
                      <span>{label}</span>
                      {slotHasAffordable && !active && (
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-[#E5A932]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10.5px] font-semibold text-[#7A5B47] px-0.5">
                Tap any item to preview it live on your stall
              </p>
            </>
          ) : activeTab === 'upgrades' ? (
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div>
                <p className="text-xs font-extrabold text-[#3B2316]">
                  Passive Stall Perks ({totalEquipmentLevels}/15)
                </p>
                <p className="text-[10.5px] font-semibold text-[#7A5B47]">
                  Always active during shifts — zero counter clutter
                </p>
              </div>
              <span className="rounded-full bg-[#EFE1C6] border border-[#CBB69D] px-2 py-0.5 text-[10px] font-black text-[#5C3824] shrink-0">
                5 Tracks
              </span>
            </div>
          ) : (
            <>
              <div
                className="chip-scroller pb-0.5"
                role="group"
                aria-label="Choose a Location"
              >
                {PIAZZAS.map((p) => {
                  const unlocked = isPiazzaUnlockedForProfile(p.id, profile);
                  const isInspected = inspectedPiazza.id === p.id;
                  const isPreviewing = previewPiazzaId === p.id;
                  const ownedCount = p.decorations.filter((d) =>
                    profile.unlockedPiazzaDecorations.includes(d.id),
                  ).length;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPiazzaChip(p.id)}
                      className={`rounded-xl border-2 px-2.5 py-1.5 text-left inline-flex items-center gap-1.5 transition-transform active:scale-95 ${
                        isInspected
                          ? 'bg-[#3B2316] text-[#FFF8E7] border-[#3B2316]'
                          : unlocked
                            ? 'bg-[#FFFDF5] text-[#3B2316] border-[#CBB69D]'
                            : 'bg-[#EFE4D2] text-[#8C7460] border-[#D7C6B0]'
                      }`}
                    >
                      {!unlocked ? (
                        <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      ) : isPreviewing ? (
                        <Check
                          className={`w-3 h-3 shrink-0 ${
                            isInspected ? 'text-[#FFE08A]' : 'text-[#528A48]'
                          }`}
                          aria-hidden="true"
                        />
                      ) : null}
                      <span className="text-[11px] font-extrabold whitespace-nowrap">
                        {p.chapterId}. {p.nameIt}
                      </span>
                      {unlocked && ownedCount > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0 text-[9px] font-black ${
                            isInspected
                              ? 'bg-[#FFE08A]/20 text-[#FFE08A]'
                              : ownedCount >= 3
                                ? 'bg-[#EBF5E6] text-[#2D5B26]'
                                : 'bg-[#EFE1C6] text-[#5C3824]'
                          }`}
                        >
                          {ownedCount}/3
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div
                className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                  inspectedPiazzaCompleted
                    ? 'bg-[#EBF5E6] border-[#528A48] text-[#2D5B26]'
                    : 'bg-[#FFFDF7] border-[#DECAB0] text-[#5C3824]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[10.5px] font-black truncate">
                    3/3 Set Bonus: {inspectedPiazza.completionPerk.labelEn}
                  </p>
                  <p className="text-[9.5px] font-semibold opacity-85 truncate">
                    {inspectedPiazzaCompleted
                      ? 'Active permanently across all chapters!'
                      : `Unlock all 3 items (${ownedPiazzaDecCount}/3) to activate`}
                  </p>
                </div>
                {inspectedPiazzaCompleted && (
                  <span className="shrink-0 rounded-full bg-[#528A48] text-white px-2 py-0.5 text-[9px] font-black">
                    Active
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* Scrollable item list */}
        <div
          data-modal-scroll=""
          className="flex-1 min-h-0 px-3.5 pt-3 pb-4 space-y-2.5 bg-[#FBF2E1]"
        >
          {activeTab === 'banco' ? (
            STALL_UPGRADES.filter((u) => u.slot === activeBancoSlot).map((u) => {
              const isSouvenir = u.chapterFinaleReward !== undefined;
              const unlocked =
                profile.unlockedUpgrades.includes(u.id) ||
                (isSouvenir && profile.unlockedSouvenirs.includes(u.id));
              const equipped = isBancoItemEquipped(u.id);
              const isTryingOn =
                tryOnPreview?.kind === 'banco' && tryOnPreview.upgradeId === u.id;
              const chapterUnlocked = isUpgradeChapterUnlocked(u, profile);
              const canAfford =
                !isSouvenir && chapterUnlocked && profile.coins >= u.cost;

              const previewBadge = (() => {
                if (u.imageAssetPath) {
                  return (
                    <div className="w-10 h-10 rounded-xl shrink-0 border border-[#3B2316]/25 bg-[#FAF3E3] p-0.5 flex items-center justify-center overflow-hidden">
                      <AssetImage
                        src={u.imageAssetPath}
                        alt=""
                        className="w-full h-full object-contain"
                        fallback={
                          isSouvenir ? (
                            <SouvenirSvgFallback id={u.id} />
                          ) : u.slot === 'trinket' ? (
                            <TrinketSvgFallback id={u.id} />
                          ) : (
                            <span
                              className="w-full h-full rounded-lg block"
                              style={{ backgroundColor: u.swatch }}
                            />
                          )
                        }
                      />
                    </div>
                  );
                }

                if (u.slot === 'trinket' && u.id !== 'trinket-none') {
                  return (
                    <div className="w-10 h-10 rounded-xl shrink-0 border border-[#3B2316]/25 bg-[#FAF3E3] p-1 flex items-center justify-center">
                      <TrinketSvgFallback id={u.id} />
                    </div>
                  );
                }

                if (u.slot === 'wrap') {
                  const wrapTheme = getWrapTheme(u.id);
                  return (
                    <span
                      className="w-10 h-10 rounded-xl shrink-0 border-2"
                      style={{
                        background: wrapTheme.boxBg,
                        borderColor: wrapTheme.borderColor,
                      }}
                      aria-hidden="true"
                    />
                  );
                }

                if (u.slot === 'bell') {
                  const bellTheme = getBellTheme(u.id);
                  return (
                    <span
                      className="w-10 h-10 rounded-xl shrink-0 border border-[#3B2316]/25 flex items-center justify-center"
                      style={{
                        background: `linear-gradient(145deg, ${bellTheme.domeTop}, ${bellTheme.domeBottom})`,
                      }}
                      aria-hidden="true"
                    >
                      <span
                        className="w-5 h-1.5 rounded-full block mt-4"
                        style={{ backgroundColor: bellTheme.baseColor }}
                      />
                    </span>
                  );
                }

                return (
                  <span
                    className="w-10 h-10 rounded-xl shrink-0 border border-[#3B2316]/25"
                    style={{
                      background: u.accentSwatch
                        ? `linear-gradient(135deg, ${u.swatch} 55%, ${u.accentSwatch} 55%)`
                        : u.swatch,
                    }}
                    aria-hidden="true"
                  />
                );
              })();

              const itemInfo = (
                <>
                  {previewBadge}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      <p className="font-display font-bold text-sm text-[#3B2316] truncate">
                        {u.nameEn}
                      </p>
                      {isSouvenir && (
                        <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#FFE9AC] border border-[#D49A3A] px-1.5 py-0 text-[9px] font-black text-[#5C3824]">
                          <Award className="w-2.5 h-2.5" aria-hidden="true" />
                          Ch.{u.chapterFinaleReward}
                        </span>
                      )}
                      {u.isPrestige && (
                        <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#1B2D4B] px-1.5 py-0 text-[9px] font-black text-[#F2C96B]">
                          <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                          Prestige
                        </span>
                      )}
                      {!equipped && isTryingOn && (
                        <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#C45D3E] px-1.5 py-0 text-[9px] font-black text-white">
                          Trying
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-[#7A5B47] truncate">
                      {u.nameIt}
                    </p>
                  </div>

                  {!equipped && !isTryingOn && (
                    <Eye
                      className="w-3.5 h-3.5 text-[#9C826C] shrink-0 mr-0.5"
                      aria-hidden="true"
                    />
                  )}
                </>
              );

              return (
                <div
                  key={u.id}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl p-2 border-2 ${
                    equipped
                      ? 'bg-[#F3FAEE] border-[#528A48]'
                      : isTryingOn
                        ? 'bg-[#FFFDF5] border-[#C45D3E] ring-2 ring-[#FFE08A]'
                        : 'bg-[#FFFDF5] border-[#DECAB0]'
                  }`}
                >
                  {!equipped ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playPickup();
                        onTryOn({ kind: 'banco', slot: u.slot, upgradeId: u.id });
                        onClose();
                      }}
                      aria-label={`Try on ${u.nameEn}`}
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left rounded-xl hover:bg-[#FAF0DB]/60 p-0.5 -m-0.5 transition-colors active:scale-[0.99]"
                    >
                      {itemInfo}
                    </button>
                  ) : (
                    <div className="flex-1 min-w-0 flex items-center gap-2.5">
                      {itemInfo}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onBuyOrEquip(u.id)}
                    disabled={!unlocked && !canAfford}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold inline-flex items-center gap-1 active:scale-95 transition-transform ${
                      equipped
                        ? 'bg-[#528A48] text-white'
                        : unlocked
                          ? 'bg-[#EFE1C6] hover:bg-[#E7D3AE] text-[#3B2316]'
                          : isSouvenir || !chapterUnlocked
                            ? 'bg-[#EFE6D8] text-[#9C826C]'
                            : canAfford
                              ? 'bg-[#E5A932] hover:bg-[#D89B24] text-[#3B2316] border border-[#3B2316]'
                              : 'bg-[#EFE6D8] text-[#A28D7B]'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Equipped</span>
                      </>
                    ) : unlocked ? (
                      <span>Equip</span>
                    ) : isSouvenir ? (
                      <>
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>Finale</span>
                      </>
                    ) : !chapterUnlocked ? (
                      <>
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>Ch.{u.unlockChapter}</span>
                      </>
                    ) : (
                      <>
                        {!canAfford && <Lock className="w-3 h-3" aria-hidden="true" />}
                        <span>{u.cost} C</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          ) : activeTab === 'upgrades' ? (
            EQUIPMENT_TRACKS.map((track) => {
              const currentLevel = getEquipmentLevel(track.id, profile);
              const nextTier = getEquipmentNextTier(track.id, profile);
              const displayTier = nextTier ?? track.tiers[2];
              const currentTierSpec =
                currentLevel >= 1 ? track.tiers[currentLevel - 1] : null;
              const isMaxed = currentLevel >= 3;
              const chapterUnlocked = nextTier
                ? isChapterUnlockedForProfile(nextTier.unlockChapter, profile)
                : true;
              const canAfford = Boolean(
                nextTier && chapterUnlocked && profile.coins >= nextTier.cost,
              );

              return (
                <div
                  key={track.id}
                  className={`rounded-2xl p-3 border-2 space-y-2 ${
                    isMaxed
                      ? 'bg-[#F3FAEE] border-[#528A48]'
                      : 'bg-[#FFFDF5] border-[#DECAB0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <EquipmentIcon tierId={displayTier.id} className="w-12 h-12" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="rounded-full bg-[#EFE1C6] text-[#5C3824] px-1.5 py-0 text-[9px] font-black uppercase tracking-wider">
                            {track.categoryTag}
                          </span>
                          <div
                            className="inline-flex items-center gap-0.5"
                            aria-label={`Tier ${currentLevel} of 3`}
                          >
                            {[1, 2, 3].map((pip) => (
                              <span
                                key={pip}
                                className={`w-3 h-1.5 rounded-full ${
                                  pip <= currentLevel ? 'bg-[#528A48]' : 'bg-[#DFD2BE]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="font-display font-bold text-sm text-[#3B2316] leading-tight mt-0.5">
                          {isMaxed ? track.nameEn : nextTier!.nameEn}
                        </p>
                        <p className="text-[11px] font-bold text-[#9A5B14]">
                          {isMaxed
                            ? track.tiers[2].shortEffect
                            : `Tier ${nextTier!.tier}: ${nextTier!.shortEffect}`}
                        </p>
                      </div>
                    </div>

                    {isMaxed ? (
                      <span className="shrink-0 rounded-xl bg-[#528A48] text-white px-2.5 py-1.5 text-xs font-extrabold inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Maxed</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBuyEquipmentTier(track.id)}
                        disabled={!canAfford}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold inline-flex items-center gap-1 active:scale-95 transition-transform ${
                          !chapterUnlocked
                            ? 'bg-[#EFE6D8] text-[#9C826C]'
                            : canAfford
                              ? 'bg-[#E5A932] hover:bg-[#D89B24] text-[#3B2316] border border-[#3B2316]'
                              : 'bg-[#EFE6D8] text-[#A28D7B]'
                        }`}
                      >
                        {!chapterUnlocked ? (
                          <>
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Ch.{nextTier!.unlockChapter}</span>
                          </>
                        ) : (
                          <>
                            {!canAfford && <Lock className="w-3 h-3" aria-hidden="true" />}
                            <span>{nextTier!.cost} C</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] font-semibold text-[#6F5340] leading-snug">
                    {isMaxed ? track.tiers[2].description : nextTier!.description}
                  </p>

                  {currentTierSpec && !isMaxed && (
                    <div className="rounded-xl bg-[#EBF5E6] border border-[#528A48]/35 px-2.5 py-1 text-[10.5px] font-extrabold text-[#2D5B26] flex items-center justify-between gap-2">
                      <span>Active (Tier {currentTierSpec.tier}): {currentTierSpec.shortEffect}</span>
                      <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <>
              {!isInspectedPiazzaUnlocked && (
                <p
                  role="status"
                  className="rounded-xl bg-[#FFF3EB] border border-[#EBC7B8] px-3 py-2 text-xs font-bold text-[#9A3E20]"
                >
                  Unlock Chapter {inspectedPiazza.chapterId} to customize{' '}
                  {inspectedPiazza.nameIt}.
                </p>
              )}

              {inspectedPiazza.decorations.map((dec) => {
                const unlocked = profile.unlockedPiazzaDecorations.includes(dec.id);
                const equipped = equippedDecs[dec.slot] === dec.id;
                const isTryingOn =
                  tryOnPreview?.kind === 'piazza' &&
                  tryOnPreview.piazzaId === inspectedPiazza.id &&
                  tryOnPreview.decorationId === dec.id;
                const canAfford =
                  isInspectedPiazzaUnlocked && profile.coins >= dec.cost;

                const decInfo = (
                  <>
                    <div className="w-10 h-10 rounded-xl shrink-0 border border-[#3B2316]/25 bg-[#FAF3E3] p-1 flex items-center justify-center overflow-hidden">
                      <AssetImage
                        src={dec.pieces[0]?.assetPath}
                        alt=""
                        className="w-full h-full object-contain"
                        fallback={
                          <span
                            className="w-6 h-6 rounded-full block"
                            style={{ backgroundColor: dec.swatch }}
                          />
                        }
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="shrink-0 rounded-full bg-[#EFE1C6] text-[#5C3824] px-1.5 py-0 text-[9px] font-black uppercase tracking-wider">
                          {PIAZZA_SLOT_LABEL[dec.slot]}
                        </span>
                        <p className="font-display font-bold text-sm text-[#3B2316] truncate">
                          {dec.nameEn}
                        </p>
                        {!equipped && isTryingOn && (
                          <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#C45D3E] px-1.5 py-0 text-[9px] font-black text-white">
                            Trying
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-[#7A5B47] truncate">
                        {dec.nameIt}
                      </p>
                    </div>

                    {isInspectedPiazzaUnlocked && !equipped && !isTryingOn && (
                      <Eye
                        className="w-3.5 h-3.5 text-[#9C826C] shrink-0 mr-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </>
                );

                return (
                  <div
                    key={dec.id}
                    className={`flex items-center justify-between gap-2.5 rounded-2xl p-2 border-2 ${
                      equipped
                        ? 'bg-[#F3FAEE] border-[#528A48]'
                        : isTryingOn
                          ? 'bg-[#FFFDF5] border-[#C45D3E] ring-2 ring-[#FFE08A]'
                          : 'bg-[#FFFDF5] border-[#DECAB0]'
                    }`}
                  >
                    {isInspectedPiazzaUnlocked && !equipped ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playPickup();
                          onTryOn({
                            kind: 'piazza',
                            piazzaId: inspectedPiazza.id,
                            slot: dec.slot,
                            decorationId: dec.id,
                          });
                          onClose();
                        }}
                        aria-label={`Try on ${dec.nameEn}`}
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left rounded-xl hover:bg-[#FAF0DB]/60 p-0.5 -m-0.5 transition-colors active:scale-[0.99]"
                      >
                        {decInfo}
                      </button>
                    ) : (
                      <div className="flex-1 min-w-0 flex items-center gap-2.5">
                        {decInfo}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onBuyOrEquipPiazzaDecoration(
                          inspectedPiazza.id,
                          dec.slot,
                          dec.id,
                        )
                      }
                      disabled={!isInspectedPiazzaUnlocked || (!unlocked && !canAfford)}
                      aria-pressed={unlocked ? equipped : undefined}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold inline-flex items-center gap-1 active:scale-95 transition-transform ${
                        equipped
                          ? 'bg-[#528A48] text-white'
                          : unlocked
                            ? 'bg-[#EFE1C6] hover:bg-[#E7D3AE] text-[#3B2316]'
                            : canAfford
                              ? 'bg-[#E5A932] hover:bg-[#D89B24] text-[#3B2316] border border-[#3B2316]'
                              : 'bg-[#EFE6D8] text-[#A28D7B]'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Placed</span>
                        </>
                      ) : unlocked ? (
                        <span>Place</span>
                      ) : (
                        <>
                          {!canAfford && (
                            <Lock className="w-3 h-3" aria-hidden="true" />
                          )}
                          <span>{dec.cost} C</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}

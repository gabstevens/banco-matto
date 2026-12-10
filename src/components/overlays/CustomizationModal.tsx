import { Award, Check, Eye, Lock, Store, Trees, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  isPiazzaUnlockedForProfile,
  PIAZZAS,
  PIAZZAS_BY_ID,
} from '../../data/piazzas';
import { STALL_UPGRADES } from '../../data/upgrades';
import { soundEngine } from '../../engine/audio';
import type {
  PiazzaSlot,
  PlayerProfile,
  TryOnPreview,
  UpgradeSlot,
} from '../../types/game';
import { AssetImage } from '../common/AssetImage';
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
  onBuyOrEquipPiazzaDecoration: (
    piazzaId: string,
    slot: PiazzaSlot,
    decorationId: string,
  ) => void;
}

type ModalTab = 'banco' | 'piazza';

const BANCO_SLOTS: { slot: UpgradeSlot; label: string }[] = [
  { slot: 'awning', label: 'Awnings' },
  { slot: 'tiles', label: 'Tiles' },
  { slot: 'wood', label: 'Counter' },
  { slot: 'trinket', label: 'Trinkets' },
];

const PIAZZA_SLOTS: { slot: PiazzaSlot; label: string }[] = [
  { slot: 'landmark', label: 'Landmark' },
  { slot: 'seating', label: 'Seating' },
  { slot: 'detail', label: 'Detail' },
];

export function CustomizationModal({
  open,
  onClose,
  profile,
  previewPiazzaId,
  tryOnPreview,
  onTryOn,
  onSelectPreviewPiazza,
  onBuyOrEquip,
  onBuyOrEquipPiazzaDecoration,
}: CustomizationModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('banco');
  const [activeBancoSlot, setActiveBancoSlot] = useState<UpgradeSlot>('awning');
  const [activePiazzaSlot, setActivePiazzaSlot] = useState<PiazzaSlot>('landmark');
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
    profile.equippedTrinket === id;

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
  const slotDecorations = inspectedPiazza.decorations.filter(
    (d) => d.slot === activePiazzaSlot,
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
      className="w-[min(94dvw,440px)] h-[min(90dvh,calc(var(--vvh,var(--app-height))-2rem))]"
    >
      <div className="flex flex-col flex-1 min-h-0 h-full bg-[#FFF8EE]">
        {/* Header */}
        <div className="shrink-0 bg-[#462918] text-[#FFF8E7] px-4 pt-3.5 pb-3 border-b-2 border-[#3B2316] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h1
              id="customization-modal-title"
              className="font-display font-bold text-lg leading-tight"
            >
              Customize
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
            aria-label="Customization category"
            className="grid grid-cols-2 gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'banco'}
              onClick={() => {
                soundEngine.playPickup();
                setActiveTab('banco');
              }}
              className={`rounded-xl py-1.5 px-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-transform active:scale-95 ${
                activeTab === 'banco'
                  ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316]'
                  : 'bg-[#5E3A24] text-[#EFE1C6] border-transparent hover:bg-[#6E452C]'
              }`}
            >
              <Store className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Banco</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'piazza'}
              onClick={() => {
                soundEngine.playPickup();
                setActiveTab('piazza');
              }}
              className={`rounded-xl py-1.5 px-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-transform active:scale-95 ${
                activeTab === 'piazza'
                  ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316]'
                  : 'bg-[#5E3A24] text-[#EFE1C6] border-transparent hover:bg-[#6E452C]'
              }`}
            >
              <Trees className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Locations</span>
            </button>
          </div>
        </div>

        {/* Sub-controls */}
        <div className="shrink-0 px-3.5 py-2.5 bg-[#FFF8E7] border-b-2 border-[#DECAB0] space-y-2">
          {activeTab === 'banco' ? (
            <>
              <div
                className="grid grid-cols-4 gap-1.5"
                role="tablist"
                aria-label="Stall categories"
              >
                {BANCO_SLOTS.map(({ slot, label }) => {
                  const active = activeBancoSlot === slot;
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
                      className={`rounded-xl py-1.5 px-2 text-xs font-extrabold border-2 transition-transform active:scale-95 ${
                        active
                          ? 'bg-[#3B2316] text-[#FFF8E7] border-[#3B2316]'
                          : 'bg-[#FFFDF5] text-[#5C3824] border-[#DECAB0] hover:bg-[#FAF0DB]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10.5px] font-semibold text-[#7A5B47] px-0.5">
                Tap any item to try it on live
              </p>
            </>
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
                  const placedCount = Object.values(
                    profile.equippedPiazzaDecorations?.[p.id] ?? {},
                  ).filter(Boolean).length;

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
                      {unlocked && placedCount > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0 text-[9px] font-black ${
                            isInspected
                              ? 'bg-[#FFE08A]/20 text-[#FFE08A]'
                              : 'bg-[#EFE1C6] text-[#5C3824]'
                          }`}
                        >
                          {placedCount}/3
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="text-[10.5px] font-semibold text-[#7A5B47] px-0.5">
                Campaign uses each chapter&apos;s location · Tap unlocked items to try on live
              </p>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="tablist"
                aria-label="Location decoration slots"
              >
                {PIAZZA_SLOTS.map(({ slot, label }) => {
                  const active = activePiazzaSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        soundEngine.playPickup();
                        setActivePiazzaSlot(slot);
                      }}
                      className={`rounded-xl py-1.5 px-2 text-xs font-extrabold border-2 transition-transform active:scale-95 ${
                        active
                          ? 'bg-[#C45D3E] text-white border-[#3B2316]'
                          : 'bg-[#FFFDF5] text-[#5C3824] border-[#DECAB0] hover:bg-[#FAF0DB]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Scrollable item list */}
        <div
          data-modal-scroll=""
          className="flex-1 min-h-0 px-3.5 pt-3 pb-4 space-y-2 bg-[#FBF2E1]"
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
              const canAfford = !isSouvenir && profile.coins >= u.cost;

              const itemInfo = (
                <>
                  {u.imageAssetPath ? (
                    <div className="w-10 h-10 rounded-xl shrink-0 border border-[#3B2316]/25 bg-[#FAF3E3] p-0.5 flex items-center justify-center overflow-hidden">
                      <AssetImage
                        src={u.imageAssetPath}
                        alt=""
                        className="w-full h-full object-contain"
                        fallback={
                          <span
                            className="w-full h-full rounded-lg block"
                            style={{ backgroundColor: u.swatch }}
                          />
                        }
                      />
                    </div>
                  ) : (
                    <span
                      className="w-10 h-10 rounded-xl shrink-0 border border-[#3B2316]/25"
                      style={{
                        background: u.accentSwatch
                          ? `linear-gradient(135deg, ${u.swatch} 55%, ${u.accentSwatch} 55%)`
                          : u.swatch,
                      }}
                      aria-hidden="true"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="font-display font-bold text-sm text-[#3B2316] truncate">
                        {u.nameEn}
                      </p>
                      {isSouvenir && (
                        <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#FFE9AC] border border-[#D49A3A] px-1.5 py-0 text-[9px] font-black text-[#5C3824]">
                          <Award className="w-2.5 h-2.5" aria-hidden="true" />
                          Ch.{u.chapterFinaleReward}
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
                          : isSouvenir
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

              {slotDecorations.map((dec) => {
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
                      <div className="flex items-center gap-1">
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

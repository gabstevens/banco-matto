import {
  Award,
  Check,
  Lock,
  RotateCcw,
  Sparkles,
  Store,
  Trees,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { PIAZZAS, PIAZZAS_BY_ID } from '../../data/piazzas';
import { getWoodTheme, STALL_UPGRADES } from '../../data/upgrades';
import { soundEngine } from '../../engine/audio';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type {
  EquippedPiazzaDecorations,
  PiazzaSlot,
  PlayerProfile,
  UpgradeSlot,
} from '../../types/game';
import { AssetImage } from '../common/AssetImage';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';
import { AWNING_PALETTES } from '../stall/Awning';
import { ComeBell } from '../stall/ComeBell';
import { CounterTrinket } from '../stall/CounterTrinket';
import { MajolicaFrieze } from '../stall/MajolicaFrieze';
import { PiazzaBackdrop } from '../stall/PiazzaBackdrop';

interface BancoStudioViewProps {
  profile: PlayerProfile;
  mattoWordId: string;
  mattoClaimedToday: boolean;
  onBuyOrEquip: (upgradeId: string) => void;
  onEquipPiazza: (piazzaId: string) => void;
  onBuyOrEquipPiazzaDecoration: (
    piazzaId: string,
    slot: PiazzaSlot,
    decorationId: string,
  ) => void;
}

type StudioMode = 'banco' | 'piazza';

const SLOT_TABS: { slot: UpgradeSlot; label: string }[] = [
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

const PREVIEW_SLIP_IDS = ['pizza', 'mela', 'caffe'] as const;

export function BancoStudioView({
  profile,
  mattoWordId,
  mattoClaimedToday,
  onBuyOrEquip,
  onEquipPiazza,
  onBuyOrEquipPiazzaDecoration,
}: BancoStudioViewProps) {
  const [studioMode, setStudioMode] = useState<StudioMode>('banco');
  const [activeSlot, setActiveSlot] = useState<UpgradeSlot>('awning');
  const [activePiazzaSlot, setActivePiazzaSlot] = useState<PiazzaSlot>('landmark');
  const [selectedPiazzaId, setSelectedPiazzaId] = useState<string>(
    profile.equippedPiazzaId || 'piazza-del-sole',
  );
  const [previewBySlot, setPreviewBySlot] = useState<Partial<Record<UpgradeSlot, string>>>(
    {},
  );
  const [previewDecBySlot, setPreviewDecBySlot] = useState<
    Record<string, Partial<Record<PiazzaSlot, string>>>
  >({});
  const [bellRinging, setBellRinging] = useState(false);

  const mattoWord = CATALOG_BY_ID[mattoWordId];

  const previewAwning = previewBySlot.awning ?? profile.equippedAwning;
  const previewTiles = previewBySlot.tiles ?? profile.equippedTiles;
  const previewWood = previewBySlot.wood ?? profile.equippedWood ?? 'wood-walnut';
  const previewTrinket = previewBySlot.trinket ?? profile.equippedTrinket;

  const activePiazzaId = PIAZZAS_BY_ID[selectedPiazzaId]
    ? selectedPiazzaId
    : profile.equippedPiazzaId || 'piazza-del-sole';
  const activePiazza = PIAZZAS_BY_ID[activePiazzaId] ?? PIAZZAS[0];
  const equippedDecs = profile.equippedPiazzaDecorations?.[activePiazzaId] ?? {};
  const previewDecs: EquippedPiazzaDecorations = {
    ...equippedDecs,
    ...(previewDecBySlot[activePiazzaId] ?? {}),
  };

  const awningPalette =
    AWNING_PALETTES[previewAwning] ?? AWNING_PALETTES['awning-terracotta'];
  const woodTheme = getWoodTheme(previewWood);

  const isEquipped = (id: string) =>
    profile.equippedAwning === id ||
    profile.equippedTiles === id ||
    (profile.equippedWood ?? 'wood-walnut') === id ||
    profile.equippedTrinket === id;

  const activePreviewId = previewBySlot[activeSlot];
  const activePreviewSpec = activePreviewId
    ? STALL_UPGRADES.find((u) => u.id === activePreviewId)
    : undefined;
  const hasAnyUnappliedPreview = Boolean(
    activePreviewSpec && !isEquipped(activePreviewSpec.id),
  );

  const handlePreview = (slot: UpgradeSlot, id: string) => {
    soundEngine.playPickup();
    setPreviewBySlot((prev) => ({
      ...prev,
      [slot]: prev[slot] === id ? undefined : id,
    }));
  };

  const handleBuyOrEquip = (slot: UpgradeSlot, id: string) => {
    onBuyOrEquip(id);
    setPreviewBySlot((prev) => {
      if (!prev[slot]) return prev;
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  const handleSelectPiazzaCard = (piazzaId: string) => {
    setSelectedPiazzaId(piazzaId);
    if (profile.unlockedPiazzas.includes(piazzaId)) {
      onEquipPiazza(piazzaId);
    } else {
      soundEngine.playPickup();
    }
  };

  const handlePreviewDec = (slot: PiazzaSlot, decId: string) => {
    soundEngine.playPickup();
    setPreviewDecBySlot((prev) => {
      const current = prev[activePiazzaId] ?? {};
      return {
        ...prev,
        [activePiazzaId]: {
          ...current,
          [slot]: current[slot] === decId ? undefined : decId,
        },
      };
    });
  };

  const handleBuyOrEquipDec = (slot: PiazzaSlot, decId: string) => {
    onBuyOrEquipPiazzaDecoration(activePiazzaId, slot, decId);
    setPreviewDecBySlot((prev) => {
      const current = prev[activePiazzaId];
      if (!current?.[slot]) return prev;
      const nextSlotMap = { ...current };
      delete nextSlotMap[slot];
      return { ...prev, [activePiazzaId]: nextSlotMap };
    });
  };

  const triggerBellPreview = () => {
    soundEngine.playBell();
    setBellRinging(true);
    setTimeout(() => setBellRinging(false), 380);
  };

  const isSelectedPiazzaUnlocked = profile.unlockedPiazzas.includes(activePiazzaId);
  const slotDecorations = activePiazza.decorations.filter(
    (d) => d.slot === activePiazzaSlot,
  );

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Studio Mode Switcher Header: Il Banco vs La Piazza */}
      <div className="shrink-0 px-3 py-1.5 bg-[#462918] border-b-2 border-[#3B2316] flex items-center justify-between gap-2 z-20">
        <div
          role="tablist"
          aria-label="Studio workspace mode"
          className="grid grid-cols-2 gap-1.5 flex-1 max-w-[260px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={studioMode === 'banco'}
            onClick={() => {
              soundEngine.playPickup();
              setStudioMode('banco');
            }}
            className={`rounded-xl py-1 px-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-transform active:scale-95 ${
              studioMode === 'banco'
                ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316]'
                : 'bg-[#5E3A24] text-[#EFE1C6] border-transparent hover:bg-[#6E452C]'
            }`}
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Il Banco</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={studioMode === 'piazza'}
            onClick={() => {
              soundEngine.playPickup();
              setStudioMode('piazza');
            }}
            className={`rounded-xl py-1 px-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-transform active:scale-95 ${
              studioMode === 'piazza'
                ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316]'
                : 'bg-[#5E3A24] text-[#EFE1C6] border-transparent hover:bg-[#6E452C]'
            }`}
          >
            <Trees className="w-3.5 h-3.5" aria-hidden="true" />
            <span>La Piazza</span>
          </button>
        </div>

        <span className="rounded-full bg-[#FFE9AC] border border-[#3B2316] px-2.5 py-0.5 text-xs font-black text-[#3B2316]">
          {profile.coins} C
        </span>
      </div>

      {/* TOP HALF PREVIEW */}
      {studioMode === 'banco' ? (
        <div className="shrink-0 select-none">
          <div className="relative h-[122px] overflow-hidden border-b-2 border-[#3B2316]">
            <PiazzaBackdrop
              piazzaId={profile.equippedPiazzaId || 'piazza-del-sole'}
              equippedDecorations={
                profile.equippedPiazzaDecorations?.[
                  profile.equippedPiazzaId || 'piazza-del-sole'
                ]
              }
              className="opacity-90"
            />
            <div
              className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F6E8D2]/30"
              aria-hidden="true"
            />
            <div
              className="wood-beam absolute inset-y-0 left-0 w-2.5 border-r-2"
              aria-hidden="true"
            />
            <div
              className="wood-beam absolute inset-y-0 right-0 w-2.5 border-l-2"
              aria-hidden="true"
            />

            <div className="relative z-10 h-4 w-full overflow-hidden">
              <svg
                viewBox="0 0 360 22"
                preserveAspectRatio="none"
                className="w-full h-full drop-shadow-[0_2px_2px_rgba(59,35,22,0.28)]"
                aria-hidden="true"
              >
                {Array.from({ length: 10 }).map((_, idx) => {
                  const x = idx * 36;
                  const fill = idx % 2 === 0 ? awningPalette.main : awningPalette.stripe;
                  return (
                    <path
                      key={idx}
                      d={`M${x},0 H${x + 36} V9 Q${x + 18},22 ${x},9 Z`}
                      fill={fill}
                      stroke="#3B2316"
                      strokeWidth="1.4"
                    />
                  );
                })}
              </svg>
            </div>

            <div className="relative z-10 h-[calc(100%-1rem)] flex flex-col items-center justify-between px-4 py-1.5">
              {mattoWord ? (
                <button
                  type="button"
                  onClick={() =>
                    soundEngine.playWordSolo(
                      mattoWord.id,
                      mattoWord.kind === 'infinitive'
                        ? mattoWord.it
                        : `${mattoWord.articleDef}${mattoWord.it}`,
                    )
                  }
                  className="w-full max-w-[330px] rounded-xl bg-[#FFF8EE]/95 border-2 border-[#C45D3E] px-2.5 py-1.5 flex items-center gap-2.5 shadow-sm active:scale-[0.98] transition-transform"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#FAF3E3] border border-[#3B2316]/25 p-0.5 shrink-0">
                    <QuickDrawSvg wordId={mattoWord.id} variantIndex={0} strokeWidth={3.3} />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#C45D3E]">
                        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                        Parola Matta (×3 Coins)
                      </span>
                      <span className="text-[9px] font-extrabold text-[#5C3824]">
                        {mattoClaimedToday ? 'Claimed ✓' : 'Today'}
                      </span>
                    </div>
                    <p className="font-display font-bold text-xs text-[#3B2316] truncate">
                      {mattoWord.articleDef}
                      {mattoWord.it}{' '}
                      <span className="text-[11px] font-semibold text-[#7A5B47]">
                        ({mattoWord.en})
                      </span>
                    </p>
                  </div>
                  <Volume2 className="w-3.5 h-3.5 text-[#C45D3E] shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <div />
              )}

              {hasAnyUnappliedPreview && activePreviewSpec && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#3B2316]/92 text-[#FFF8E7] border border-[#FFE08A] px-2.5 py-0.5 text-[10px] font-bold shadow-sm">
                  <span className="truncate max-w-[165px]">
                    Preview: {activePreviewSpec.nameEn}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewBySlot((prev) => ({ ...prev, [activeSlot]: undefined }))
                    }
                    className="inline-flex items-center gap-0.5 text-[#FFE08A] hover:underline"
                    aria-label="Reset preview"
                  >
                    <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div
            className="px-3 py-1 flex items-center justify-between border-b-[2.5px] shadow-[inset_0_2px_0_rgba(255,232,194,0.42)]"
            style={{
              background: woodTheme.ledgeBg,
              borderColor: woodTheme.borderColor,
            }}
          >
            <ComeBell ringing={bellRinging} onRingSlow={triggerBellPreview} />
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-[#3B2316]/25"
              style={{ color: woodTheme.badgeText }}
            >
              Live Banco Preview
            </span>
            <CounterTrinket equippedTrinket={previewTrinket} />
          </div>

          <MajolicaFrieze equippedTiles={previewTiles} />

          <div
            className="px-4 py-1.5 border-b-2 border-[#3B2316]"
            style={{ backgroundColor: woodTheme.skirtBg }}
          >
            <div
              className="rounded-xl border-2 px-2.5 py-1.5 shadow-[inset_0_2px_0_rgba(255,235,200,0.3)]"
              style={{
                background: woodTheme.trayBg,
                borderColor: woodTheme.borderColor,
              }}
            >
              <div className="grid grid-cols-3 gap-2">
                {PREVIEW_SLIP_IDS.map((wid, idx) => (
                  <div
                    key={wid}
                    className="paper-slip-card h-10 rounded-md border-[1.5px] border-[#3B2316]/60 p-1 flex items-center justify-center"
                    style={{
                      transform: `rotate(${idx === 0 ? '-2deg' : idx === 1 ? '1.5deg' : '-1deg'})`,
                    }}
                  >
                    <QuickDrawSvg wordId={wid} variantIndex={0} strokeWidth={3.2} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* LA PIAZZA LIVE BACKDROP PREVIEW */
        <div className="shrink-0 select-none relative h-[196px] overflow-hidden border-b-2 border-[#3B2316]">
          <PiazzaBackdrop
            piazzaId={activePiazza.id}
            equippedDecorations={previewDecs}
          />
          <div
            className="wood-beam absolute inset-y-0 left-0 w-2 border-r-2"
            aria-hidden="true"
          />
          <div
            className="wood-beam absolute inset-y-0 right-0 w-2 border-l-2"
            aria-hidden="true"
          />

          <div className="absolute bottom-2 inset-x-4 flex items-center justify-between gap-2">
            <div className="rounded-xl bg-[#3B2316]/88 border border-[#FFE08A]/70 px-2.5 py-1 text-[#FFF8E7] backdrop-blur-xs">
              <p className="font-display font-bold text-xs leading-tight">
                {activePiazza.nameIt}
              </p>
              <p className="text-[10px] font-semibold text-[#FFE08A]">
                {activePiazza.taglineEn}
              </p>
            </div>
            {!isSelectedPiazzaUnlocked ? (
              <span className="rounded-full bg-[#3B2316]/90 border border-[#CBB69D] px-2.5 py-1 text-[10px] font-black text-[#FFE08A] inline-flex items-center gap-1">
                <Lock className="w-3 h-3" aria-hidden="true" />
                Unlocks at Shift {activePiazza.chapterId}.1
              </span>
            ) : profile.equippedPiazzaId === activePiazza.id ? (
              <span className="rounded-full bg-[#528A48] border border-[#FFF8E7] px-2.5 py-1 text-[10px] font-black text-white inline-flex items-center gap-1 shadow-xs">
                <Check className="w-3 h-3" aria-hidden="true" />
                Active Piazza
              </span>
            ) : null}
          </div>
        </div>
      )}

      {/* BOTTOM HALF STUDIO CONTROLS */}
      {studioMode === 'banco' ? (
        <div className="flex-1 min-h-0 flex flex-col bg-[#FBF2E1]/95">
          <div className="shrink-0 px-3 pt-2.5 pb-2 border-b-2 border-[#DECAB0] bg-[#FFF8E7]">
            <div className="flex items-center justify-between gap-2 mb-2 px-1">
              <div>
                <h1 className="font-display font-bold text-base text-[#3B2316] leading-tight">
                  Il Banco · Stall &amp; Souvenirs
                </h1>
                <p className="text-[11px] font-semibold text-[#7A5B47]">
                  Tap any style to preview live · Finale souvenirs unlock free
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="Stall categories">
              {SLOT_TABS.map(({ slot, label }) => {
                const active = activeSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveSlot(slot)}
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
          </div>

          <div data-modal-scroll="" className="flex-1 min-h-0 px-4 pt-3 pb-6 space-y-2">
            {STALL_UPGRADES.filter((u) => u.slot === activeSlot).map((u) => {
              const isSouvenir = u.chapterFinaleReward !== undefined;
              const unlocked =
                profile.unlockedUpgrades.includes(u.id) ||
                (isSouvenir && profile.unlockedSouvenirs.includes(u.id));
              const equipped = isEquipped(u.id);
              const previewing = previewBySlot[u.slot] === u.id;
              const canAfford = !isSouvenir && profile.coins >= u.cost;

              return (
                <div
                  key={u.id}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl p-2 border-2 transition-shadow ${
                    equipped
                      ? 'bg-[#F3FAEE] border-[#528A48]'
                      : previewing
                        ? 'bg-[#FFFDF5] border-[#C45D3E] ring-2 ring-[#FFE08A]'
                        : 'bg-[#FFFDF5] border-[#DECAB0]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePreview(u.slot, u.id)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                    aria-label={`Preview ${u.nameEn}`}
                  >
                    {u.imageAssetPath ? (
                      <div className="w-9 h-9 rounded-xl shrink-0 border border-[#3B2316]/25 bg-[#FAF3E3] p-0.5 flex items-center justify-center overflow-hidden">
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
                        className="w-9 h-9 rounded-xl shrink-0 border border-[#3B2316]/25"
                        style={{
                          background: u.accentSwatch
                            ? `linear-gradient(135deg, ${u.swatch} 55%, ${u.accentSwatch} 55%)`
                            : u.swatch,
                        }}
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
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
                      </div>
                      <p className="text-[11px] font-semibold text-[#7A5B47] truncate">
                        {u.nameIt}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBuyOrEquip(u.slot, u.id)}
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
            })}
          </div>
        </div>
      ) : (
        /* LA PIAZZA CONTROLS: 8-Piazza Selector + 3 Decoration Layers */
        <div className="flex-1 min-h-0 flex flex-col bg-[#FBF2E1]/95">
          <div className="shrink-0 px-3 pt-2 pb-2 border-b-2 border-[#DECAB0] bg-[#FFF8E7] space-y-2">
            {/* Horizontal 8-Piazza Selector */}
            <div className="chip-scroller pb-0.5" role="group" aria-label="Choose a Piazza">
              {PIAZZAS.map((p) => {
                const unlocked = profile.unlockedPiazzas.includes(p.id);
                const isSelected = activePiazza.id === p.id;
                const isEquippedPiazza = profile.equippedPiazzaId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPiazzaCard(p.id)}
                    className={`rounded-xl border-2 px-2.5 py-1.5 text-left inline-flex items-center gap-1.5 transition-transform active:scale-95 ${
                      isSelected
                        ? 'bg-[#3B2316] text-[#FFF8E7] border-[#3B2316]'
                        : unlocked
                          ? 'bg-[#FFFDF5] text-[#3B2316] border-[#CBB69D]'
                          : 'bg-[#EFE4D2] text-[#8C7460] border-[#D7C6B0]'
                    }`}
                  >
                    {!unlocked && <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />}
                    {isEquippedPiazza && unlocked && (
                      <Check
                        className={`w-3 h-3 shrink-0 ${
                          isSelected ? 'text-[#FFE08A]' : 'text-[#528A48]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-[11px] font-extrabold whitespace-nowrap">
                      {p.chapterId}. {p.nameIt}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 3 Decoration Slots: Landmark, Seating, Detail */}
            <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Piazza decoration slots">
              {PIAZZA_SLOTS.map(({ slot, label }) => {
                const active = activePiazzaSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivePiazzaSlot(slot)}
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
          </div>

          <div data-modal-scroll="" className="flex-1 min-h-0 px-4 pt-3 pb-6 space-y-2">
            {!isSelectedPiazzaUnlocked && (
              <p className="rounded-xl bg-[#FFF3EB] border border-[#EBC7B8] px-3 py-2 text-xs font-bold text-[#9A3E20]">
                Start Chapter {activePiazza.chapterId} (Shift {activePiazza.chapterId}.1) to unlock {activePiazza.nameIt} and its 3 decoration slots!
              </p>
            )}

            {slotDecorations.map((dec) => {
              const unlocked = profile.unlockedPiazzaDecorations.includes(dec.id);
              const equipped = equippedDecs[dec.slot] === dec.id;
              const previewing = previewDecBySlot[activePiazzaId]?.[dec.slot] === dec.id;
              const canAfford = isSelectedPiazzaUnlocked && profile.coins >= dec.cost;

              return (
                <div
                  key={dec.id}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl p-2 border-2 transition-shadow ${
                    equipped
                      ? 'bg-[#F3FAEE] border-[#528A48]'
                      : previewing
                        ? 'bg-[#FFFDF5] border-[#C45D3E] ring-2 ring-[#FFE08A]'
                        : 'bg-[#FFFDF5] border-[#DECAB0]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePreviewDec(dec.slot, dec.id)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                    aria-label={`Preview ${dec.nameEn}`}
                  >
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
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#3B2316] truncate">
                        {dec.nameEn}
                      </p>
                      <p className="text-[11px] font-semibold text-[#7A5B47] truncate">
                        {dec.nameIt}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBuyOrEquipDec(dec.slot, dec.id)}
                    disabled={!isSelectedPiazzaUnlocked || (!unlocked && !canAfford)}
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
                        {!canAfford && <Lock className="w-3 h-3" aria-hidden="true" />}
                        <span>{dec.cost} C</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomerQueueStage } from './components/customer/CustomerQueueStage';
import { BottomNav } from './components/nav/BottomNav';
import { ComicBeatModal } from './components/overlays/ComicBeatModal';
import { DaySummaryDialog } from './components/overlays/DaySummaryDialog';
import { OpenStallSplash } from './components/overlays/OpenStallSplash';
import { PauseShiftDialog } from './components/overlays/PauseShiftDialog';
import { UpdateBanner } from './components/overlays/UpdateBanner';
import { MagicRegisterDock } from './components/register/MagicRegisterDock';
import { AdjectiveBadge } from './components/sketch/AdjectiveBadge';
import { Awning } from './components/stall/Awning';
import { CeramicWall } from './components/stall/CeramicWall';
import { PrepSlotParcelContent } from './components/stall/PaperSlipItem';
import { BoxStationIcon, WoodenCounter } from './components/stall/WoodenCounter';
import { BancoStudioView } from './components/views/BancoStudioView';
import { DictionaryView } from './components/views/DictionaryView';
import { MapView } from './components/views/MapView';
import { SettingsView } from './components/views/SettingsView';
import { getShiftByGlobalIndex } from './data/campaign';
import { COMIC_BEATS_BY_ID } from './data/comics';
import {
  getPiazzaForChapter,
  isPiazzaUnlockedForProfile,
  PIAZZAS_BY_ID,
  resolveGameplayPiazzaId,
} from './data/piazzas';
import { getWrapTheme, STALL_UPGRADES } from './data/upgrades';
import { soundEngine } from './engine/audio';
import { getShopAffordabilitySummary } from './engine/economy';
import { isRushWave } from './engine/scheduler';
import { telemetry } from './engine/telemetry';
import { useAppUpdate } from './hooks/useAppUpdate';
import {
  type DragKind,
  type DropTargetRect,
  usePointerDrag,
} from './hooks/usePointerDrag';
import { useVisualViewport } from './hooks/useVisualViewport';
import { CATALOG_BY_ID, useGameStore } from './store/useGameStore';
import type { PiazzaSlot, TryOnPreview } from './types/game';

export function App() {
  const {
    hydrated,
    stallOpened,
    isPlayingShift,
    activeView,
    activeShiftNumber,
    activeShiftId,
    activeChapterId,
    shiftMode,
    shiftTimeRemainingMs,
    shiftDurationMs,
    isEndlessRun,
    endlessConfig,
    activeMechanics,
    unlockedShiftQuantities,
    profile,
    progressMap,
    mattoDailyWordId,
    activeCustomers,
    focusedOrderId,
    prepSlots,
    shiftAdjectiveIds,
    armedTool,
    rejectedStampSlotId,
    rejectedStampSeq,
    totalOrdersToday,
    servedCountToday,
    walkedOffCountToday,
    pendingComicBeatId,
    pendingPostComicAction,
    replayingComicBeatId,
    combo,
    coinsEarnedToday,
    harmonyBannerText,
    daySummary,
    registerOpen,
    bellRinging,
    liveAnnouncement,
    hydrate,
    openStall,
    setActiveView,
    toggleSettings,
    setModalPaused,
    setRegisterOpen,
    selectQuantityStamp,
    selectAdjectiveStamp,
    applyQuantityStampToSlot,
    applyAdjectiveStampToSlot,
    toggleWrapTool,
    toggleDiscardTool,
    clearArmedTool,
    tapPrepSlot,
    wrapPrepSlot,
    discardPrepSlot,
    focusCustomer,
    wipeSmudge,
    tickTimers,
    replayAudio,
    peekOrHintBubble,
    conjureWord,
    deliverItem,
    startShift,
    startEndlessRun,
    exitShiftToMap,
    startNextDay,
    buyOrEquipUpgrade,
    buyEquipmentTier,
    buyOrEquipPiazzaDecoration,
    dismissComicBeat,
    openComicBeatReplay,
    closeComicBeatReplay,
  } = useGameStore();

  const [muted, setMuted] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [bancoPreviewPiazzaId, setBancoPreviewPiazzaId] = useState<string | null>(null);
  const [tryOnPreview, setTryOnPreview] = useState<TryOnPreview | null>(null);
  const customerDropRefs = useRef<Map<string, HTMLElement>>(new Map());
  const prepSlotDropRefs = useRef<Map<string, HTMLElement>>(new Map());
  const trashDropRef = useRef<HTMLElement | null>(null);

  const registerCustomerDropRef = useCallback(
    (orderId: string, el: HTMLElement | null) => {
      if (el) {
        customerDropRefs.current.set(orderId, el);
      } else {
        customerDropRefs.current.delete(orderId);
      }
    },
    [],
  );

  const registerPrepSlotDropRef = useCallback(
    (slotId: string, el: HTMLElement | null) => {
      if (el) {
        prepSlotDropRefs.current.set(slotId, el);
      } else {
        prepSlotDropRefs.current.delete(slotId);
      }
    },
    [],
  );

  const registerTrashDropRef = useCallback((el: HTMLElement | null) => {
    trashDropRef.current = el;
  }, []);

  const getDropTargets = useCallback((kind: DragKind): DropTargetRect[] => {
    const rects: DropTargetRect[] = [];
    if (
      kind === 'box-station' ||
      kind === 'quantity-stamp' ||
      kind === 'adjective-stamp'
    ) {
      prepSlotDropRefs.current.forEach((el, slotId) => {
        rects.push({
          id: slotId,
          kind: 'prep-slot',
          rect: el.getBoundingClientRect(),
        });
      });
      return rects;
    }

    customerDropRefs.current.forEach((el, orderId) => {
      rects.push({
        id: orderId,
        kind: 'customer',
        rect: el.getBoundingClientRect(),
      });
    });
    if (trashDropRef.current) {
      rects.push({
        id: 'trash',
        kind: 'trash',
        rect: trashDropRef.current.getBoundingClientRect(),
      });
    }
    return rects;
  }, []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        telemetry.onAppHidden();
      } else {
        telemetry.onAppVisible();
      }
    };
    const handlePageHide = () => {
      void telemetry.flushActiveState();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (!document.hidden) {
        tickTimers(dt);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [tickTimers]);

  const { isKeyboardOpen } = useVisualViewport();

  const {
    currentVersion,
    status: updateStatus,
    remoteVersion,
    showBanner,
    initServiceWorker,
    checkForUpdates,
    applyUpdate,
    dismissBanner,
  } = useAppUpdate();
  const lastAutoCheckRef = useRef(0);

  useEffect(() => {
    initServiceWorker();
  }, [initServiceWorker]);

  useEffect(() => {
    const canAutoCheck =
      !stallOpened ||
      (!isPlayingShift && (activeView === 'map' || activeView === 'settings'));
    if (!canAutoCheck) return;
    const now = Date.now();
    if (now - lastAutoCheckRef.current < 15_000) return;
    lastAutoCheckRef.current = now;
    void checkForUpdates({ silent: true });
  }, [stallOpened, isPlayingShift, activeView, checkForUpdates]);

  const {
    ghost,
    activeDragSlotId,
    isDraggingBox,
    isDraggingStamp,
    hoveredOrderId,
    hoveredTrash,
    hoveredPrepSlotId,
    activeTooltip,
    flashTooltip,
    clearTooltip,
    startPrepSlotDrag,
    startBoxDrag,
    startQuantityStampDrag,
    startAdjectiveStampDrag,
  } = usePointerDrag({
    getDropTargets,
    onTapPrepSlot: tapPrepSlot,
    onTapBoxStation: toggleWrapTool,
    onTapQuantityStamp: selectQuantityStamp,
    onTapAdjectiveStamp: selectAdjectiveStamp,
    onDeliver: deliverItem,
    onWrapPrepSlot: (slotId) => wrapPrepSlot(slotId, 'drag'),
    onDiscardPrepSlot: (slotId) => discardPrepSlot(slotId, 'drag'),
    onDropQuantityStamp: (slotId, qty) => applyQuantityStampToSlot(slotId, qty, 'drag'),
    onDropAdjectiveStamp: (slotId, adjId) =>
      applyAdjectiveStampToSlot(slotId, adjId, 'drag'),
  });

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    telemetry.onMuteToggled(next, isPlayingShift);
  };

  const handleOpenPause = () => {
    setPauseOpen(true);
    setModalPaused(true);
  };

  const handleResumePause = () => {
    setPauseOpen(false);
    setModalPaused(false);
  };

  useEffect(() => {
    if (isPlayingShift || activeView !== 'banco') {
      setTryOnPreview(null);
    }
  }, [isPlayingShift, activeView]);

  const handleExitToMap = () => {
    setPauseOpen(false);
    exitShiftToMap();
  };

  const handleSelectPreviewPiazza = (nextPiazzaId: string) => {
    setBancoPreviewPiazzaId(nextPiazzaId);
    setTryOnPreview((prev) =>
      prev?.kind === 'piazza' && prev.piazzaId !== nextPiazzaId ? null : prev,
    );
  };

  const handleTryOn = (preview: TryOnPreview | null) => {
    if (preview?.kind === 'piazza') {
      if (!isPiazzaUnlockedForProfile(preview.piazzaId, profile)) return;
      setBancoPreviewPiazzaId(preview.piazzaId);
    }
    setTryOnPreview(preview);
  };

  const handleBuyOrEquipUpgrade = async (upgradeId: string) => {
    await buyOrEquipUpgrade(upgradeId);
    const upgrade = STALL_UPGRADES.find((u) => u.id === upgradeId);
    if (!upgrade) return;
    const latest = useGameStore.getState().profile;
    const equippedAfter =
      upgrade.slot === 'awning'
        ? latest.equippedAwning === upgradeId
        : upgrade.slot === 'tiles'
          ? latest.equippedTiles === upgradeId
          : upgrade.slot === 'wood'
            ? latest.equippedWood === upgradeId
            : upgrade.slot === 'wrap'
              ? latest.equippedWrap === upgradeId
              : upgrade.slot === 'bell'
                ? latest.equippedBell === upgradeId
                : upgrade.slot === 'souvenir'
                  ? latest.equippedSouvenir === upgradeId
                  : latest.equippedTrinket === upgradeId;
    if (equippedAfter) {
      setTryOnPreview((prev) =>
        prev?.kind === 'banco' && prev.slot === upgrade.slot ? null : prev,
      );
    }
  };

  const handleBuyOrEquipPiazzaDecoration = async (
    piazzaId: string,
    slot: PiazzaSlot,
    decId: string,
  ) => {
    await buyOrEquipPiazzaDecoration(piazzaId, slot, decId);
    const latest = useGameStore.getState().profile;
    const placedAfter =
      latest.equippedPiazzaDecorations?.[piazzaId]?.[slot] === decId;
    if (placedAfter || latest.unlockedPiazzaDecorations.includes(decId)) {
      setTryOnPreview((prev) =>
        prev?.kind === 'piazza' &&
        prev.piazzaId === piazzaId &&
        prev.slot === slot
          ? null
          : prev,
      );
    }
  };

  if (!hydrated) {
    return (
      <div
        className="fixed inset-x-0 top-0 flex items-center justify-center bg-[#F6E8D2] text-[#3B2316]"
        style={{ height: 'var(--app-height)' }}
      >
        <p className="font-display font-bold text-lg">Setting up the banco…</p>
      </div>
    );
  }

  const resolvedToday = servedCountToday + walkedOffCountToday;
  const progressRatio = isPlayingShift
    ? shiftMode === 'timed' && shiftDurationMs > 0
      ? 1 - shiftTimeRemainingMs / shiftDurationMs
      : totalOrdersToday > 0
        ? resolvedToday / Math.max(1, totalOrdersToday)
        : 0
    : 0;

  const shiftCfg = getShiftByGlobalIndex(activeShiftNumber);
  const isRush = isEndlessRun
    ? shiftMode === 'timed'
    : isRushWave(activeShiftNumber, resolvedToday);
  const rushLabel =
    !isEndlessRun && shiftCfg.focus === 'ripasso_veloce'
      ? 'Speed Review!'
      : 'Rush Hour!';

  const gameplayPiazzaId = resolveGameplayPiazzaId({
    isEndlessRun,
    endlessPiazzaId: endlessConfig.piazzaId,
    chapterId: activeChapterId,
  });
  const defaultBancoPiazzaId = getPiazzaForChapter(activeChapterId).id;
  const effectiveBancoPreviewPiazzaId =
    bancoPreviewPiazzaId &&
    PIAZZAS_BY_ID[bancoPreviewPiazzaId] &&
    isPiazzaUnlockedForProfile(bancoPreviewPiazzaId, profile)
      ? bancoPreviewPiazzaId
      : defaultBancoPiazzaId;
  const displayedPiazzaId = isPlayingShift
    ? gameplayPiazzaId
    : activeView === 'banco'
      ? effectiveBancoPreviewPiazzaId
      : defaultBancoPiazzaId;
  const isBancoActive = !isPlayingShift && activeView === 'banco';
  const displayedAwning =
    isBancoActive &&
    tryOnPreview?.kind === 'banco' &&
    tryOnPreview.slot === 'awning'
      ? tryOnPreview.upgradeId
      : profile.equippedAwning;
  const displayedWood =
    isBancoActive &&
    tryOnPreview?.kind === 'banco' &&
    tryOnPreview.slot === 'wood'
      ? tryOnPreview.upgradeId
      : (profile.equippedWood ?? 'wood-walnut');
  const hasAffordableBanco =
    getShopAffordabilitySummary(profile).affordableCount > 0;
  const equippedWrap = profile.equippedWrap ?? 'wrap-kraft';
  const wrapTheme = getWrapTheme(equippedWrap);
  const basePiazzaDecorations = profile.equippedPiazzaDecorations?.[displayedPiazzaId];
  const displayedPiazzaDecorations =
    isBancoActive &&
    tryOnPreview?.kind === 'piazza' &&
    tryOnPreview.piazzaId === displayedPiazzaId
      ? {
          ...(basePiazzaDecorations ?? {}),
          [tryOnPreview.slot]: tryOnPreview.decorationId,
        }
      : basePiazzaDecorations;
  const activeComicBeatId = pendingComicBeatId ?? replayingComicBeatId;
  const isReplayingComic = Boolean(!pendingComicBeatId && replayingComicBeatId);
  const activeComicBeat = activeComicBeatId
    ? COMIC_BEATS_BY_ID[activeComicBeatId]
    : undefined;
  const activeComicPiazzaId = activeComicBeat
    ? getPiazzaForChapter(activeComicBeat.chapterId).id
    : undefined;
  const comicMode = isReplayingComic
    ? 'replay'
    : pendingPostComicAction === 'show-summary'
      ? 'post-shift'
      : 'pre-shift';

  const updateBannerEl = showBanner ? (
    <UpdateBanner
      remoteVersion={remoteVersion}
      status={updateStatus}
      onUpdate={() => void applyUpdate()}
      onDismiss={dismissBanner}
    />
  ) : undefined;

  return (
    <div
      className="fixed inset-x-0 mx-auto flex flex-col w-full max-w-[460px] overflow-hidden bg-[#F6E8D2] shadow-2xl"
      style={{
        top: 'var(--vv-top, 0px)',
        height: 'var(--vvh, var(--app-height))',
      }}
    >
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Active Piazza Backdrop + 3 Customization Layers + Wood Frame Posts */}
      <CeramicWall
        piazzaId={displayedPiazzaId}
        equippedDecorations={displayedPiazzaDecorations}
        equippedWood={displayedWood}
        progressRatio={progressRatio}
        counterFramed={isPlayingShift || activeView === 'banco'}
      />

      {/* Top Awning Signboard Bar */}
      <Awning
        equippedAwning={displayedAwning}
        isPlayingShift={isPlayingShift}
        shiftNumber={activeShiftNumber}
        shiftId={activeShiftId}
        shiftMode={shiftMode}
        shiftTimeRemainingMs={shiftTimeRemainingMs}
        isEndlessRun={isEndlessRun}
        coins={profile.coins}
        combo={combo}
        customerStep={resolvedToday}
        totalCustomers={totalOrdersToday}
        isRush={isRush && activeCustomers.length >= 2}
        rushLabel={rushLabel}
        compact={isPlayingShift && registerOpen}
        activeView={activeView}
        hasUpdateAvailable={updateStatus === 'update-available'}
        onSelectView={setActiveView}
        onToggleSettings={toggleSettings}
        onPauseShift={handleOpenPause}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {/* DEDICATED FULL-SCREEN PLAY MODE */}
      {isPlayingShift ? (
        <>
          <CustomerQueueStage
            activeCustomers={activeCustomers}
            focusedOrderId={focusedOrderId}
            hoveredOrderId={hoveredOrderId}
            registerOpen={registerOpen}
            isKeyboardOpen={isKeyboardOpen}
            harmonyBannerText={harmonyBannerText}
            onFocusCustomer={focusCustomer}
            onReplayAudio={replayAudio}
            onPeekOrHint={peekOrHintBubble}
            onWipeSmudge={wipeSmudge}
            registerDropRef={registerCustomerDropRef}
          />

          <WoodenCounter
            activeCustomers={activeCustomers}
            focusedOrderId={focusedOrderId}
            prepSlots={prepSlots}
            shiftAdjectiveIds={shiftAdjectiveIds}
            unlockedShiftQuantities={unlockedShiftQuantities}
            activeMechanics={activeMechanics}
            armedTool={armedTool}
            activeDragSlotId={activeDragSlotId}
            rejectedStampSlotId={rejectedStampSlotId}
            rejectedStampSeq={rejectedStampSeq}
            isDraggingBox={isDraggingBox}
            isDraggingStamp={isDraggingStamp}
            hoveredTrash={hoveredTrash}
            hoveredPrepSlotId={hoveredPrepSlotId}
            activeTooltip={activeTooltip}
            equippedTiles={profile.equippedTiles}
            equippedWood={profile.equippedWood ?? 'wood-walnut'}
            equippedWrap={equippedWrap}
            equippedBell={profile.equippedBell ?? 'bell-brass'}
            equippedTrinket={profile.equippedTrinket}
            equippedSouvenir={profile.equippedSouvenir ?? 'souvenir-none'}
            bellRinging={bellRinging}
            registerOpen={registerOpen}
            onSelectQuantityStamp={selectQuantityStamp}
            onSelectAdjectiveStamp={selectAdjectiveStamp}
            onToggleWrapTool={toggleWrapTool}
            onToggleDiscardTool={toggleDiscardTool}
            onClearArmedTool={clearArmedTool}
            onFocusCustomer={focusCustomer}
            onRingSlowBell={() => replayAudio(true)}
            onOpenRegister={() => {
              soundEngine.playPickup();
              setRegisterOpen(true);
            }}
            onStartPrepSlotDrag={startPrepSlotDrag}
            onStartBoxDrag={startBoxDrag}
            onStartQuantityStampDrag={startQuantityStampDrag}
            onStartAdjectiveStampDrag={startAdjectiveStampDrag}
            onKeyboardActivateSlot={(item) => {
              if (armedTool) {
                tapPrepSlot(item.slotId);
              } else {
                flashTooltip({ kind: 'prep-slot', slotId: item.slotId });
              }
            }}
            onKeyboardDiscardSlot={(slotId) => discardPrepSlot(slotId, 'keyboard')}
            onClearTooltip={clearTooltip}
            registerPrepSlotDropRef={registerPrepSlotDropRef}
            registerTrashDropRef={registerTrashDropRef}
          />

          {registerOpen && (
            <MagicRegisterDock
              isKeyboardOpen={isKeyboardOpen}
              prepSlots={prepSlots}
              progressMap={progressMap}
              unlockedWordIds={profile.unlockedWordIds}
              onClose={() => setRegisterOpen(false)}
              onConjure={conjureWord}
            />
          )}
        </>
      ) : (
        /* 3-TAB APP HUB */
        <>
          {activeView === 'banco' && (
            <BancoStudioView
              profile={profile}
              previewPiazzaId={effectiveBancoPreviewPiazzaId}
              tryOnPreview={tryOnPreview}
              onTryOn={handleTryOn}
              onSelectPreviewPiazza={handleSelectPreviewPiazza}
              onBuyOrEquip={(id) => void handleBuyOrEquipUpgrade(id)}
              onBuyEquipmentTier={(trackId) => void buyEquipmentTier(trackId)}
              onBuyOrEquipPiazzaDecoration={(piazzaId, slot, decId) =>
                void handleBuyOrEquipPiazzaDecoration(piazzaId, slot, decId)
              }
            />
          )}

          {activeView === 'map' && (
            <MapView
              profile={profile}
              activeShiftNumber={activeShiftNumber}
              endlessConfig={endlessConfig}
              onStartShift={(shiftNum) => startShift(shiftNum)}
              onStartEndlessRun={(cfg) => startEndlessRun(cfg)}
              onReplayComicBeat={(beatId) => openComicBeatReplay(beatId)}
              updateBanner={updateBannerEl}
            />
          )}

          {activeView === 'dictionary' && (
            <DictionaryView
              progressMap={progressMap}
              unlockedWordIds={profile.unlockedWordIds}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              muted={muted}
              onToggleMute={toggleMute}
              onBack={toggleSettings}
            />
          )}

          <BottomNav
            activeView={activeView}
            hasAffordableBanco={hasAffordableBanco}
            onSelectView={setActiveView}
          />
        </>
      )}

      {/* Floating Drag Ghosts */}
      {isPlayingShift && ghost && ghost.kind === 'box-station' && (
        <div
          className="pointer-events-none fixed z-50 kraft-box-card rounded-xl border-2 p-1.5 flex flex-col items-center justify-center shadow-2xl"
          style={{
            left: ghost.x,
            top: ghost.y,
            width: ghost.width,
            height: ghost.height,
            background: wrapTheme.boxBg,
            borderColor: ghost.hoveredPrepSlotId ? '#FFE08A' : wrapTheme.borderColor,
            transform: 'scale(1.08) rotate(-4deg)',
          }}
          aria-hidden="true"
        >
          <BoxStationIcon className="w-7 h-6" equippedWrap={equippedWrap} />
          <span className="text-[9.5px] font-black uppercase tracking-wider text-[#3B2316]">
            Box
          </span>
        </div>
      )}

      {isPlayingShift &&
        ghost &&
        ghost.kind === 'quantity-stamp' &&
        ghost.stampQuantity && (
          <div
            className="pointer-events-none fixed z-50 rounded-xl border-2 bg-[#FFE08A] flex items-center justify-center shadow-2xl"
            style={{
              left: ghost.x,
              top: ghost.y,
              width: ghost.width,
              height: ghost.height,
              borderColor: ghost.hoveredPrepSlotId ? '#C45D3E' : '#3B2316',
              transform: 'scale(1.12) rotate(-6deg)',
            }}
            aria-hidden="true"
          >
            <span className="text-base font-black text-[#B23B26]">
              ×{ghost.stampQuantity}
            </span>
          </div>
        )}

      {isPlayingShift &&
        ghost &&
        ghost.kind === 'adjective-stamp' &&
        ghost.stampAdjectiveId && (
          <div
            className="pointer-events-none fixed z-50 rounded-xl border-2 bg-[#FFFDF5] flex items-center justify-center shadow-2xl"
            style={{
              left: ghost.x,
              top: ghost.y,
              width: ghost.width,
              height: ghost.height,
              borderColor: ghost.hoveredPrepSlotId ? '#C45D3E' : '#3B2316',
              transform: 'scale(1.12) rotate(4deg)',
            }}
            aria-hidden="true"
          >
            <AdjectiveBadge adjectiveId={ghost.stampAdjectiveId} size="md" />
          </div>
        )}

      {isPlayingShift && ghost && ghost.kind === 'prep-slot' && ghost.wordId && (() => {
        const ghostIsInfinitive = CATALOG_BY_ID[ghost.wordId]?.kind === 'infinitive';
        return (
          <div
            className={`pointer-events-none fixed z-50 rounded-xl border-2 p-1.5 flex items-center justify-center shadow-2xl overflow-hidden ${
              ghost.isBoxed
                ? 'kraft-box-card'
                : ghostIsInfinitive
                  ? 'action-ticket-card border-dashed'
                  : 'paper-slip-card'
            }`}
            style={{
              left: ghost.x,
              top: ghost.y,
              width: ghost.width,
              height: ghost.height,
              ...(ghost.isBoxed ? { background: wrapTheme.boxBg } : {}),
              borderColor: ghost.hoveredTrash
                ? '#E06D4B'
                : ghost.hoveredOrderId
                  ? '#528A48'
                  : ghost.isBoxed
                    ? wrapTheme.borderColor
                    : ghostIsInfinitive
                      ? '#C85A32'
                      : '#3B2316',
              transform: 'scale(1.08) rotate(-2.5deg)',
            }}
            aria-hidden="true"
          >
            <PrepSlotParcelContent
              wordId={ghost.wordId}
              variantIndex={ghost.variantIndex ?? 0}
              quantity={ghost.quantity ?? 1}
              adjectiveId={ghost.adjectiveId}
              isBoxed={Boolean(ghost.isBoxed)}
              equippedWrap={equippedWrap}
            />
          </div>
        );
      })()}

      {/* Initial splash overlay */}
      {!stallOpened && (
        <OpenStallSplash
          dayNumber={activeShiftNumber}
          mattoWordId={mattoDailyWordId}
          version={currentVersion}
          updateBanner={updateBannerEl}
          onOpenStall={openStall}
        />
      )}

      {/* Pause / Exit Shift Dialog */}
      <PauseShiftDialog
        open={isPlayingShift && pauseOpen}
        shiftNumber={activeShiftNumber}
        shiftId={activeShiftId}
        shiftMode={shiftMode}
        shiftTimeRemainingMs={shiftTimeRemainingMs}
        isEndlessRun={isEndlessRun}
        resolvedCount={resolvedToday}
        totalCustomers={totalOrdersToday}
        coinsEarnedToday={coinsEarnedToday}
        onResume={handleResumePause}
        onExitToMap={handleExitToMap}
      />

      {/* Story Vignette (Live Pre/Post-Shift or Replay) */}
      <ComicBeatModal
        beatId={activeComicBeatId}
        mode={comicMode}
        equippedPiazzaDecorations={
          activeComicPiazzaId
            ? profile.equippedPiazzaDecorations?.[activeComicPiazzaId]
            : undefined
        }
        muted={muted}
        onToggleMute={toggleMute}
        onDismiss={isReplayingComic ? closeComicBeatReplay : dismissComicBeat}
      />

      {/* End-of-Shift Summary Modal */}
      <DaySummaryDialog
        summary={daySummary}
        profile={profile}
        onStartNextDay={startNextDay}
        onOpenBanco={() => {
          useGameStore.setState({
            daySummary: null,
            isPlayingShift: false,
            isEndlessRun: false,
            activeView: 'banco',
            previousHubView: 'banco',
          });
        }}
        onOpenMap={exitShiftToMap}
      />
    </div>
  );
}

export default App;

import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomerQueueStage } from './components/customer/CustomerQueueStage';
import { BottomNav } from './components/nav/BottomNav';
import { DaySummaryDialog } from './components/overlays/DaySummaryDialog';
import { OpenStallSplash } from './components/overlays/OpenStallSplash';
import { PauseShiftDialog } from './components/overlays/PauseShiftDialog';
import { UpdateBanner } from './components/overlays/UpdateBanner';
import { MagicRegisterDock } from './components/register/MagicRegisterDock';
import { Awning } from './components/stall/Awning';
import { CeramicWall } from './components/stall/CeramicWall';
import { PrepSlotParcelContent } from './components/stall/PaperSlipItem';
import { AdjectiveBadge } from './components/sketch/AdjectiveBadge';
import { BoxStationIcon, WoodenCounter } from './components/stall/WoodenCounter';
import { BancoStudioView } from './components/views/BancoStudioView';
import { DictionaryView } from './components/views/DictionaryView';
import { MapView } from './components/views/MapView';
import { SettingsView } from './components/views/SettingsView';
import { getWoodTheme } from './data/upgrades';
import { soundEngine } from './engine/audio';
import { getLocalDateKey } from './engine/mattoDaily';
import { isRushWave } from './engine/scheduler';
import { useAppUpdate } from './hooks/useAppUpdate';
import {
  type DragKind,
  type DropTargetRect,
  usePointerDrag,
} from './hooks/usePointerDrag';
import { useVisualViewport } from './hooks/useVisualViewport';
import { useGameStore } from './store/useGameStore';

export function App() {
  const {
    hydrated,
    stallOpened,
    isPlayingShift,
    activeView,
    activeShiftNumber,
    profile,
    progressMap,
    mattoDailyWordId,
    activeCustomers,
    focusedOrderId,
    prepSlots,
    shiftAdjectiveIds,
    armedTool,
    totalOrdersToday,
    servedCountToday,
    walkedOffCountToday,
    combo,
    coinsEarnedToday,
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
    tickTimers,
    replayAudio,
    peekOrHintBubble,
    conjureWord,
    deliverItem,
    startShift,
    exitShiftToMap,
    startNextDay,
    buyOrEquipUpgrade,
  } = useGameStore();

  const [muted, setMuted] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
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

  // 100ms timer loop for multi-customer spawning & patience drain (only runs in active Play Mode)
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
    onWrapPrepSlot: wrapPrepSlot,
    onDiscardPrepSlot: discardPrepSlot,
    onDropQuantityStamp: applyQuantityStampToSlot,
    onDropAdjectiveStamp: applyAdjectiveStampToSlot,
  });

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleOpenPause = () => {
    setPauseOpen(true);
    setModalPaused(true);
  };

  const handleResumePause = () => {
    setPauseOpen(false);
    setModalPaused(false);
  };

  const handleExitToMap = () => {
    setPauseOpen(false);
    exitShiftToMap();
  };

  if (!hydrated) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#F6E8D2] text-[#3B2316]">
        <p className="font-display font-bold text-lg">Setting up the banco…</p>
      </div>
    );
  }

  const resolvedToday = servedCountToday + walkedOffCountToday;
  const progressRatio =
    isPlayingShift && totalOrdersToday > 0
      ? resolvedToday / Math.max(1, totalOrdersToday)
      : 0;
  const isRush = isRushWave(activeShiftNumber, resolvedToday);
  const woodTheme = getWoodTheme(profile.equippedWood ?? 'wood-walnut');
  const isCounterFull = prepSlots.every((s) => s !== null);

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
        height: 'var(--vvh, 100%)',
      }}
    >
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Hand-illustrated Italian piazza market backdrop + wood frame posts */}
      <CeramicWall progressRatio={progressRatio} />

      {/* Top Awning Signboard Bar (Hub Mode vs Play Mode) */}
      <Awning
        equippedAwning={profile.equippedAwning}
        isPlayingShift={isPlayingShift}
        shiftNumber={activeShiftNumber}
        coins={profile.coins}
        combo={combo}
        customerStep={resolvedToday}
        totalCustomers={totalOrdersToday}
        isRush={isRush && activeCustomers.length >= 2}
        compact={isPlayingShift && registerOpen}
        activeView={activeView}
        hasUpdateAvailable={updateStatus === 'update-available'}
        onSelectView={setActiveView}
        onToggleSettings={toggleSettings}
        onPauseShift={handleOpenPause}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {/* DEDICATED FULL-SCREEN PLAY MODE (no BottomNav, no update banners) */}
      {isPlayingShift ? (
        <>
          <CustomerQueueStage
            activeCustomers={activeCustomers}
            focusedOrderId={focusedOrderId}
            hoveredOrderId={hoveredOrderId}
            registerOpen={registerOpen}
            isKeyboardOpen={isKeyboardOpen}
            onFocusCustomer={focusCustomer}
            onReplayAudio={replayAudio}
            onPeekOrHint={peekOrHintBubble}
            registerDropRef={registerCustomerDropRef}
          />

          <WoodenCounter
            activeCustomers={activeCustomers}
            focusedOrderId={focusedOrderId}
            prepSlots={prepSlots}
            shiftAdjectiveIds={shiftAdjectiveIds}
            armedTool={armedTool}
            activeDragSlotId={activeDragSlotId}
            isDraggingBox={isDraggingBox}
            isDraggingStamp={isDraggingStamp}
            hoveredTrash={hoveredTrash}
            hoveredPrepSlotId={hoveredPrepSlotId}
            activeTooltip={activeTooltip}
            equippedTiles={profile.equippedTiles}
            equippedWood={profile.equippedWood ?? 'wood-walnut'}
            equippedTrinket={profile.equippedTrinket}
            bellRinging={bellRinging}
            registerOpen={registerOpen}
            onSelectQuantityStamp={selectQuantityStamp}
            onSelectAdjectiveStamp={selectAdjectiveStamp}
            onToggleWrapTool={toggleWrapTool}
            onToggleDiscardTool={toggleDiscardTool}
            onClearArmedTool={clearArmedTool}
            onFocusCustomer={focusCustomer}
            onRingSlowBell={() => replayAudio(true)}
            onOpenRegister={() => setRegisterOpen(true)}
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
            onKeyboardDiscardSlot={discardPrepSlot}
            onClearTooltip={clearTooltip}
            registerPrepSlotDropRef={registerPrepSlotDropRef}
            registerTrashDropRef={registerTrashDropRef}
          />

          <MagicRegisterDock
            open={registerOpen}
            isKeyboardOpen={isKeyboardOpen}
            prepSlots={prepSlots}
            isCounterFull={isCounterFull}
            progressMap={progressMap}
            skirtBg={woodTheme.skirtBg}
            onOpenChange={setRegisterOpen}
            onConjure={conjureWord}
          />
        </>
      ) : (
        /* 3-TAB APP HUB (+ Settings from header gear) */
        <>
          {activeView === 'banco' && (
            <BancoStudioView
              profile={profile}
              mattoWordId={mattoDailyWordId}
              mattoClaimedToday={profile.lastMattoClaimedDate === getLocalDateKey()}
              onBuyOrEquip={(id) => void buyOrEquipUpgrade(id)}
            />
          )}

          {activeView === 'map' && (
            <MapView
              profile={profile}
              activeShiftNumber={activeShiftNumber}
              onStartShift={(shiftNum) => startShift(shiftNum)}
              updateBanner={updateBannerEl}
            />
          )}

          {activeView === 'dictionary' && (
            <DictionaryView progressMap={progressMap} />
          )}

          {activeView === 'settings' && (
            <SettingsView
              muted={muted}
              onToggleMute={toggleMute}
              onBack={toggleSettings}
            />
          )}

          <BottomNav activeView={activeView} onSelectView={setActiveView} />
        </>
      )}

      {/* Floating Drag Ghosts: Box, Stamp, or Slip/Boxed Parcel */}
      {isPlayingShift && ghost && ghost.kind === 'box-station' && (
        <div
          className="pointer-events-none fixed z-50 kraft-box-card rounded-xl border-2 p-1.5 flex flex-col items-center justify-center shadow-2xl"
          style={{
            left: ghost.x,
            top: ghost.y,
            width: ghost.width,
            height: ghost.height,
            borderColor: ghost.hoveredPrepSlotId ? '#FFE08A' : '#3B2316',
            transform: 'scale(1.08) rotate(-4deg)',
          }}
          aria-hidden="true"
        >
          <BoxStationIcon className="w-7 h-6" />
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

      {isPlayingShift && ghost && ghost.kind === 'prep-slot' && ghost.wordId && (
        <div
          className={`pointer-events-none fixed z-50 rounded-xl border-2 p-1.5 flex items-center justify-center shadow-2xl overflow-hidden ${
            ghost.isBoxed ? 'kraft-box-card' : 'paper-slip-card'
          }`}
          style={{
            left: ghost.x,
            top: ghost.y,
            width: ghost.width,
            height: ghost.height,
            borderColor: ghost.hoveredTrash
              ? '#E06D4B'
              : ghost.hoveredOrderId
                ? '#528A48'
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
          />
        </div>
      )}

      {/* Initial splash overlay unlocking Web Audio cleanly on iOS/Android */}
      {!stallOpened && (
        <OpenStallSplash
          dayNumber={activeShiftNumber}
          mattoWordId={mattoDailyWordId}
          version={currentVersion}
          updateBanner={updateBannerEl}
          onOpenStall={openStall}
        />
      )}

      {/* Pause / Exit Shift Dialog in Play Mode */}
      <PauseShiftDialog
        open={isPlayingShift && pauseOpen}
        shiftNumber={activeShiftNumber}
        resolvedCount={resolvedToday}
        totalCustomers={totalOrdersToday}
        coinsEarnedToday={coinsEarnedToday}
        onResume={handleResumePause}
        onExitToMap={handleExitToMap}
      />

      {/* End-of-Shift Summary Modal */}
      <DaySummaryDialog
        summary={daySummary}
        onStartNextDay={startNextDay}
        onOpenBanco={() => {
          useGameStore.setState({
            daySummary: null,
            isPlayingShift: false,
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

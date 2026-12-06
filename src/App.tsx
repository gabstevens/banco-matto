import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomerQueueStage } from './components/customer/CustomerQueueStage';
import { BottomNav } from './components/nav/BottomNav';
import { DaySummaryDialog } from './components/overlays/DaySummaryDialog';
import { OpenStallSplash } from './components/overlays/OpenStallSplash';
import { PauseShiftDialog } from './components/overlays/PauseShiftDialog';
import { UpdateBanner } from './components/overlays/UpdateBanner';
import { MagicRegisterDock } from './components/register/MagicRegisterDock';
import { QuickDrawSvg } from './components/sketch/QuickDrawSvg';
import { Awning } from './components/stall/Awning';
import { CeramicWall } from './components/stall/CeramicWall';
import { WoodenCounter } from './components/stall/WoodenCounter';
import { BancoStudioView } from './components/views/BancoStudioView';
import { DictionaryView } from './components/views/DictionaryView';
import { MapView } from './components/views/MapView';
import { SettingsView } from './components/views/SettingsView';
import { getShiftConfig } from './data/shifts';
import { getWoodTheme } from './data/upgrades';
import { soundEngine } from './engine/audio';
import { getLocalDateKey } from './engine/mattoDaily';
import { isRushWave } from './engine/scheduler';
import { useAppUpdate } from './hooks/useAppUpdate';
import { type DropTargetRect, usePointerDrag } from './hooks/usePointerDrag';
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
    counterItems,
    selectedBrushAdjectiveId,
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
    setBrushAdjective,
    tapCounterItem,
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
  const dropRefs = useRef<Map<string, HTMLElement>>(new Map());

  const registerDropRef = useCallback((orderId: string, el: HTMLElement | null) => {
    if (el) {
      dropRefs.current.set(orderId, el);
    } else {
      dropRefs.current.delete(orderId);
    }
  }, []);

  const getDropTargets = useCallback((): DropTargetRect[] => {
    const rects: DropTargetRect[] = [];
    dropRefs.current.forEach((el, orderId) => {
      rects.push({
        orderId,
        rect: el.getBoundingClientRect(),
      });
    });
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

  const { ghost, activeSlotId, hoveredOrderId, startDrag } = usePointerDrag({
    getDropTargets,
    onTapSlip: tapCounterItem,
    onDeliver: deliverItem,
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
  const shiftCfg = getShiftConfig(activeShiftNumber);
  const woodTheme = getWoodTheme(profile.equippedWood ?? 'wood-walnut');
  const ghostItem = ghost
    ? counterItems.find((c) => c.slotId === ghost.slotId)
    : undefined;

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
            onFocusCustomer={focusCustomer}
            onReplayAudio={replayAudio}
            onPeekOrHint={peekOrHintBubble}
            registerDropRef={registerDropRef}
          />

          <WoodenCounter
            activeCustomers={activeCustomers}
            focusedOrderId={focusedOrderId}
            items={counterItems}
            activeDragSlotId={activeSlotId}
            equippedTiles={profile.equippedTiles}
            equippedWood={profile.equippedWood ?? 'wood-walnut'}
            equippedTrinket={profile.equippedTrinket}
            bellRinging={bellRinging}
            registerOpen={registerOpen}
            stage={shiftCfg.stage}
            selectedBrushAdjectiveId={selectedBrushAdjectiveId}
            onSelectBrush={setBrushAdjective}
            onFocusCustomer={focusCustomer}
            onRingSlowBell={() => replayAudio(true)}
            onStartDrag={startDrag}
          />

          <MagicRegisterDock
            open={registerOpen}
            isKeyboardOpen={isKeyboardOpen}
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

      {/* Floating dragged pure-sketch paper slip ghost */}
      {isPlayingShift && ghost && (
        <div
          className="pointer-events-none fixed z-50 paper-slip-card rounded-md border-2 p-1.5 flex items-center justify-center shadow-2xl"
          style={{
            left: ghost.x,
            top: ghost.y,
            width: ghost.width,
            height: ghost.height,
            borderColor: ghost.hoveredOrderId ? '#528A48' : '#3B2316',
            transform: 'scale(1.1) rotate(-3deg)',
          }}
          aria-hidden="true"
        >
          <QuickDrawSvg
            wordId={ghost.wordId}
            variantIndex={ghost.variantIndex}
            strokeWidth={3.1}
            adjectiveId={ghostItem?.adjectiveId}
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

import { BookOpen, Eye, FastForward, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CAST_BY_ID } from '../../data/cast';
import { COMIC_BEATS_BY_ID } from '../../data/comics';
import { getPiazzaForChapter } from '../../data/piazzas';
import { CharacterPortrait } from '../customer/CharacterPortrait';
import { PiazzaBackdrop } from '../stall/PiazzaBackdrop';
import { ModalDialog } from './ModalDialog';

interface ComicBeatModalProps {
  beatId: string | null;
  isReplay?: boolean;
  onDismiss: () => void;
}

export function ComicBeatModal({
  beatId,
  isReplay = false,
  onDismiss,
}: ComicBeatModalProps) {
  const [revealedPanels, setRevealedPanels] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setRevealedPanels({});
  }, [beatId]);

  const beat = beatId ? COMIC_BEATS_BY_ID[beatId] : undefined;
  const piazza = beat ? getPiazzaForChapter(beat.chapterId) : undefined;

  const togglePanel = (idx: number) => {
    setRevealedPanels((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <ModalDialog
      open={Boolean(beat)}
      onClose={onDismiss}
      labelledBy="comic-beat-title"
      closedByAny={isReplay}
    >
      {beat && piazza && (
        <div className="flex flex-col max-h-[86dvh] bg-[#FFF8EE]">
          {/* Header with Skip ("Salta") button */}
          <div className="shrink-0 px-4 py-3 bg-[#3B2316] text-[#FFF8E7] flex items-center justify-between gap-2 border-b-2 border-[#D49A3A]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FFE08A]">
                <BookOpen className="w-3 h-3" aria-hidden="true" />
                <span>
                  Storia · Shift {beat.triggerShiftId}
                </span>
              </div>
              <h1 id="comic-beat-title" className="font-display font-bold text-base truncate">
                {beat.titleIt}
              </h1>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="shrink-0 rounded-full bg-[#543726] hover:bg-[#6A4531] border border-[#D49A3A]/70 px-3 py-1 text-xs font-extrabold text-[#FFE08A] inline-flex items-center gap-1 active:scale-95 transition-transform"
            >
              <span>Salta</span>
              <FastForward className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>

          {/* 2-Panel Comic Strip */}
          <div data-modal-scroll="" className="flex-1 min-h-0 p-3.5 space-y-3">
            {beat.panels.map((panel, idx) => {
              const speaker = CAST_BY_ID[panel.speakerId] ?? CAST_BY_ID['nonna-rosa'];
              const portraitMood =
                panel.mood === 'happy'
                  ? 'happy'
                  : panel.mood === 'impatient'
                    ? 'sad'
                    : 'neutral';
              const revealed = Boolean(revealedPanels[idx]);

              return (
                <div
                  key={idx}
                  className="relative rounded-2xl border-2 border-[#3B2316] overflow-hidden shadow-md bg-[#FAF3E3]"
                >
                  <div className="relative h-[138px] overflow-hidden">
                    <PiazzaBackdrop piazzaId={piazza.id} className="opacity-80" />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#3B2316]/35 via-transparent to-transparent"
                      aria-hidden="true"
                    />

                    {/* Optional narrator banner */}
                    {panel.narratorIt && (
                      <div className="absolute top-2 left-2 right-2 z-10">
                        <span className="inline-block rounded-lg bg-[#FFF8E7]/95 border border-[#3B2316] px-2 py-0.5 text-[10px] font-extrabold text-[#5C3824] shadow-xs">
                          {revealed && panel.narratorEn
                            ? panel.narratorEn
                            : panel.narratorIt}
                        </span>
                      </div>
                    )}

                    <div
                      className={`relative z-10 h-full flex items-end gap-2 px-2.5 pt-5 ${
                        idx === 1 ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <div className="shrink-0 -mb-1">
                        <CharacterPortrait
                          characterId={panel.speakerId}
                          appearance={speaker.fallbackAppearance}
                          mood={portraitMood}
                          isVipAudioOnly={panel.mood === 'vip-shades'}
                          size="sm"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => togglePanel(idx)}
                        className="mb-3 flex-1 min-w-0 rounded-2xl bg-[#FFFDF7]/96 border-2 border-[#3B2316] p-2.5 text-left shadow-md active:scale-[0.98] transition-transform"
                        aria-label={`Tap to reveal English translation for ${panel.speakerNameIt}`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#C45D3E]">
                            {panel.speakerNameIt}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-[#7A5B47]">
                            <Eye className="w-2.5 h-2.5" aria-hidden="true" />
                            <span>{revealed ? 'IT/EN' : 'Tap EN'}</span>
                          </span>
                        </div>
                        <p className="font-display font-bold text-xs text-[#2C1D16] leading-snug">
                          “{panel.italianLine}”
                        </p>
                        {revealed && (
                          <p className="mt-1 pt-1 border-t border-[#E5D3B5] text-[11px] font-semibold text-[#5C3824] leading-snug">
                            {panel.englishTranslation}
                          </p>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 p-3.5 pt-2 border-t border-[#E8D5BC] bg-[#FFF8EE]">
            <button
              type="button"
              onClick={onDismiss}
              autoFocus
              className="w-full rounded-2xl bg-[#C45D3E] hover:bg-[#B24B2D] border-2 border-[#3B2316] text-white font-display font-bold text-base py-2.5 px-4 shadow-[0_2px_0_#3B2316] inline-flex items-center justify-center gap-1.5 active:translate-y-0.5 transition-all"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Continua →</span>
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}

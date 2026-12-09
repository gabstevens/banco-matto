import { Award, Play, Sparkles, X } from 'lucide-react';
import { getChapterById } from '../../data/campaign';
import { getComicsForChapter } from '../../data/comics';
import { getPiazzaForChapter } from '../../data/piazzas';
import { SOUVENIR_BY_CHAPTER } from '../../data/upgrades';
import { AssetImage } from '../common/AssetImage';
import { PiazzaBackdrop } from '../stall/PiazzaBackdrop';
import { ModalDialog } from './ModalDialog';

interface PostcardRecapModalProps {
  chapterId: number | null;
  onClose: () => void;
  onReplayComic: (beatId: string) => void;
}

export function PostcardRecapModal({
  chapterId,
  onClose,
  onReplayComic,
}: PostcardRecapModalProps) {
  const chapter = chapterId ? getChapterById(chapterId) : undefined;
  const piazza = chapterId ? getPiazzaForChapter(chapterId) : undefined;
  const souvenir = chapterId ? SOUVENIR_BY_CHAPTER[chapterId] : undefined;
  const beats = chapterId ? getComicsForChapter(chapterId) : [];

  return (
    <ModalDialog
      open={Boolean(chapter && piazza)}
      onClose={onClose}
      labelledBy="postcard-recap-title"
      closedByAny={true}
    >
      {chapter && piazza && (
        <div className="flex flex-col max-h-[86dvh] bg-[#FFF8EE]">
          <div className="shrink-0 px-4 py-3 bg-[#3B2316] text-[#FFF8E7] flex items-center justify-between gap-2 border-b-2 border-[#D49A3A]">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFE08A]">
                Chapter {chapter.id} Postcard
              </p>
              <h1 id="postcard-recap-title" className="font-display font-bold text-lg truncate">
                {chapter.nameIt}
              </h1>
            </div>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="w-8 h-8 rounded-full bg-[#543726] hover:bg-[#6A4531] text-[#FFE08A] flex items-center justify-center active:scale-95"
              aria-label="Close postcard recap"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div data-modal-scroll="" className="flex-1 min-h-0 p-4 space-y-3.5">
            {/* Scalloped 4:3 Travel Postcard */}
            <div className="rounded-2xl border-4 border-[#FAF3E3] ring-2 ring-[#3B2316] overflow-hidden shadow-lg bg-[#FAF3E3]">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <AssetImage
                  src={piazza.postcardAssetPath}
                  alt={`Saluti da ${piazza.nameIt}`}
                  className="w-full h-full object-cover"
                  fallback={
                    <div className="relative w-full h-full">
                      <PiazzaBackdrop piazzaId={piazza.id} />
                      <div className="absolute inset-x-0 top-3 text-center px-3">
                        <span className="font-sign text-xl text-[#FFF8E7] storybook-stroke">
                          Saluti da {piazza.nameIt}
                        </span>
                      </div>
                    </div>
                  }
                />
              </div>
            </div>

            {souvenir && (
              <div className="rounded-2xl bg-[#FFF5D6] border-2 border-[#D49A3A] p-2.5 flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FAF3E3] border border-[#3B2316]/25 p-1 shrink-0 flex items-center justify-center">
                  <AssetImage
                    src={souvenir.imageAssetPath}
                    alt=""
                    className="w-full h-full object-contain"
                    fallback={
                      <Award className="w-5 h-5 text-[#B87A14]" aria-hidden="true" />
                    }
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#9A5B14] flex items-center gap-1">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    Signature Souvenir
                  </p>
                  <p className="font-display font-bold text-sm text-[#3B2316] truncate">
                    {souvenir.nameEn} ({souvenir.nameIt})
                  </p>
                </div>
              </div>
            )}

            {/* Replayable Story Beats */}
            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#7A5B47]">
                Replay Chapter Story Beats
              </h2>
              {beats.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onReplayComic(b.id)}
                  className="w-full rounded-2xl bg-[#FFFDF7] hover:bg-[#FAF0DB] border-2 border-[#DECAB0] p-2.5 flex items-center justify-between gap-2 text-left active:scale-[0.98] transition-transform"
                >
                  <div className="min-w-0">
                    <span className="inline-block text-[9.5px] font-black uppercase tracking-wider text-[#C45D3E]">
                      Shift {b.triggerShiftId} · {b.kind}
                    </span>
                    <p className="font-display font-bold text-sm text-[#3B2316] truncate">
                      {b.titleIt}
                    </p>
                    <p className="text-[11px] font-semibold text-[#7A5B47] truncate">
                      {b.titleEn}
                    </p>
                  </div>
                  <span className="shrink-0 w-8 h-8 rounded-full bg-[#C45D3E] text-white flex items-center justify-center">
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}

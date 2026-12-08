import {
  BookOpen,
  Camera,
  Lightbulb,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ADJECTIVES_BY_ID,
  adjProgressKey,
  formatAdjectiveDictionaryLabel,
} from '../../data/adjectives';
import wordDetailsJson from '../../data/wordDetails.json';
import { soundEngine } from '../../engine/audio';
import { genderAccent } from '../../engine/italian';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type { WordDetailEntry, WordProgress } from '../../types/game';
import { assetUrl } from '../../utils/assetUrl';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';
import { ModalDialog } from './ModalDialog';

const WORD_DETAILS = wordDetailsJson as Record<string, WordDetailEntry>;

const SCAFFOLDING_LABELS: Record<number, string> = {
  0: 'Picture Hint',
  1: 'Frosted Peek',
  2: 'Text Recall',
  3: 'Audio-Only VIP',
};

const ADJ_PREVIEW_NOUNS = ['mela', 'macchina', 'caffe'] as const;

interface WordDetailModalProps {
  selectedKey: string | null;
  progressMap: Record<string, WordProgress>;
  onClose: () => void;
}

function PhoneticSyllables({ guide }: { guide: string }) {
  const tokens = guide.split(/(-|\s+)/);
  return (
    <span className="font-mono text-sm tracking-wide text-[#3B2316]">
      {tokens.map((tok, i) => {
        if (tok === '-' || /^\s+$/.test(tok)) {
          return <span key={i}>{tok}</span>;
        }
        const isStressed =
          tok === tok.toUpperCase() && /[A-ZÀÈÉÌÒÙ]/.test(tok);
        return isStressed ? (
          <strong key={i} className="font-black text-[#C45D3E]">
            {tok}
          </strong>
        ) : (
          <span key={i} className="font-semibold">
            {tok}
          </span>
        );
      })}
    </span>
  );
}

function EndingHighlight({
  prefixArticle,
  word,
  diffStart,
}: {
  prefixArticle: string;
  word: string;
  diffStart: number;
}) {
  const stem = word.slice(0, diffStart);
  const ending = word.slice(diffStart);
  return (
    <span>
      {prefixArticle}
      {stem}
      <strong className="text-[#C45D3E] underline decoration-[#D49A3A] decoration-2 underline-offset-2">
        {ending}
      </strong>
    </span>
  );
}

function commonPrefixLen(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let i = 0;
  while (i < max && a[i] === b[i]) i++;
  return i;
}

export function WordDetailModal({
  selectedKey,
  progressMap,
  onClose,
}: WordDetailModalProps) {
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});
  const [animatingIdx, setAnimatingIdx] = useState<number | null>(null);

  useEffect(() => {
    setFailedPhotos({});
    setAnimatingIdx(null);
  }, [selectedKey]);

  const isAdjective = Boolean(selectedKey?.startsWith('adj:'));
  const adjId = isAdjective && selectedKey ? selectedKey.slice(4) : null;
  const word = !isAdjective && selectedKey ? CATALOG_BY_ID[selectedKey] : undefined;
  const adj = adjId ? ADJECTIVES_BY_ID[adjId] : undefined;
  const detail = selectedKey ? WORD_DETAILS[selectedKey] : undefined;
  const progress = selectedKey ? progressMap[selectedKey] : undefined;

  const isOpen = Boolean(selectedKey && (word || adj));

  const headerTheme = word
    ? genderAccent(word.gender)
    : { bg: '#F4ECFA', border: '#8E62A6', glow: 'rgba(142, 98, 166, 0.2)' };

  const visiblePhotos = (detail?.photos ?? []).filter(
    (p) => !failedPhotos[p.url],
  );

  const playMainAudio = (slow: boolean) => {
    if (word) {
      soundEngine.playWordSolo(word.id, `${word.articleDef}${word.it}`, slow);
    } else if (adj) {
      soundEngine.playAdjectiveSolo(
        adj.id,
        formatAdjectiveDictionaryLabel(adj),
        slow,
      );
    }
  };

  const level = progress?.level ?? 0;

  return (
    <ModalDialog
      open={isOpen}
      onClose={onClose}
      labelledBy="word-detail-title"
      closedByAny={true}
    >
      {(word || adj) && (
        <div className="flex flex-col max-h-[88dvh] bg-[#FFF8EE]">
          {/* TOP SECTION: Word Identity, Gender Tint, Meaning & Normal/Slow Audio */}
          <div
            className="shrink-0 px-4 pt-3.5 pb-3 border-b-2"
            style={{
              backgroundColor: headerTheme.bg,
              borderColor: headerTheme.border,
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                {detail && (
                  <span
                    className="inline-block rounded-full bg-white/80 border px-2 py-0.5 text-[10px] font-extrabold text-[#5C3824] mb-1"
                    style={{ borderColor: headerTheme.border }}
                  >
                    {detail.partOfSpeechIt} · {detail.partOfSpeechEn}
                  </span>
                )}
                <h1
                  id="word-detail-title"
                  className="font-display font-bold text-2xl text-[#3B2316] leading-tight"
                >
                  {word
                    ? `${word.articleDef}${word.it}`
                    : adj
                      ? formatAdjectiveDictionaryLabel(adj)
                      : ''}
                </h1>
                {word && (
                  <p className="text-xs font-bold text-[#6E4F3D] mt-0.5">
                    with “a / an”:{' '}
                    <span className="text-[#3B2316]">
                      {word.articleIndef}
                      {word.it}
                    </span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                autoFocus
                className="w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#3B2316]/40 text-[#3B2316] flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                aria-label="Close dictionary entry"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* English Meaning + Magic Register Synonyms */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="font-display font-bold text-base text-[#3B2316] mr-1">
                {word ? word.en : adj?.en}
              </span>
              {(word?.synonyms ?? adj?.synonyms ?? []).map((syn) => (
                <span
                  key={syn}
                  className="rounded-full bg-[#FFFDF7] border border-[#CBB69D] px-2 py-0.5 text-[10.5px] font-bold text-[#6E4F3D]"
                >
                  {syn}
                </span>
              ))}
            </div>

            {/* Audio Buttons: Normal + 0.72x Slow */}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => playMainAudio(false)}
                className="flex-1 rounded-xl bg-[#3B2316] hover:bg-[#4F3120] text-[#FFF8E7] py-2 px-3 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-transform"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Listen</span>
              </button>
              <button
                type="button"
                onClick={() => playMainAudio(true)}
                className="rounded-xl bg-[#FFE9AC] hover:bg-[#FFE08A] border-2 border-[#3B2316] text-[#3B2316] py-1.5 px-3 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Slow 0.72×</span>
              </button>
            </div>
          </div>

          {/* SCROLLABLE MIDDLE + BOTTOM DICTIONARY CONTENT */}
          <div data-modal-scroll="" className="flex-1 min-h-0 p-4 space-y-3.5">
            {/* Pronunciation Guide */}
            {detail && (
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B47]">
                    Pronunciation
                  </span>
                  <PhoneticSyllables guide={detail.phoneticGuide} />
                </div>
                {detail.pronunciationTip && (
                  <p className="mt-1.5 text-xs font-semibold text-[#5C3824] leading-snug">
                    {detail.pronunciationTip}
                  </p>
                )}
              </div>
            )}

            {/* Grammar Snapshot Pill */}
            <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B47] mb-1.5">
                Grammar Snapshot
              </span>
              {word ? (
                word.id === 'occhiali' ? (
                  <p className="font-display font-bold text-sm text-[#3B2316]">
                    Always plural:{' '}
                    <span className="text-[#C45D3E]">
                      {word.articleDef}
                      {word.pluralIt}
                    </span>
                  </p>
                ) : (
                  <div className="flex items-center gap-2 font-display font-bold text-sm text-[#3B2316] flex-wrap">
                    <EndingHighlight
                      prefixArticle={word.articleDef}
                      word={word.it}
                      diffStart={commonPrefixLen(word.it, word.pluralIt)}
                    />
                    <span className="text-[#9C826C]" aria-hidden="true">
                      →
                    </span>
                    <EndingHighlight
                      prefixArticle={word.articleDefPl}
                      word={word.pluralIt}
                      diffStart={commonPrefixLen(word.it, word.pluralIt)}
                    />
                  </div>
                )
              ) : (
                adj && (
                  <div className="grid grid-cols-2 gap-1.5 text-xs font-bold text-[#3B2316]">
                    <span className="rounded-lg bg-[#FAF3E3] px-2 py-1">
                      Masc. Sg: <strong className="text-[#2E6288]">{adj.ms}</strong>
                    </span>
                    <span className="rounded-lg bg-[#FAF3E3] px-2 py-1">
                      Fem. Sg: <strong className="text-[#B24B2D]">{adj.fs}</strong>
                    </span>
                    <span className="rounded-lg bg-[#FAF3E3] px-2 py-1">
                      Masc. Pl: <strong className="text-[#2E6288]">{adj.mp}</strong>
                    </span>
                    <span className="rounded-lg bg-[#FAF3E3] px-2 py-1">
                      Fem. Pl: <strong className="text-[#B24B2D]">{adj.fp}</strong>
                    </span>
                  </div>
                )
              )}
            </div>

            {/* Bilingual Definitions (EN + A1 IT) */}
            {detail && (
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3 space-y-2">
                <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B47]">
                  <BookOpen className="w-3 h-3" aria-hidden="true" />
                  <span>Definitions</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-[#3B2316] text-[#FFF8E7] px-1.5 py-0.5 text-[9px] font-black mt-0.5">
                    EN
                  </span>
                  <p className="text-xs font-semibold text-[#3B2316] leading-snug">
                    {detail.enDefinition}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-[#C45D3E] text-white px-1.5 py-0.5 text-[9px] font-black mt-0.5">
                    IT
                  </span>
                  <p className="text-xs font-semibold text-[#5C3824] italic leading-snug">
                    {detail.itDefinition}
                  </p>
                </div>
              </div>
            )}

            {/* In-Context Example Sentences with TTS */}
            {detail && detail.exampleSentences.length > 0 && (
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3 space-y-2">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B47]">
                  In Context
                </span>
                {detail.exampleSentences.map((ex, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded-xl bg-[#FAF3E3] border border-[#E5D3B5] p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs text-[#3B2316] leading-snug">
                        “{ex.it}”
                      </p>
                      <p className="text-[11px] font-semibold text-[#6E4F3D] mt-0.5">
                        {ex.en}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        ex.audioClip
                          ? soundEngine.playExampleSentence(ex.audioClip, ex.it)
                          : soundEngine.playWordSolo(word?.id ?? '', ex.it)
                      }
                      className="shrink-0 w-8 h-8 rounded-full bg-[#FFFDF7] hover:bg-[#FFE9AC] border border-[#3B2316]/50 text-[#3B2316] flex items-center justify-center active:scale-95 transition-transform"
                      aria-label={`Listen to example sentence: ${ex.it}`}
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Memory Hook / Learning Tip */}
            {detail?.memoryHook && (
              <div className="rounded-2xl bg-[#FFF6DF] border-2 border-[#E5A932] p-3 flex items-start gap-2.5">
                <Lightbulb
                  className="w-4 h-4 text-[#B87A14] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#9A650B]">
                    Memory Hook
                  </span>
                  <p className="text-xs font-semibold text-[#3B2316] leading-snug mt-0.5">
                    {detail.memoryHook}
                  </p>
                </div>
              </div>
            )}

            {/* Practice Stats Strip */}
            <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {level === 0 ? (
                  <span className="rounded-full bg-[#FFE08A] text-[#5C3824] px-2 py-0.5 text-[10px] font-extrabold">
                    Novità
                  </span>
                ) : (
                  <span
                    className="flex items-center gap-0.5"
                    aria-label={`Mastery level ${level} of 3`}
                  >
                    {[0, 1, 2].map((idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < level
                            ? 'fill-[#E5A932] text-[#3B2316]'
                            : 'text-[#CBB69D]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                )}
                <span className="text-[11px] font-bold text-[#5C3824]">
                  {SCAFFOLDING_LABELS[level] ?? 'Mastery'}
                </span>
              </div>
              <span className="text-[11px] font-extrabold text-[#7A5B47]">
                Served ×{progress?.timesCorrect ?? 0}
              </span>
            </div>

            {/* BOTTOM SECTION: Visual Reference Gallery (All Stencils + Real Photos) */}
            <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3 space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B47]">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    {word
                      ? `All Game Stencils (${word.variants.length})`
                      : 'Visual Modifier Previews'}
                  </span>
                  {word && (
                    <span className="text-[10px] font-semibold text-[#9C826C]">
                      Tap a sketch to redraw
                    </span>
                  )}
                </div>

                <div className="chip-scroller pb-1">
                  {word
                    ? word.variants.map((_, idx) => (
                        <button
                          key={`${word.id}-${idx}-${animatingIdx === idx ? 'anim' : 'idle'}`}
                          type="button"
                          onClick={() => setAnimatingIdx(idx)}
                          className="paper-slip-card w-16 h-16 rounded-xl border-[1.5px] border-[#3B2316]/60 p-2 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                          aria-label={`${word.en} sketch variant ${idx + 1}`}
                        >
                          <QuickDrawSvg
                            wordId={word.id}
                            variantIndex={idx}
                            animate={animatingIdx === idx}
                            strokeWidth={3.1}
                          />
                        </button>
                      ))
                    : adj &&
                      ADJ_PREVIEW_NOUNS.map((nounId, idx) => (
                        <div
                          key={`${adjProgressKey(adj.id)}-${nounId}`}
                          className="paper-slip-card w-16 h-16 rounded-xl border-[1.5px] border-[#3B2316]/60 p-2 flex items-center justify-center shrink-0"
                        >
                          <QuickDrawSvg
                            wordId={nounId}
                            variantIndex={idx % 2}
                            strokeWidth={3.1}
                            adjectiveId={adj.id}
                          />
                        </div>
                      ))}
                </div>
              </div>

              {word && (
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B47] mb-2">
                    <Camera className="w-3 h-3" aria-hidden="true" />
                    Real-World Photos
                  </span>

                  {visiblePhotos.length > 0 ? (
                    <div
                      className={`grid gap-2 ${
                        visiblePhotos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {visiblePhotos.map((photo) => (
                        <figure
                          key={photo.url}
                          className="rounded-xl overflow-hidden border border-[#DECAB0] bg-[#FAF3E3]"
                        >
                          <img
                            src={assetUrl(photo.url)}
                            alt={`Real photo of ${word.en} (${word.it})`}
                            loading="lazy"
                            decoding="async"
                            onError={() =>
                              setFailedPhotos((prev) => ({
                                ...prev,
                                [photo.url]: true,
                              }))
                            }
                            className="w-full h-24 object-cover object-center bg-[#EFE4D2]"
                          />
                          <figcaption className="px-2 py-1 text-[9px] font-semibold text-[#7A5B47] truncate">
                            {photo.attribution}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] font-semibold text-[#9C826C] bg-[#FAF3E3] rounded-xl px-3 py-2">
                      Photos unavailable offline — open while online once to cache
                      them.
                    </p>
                  )}
                </div>
              )}

              {adj && (
                <div className="flex items-center gap-2 rounded-xl bg-[#FAF3E3] px-3 py-2 border border-[#E5D3B5]">
                  <AdjectiveBadge adjectiveId={adj.id} size="sm" />
                  <p className="text-[11px] font-semibold text-[#5C3824]">
                    Stamp it from the right drawer onto any prep slip!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}

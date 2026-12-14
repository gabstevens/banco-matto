import { BookOpen, Map, Store } from 'lucide-react';
import type { AppView, HubView } from '../../store/useGameStore';

interface BottomNavProps {
  activeView: AppView;
  hasAffordableBanco?: boolean;
  onSelectView: (view: HubView) => void;
}

const TABS: Array<{
  id: HubView;
  label: string;
  Icon: typeof Store;
}> = [
  { id: 'banco', label: 'Banco', Icon: Store },
  { id: 'map', label: 'Journey', Icon: Map },
  { id: 'dictionary', label: 'Words', Icon: BookOpen },
];

export function BottomNav({
  activeView,
  hasAffordableBanco = false,
  onSelectView,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary sections"
      className="shrink-0 z-30 bg-[#5E3A24] border-t-2 border-[#3B2316] px-3 pt-1.5 pb-[max(0.55rem,calc(env(safe-area-inset-bottom)*0.65))]"
    >
      <div className="grid grid-cols-3 gap-2 max-w-[400px] mx-auto">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeView === id;
          const showDot = id === 'banco' && hasAffordableBanco && !active;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectView(id)}
              className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 px-2 border-2 transition-transform active:scale-95 ${
                active
                  ? 'bg-[#FFE9AC] text-[#3B2316] border-[#3B2316] shadow-xs'
                  : 'bg-[#462918] text-[#EFE1C6] border-transparent hover:bg-[#52311E]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[11px] font-extrabold leading-none mt-1">
                {label}
              </span>
              {showDot && (
                <span
                  aria-label="Items ready to buy in Banco"
                  className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-[#E5A932] border border-[#3B2316]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

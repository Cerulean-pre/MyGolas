import { ArrowLeftRight, Home, Plus, Settings, Target } from "lucide-react";
import type { TabKey } from "../types";

interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onOpenQuickAdd: () => void;
  quickAddOpen?: boolean;
}

const TABS: { key: TabKey; label: string; icon: typeof Home }[] = [
  { key: "home", label: "Home", icon: Home },
  { key: "transaksi", label: "Transaksi", icon: ArrowLeftRight },
  { key: "goals", label: "Goals", icon: Target },
  { key: "atur", label: "Atur", icon: Settings },
];

export default function BottomNav({
  activeTab,
  onSelectTab,
  onOpenQuickAdd,
  quickAddOpen = false,
}: BottomNavProps) {
  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.key === activeTab)
  );

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-40 px-4 safe-bottom-nav pointer-events-none"
    >
      <div className="mx-auto max-w-md flex items-center gap-3 pointer-events-auto">
        <div className="glass-pill relative flex-1 h-[68px] rounded-[34px] p-1.5 flex items-center">
          <div
            aria-hidden="true"
            className="absolute top-1.5 bottom-1.5 left-1.5 rounded-[28px] bg-white/95 shadow-sm transition-transform duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
            style={{
              width: "calc((100% - 12px) / 4)",
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            }}
          />

          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectTab(tab.key)}
                className={`relative z-10 h-full flex-1 flex flex-col items-center justify-center gap-0.5 rounded-[28px] text-[11.5px] font-semibold ios-press-sm transition-colors duration-200 ${
                  active
                    ? "text-[#5E52CC]"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon
                  className={`w-[22px] h-[22px] transition-transform duration-200 ${
                    active ? "scale-[1.06]" : "scale-100"
                  }`}
                  strokeWidth={active ? 2.25 : 1.85}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          aria-label="Catat transaksi baru"
          className="glass-pill ios-press-sm w-[68px] h-[68px] rounded-full flex items-center justify-center text-[#18202C] hover:bg-white/95 shrink-0"
        >
          <div className="w-[50px] h-[50px] rounded-full bg-[#18202C] text-white flex items-center justify-center shadow-sm">
            <Plus
              className={`w-6 h-6 transition-transform duration-200 ${
                quickAddOpen ? "rotate-45" : "rotate-0"
              }`}
              strokeWidth={2.5}
            />
          </div>
        </button>
      </div>
    </nav>
  );
}

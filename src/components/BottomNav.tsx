import { ArrowLeftRight, Home, Plus, Settings, Target } from "lucide-react";
import type { TabKey } from "../types";

interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onOpenQuickAdd: () => void;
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
}: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-40 px-4 safe-bottom-nav pointer-events-none"
    >
      <div className="mx-auto max-w-md flex items-center gap-3 pointer-events-auto">
        <div className="glass-pill flex-1 h-[68px] rounded-[34px] p-1.5 flex items-center gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectTab(tab.key)}
                className={`h-full flex-1 flex flex-col items-center justify-center gap-0.5 rounded-[28px] text-[11.5px] font-semibold transition-colors duration-100 ${
                  active
                    ? "bg-white/95 text-[#5E52CC] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.25 : 1.85} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          aria-label="Catat transaksi baru"
          className="glass-pill w-[68px] h-[68px] rounded-full flex items-center justify-center text-[#18202C] hover:bg-white/95 active:opacity-80 shrink-0"
        >
          <div className="w-[50px] h-[50px] rounded-full bg-[#18202C] text-white flex items-center justify-center shadow-sm">
            <Plus className="w-6 h-6" strokeWidth={2.5} />
          </div>
        </button>
      </div>
    </nav>
  );
}

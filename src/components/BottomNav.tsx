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
        <div className="glass-pill flex-1 rounded-full p-1.5 flex items-center justify-between">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectTab(tab.key)}
                className={`flex-1 flex flex-col items-center justify-center py-1.5 rounded-full text-[11px] font-medium transition-colors duration-100 ${
                  active
                    ? "bg-white/95 text-[#5E52CC] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-[18px] h-[18px] mb-0.5" strokeWidth={active ? 2.2 : 1.8} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          aria-label="Catat transaksi baru"
          className="glass-pill w-14 h-14 rounded-full flex items-center justify-center text-[#18202C] hover:bg-white/95 active:opacity-80 shrink-0"
        >
          <div className="w-10 h-10 rounded-full bg-[#18202C] text-white flex items-center justify-center shadow-sm">
            <Plus className="w-5 h-5" strokeWidth={2.4} />
          </div>
        </button>
      </div>
    </nav>
  );
}

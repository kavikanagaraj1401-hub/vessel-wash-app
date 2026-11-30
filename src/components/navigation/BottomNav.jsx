import React from 'react';
import { LayoutGrid, Receipt, Users, History } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

/**
 * Floating Pill Bottom Navigation Dock
 * - Exact Design Tokens & Gold Accent Interactive Elements
 * - Light surface: #FFFFFF on #F2F1ED paper neutral
 * - Dark surface: #171F2C on #0B0C0E dark canvas
 * - Active pill indicator: Gold Accent (#ECBD56) with Deep Ink (#111216) text (WCAG AAA compliant)
 * - Muted inactive items with soft hover and active-scale feedback
 */
export function BottomNav({ activeTab, onTabChange }) {
  const { isDark } = useTheme();

  const tabs = [
    { id: 'today', label: 'Home', icon: LayoutGrid },
    { id: 'bill', label: 'Bill', icon: Receipt },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'history', label: 'History', icon: History },
  ];

  return (
    <div className="shrink-0 w-full px-4 pb-safe pt-1 pointer-events-none z-30 flex justify-center">
      <nav
        aria-label="Bottom Navigation"
        className="pointer-events-auto w-full max-w-[400px] mb-2 sm:mb-3 p-1.5 rounded-full bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-xl border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-[0_12px_32px_rgba(11,30,56,0.08)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_16px_36px_rgba(0,0,0,0.65)] select-none transition-all duration-200"
      >
        <div className="grid grid-cols-4 gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-full text-xs transition-all duration-200 select-none active-scale cursor-pointer ${
                  isActive
                    ? 'bg-[#0B1E38] text-white font-bold border-t border-white/20 shadow-[0_3px_8px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_3px_12px_rgba(241,245,249,0.3)]'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#EBF1F8] dark:hover:bg-[#16243B]'
                }`}
              >
                <Icon
                  className="w-4 h-4 shrink-0 transition-transform duration-150"
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <span className="text-[11px] sm:text-[12px] tracking-tight truncate leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

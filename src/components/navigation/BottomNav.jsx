import React from 'react';
import { LayoutGrid, Receipt, Plus, Users, History } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

/**
 * Floating Pill Bottom Navigation Dock with Prominent Center "New Bill" Action
 * - Surrounding navigation tabs: Home & Bill on left, Members & History on right
 * - Center prominent "New Bill" action button in the style of the reference layout
 * - Solid high-contrast active pill indicator
 * - Muted inactive items with soft hover and active-scale feedback
 */
export function BottomNav({ activeTab, onTabChange, onNewBillClick }) {
  const { isDark } = useTheme();

  const leftTabs = [
    { id: 'today', label: 'Home', icon: LayoutGrid },
    { id: 'bill', label: 'Bill', icon: Receipt },
  ];

  const rightTabs = [
    { id: 'members', label: 'Members', icon: Users },
    { id: 'history', label: 'History', icon: History },
  ];

  const handleNewBill = () => {
    if (onNewBillClick) {
      onNewBillClick();
    } else {
      onTabChange('bill');
    }
  };

  return (
    <div className="shrink-0 w-full px-3 pb-safe pt-1 pointer-events-none z-30 flex justify-center">
      <nav
        aria-label="Bottom Navigation"
        className="pointer-events-auto w-full max-w-[440px] mb-2 sm:mb-3 p-1.5 rounded-full bg-white/90 dark:bg-[#141518]/90 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.08] shadow-[0_10px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.5)] select-none transition-all duration-200"
      >
        <div className="flex items-center justify-between gap-1">
          {/* Left Tabs: Home & Bill */}
          {leftTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                className={`flex-1 relative flex items-center justify-center gap-1.5 py-2 px-2 sm:px-2.5 rounded-full text-xs transition-all duration-200 select-none active-scale cursor-pointer ${
                  isActive
                    ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] font-semibold shadow-xs'
                    : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                <Icon
                  className="w-4 h-4 shrink-0 transition-transform duration-150"
                  strokeWidth={isActive ? 2.4 : 2}
                />
                <span className="text-[11px] sm:text-[12px] tracking-tight truncate leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}

          {/* Prominent Center "New Bill" Action Button */}
          <button
            type="button"
            onClick={handleNewBill}
            aria-label="Create New Bill"
            title="Create New Expense Bill"
            className="flex-shrink-0 flex items-center justify-center gap-1.5 py-2 px-3 sm:px-3.5 rounded-full bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] hover:opacity-90 active:scale-95 shadow-[0_4px_14px_rgba(0,0,0,0.2)] dark:shadow-[0_4px_16px_rgba(255,255,255,0.2)] transition-all duration-200 cursor-pointer select-none font-semibold text-xs border border-black/10 dark:border-white/10"
          >
            <Plus className="w-4 h-4 shrink-0 stroke-[2.5]" />
            <span className="text-[11px] sm:text-[12px] tracking-tight whitespace-nowrap leading-none font-bold">
              New Bill
            </span>
          </button>

          {/* Right Tabs: Members & History */}
          {rightTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                className={`flex-1 relative flex items-center justify-center gap-1.5 py-2 px-2 sm:px-2.5 rounded-full text-xs transition-all duration-200 select-none active-scale cursor-pointer ${
                  isActive
                    ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] font-semibold shadow-xs'
                    : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                <Icon
                  className="w-4 h-4 shrink-0 transition-transform duration-150"
                  strokeWidth={isActive ? 2.4 : 2}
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


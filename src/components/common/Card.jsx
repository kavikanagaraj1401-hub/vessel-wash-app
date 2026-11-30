import React from 'react';

/**
 * Modern Design System Bento Card Component (Dorme Reference)
 * Standardized 20px border-radius with pure Grayscale Monochrome tokens
 * Light: #FFFFFF (Pure White) on #F5F5F7 | Dark: #141518 (Elevated Graphite) on #0B0C0E
 */
export function Card({
  children,
  className = '',
  onClick,
  highlight = false,
  padding = 'default',
  ...props
}) {
  const paddingStyles = {
    none: 'p-0',
    sm: 'p-3.5',
    default: 'p-4 sm:p-5',
    lg: 'p-5 sm:p-6',
    xl: 'p-6 sm:p-7',
  };

  const highlightBorder = highlight
    ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/30 shadow-[0_4px_20px_rgba(59,130,246,0.18)]'
    : 'border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-[0_4px_16px_rgba(11,30,56,0.04),_0_1px_2px_rgba(11,30,56,0.02)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.5)] hover:border-[#CBD5E1] dark:hover:border-[rgba(148,184,232,0.28)]';

  const clickableStyles = onClick
    ? 'cursor-pointer active-scale hover:border-[#94A3B8] dark:hover:border-[rgba(148,184,232,0.35)] transition-all'
    : '';

  return (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-[#111C2E] text-[#0F172A] dark:text-[#F8FAFC] rounded-[20px] border ${highlightBorder} ${paddingStyles[padding]} ${clickableStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}


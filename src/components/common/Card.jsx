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
    ? 'border-[#ECBD56] ring-2 ring-[#ECBD56]/30 shadow-[0_4px_20px_rgba(236,189,86,0.18)]'
    : 'border-black/[0.07] dark:border-white/[0.08] dark:border-t-white/[0.16] shadow-[0_4px_16px_rgba(0,0,0,0.04),_0_1px_2px_rgba(0,0,0,0.02)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] hover:border-black/15 dark:hover:border-white/20';

  const clickableStyles = onClick
    ? 'cursor-pointer active-scale hover:border-black/20 dark:hover:border-white/30 transition-all'
    : '';

  return (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-[#15171C] text-[#111216] dark:text-[#F5F6F8] rounded-[20px] border ${highlightBorder} ${paddingStyles[padding]} ${clickableStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}


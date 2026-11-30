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
    ? 'border-[#F5C042]/50 ring-2 ring-[#F5C042]/20 shadow-[0_4px_20px_rgba(245,192,66,0.15)]'
    : 'border-white/[0.08] border-t-white/[0.16] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] hover:border-white/20';

  const clickableStyles = onClick
    ? 'cursor-pointer active-scale hover:border-white/30 transition-all'
    : '';

  return (
    <div
      onClick={onClick}
      className={`bg-[#15171C] text-[#F5F6F8] rounded-[20px] border ${highlightBorder} ${paddingStyles[padding]} ${clickableStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}


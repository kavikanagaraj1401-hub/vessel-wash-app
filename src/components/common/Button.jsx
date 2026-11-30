import React from 'react';

/**
 * Design System Button component
 * Standardized 4px corner radius with exact Light/Dark tokens & warm coral-amber accent
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  icon: Icon,
  iconPosition = 'left',
  onClick,
  className = '',
  type = 'button',
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center font-semibold transition-all duration-150 select-none outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active-scale disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 rounded-xl font-sans cursor-pointer';

  const sizeStyles = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'min-h-[40px] px-4 text-sm gap-2',
    lg: 'h-11 px-5 text-base gap-2.5',
    icon: 'h-9 w-9 p-0',
  };

  const variantStyles = {
    // Primary 3D Gold Accent
    primary: 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-[0_3px_8px_rgba(245,192,66,0.35),_inset_0_1px_1px_rgba(255,255,255,0.6)] font-bold hover:brightness-105 active:scale-95 transition-all',
    // Tactile Dark Surface Button
    dark: 'bg-[#1B1E24] hover:bg-[#222630] text-[#F5F6F8] border border-white/[0.08] border-t-white/[0.15] shadow-[0_2px_4px_rgba(0,0,0,0.4)] font-semibold active:scale-95',
    // Secondary 3D Card Surface
    secondary: 'bg-[#15171C] text-[#F5F6F8] border border-white/[0.08] border-t-white/[0.16] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_2px_4px_rgba(0,0,0,0.4)] hover:bg-[#1B1E24] active:scale-95',
    // Ghost / Tertiary
    tertiary: 'bg-transparent text-[#989CA6] hover:text-[#F5F6F8] hover:bg-white/[0.06] active:bg-white/[0.08]',
    // Semantic Error
    destructive: 'bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/20 shadow-2xs',
    // Semantic OK
    success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 shadow-2xs',
    // Admin Button
    admin: 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-[0_3px_8px_rgba(245,192,66,0.35)] font-bold hover:brightness-105',
  };

  const currentSizeStyle = variant === 'icon' ? sizeStyles.icon : sizeStyles[size];
  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${baseStyles} ${currentSizeStyle} ${variantStyles[variant] || variantStyles.primary} ${widthStyle} ${className}`}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 flex-shrink-0" strokeWidth={2.2} />}
          {children}
          {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 flex-shrink-0" strokeWidth={2.2} />}
        </>
      )}
    </button>
  );
}

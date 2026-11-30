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
    // Primary Deep Navy (Light) & Crisp Ice-White / Sky-Slate (Dark)
    primary: 'bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 shadow-[0_3px_8px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_3px_12px_rgba(241,245,249,0.3)] font-bold active:scale-95 transition-all',
    // Tactile Dark Surface Button
    dark: 'bg-[#16243B] hover:bg-[#1B2B44] text-[#F8FAFC] border border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-[0_2px_4px_rgba(0,0,0,0.4)] font-semibold active:scale-95',
    // Secondary Ice-Blue / Dark Slate Surface
    secondary: 'bg-[#EBF1F8] text-[#0B1E38] border border-[#E2E8F0] hover:bg-[#DCE6F2] dark:bg-[#16243B] dark:text-[#F8FAFC] dark:border-[rgba(148,184,232,0.14)] dark:hover:bg-[#1B2B44] shadow-xs active:scale-95',
    // Ghost / Tertiary
    tertiary: 'bg-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#EBF1F8] dark:hover:bg-[#16243B] active:bg-[#DCE6F2]',
    // Semantic Error
    destructive: 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 hover:bg-red-500/20 shadow-2xs',
    // Semantic OK
    success: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 shadow-2xs',
    // Admin Button
    admin: 'bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 shadow-[0_3px_8px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_3px_12px_rgba(241,245,249,0.3)] font-bold',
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

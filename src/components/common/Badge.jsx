import React from 'react';
import { CheckCircle2, XCircle, Clock, AlertCircle, UserX, Sparkles, Crown } from 'lucide-react';

/**
 * Design System Status Badge (Dorme Architecture)
 * Crisp pill tags supporting Light & Dark monochrome tokens
 */
export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  showIcon = true,
  className = '',
}) {
  const configs = {
    // Semantic OK (Success)
    present: {
      bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
      text: 'text-emerald-700 dark:text-emerald-400',
      border: 'border-emerald-500/20',
      icon: CheckCircle2,
      label: 'Present',
    },
    completed: {
      bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
      text: 'text-emerald-700 dark:text-emerald-400',
      border: 'border-emerald-500/20',
      icon: CheckCircle2,
      label: 'Completed',
    },
    // Semantic Error
    absent: {
      bg: 'bg-red-500/10 dark:bg-red-500/15',
      text: 'text-red-700 dark:text-red-400',
      border: 'border-red-500/20',
      icon: XCircle,
      label: 'Absent',
    },
    // Semantic Warn / Pending
    pending: {
      bg: 'bg-[#EBF1F8] dark:bg-[#16243B]',
      text: 'text-[#475569] dark:text-[#94A3B8]',
      border: 'border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]',
      icon: Clock,
      label: 'Pending',
    },
    // Admin Badge (Cyan -> Electric Blue Primary Gradient in both themes)
    admin: {
      bg: 'bg-gradient-to-r from-[#00C8FF] via-[#007BFF] to-[#0066FF]',
      text: 'text-white font-bold',
      border: 'border-[#00E5FF]/40 shadow-[0_2px_8px_rgba(0,123,255,0.28)]',
      icon: Crown,
      label: 'Admin',
    },
    // Highlight / Accent Badge
    gold: {
      bg: 'bg-[#00C8FF]/12 dark:bg-[#00C8FF]/15',
      text: 'text-[#0284C7] dark:text-[#00E5FF] font-bold',
      border: 'border-[#007BFF]/30 dark:border-[#00C8FF]/35 shadow-2xs',
      icon: Sparkles,
      label: 'Featured',
    },
    info: {
      bg: 'bg-[#EBF1F8] dark:bg-[#16243B]',
      text: 'text-[#0B1E38] dark:text-[#F8FAFC]',
      border: 'border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]',
      icon: AlertCircle,
      label: 'Info',
    },
    inactive: {
      bg: 'bg-[#F5F7FA] dark:bg-[#16243B]/50',
      text: 'text-[#94A3B8] dark:text-[#64748B]',
      border: 'border-[#E2E8F0] dark:border-[rgba(148,184,232,0.08)]',
      icon: UserX,
      label: 'Inactive',
    },
    neutral: {
      bg: 'bg-[#EBF1F8] dark:bg-[#16243B]',
      text: 'text-[#0F172A] dark:text-[#F8FAFC]',
      border: 'border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]',
      icon: null,
      label: '',
    },
    dark: {
      bg: 'bg-gradient-to-r from-[#00C8FF] via-[#007BFF] to-[#0066FF]',
      text: 'text-white font-bold',
      border: 'border-[#00E5FF]/40',
      icon: null,
      label: '',
    },
  };

  const config = configs[variant] || configs.neutral;
  const IconComponent = config.icon;

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[10.5px] gap-1',
    md: 'px-2.5 py-0.5 text-[11px] gap-1.5',
    lg: 'px-3.5 py-1 text-xs gap-2',
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border shadow-2xs ${config.bg} ${config.text} ${config.border} ${sizeStyles[size]} ${className}`}
    >
      {showIcon && IconComponent && <IconComponent className="w-3 h-3 flex-shrink-0" strokeWidth={2.2} />}
      <span>{children || config.label}</span>
    </span>
  );
}

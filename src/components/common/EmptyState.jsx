import React from 'react';
import { Inbox } from 'lucide-react';
import { Button } from './Button';

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center p-8 bg-[#15171C] rounded-[20px] border border-white/[0.08] border-t-white/[0.16] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] transition-colors font-sans ${className}`}>
      <div className="w-12 h-12 rounded-full bg-[#1B1E24] border border-white/[0.08] flex items-center justify-center text-[#F5C042] mb-3">
        <Icon className="w-6 h-6 text-current" strokeWidth={1.75} />
      </div>
      <h3 className="text-sm font-semibold text-[#F5F6F8] mb-1">{title}</h3>
      {description && (
        <p className="text-xs text-[#989CA6] max-w-xs mb-4">{description}</p>
      )}
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

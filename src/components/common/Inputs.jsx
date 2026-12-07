import React from 'react';
import { Search, AlertCircle } from 'lucide-react';

export function TextInput({
  label,
  id,
  value,
  onChange,
  placeholder,
  error,
  helperText,
  disabled = false,
  required = false,
  icon: Icon,
  className = '',
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1.5 font-sans ${className}`}>
      {label && (
        <label htmlFor={id} className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1">
          {label}
          {required && <span className="text-[#007BFF] dark:text-[#00C8FF]">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <div className="absolute left-3.5 text-[#475569] dark:text-[#94A3B8] pointer-events-none">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          id={id}
          type="text"
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          className={`w-full min-h-[40px] px-3 text-xs bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#475569] dark:placeholder-[#94A3B8] rounded-xl border transition-all outline-none
            ${Icon ? 'pl-9' : ''}
            ${error
              ? 'border-red-500 focus:ring-1 focus:ring-red-500'
              : 'border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] focus:border-[#007BFF] dark:focus:border-[#00C8FF] focus:ring-1 focus:ring-[#007BFF]/25 dark:focus:ring-[#00C8FF]/30'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          {...props}
        />
      </div>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 mt-0.5">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">{helperText}</p>
      ) : null}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <TextInput
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      icon={Search}
      className={className}
    />
  );
}

export function Toggle({ checked, onChange, label, description, disabled = false }) {
  return (
    <label className={`flex items-center justify-between gap-3 cursor-pointer select-none font-sans ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      {(label || description) && (
        <div className="flex flex-col">
          {label && <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{label}</span>}
          {description && <span className="text-xs text-[#475569] dark:text-[#94A3B8]">{description}</span>}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007BFF] dark:focus-visible:ring-[#00C8FF] ${
          checked ? 'bg-gradient-to-r from-[#00C8FF] via-[#007BFF] to-[#0066FF]' : 'bg-[#E2E8F0] dark:bg-[#16243B]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}

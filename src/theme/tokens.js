// Vessel Wash Application - Refined Pure Grayscale Monochrome Design Tokens (Dorme Architecture)

export const tokens = {
  // Light Deep Navy & Ice-Blue Surface Mode
  light: {
    paper: '#F5F7FA',            // Soft Ice-White / Cool Alabaster canvas
    surface: '#FFFFFF',          // Pure white cards
    surfaceSecondary: '#EBF1F8', // Soft Ice-Blue tint secondary surface
    border: '#E2E8F0',           // Cool-slate hairline border
    borderSubtle: '#F1F5F9',
    borderStrong: '#CBD5E1',
    ink: '#0F172A',              // Deep Charcoal-Navy primary text
    textPrimary: '#0F172A',
    textSecondary: '#475569',    // Accessible Slate secondary text
    textTertiary: '#94A3B8',     // Cool silver metadata text
    activeDock: 'linear-gradient(135deg, #00C8FF 0%, #007BFF 50%, #0066FF 100%)',
    activeDockText: '#FFFFFF',
    pillTrack: '#EBF1F8',
    pillActive: '#007BFF',
    pillActiveText: '#FFFFFF',
    primary: '#007BFF',
    primaryCyan: '#00E5FF',
    primaryAccent: '#00C8FF',
    primaryVivid: '#0066FF',
    primaryAzure: '#0284C7',
    primaryGradient: 'linear-gradient(135deg, #00C8FF 0%, #007BFF 50%, #0066FF 100%)',
    primaryText: '#FFFFFF',
    semanticOk: '#059669',
    semanticOkSubtle: '#E6F4EA',
    semanticWarn: '#D97706',
    semanticWarnSubtle: '#FEF3C7',
    semanticError: '#DC2626',
    semanticErrorSubtle: '#FEE2E2',
  },

  // Dark Deep Obsidian-Navy Surface Mode
  dark: {
    paper: '#080E1A',            // Deep Obsidian-Navy canvas
    surface: '#111C2E',          // Rich Dark Navy-Slate cards
    surfaceSecondary: '#16243B', // Elevated secondary surface
    border: 'rgba(148, 184, 232, 0.14)', // Subtle luminous slate-blue border
    borderSubtle: 'rgba(148, 184, 232, 0.08)',
    borderStrong: 'rgba(148, 184, 232, 0.28)',
    ink: '#F8FAFC',              // Crisp Soft White primary text
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',    // Accessible Cool Silver secondary text
    textTertiary: '#64748B',     // Slate tertiary text
    activeDock: 'linear-gradient(135deg, #00C8FF 0%, #007BFF 50%, #0066FF 100%)',
    activeDockText: '#FFFFFF',
    pillTrack: '#1B2B44',
    pillActive: '#00C8FF',
    pillActiveText: '#FFFFFF',
    primary: '#00C8FF',
    primaryCyan: '#00E5FF',
    primaryAccent: '#00C8FF',
    primaryVivid: '#0066FF',
    primaryAzure: '#0284C7',
    primaryGradient: 'linear-gradient(135deg, #00C8FF 0%, #007BFF 50%, #0066FF 100%)',
    primaryText: '#FFFFFF',
    semanticOk: '#34D399',
    semanticOkSubtle: '#064E3B',
    semanticWarn: '#FBBF24',
    semanticWarnSubtle: '#78350F',
    semanticError: '#F87171',
    semanticErrorSubtle: '#7F1D1D',
  },

  typography: {
    screenTitle: 'text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-tight',
    screenSubtitle: 'text-[13px] text-[#6E6E73] dark:text-[#8E8E93] font-normal tracking-normal',
    heroDisplay: 'text-[36px] sm:text-[42px] font-bold tracking-[-0.04em] leading-tight tabular-nums',
    heroOverline: 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E6E73] dark:text-[#8E8E93]',
    bentoLabel: 'text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93] tracking-normal',
    bentoMetric: 'text-[22px] sm:text-[26px] font-semibold text-[#111214] dark:text-[#F5F5F7] tracking-[-0.02em] tabular-nums',
    bentoSub: 'text-[11px] text-[#8E8E93] dark:text-[#636366] font-normal',
    overline: 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E6E73] dark:text-[#8E8E93]',
  },

  radius: {
    hero: 'rounded-[24px]',
    bento: 'rounded-[20px]',
    pill: 'rounded-full',
    dock: 'rounded-full',
  },
};

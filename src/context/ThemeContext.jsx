import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';

const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  toggleTheme: () => {},
  setTheme: () => {},
  isDaytime: true,
  timeTheme: 'day',
  brandClasses: {},
});

export const PRIMARY_COLOR_THEMES = [
  { id: 'monochrome', label: 'Monochrome', hex: '#111214', darkHex: '#FFFFFF', dotClass: 'bg-[#111214] dark:bg-white' },
  { id: 'amber', label: 'Solar Amber', hex: '#F97316', darkHex: '#F59E0B', dotClass: 'bg-[#F97316]' },
  { id: 'blue', label: 'Ocean Blue', hex: '#2563EB', darkHex: '#38BDF8', dotClass: 'bg-[#2563EB]' },
  { id: 'emerald', label: 'Emerald Mint', hex: '#10B981', darkHex: '#34D399', dotClass: 'bg-[#10B981]' },
];

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('vw_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // ignore
    }
    return 'light';
  });

  const [primaryColor, setPrimaryColorState] = useState(() => {
    try {
      const saved = localStorage.getItem('vw_primary_color');
      if (saved && PRIMARY_COLOR_THEMES.some(t => t.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'monochrome';
  });

  const isDark = theme === 'dark';

  // Daytime check: 6:00 AM (06:00) to 6:59 PM (18:59)
  const getIsDaytime = () => {
    const hour = new Date().getHours();
    return hour >= 6 && hour < 19;
  };

  const [isDaytime, setIsDaytime] = useState(getIsDaytime);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }

    try {
      localStorage.setItem('vw_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-primary-color', primaryColor);
    try {
      localStorage.setItem('vw_primary_color', primaryColor);
    } catch {
      // ignore
    }
  }, [primaryColor]);

  // Keep time-based brand theme automatically updated
  useEffect(() => {
    const syncBrandTime = () => {
      const daytime = getIsDaytime();
      setIsDaytime(daytime);
      const root = document.documentElement;
      if (daytime) {
        root.setAttribute('data-brand', 'day');
        root.classList.remove('brand-night');
        root.classList.add('brand-day');
      } else {
        root.setAttribute('data-brand', 'night');
        root.classList.remove('brand-day');
        root.classList.add('brand-night');
      }
    };

    syncBrandTime();
    const interval = setInterval(syncBrandTime, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    setThemeState(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (mode) => {
    if (mode === 'dark' || mode === 'light') {
      setThemeState(mode);
    }
  };

  const setPrimaryColor = (colorId) => {
    if (PRIMARY_COLOR_THEMES.some(t => t.id === colorId)) {
      setPrimaryColorState(colorId);
    }
  };

  const cyclePrimaryColor = () => {
    setPrimaryColorState(prev => {
      const idx = PRIMARY_COLOR_THEMES.findIndex(t => t.id === prev);
      const nextIdx = (idx + 1) % PRIMARY_COLOR_THEMES.length;
      return PRIMARY_COLOR_THEMES[nextIdx].id;
    });
  };

  const brandClasses = useMemo(() => {
    if (primaryColor === 'amber') {
      return {
        primaryGradient: 'bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#F59E0B] text-white',
        activeText: isDark ? 'text-[#F59E0B]' : 'text-[#EA580C]',
        activeBg: 'bg-[#EA580C] text-white',
        badge: isDark ? 'bg-[#2A1D15] text-[#FDBA74] border-[#F97316]/30' : 'bg-[#FFF7ED] text-[#C2410C] border-[#F97316]/30',
        ring: 'focus-visible:ring-[#EA580C]/40',
        accentBorder: isDark ? 'border-[#F59E0B]' : 'border-[#EA580C]',
        accentBorderSubtle: isDark ? 'border-[#F59E0B]/40' : 'border-[#EA580C]/30',
        subtleBg: isDark ? 'bg-[#F59E0B]/15' : 'bg-[#EA580C]/10',
        accentHex: '#F97316',
      };
    }
    if (primaryColor === 'blue') {
      return {
        primaryGradient: 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#06B6D4] text-white',
        activeText: isDark ? 'text-[#38BDF8]' : 'text-[#2563EB]',
        activeBg: 'bg-[#2563EB] text-white',
        badge: isDark ? 'bg-[#151D2E] text-[#93C5FD] border-[#3B82F6]/30' : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#3B82F6]/30',
        ring: 'focus-visible:ring-[#2563EB]/40',
        accentBorder: isDark ? 'border-[#38BDF8]' : 'border-[#2563EB]',
        accentBorderSubtle: isDark ? 'border-[#38BDF8]/40' : 'border-[#2563EB]/30',
        subtleBg: isDark ? 'bg-[#06B6D4]/15' : 'bg-[#2563EB]/10',
        accentHex: '#2563EB',
      };
    }
    if (primaryColor === 'emerald') {
      return {
        primaryGradient: 'bg-gradient-to-r from-[#059669] via-[#10B981] to-[#34D399] text-white',
        activeText: isDark ? 'text-[#34D399]' : 'text-[#059669]',
        activeBg: 'bg-[#059669] text-white',
        badge: isDark ? 'bg-[#0E2E1D] text-[#86EFAC] border-[#10B981]/30' : 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]/30',
        ring: 'focus-visible:ring-[#059669]/40',
        accentBorder: isDark ? 'border-[#34D399]' : 'border-[#059669]',
        accentBorderSubtle: isDark ? 'border-[#34D399]/40' : 'border-[#059669]/30',
        subtleBg: isDark ? 'bg-[#10B981]/15' : 'bg-[#059669]/10',
        accentHex: '#10B981',
      };
    }

    // Default: 'monochrome'
    return isDark
      ? {
          primaryGradient: 'bg-white text-[#0B0C0E]',
          activeText: 'text-[#F5F5F7]',
          activeBg: 'bg-white text-[#0B0C0E]',
          badge: 'bg-[#1C1D21] text-[#F5F5F7] border-white/10',
          ring: 'focus-visible:ring-white/20',
          accentBorder: 'border-white',
          accentBorderSubtle: 'border-white/20',
          subtleBg: 'bg-white/10',
          accentHex: '#FFFFFF',
        }
      : {
          primaryGradient: 'bg-[#111214] text-white',
          activeText: 'text-[#111214]',
          activeBg: 'bg-[#111214] text-white',
          badge: 'bg-[#EFEFF1] text-[#111214] border-black/10',
          ring: 'focus-visible:ring-black/20',
          accentBorder: 'border-[#111214]',
          accentBorderSubtle: 'border-black/20',
          subtleBg: 'bg-black/5',
          accentHex: '#111214',
        };
  }, [primaryColor, isDark]);

  return (
    <ThemeContext.Provider value={{
      theme,
      isDark,
      toggleTheme,
      setTheme,
      primaryColor,
      setPrimaryColor,
      cyclePrimaryColor,
      primaryColorThemes: PRIMARY_COLOR_THEMES,
      isDaytime,
      timeTheme: isDaytime ? 'day' : 'night',
      brandClasses,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}


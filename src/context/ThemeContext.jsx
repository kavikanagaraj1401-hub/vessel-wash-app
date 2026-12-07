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

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('vw_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return 'dark';
    } catch {
      // ignore
    }
    return 'dark';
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

  const brandClasses = useMemo(() => {
    return isDark
      ? {
          primaryGradient: 'bg-gradient-to-r from-[#00C8FF] via-[#007BFF] to-[#0066FF] text-white font-semibold',
          adminGradient: 'bg-gradient-to-br from-[#ECBD56] to-[#111216] text-[#F7F6F3]',
          activeText: 'text-[#00E5FF]',
          activeBg: 'bg-gradient-to-r from-[#00C8FF] via-[#007BFF] to-[#0066FF] text-white',
          badge: 'bg-[#00C8FF]/15 text-[#00E5FF] border border-[#00C8FF]/35',
          ring: 'focus-visible:ring-[#00C8FF]/50',
          accentBorder: 'border-[#00C8FF]',
          accentBorderSubtle: 'border-[#00C8FF]/30',
          subtleBg: 'bg-[#00C8FF]/10',
          paper: 'bg-[#0B0C0E]',
          surface: 'bg-[#15171C]',
          textPrimary: 'text-[#F5F6F8]',
          textSecondary: 'text-[#989CA6]',
          accentHex: '#00C8FF',
        }
      : {
          primaryGradient: 'bg-gradient-to-r from-[#00C8FF] via-[#007BFF] to-[#0066FF] text-white font-semibold',
          adminGradient: 'bg-gradient-to-br from-[#ECBD56] to-[#111216] text-[#F7F6F3]',
          activeText: 'text-[#0066FF]',
          activeBg: 'bg-gradient-to-r from-[#00C8FF] via-[#007BFF] to-[#0066FF] text-white',
          badge: 'bg-[#00C8FF]/12 text-[#0284C7] border border-[#007BFF]/30 font-semibold',
          ring: 'focus-visible:ring-[#007BFF]/45',
          accentBorder: 'border-[#007BFF]',
          accentBorderSubtle: 'border-[#007BFF]/30',
          subtleBg: 'bg-[#00C8FF]/10',
          paper: 'bg-[#F2F1ED]',
          surface: 'bg-[#FFFFFF]',
          textPrimary: 'text-[#111216]',
          textSecondary: 'text-[#555962]',
          accentHex: '#007BFF',
        };
  }, [isDark]);

  return (
    <ThemeContext.Provider value={{
      theme,
      isDark,
      toggleTheme,
      setTheme,
      isDaytime,
      timeTheme: isDaytime ? 'day' : 'night',
      brandClasses,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {useColorScheme} from 'react-native';
import type {UserRole, ViewMode} from '@/types/models';
import {loadUiSettings, saveUiSettings} from '@/lib/storage';

const palettes = {
  light: {
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#F5F5F5',
    text: '#1F1F1F',
    textMuted: '#6B6B6B',
    border: '#E5E5E5',
    danger: '#B42318',
    success: '#18794E',
    warning: '#B7791F',
  },
  dark: {
    background: '#111111',
    surface: '#1C1C1C',
    surfaceMuted: '#282828',
    text: '#FAFAFA',
    textMuted: '#B8B8B8',
    border: '#3A3A3A',
    danger: '#FF8A80',
    success: '#67D5A1',
    warning: '#F4C15D',
  },
};

interface ThemeContextValue {
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
  isDark: boolean;
  colors: typeof palettes.light & {accent: string; accentSoft: string};
  fontFamily?: string;
  role: UserRole;
  setRole: (role: UserRole) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({children}: React.PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ViewMode>('auto');
  const [role, setRole] = useState<UserRole>('PENDING');

  useEffect(() => {
    loadUiSettings<{mode?: ViewMode}>().then(settings => {
      if (settings?.mode) {
        setModeState(settings.mode);
      }
    });
  }, []);

  const setMode = (value: ViewMode) => {
    setModeState(value);
    void saveUiSettings({mode: value});
  };
  const isDark = mode === 'dark' || (mode === 'auto' && systemScheme === 'dark');
  const base = isDark ? palettes.dark : palettes.light;
  const supplier = role === 'SUPPLIER';
  const colors = useMemo(
    () => ({
      ...base,
      accent: supplier ? '#987A5C' : isDark ? '#F2E8DC' : '#1F1F1F',
      accentSoft: supplier
        ? isDark
          ? '#493D32'
          : '#F2E8DC'
        : isDark
          ? '#333333'
          : '#F2E8DC',
    }),
    [base, isDark, supplier],
  );

  return (
    <ThemeContext.Provider
      value={{
        mode,
        setMode,
        isDark,
        colors,
        fontFamily: supplier ? 'Roboto' : 'Inter',
        role,
        setRole,
      }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useAppTheme must be used inside ThemeProvider');
  }
  return value;
}

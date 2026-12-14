import { createContext, useContext, type ReactNode } from "react";

import { useColorScheme } from "nativewind";

import {
  ThemeProvider as NavigationThemeProvider,
  DarkTheme,
  DefaultTheme,
} from "expo-router";

type Theme = "dark" | "light" | "system";

type ThemeProviderProps = {
  children: ReactNode;
};

type ThemeProviderState = {
  theme: "dark" | "light";
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeProviderContext = createContext<ThemeProviderState | undefined>(
  undefined,
);

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { colorScheme, setColorScheme, toggleColorScheme } = useColorScheme();

  const theme = colorScheme ?? "light";

  const value: ThemeProviderState = {
    theme,
    setTheme: setColorScheme,
    toggleTheme: toggleColorScheme,
  };

  return (
    <ThemeProviderContext.Provider value={value}>
      <NavigationThemeProvider
        value={theme === "dark" ? DarkTheme : DefaultTheme}
      >
        {children}
      </NavigationThemeProvider>
    </ThemeProviderContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeProviderContext);

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}

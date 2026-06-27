import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { fetchTheme } from "../services/api";

const POLL_INTERVAL = 5000;

const DEFAULT_THEME = {
  name: "sports",
  display_name: "Sports Mode",
  colors: {
    primary: "#ff4500",
    secondary: "#ff6b35",
    background: "#0d1117",
    surface: "#161b22",
    card: "#1c2333",
    text: "#e6edf3",
    textSecondary: "#8b949e",
    accent: "#ff4500",
    success: "#2ea44f",
    error: "#f85149",
    border: "#30363d",
    navBackground: "#0d1117",
    navText: "#ffffff",
    badgeBackground: "#ff4500",
  },
  fonts: { heading: "System", body: "System", mono: "Courier" },
  labels: {
    checked_in: "checked in",
    check_in_button: "Check In",
    checkout_button: "Check Out",
    vote_button: "Vote",
    vote_label: "votes",
    hub_header: "Nearby Hubs",
    dashboard_header: "Your Arena Dashboard",
    leaderboard_header: "Leaderboard",
  },
  event: null,
};

const ThemeContext = createContext({
  theme: DEFAULT_THEME,
  refreshTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(DEFAULT_THEME);

  const refreshTheme = useCallback(async () => {
    try {
      const data = await fetchTheme();
      setTheme(data);
    } catch {
      // keep current theme on error
    }
  }, []);

  useEffect(() => {
    refreshTheme();
    const interval = setInterval(refreshTheme, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [refreshTheme]);

  return (
    <ThemeContext.Provider value={{ theme, refreshTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
